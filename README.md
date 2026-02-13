# Healthcare CRUD – Full-Stack Nest+React

**PT** · Projeto production-ready com backend NestJS, frontend Next.js, PostgreSQL, Redis, testes automatizados e Docker.  
**EN** · Production-ready monorepo with NestJS backend, Next.js frontend, PostgreSQL, Redis, automated tests, and Docker.

---

## Português

### Estrutura do monorepo

```
root/
├── apps/
│   ├── api/          # NestJS (API REST)
│   └── web/          # Next.js (App Router)
├── infra/
│   └── docker-compose.yml   # Postgres + Redis
├── README.md
└── package.json
```

### Stack

| Camada   | Tecnologias |
|----------|-------------|
| Backend  | NestJS, TypeScript, Prisma, PostgreSQL, Redis, Swagger, Jest, class-validator |
| Frontend | Next.js (App Router), React, TypeScript, TailwindCSS, Vitest, React Testing Library |
| Infra    | Docker Compose (Postgres + Redis) |

### Ordem de execução (passo a passo)

Siga **exatamente** esta ordem para rodar o projeto localmente.

#### 1) Subir a infraestrutura (Postgres + Redis)

Na **raiz do monorepo**:

```bash
docker compose -f infra/docker-compose.yml up -d
```

Aguarde os containers ficarem healthy. Verifique:

```bash
docker compose -f infra/docker-compose.yml ps
```

- **Postgres:** porta `5432`, database `healthcare`, user `healthcare`, password `healthcare`
- **Redis:** porta `6379`

#### 2) Backend (NestJS)

```bash
cd apps/api
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run start:dev
```

A API sobe em **http://localhost:3001**.  
- **Swagger:** http://localhost:3001/docs  
- **Health:** http://localhost:3001/health  

#### 3) Frontend (Next.js)

Em **outro terminal**, na raiz do monorepo:

```bash
cd apps/web
cp .env.example .env
npm install
npm run dev
```

O frontend sobe em **http://localhost:3000**.

#### 4) Testes

- **Backend – unitários:** `cd apps/api` → `npm run test`
- **Backend – e2e** (Postgres e Redis rodando): `cd apps/api` → `npm run test:e2e`
- **Frontend:** `cd apps/web` → `npm run test`

### Resumo dos comandos (PT)

| Passo | Onde       | Comando |
|-------|------------|---------|
| 1     | Raiz       | `docker compose -f infra/docker-compose.yml up -d` |
| 2     | `apps/api` | `cp .env.example .env` → `npm install` → `npx prisma generate` → `npx prisma migrate dev` → `npm run start:dev` |
| 3     | `apps/web` | `cp .env.example .env` → `npm install` → `npm run dev` |
| 4     | Testes     | `apps/api`: `npm run test` / `npm run test:e2e` · `apps/web`: `npm run test` |

### Endpoints da API

| Método | Rota | Descrição |
|--------|------|-----------|
| GET    | `/health` | Health check |
| GET    | `/patients` | Lista pacientes (paginado + busca, cache 30s) |
| GET    | `/patients/:id` | Paciente por ID |
| POST   | `/patients` | Criar paciente |
| PUT    | `/patients/:id` | Atualizar paciente |
| DELETE | `/patients/:id` | Remover paciente |
| GET    | `/patients/:id/appointments` | Consultas do paciente |
| POST   | `/appointments` | Criar consulta |
| PUT    | `/appointments/:id` | Atualizar consulta |
| DELETE | `/appointments/:id` | Remover consulta |

- **Cache:** GET `/patients` (lista e por ID) usa Redis (TTL 30s); create/update/delete de paciente invalida o cache.
- **Rate limit:** 60 requisições por minuto por IP (Redis).

### Frontend – rotas

- `/` – Página inicial
- `/patients` – Lista de pacientes (busca e paginação)
- `/patients/new` – Criar paciente
- `/patients/[id]` – Detalhes e edição do paciente
- `/patients/[id]/appointments` – Listar e criar consultas do paciente

### Variáveis de ambiente

**Backend (`apps/api/.env`):**  
`DATABASE_URL`, `REDIS_HOST`, `REDIS_PORT`, `PORT` (padrão 3001), `THROTTLE_TTL`, `THROTTLE_LIMIT`

**Frontend (`apps/web/.env`):**  
`NEXT_PUBLIC_API_URL` (ex.: `http://localhost:3001`)

Copie `.env.example` para `.env` em cada app para rodar localmente.

### Domínio (Healthcare)

- **Patient:** id (uuid), fullName, email (único), dateOfBirth, createdAt, updatedAt
- **Appointment:** id (uuid), patientId (FK), scheduledAt, status (SCHEDULED | CANCELLED | COMPLETED), notes (opcional)
- Relacionamento: 1 paciente → N consultas

### Cobertura e testes

- **Backend:** Jest (unit + e2e). Cobertura mínima: 80% (statements, lines, functions), 74% (branches).
- **Frontend:** Vitest + React Testing Library; pelo menos 2 testes com RTL.

---

## English

### Monorepo structure

```
root/
├── apps/
│   ├── api/          # NestJS (REST API)
│   └── web/          # Next.js (App Router)
├── infra/
│   └── docker-compose.yml   # Postgres + Redis
├── README.md
└── package.json
```

### Stack

| Layer   | Technologies |
|---------|--------------|
| Backend | NestJS, TypeScript, Prisma, PostgreSQL, Redis, Swagger, Jest, class-validator |
| Frontend| Next.js (App Router), React, TypeScript, TailwindCSS, Vitest, React Testing Library |
| Infra   | Docker Compose (Postgres + Redis) |

### Run order (step by step)

Follow this **exact** order to run the project locally.

#### 1) Start infrastructure (Postgres + Redis)

From the **monorepo root**:

```bash
docker compose -f infra/docker-compose.yml up -d
```

Wait for containers to be healthy. Check with:

```bash
docker compose -f infra/docker-compose.yml ps
```

- **Postgres:** port `5432`, database `healthcare`, user `healthcare`, password `healthcare`
- **Redis:** port `6379`

#### 2) Backend (NestJS)

```bash
cd apps/api
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run start:dev
```

API runs at **http://localhost:3001**.  
- **Swagger:** http://localhost:3001/docs  
- **Health:** http://localhost:3001/health  

#### 3) Frontend (Next.js)

In a **separate terminal**, from the monorepo root:

```bash
cd apps/web
cp .env.example .env
npm install
npm run dev
```

Frontend runs at **http://localhost:3000**.

#### 4) Tests

- **Backend – unit:** `cd apps/api` → `npm run test`
- **Backend – e2e** (requires Postgres and Redis): `cd apps/api` → `npm run test:e2e`
- **Frontend:** `cd apps/web` → `npm run test`

### Command summary (EN)

| Step | Where       | Command |
|------|-------------|---------|
| 1    | Root        | `docker compose -f infra/docker-compose.yml up -d` |
| 2    | `apps/api`  | `cp .env.example .env` → `npm install` → `npx prisma generate` → `npx prisma migrate dev` → `npm run start:dev` |
| 3    | `apps/web`  | `cp .env.example .env` → `npm install` → `npm run dev` |
| 4    | Tests       | `apps/api`: `npm run test` / `npm run test:e2e` · `apps/web`: `npm run test` |

### API endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET    | `/health` | Health check |
| GET    | `/patients` | List patients (paginated + search, 30s cache) |
| GET    | `/patients/:id` | Get patient by ID |
| POST   | `/patients` | Create patient |
| PUT    | `/patients/:id` | Update patient |
| DELETE | `/patients/:id` | Delete patient |
| GET    | `/patients/:id/appointments` | Patient appointments |
| POST   | `/appointments` | Create appointment |
| PUT    | `/appointments/:id` | Update appointment |
| DELETE | `/appointments/:id` | Delete appointment |

- **Cache:** GET `/patients` (list and by ID) uses Redis (30s TTL); patient create/update/delete invalidates cache.
- **Rate limit:** 60 requests per minute per IP (Redis).

### Frontend – routes

- `/` – Home
- `/patients` – Patient list (search and pagination)
- `/patients/new` – Create patient
- `/patients/[id]` – Patient details and edit
- `/patients/[id]/appointments` – List and create patient appointments

### Environment variables

**Backend (`apps/api/.env`):**  
`DATABASE_URL`, `REDIS_HOST`, `REDIS_PORT`, `PORT` (default 3001), `THROTTLE_TTL`, `THROTTLE_LIMIT`

**Frontend (`apps/web/.env`):**  
`NEXT_PUBLIC_API_URL` (e.g. `http://localhost:3001`)

Copy `.env.example` to `.env` in each app to run locally.

### Domain (Healthcare)

- **Patient:** id (uuid), fullName, email (unique), dateOfBirth, createdAt, updatedAt
- **Appointment:** id (uuid), patientId (FK), scheduledAt, status (SCHEDULED | CANCELLED | COMPLETED), notes (optional)
- Relationship: 1 patient → N appointments

### Coverage and tests

- **Backend:** Jest (unit + e2e). Minimum coverage: 80% (statements, lines, functions), 74% (branches).
- **Frontend:** Vitest + React Testing Library; at least 2 RTL tests.
