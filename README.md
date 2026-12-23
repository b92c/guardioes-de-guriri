# Guardiões de Guriri

Jogo educativo em pixel art 2D top-down (estética *Stardew Valley*) ambientado na **Ilha de Guriri (São Mateus, ES)**, desenvolvido para rodar 100% no navegador com **Phaser 3 + React + TypeScript**, backend **Fastify + PostgreSQL + Redis** e deploy em containers Docker.

## Estrutura do Monorepo

- `packages/shared`: paleta oficial de cores ("Litoral de Guriri"), tipos compartilhados, curvas de XP/nível, murais educativos, quizzes e quests.
- `apps/web`: front-end React + Vite + Phaser 3 (`480x270` pixel-perfect) + gerador de pixel art (`scripts/generate-assets.mjs`).
- `apps/api`: API REST Fastify com autenticação obrigatória, consentimento do responsável (LGPD), salvamento no PostgreSQL e sessões/ranking no Redis (com fallback automático em memória caso PG/Redis não estejam ativos no ambiente local).
- `docker-compose.yml`: stack completa para VPS (`postgres`, `redis`, `api`, `web` com Nginx).

## Rodando Localmente (Desenvolvimento)

```bash
npm install
npm run generate:assets
npm run dev
```

- Web (Vite): `http://localhost:5173`
- API (Fastify): `http://localhost:3001`

> Sem `DATABASE_URL` ou sem PostgreSQL/Redis locais ativos, a API inicia automaticamente em modo de armazenamento em memória para desenvolvimento rápido.

## Subindo na VPS com Docker Compose

1. Copie `.env.example` para `.env` e ajuste `POSTGRES_PASSWORD` e `COOKIE_SECRET`.
2. Execute:

```bash
docker compose up -d --build
```

O serviço `web` ficará disponível na porta `8080` (pronto para ficar atrás do Caddy/Nginx/Cloudflare com HTTPS na VPS).

## Licença

Este projeto é distribuído sob a licença [Apache License 2.0](./LICENSE).
