import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { Redis } from 'ioredis';
import type { HeroId, SavePayload, TrashType, UserProfile } from '@guriri/shared';
import { computeLevelFromXp, TAMAR_SPAWN_POS } from '@guriri/shared';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

const EMPTY_TRASH: Record<TrashType, number> = {
  pet_bottle: 0,
  plastic_bag: 0,
  can: 0,
  cigarette: 0,
  fishing_net: 0,
};

export function createInitialSave(hero: HeroId, displayName: string): SavePayload {
  return {
    hero,
    displayName,
    level: 1,
    xp: 0,
    backpackCapacity: 10,
    backpackItems: { ...EMPTY_TRASH },
    cleanupStats: { ...EMPTY_TRASH },
    muralsRead: [],
    quizzesCompleted: [],
    questsCompleted: [],
    villainsConverted: [],
    rareItems: [],
    lastArea: 'Base do Projeto TAMAR',
    savePointType: 'TAMAR',
    posX: TAMAR_SPAWN_POS.x,
    posY: TAMAR_SPAWN_POS.y,
    updatedAt: new Date().toISOString(),
  };
}

class DataStore {
  private pg: Pool | null = null;
  private redis: Redis | null = null;
  private usingMemory = true;

  // Fallback stores for local dev without Docker
  private memUsersByEmail = new Map<string, StoredUser>();
  private memUsersById = new Map<string, StoredUser>();
  private memSavesByUserId = new Map<string, SavePayload>();
  private memSessions = new Map<string, string>();
  private memLeaderboard = new Map<string, number>();

  async init(): Promise<void> {
    const dbUrl = process.env.DATABASE_URL;
    const redisUrl = process.env.REDIS_URL;

    if (!dbUrl || !redisUrl) {
      console.warn('[API] DATABASE_URL ou REDIS_URL não definidos; usando armazenamento em memória para desenvolvimento.');
      return;
    }

    try {
      const pool = new Pool({ connectionString: dbUrl, ssl: false, connectionTimeoutMillis: 4000 });
      await pool.query('SELECT 1');
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          guardian_consent BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS player_characters (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          hero_choice TEXT NOT NULL CHECK (hero_choice IN ('noah', 'isis')),
          display_name TEXT NOT NULL,
          level INT NOT NULL DEFAULT 1,
          xp INT NOT NULL DEFAULT 0,
          backpack_capacity INT NOT NULL DEFAULT 10
        );
        CREATE TABLE IF NOT EXISTS save_slots (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          last_area TEXT NOT NULL DEFAULT 'Base do Projeto TAMAR',
          save_point_type TEXT NOT NULL DEFAULT 'TAMAR' CHECK (save_point_type IN ('TAMAR', 'Ninho')),
          pos_x INT NOT NULL DEFAULT 616,
          pos_y INT NOT NULL DEFAULT 480,
          world_state JSONB NOT NULL DEFAULT '{}'::jsonb,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS mural_reads (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          mural_id TEXT NOT NULL,
          quiz_completed BOOLEAN NOT NULL DEFAULT FALSE,
          read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (user_id, mural_id)
        );
        CREATE TABLE IF NOT EXISTS quest_progress (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          quest_id TEXT NOT NULL,
          completed BOOLEAN NOT NULL DEFAULT FALSE,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (user_id, quest_id)
        );
        CREATE TABLE IF NOT EXISTS cleanup_stats (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          trash_type TEXT NOT NULL,
          total_collected INT NOT NULL DEFAULT 0,
          UNIQUE (user_id, trash_type)
        );
      `);

      const redisClient = new Redis(redisUrl, {
        connectTimeout: 4000,
        maxRetriesPerRequest: 2,
        lazyConnect: true,
      });
      await redisClient.connect();
      await redisClient.ping();

      this.pg = pool;
      this.redis = redisClient;
      this.usingMemory = false;
      console.log('[API] Conectado ao PostgreSQL e Redis com sucesso.');
    } catch (err) {
      console.warn('[API] PostgreSQL/Redis indisponíveis no momento; iniciando com fallback em memória.', (err as Error).message);
      this.pg = null;
      this.redis = null;
      this.usingMemory = true;
    }
  }

  getMode(): 'postgres+redis' | 'memory-fallback' {
    return this.usingMemory ? 'memory-fallback' : 'postgres+redis';
  }

  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const normalized = email.trim().toLowerCase();
    if (this.usingMemory || !this.pg) {
      return this.memUsersByEmail.get(normalized) ?? null;
    }

    const res = await this.pg.query<{
      id: string;
      email: string;
      password_hash: string;
      guardian_consent: boolean;
      hero_choice: HeroId;
      display_name: string;
    }>(
      `SELECT u.id, u.email, u.password_hash, u.guardian_consent, pc.hero_choice, pc.display_name
       FROM users u
       JOIN player_characters pc ON pc.user_id = u.id
       WHERE u.email = $1`,
      [normalized],
    );
    if (res.rowCount === 0) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      guardianConsent: row.guardian_consent,
      hero: row.hero_choice,
      displayName: row.display_name,
    };
  }

  async findUserById(userId: string): Promise<StoredUser | null> {
    if (this.usingMemory || !this.pg) {
      return this.memUsersById.get(userId) ?? null;
    }
    const res = await this.pg.query<{
      id: string;
      email: string;
      password_hash: string;
      guardian_consent: boolean;
      hero_choice: HeroId;
      display_name: string;
    }>(
      `SELECT u.id, u.email, u.password_hash, u.guardian_consent, pc.hero_choice, pc.display_name
       FROM users u
       JOIN player_characters pc ON pc.user_id = u.id
       WHERE u.id = $1`,
      [userId],
    );
    if (res.rowCount === 0) return null;
    const row = res.rows[0];
    return {
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      guardianConsent: row.guardian_consent,
      hero: row.hero_choice,
      displayName: row.display_name,
    };
  }

  async createUser(params: {
    email: string;
    passwordHash: string;
    displayName: string;
    hero: HeroId;
    guardianConsent: boolean;
  }): Promise<{ user: StoredUser; save: SavePayload }> {
    const email = params.email.trim().toLowerCase();
    const initialSave = createInitialSave(params.hero, params.displayName);

    if (this.usingMemory || !this.pg) {
      const id = randomUUID();
      const user: StoredUser = {
        id,
        email,
        passwordHash: params.passwordHash,
        displayName: params.displayName,
        hero: params.hero,
        guardianConsent: params.guardianConsent,
      };
      this.memUsersByEmail.set(email, user);
      this.memUsersById.set(id, user);
      this.memSavesByUserId.set(id, initialSave);
      return { user, save: initialSave };
    }

    const client = await this.pg.connect();
    try {
      await client.query('BEGIN');
      const uRes = await client.query<{ id: string }>(
        `INSERT INTO users (email, password_hash, guardian_consent)
         VALUES ($1, $2, $3) RETURNING id`,
        [email, params.passwordHash, params.guardianConsent],
      );
      const userId = uRes.rows[0].id;
      await client.query(
        `INSERT INTO player_characters (user_id, hero_choice, display_name, level, xp, backpack_capacity)
         VALUES ($1, $2, $3, 1, 0, 10)`,
        [userId, params.hero, params.displayName],
      );
      await client.query(
        `INSERT INTO save_slots (user_id, last_area, save_point_type, pos_x, pos_y, world_state)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
        [userId, initialSave.lastArea, initialSave.savePointType, initialSave.posX, initialSave.posY, JSON.stringify(initialSave)],
      );
      await client.query('COMMIT');
      const user: StoredUser = {
        id: userId,
        email,
        passwordHash: params.passwordHash,
        displayName: params.displayName,
        hero: params.hero,
        guardianConsent: params.guardianConsent,
      };
      return { user, save: initialSave };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async createSession(userId: string): Promise<string> {
    const token = randomUUID();
    if (this.usingMemory || !this.redis) {
      this.memSessions.set(token, userId);
      return token;
    }
    await this.redis.set(`guriri:session:${token}`, userId, 'EX', 60 * 60 * 24 * 7);
    return token;
  }

  async getSessionUserId(token: string): Promise<string | null> {
    if (!token) return null;
    if (this.usingMemory || !this.redis) {
      return this.memSessions.get(token) ?? null;
    }
    return this.redis.get(`guriri:session:${token}`);
  }

  async deleteSession(token: string): Promise<void> {
    if (!token) return;
    if (this.usingMemory || !this.redis) {
      this.memSessions.delete(token);
      return;
    }
    await this.redis.del(`guriri:session:${token}`);
  }

  async getSave(userId: string): Promise<SavePayload | null> {
    if (this.usingMemory || !this.pg) {
      return this.memSavesByUserId.get(userId) ?? null;
    }
    const res = await this.pg.query<{ world_state: SavePayload }>(
      `SELECT world_state FROM save_slots WHERE user_id = $1`,
      [userId],
    );
    if (res.rowCount === 0) return null;
    return res.rows[0].world_state;
  }

  async updateSave(userId: string, nextSave: SavePayload): Promise<SavePayload> {
    const lvl = computeLevelFromXp(nextSave.xp);
    const normalized: SavePayload = {
      ...nextSave,
      level: lvl.level,
      backpackCapacity: lvl.backpackCapacity,
      updatedAt: new Date().toISOString(),
    };

    const totalCleaned = Object.values(normalized.cleanupStats).reduce((acc, v) => acc + v, 0);

    if (this.usingMemory || !this.pg) {
      this.memSavesByUserId.set(userId, normalized);
      this.memLeaderboard.set(normalized.displayName, totalCleaned);
      return normalized;
    }

    await this.pg.query(
      `UPDATE player_characters
       SET level = $2, xp = $3, backpack_capacity = $4
       WHERE user_id = $1`,
      [userId, normalized.level, normalized.xp, normalized.backpackCapacity],
    );
    await this.pg.query(
      `UPDATE save_slots
       SET last_area = $2, save_point_type = $3, pos_x = $4, pos_y = $5, world_state = $6::jsonb, updated_at = NOW()
       WHERE user_id = $1`,
      [userId, normalized.lastArea, normalized.savePointType, normalized.posX, normalized.posY, JSON.stringify(normalized)],
    );

    if (this.redis) {
      await this.redis.zadd('guriri:ranking:cleanup:weekly', totalCleaned, normalized.displayName);
    }

    return normalized;
  }
}

export const store = new DataStore();
