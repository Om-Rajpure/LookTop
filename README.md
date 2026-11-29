# LookTop — Premium Fashion & Lifestyle E-Commerce Platform

Welcome to the **LookTop** engineering repository. LookTop is a high-performance, mobile-first Indian e-commerce platform built with an editorial visual aesthetic, powered by a modular Medusa v2 backend and a custom Next.js storefront.

---

## 1. Architecture & Monorepo Layout

LookTop is organized as a unified `pnpm` workspace:

```
LookTop/
├── apps/
│   ├── backend/            # Medusa v2 Modular Monolith Commerce Engine
│   └── storefront/         # Next.js 14+ Custom Editorial Storefront
├── packages/
│   └── config/             # Shared design tokens, categories, policies & types
├── Reference/              # Master business, UX, and architectural specifications
├── .github/
│   └── workflows/ci.yml    # Continuous Integration pipeline
├── PROJECT_CONTEXT.md      # Master project baseline
├── DECISION_LOG.md         # Approved architectural and business decisions
├── IMPLEMENTATION_PLAN.md  # Phase-wise roadmap and tasks
├── REQUIREMENTS_TRACEABILITY.md # Requirements traceability matrix
├── RISK_REGISTER.md        # Risk and mitigation register
├── PROGRESS_LOG.md         # Phase progress and verification log
├── pnpm-workspace.yaml     # Monorepo workspace configuration
└── README.md               # Repository documentation (this file)
```

---

## 2. Prerequisites & Environment

Ensure you have the following runtimes installed on your machine:

- **Node.js**: `v20.x` or higher (verified with `v24.20.0`)
- **pnpm**: `v10.x` or higher (verified with `v12.10.1`)
- **Git**: `v2.x`
- **PostgreSQL**: `16+` (for local development or hosted instances)
- **Redis**: `7+` (for BullMQ queues, ephemeral cache, and distributed locks)

---

## 3. Quickstart & Local Setup

### Step 1: Clone and Install Dependencies

```bash
git clone <repo-url> looktop
cd looktop
pnpm install
```

### Step 2: Configure Environment Variables

Copy `.env.template` into `.env` at root, as well as in `apps/backend/.env` and `apps/storefront/.env`:

```bash
cp .env.template .env
```

### Step 3: Build Shared Packages

```bash
pnpm --filter @looktop/config build
```

### Step 4: Run Development Services

```bash
# Run both backend and storefront concurrently:
pnpm run dev

# Or run individual services:
pnpm run dev:backend
pnpm run dev:storefront
```

### Step 5: Run Linting, Formatting & Tests

```bash
pnpm run lint
pnpm run format:check
pnpm run test
```

---

## 4. Branch Strategy & Git Workflow

- `main`: Production-ready, verified code. Protected branch.
- `develop`: Integration branch for active phase features.
- `feature/<phase-number>-<name>`: Dedicated feature branches (e.g. `feature/phase-2-medusa-core`).

All commits must follow conventional commits:
`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`.

---

## 5. Security & Secret Protection

- **Never** commit `.env` or sensitive credentials to Git.
- All external payment, SMS, and logistics integrations must use sandbox keys in development and staging.
- Access to production secrets is strictly controlled and restricted to deployment pipelines.
