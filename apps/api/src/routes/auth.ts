import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { store } from '../db/store.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

const SESSION_COOKIE = 'guriri_session';

const RegisterSchema = z.object({
  email: z.string().email('E-mail do responsável inválido.'),
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres.'),
  displayName: z.string().trim().min(2, 'Escolha um apelido de pelo menos 2 letras.').max(24),
  hero: z.enum(['noah', 'isis']),
  guardianConsent: z.literal(true, {
    errorMap: () => ({ message: 'É necessário o consentimento do responsável legal (LGPD).' }),
  }),
});

const LoginSchema = z.object({
  email: z.string().email('E-mail inválido.'),
  password: z.string().min(1, 'Informe a senha.'),
});

export async function getAuthenticatedUserId(req: FastifyRequest): Promise<string | null> {
  const token = req.cookies[SESSION_COOKIE];
  if (!token) return null;
  return store.getSessionUserId(token);
}

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/auth/register', async (req, reply) => {
    const parsed = RegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' });
    }

    const existing = await store.findUserByEmail(parsed.data.email);
    if (existing) {
      return reply.code(409).send({ error: 'Já existe uma conta com este e-mail.' });
    }

    const passwordHash = hashPassword(parsed.data.password);
    const { user, save } = await store.createUser({
      email: parsed.data.email,
      passwordHash,
      displayName: parsed.data.displayName,
      hero: parsed.data.hero,
      guardianConsent: parsed.data.guardianConsent,
    });

    const token = await store.createSession(user.id);
    reply.setCookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return reply.code(201).send({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        hero: user.hero,
        guardianConsent: user.guardianConsent,
      },
      save,
    });
  });

  app.post('/api/auth/login', async (req, reply) => {
    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' });
    }

    const user = await store.findUserByEmail(parsed.data.email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return reply.code(401).send({ error: 'E-mail ou senha incorretos.' });
    }

    const save = await store.getSave(user.id);
    const token = await store.createSession(user.id);
    reply.setCookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return reply.send({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        hero: user.hero,
        guardianConsent: user.guardianConsent,
      },
      save,
    });
  });

  app.get('/api/auth/me', async (req, reply) => {
    const userId = await getAuthenticatedUserId(req);
    if (!userId) return reply.code(401).send({ error: 'Não autenticado.' });

    const user = await store.findUserById(userId);
    const save = await store.getSave(userId);
    if (!user || !save) return reply.code(401).send({ error: 'Sessão inválida.' });

    return reply.send({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        hero: user.hero,
        guardianConsent: user.guardianConsent,
      },
      save,
    });
  });

  app.post('/api/auth/logout', async (req, reply) => {
    const token = req.cookies[SESSION_COOKIE];
    if (token) await store.deleteSession(token);
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return reply.send({ ok: true });
  });
}
