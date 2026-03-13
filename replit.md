# Apex Capital Partners — Month-End Close Orchestration System

## Overview

Full-stack AI agent orchestration platform for managing month-end financial close across 8 portfolio companies. Features 10 specialized AI agents (TypeScript classes with OpenAI integration), real-time WebSocket broadcasting, and a React dashboard.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Frontend**: React + Vite + Tailwind CSS v4
- **Charts**: Recharts
- **AI**: OpenAI GPT-4o-mini (via `openai` npm package)
- **WebSocket**: socket.io
- **Scheduling**: node-cron (daily 9AM + hourly health checks)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── apex-dashboard/     # React + Vite frontend (previewPath: /)
│   └── api-server/         # Express API + 10 AI agents + WebSocket
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/
│   └── src/seed.ts         # Database seed script (8 companies, 3 periods)
└── pnpm-workspace.yaml
```

## Database Schema (8 Tables)

- `companies` — 8 portfolio entities
- `financials` — P&L, balance sheet, cash flow per company/period
- `trial_balances` — individual GL account entries
- `workflows` — per-company close workflow state + progress
- `agent_logs` — audit trail of all agent actions
- `issues` — flagged financial issues (missing accruals, variance flags, etc.)
- `variances` — actual vs. budget analysis with AI commentary
- `intercompany` — intercompany transaction tracking

## 10 AI Agents (`artifacts/api-server/src/agents/`)

1. **Orchestrator Agent** — Master controller, cron scheduler, runs all agents in sequence
2. **Trial Balance Validator** — Validates debit/credit balance, finds miscategorizations
3. **Variance Analysis Agent** — Compares actuals vs. budget, flags material variances
4. **Accrual Verification Agent** — Checks for missing accruals (bonuses, insurance, etc.)
5. **Revenue Recognition Agent** — ASC 606 compliance checks
6. **Expense Categorization Agent** — Ensures expenses are classified correctly
7. **Cash Reconciliation Agent** — Bank vs. book reconciliation
8. **Intercompany Elimination Agent** — Flags unmatched intercompany transactions
9. **Consolidation Agent** — Aggregates portfolio-wide financials
10. **Reporting Agent** — Generates executive summaries

Each agent extends `BaseAgent` which provides: DB logging, WebSocket broadcasting, and OpenAI integration for AI commentary generation.

## 8 Portfolio Companies

| ID | Name | Industry |
|---|---|---|
| techforge_saas | TechForge SaaS | SaaS |
| precisionmfg_inc | PrecisionMfg Inc | Manufacturing |
| retailco | RetailCo | Retail |
| healthservices_plus | HealthServices Plus | Healthcare |
| logisticspro | LogisticsPro | Logistics |
| industrialsupply_co | IndustrialSupply Co | Industrial |
| dataanalytics_corp | DataAnalytics Corp | Technology |
| ecopackaging_ltd | EcoPackaging Ltd | Manufacturing |

## Seeded Data Issues (Intentional)

- **TechForge SaaS**: Missing year-end bonus accrual (~$280k)
- **TechForge SaaS**: Revenue timing issue (18% above budget - Q2 pull-forward risk)
- **PrecisionMfg Inc**: Marketing expenses miscategorized in COGS
- **PrecisionMfg Inc**: COGS variance flagged
- **LogisticsPro**: Cash reconciliation difference
- **RetailCo**: Missing returns reserve

## API Routes

- `GET /api/healthz` — Health check
- `GET /api/companies` — All companies with current period status
- `GET /api/companies/:id` — Company detail with audit trail
- `GET /api/companies/:id/financials` — Financial statements (IS, BS, CF)
- `GET /api/companies/:id/variances` — AI variance analysis
- `GET /api/companies/:id/issues` — Open issues
- `GET /api/companies/:id/trial-balance` — GL entries
- `GET /api/workflows/overview` — Portfolio-wide workflow summary
- `POST /api/workflows/trigger` — Trigger full month-end close
- `GET /api/agents/status` — All agent statuses
- `GET /api/agents/logs` — Agent audit logs
- `GET /api/reports/consolidated` — Consolidated financials + charts
- `GET /api/reports/intercompany` — Intercompany eliminations

## WebSocket

socket.io at `/ws`, broadcasts `agent_update` events as agents run. Frontend connects via `wss://host/ws`.

## Key Commands

```bash
# Run seed script
pnpm --filter @workspace/scripts run seed

# Run API server
pnpm --filter @workspace/api-server run dev

# Run frontend
pnpm --filter @workspace/apex-dashboard run dev

# Push DB schema
pnpm --filter @workspace/db run push

# Regenerate API client
pnpm --filter @workspace/api-spec run codegen
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. Always typecheck from root with `pnpm run typecheck`.
