# PSP Ledger Backend

NestJS + TypeScript MVP for multi-tenant PSP/GSP webhook ingestion, session-based identity, and ledger outbox.

## Prerequisites

- Node.js 20+
- Docker & Docker Compose

## First-time setup

```bash
npm install
cp .env.example .env
```

## Local run (single command)

Starts PostgreSQL, applies migrations, and runs the API in watch mode:

```bash
npm run start:local
```

| Resource | URL |
|---|---|
| API | http://localhost:3000 |
| OpenAPI (Swagger) | http://localhost:3000/api |
| OpenAPI JSON | http://localhost:3000/api-json |

## Tests (single command)

Requires PostgreSQL (started automatically if not running):

```bash
docker compose up -d && npm run test:all
```

## Documentation

| File | Contents |
|---|---|
| [API.md](./API.md) | curl examples for Auth, Profile, and Webhooks |
| [DECISIONS.md](./DECISIONS.md) | Architecture decisions and trade-offs |

## Project structure

```
src/
├── identity/       # Auth & profile (multi-tenant sessions)
├── callback/       # PSP/GSP webhook ingestion (Outbox)
├── persistence/    # Prisma + PostgreSQL
└── common/         # Logging, correlation ID, Swagger, error filter
```

## Environment

See [.env.example](./.env.example). PostgreSQL runs on host port **5433** (mapped from container `5432`).
