import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import { store } from './db/store.js';
import { authRoutes } from './routes/auth.js';
import { saveRoutes } from './routes/save.js';

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '0.0.0.0';

async function bootstrap() {
  await store.init();

  const app = Fastify({ logger: true, trustProxy: true });

  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  await app.register(cookie, {
    secret: process.env.COOKIE_SECRET || 'dev-secret-guardioes-de-guriri',
  });

  app.get('/api/health', async () => ({
    status: 'ok',
    game: 'Guardiões de Guriri',
    storageMode: store.getMode(),
  }));

  await app.register(authRoutes);
  await app.register(saveRoutes);

  await app.listen({ port: PORT, host: HOST });
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
