import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { store } from '../db/store.js';
import { getAuthenticatedUserId } from './auth.js';

const TrashCountsSchema = z.object({
  pet_bottle: z.number().int().min(0),
  plastic_bag: z.number().int().min(0),
  can: z.number().int().min(0),
  cigarette: z.number().int().min(0),
  fishing_net: z.number().int().min(0),
});

const SavePayloadSchema = z.object({
  hero: z.enum(['noah', 'isis']),
  displayName: z.string().min(1).max(24),
  level: z.number().int().min(1),
  xp: z.number().int().min(0),
  backpackCapacity: z.number().int().min(10),
  backpackItems: TrashCountsSchema,
  cleanupStats: TrashCountsSchema,
  muralsRead: z.array(z.string()),
  quizzesCompleted: z.array(z.string()),
  questsCompleted: z.array(z.string()),
  villainsConverted: z.array(z.string()),
  rareItems: z.array(z.string()),
  lastArea: z.string().min(1),
  savePointType: z.enum(['TAMAR', 'Ninho']),
  posX: z.number().int().min(0),
  posY: z.number().int().min(0),
  updatedAt: z.string(),
});

export async function saveRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/save', async (req, reply) => {
    const userId = await getAuthenticatedUserId(req);
    if (!userId) return reply.code(401).send({ error: 'Não autenticado.' });

    const save = await store.getSave(userId);
    if (!save) return reply.code(404).send({ error: 'Save não encontrado.' });
    return reply.send({ save });
  });

  app.put('/api/save', async (req, reply) => {
    const userId = await getAuthenticatedUserId(req);
    if (!userId) return reply.code(401).send({ error: 'Não autenticado.' });

    const parsed = SavePayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: 'Dados de save inválidos.' });
    }

    const updated = await store.updateSave(userId, parsed.data);
    return reply.send({ save: updated });
  });
}
