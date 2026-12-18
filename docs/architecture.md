---
id: DOC-ARCHITECTURE
title: CRAFT Company OS Monorepo Architecture
category: architecture
status: Active
owner: Enterprise Architecture Board
updatedAt: 2026-12-18T14:08:00Z
planRefs: ["PLAN-2026-001", "PLAN-2026-006", "PLAN-2026-008", "PLAN-2026-010", "PLAN-2026-011"]
adrRefs: ["ADR-0001", "ADR-0002", "ADR-0007", "ADR-0008", "ADR-0009", "ADR-0011"]
corpusAnchors: ["QUR-067-003", "QUR-002-282", "TAU-EXO-18-21"]
ontologyNodes: ["ONT-ITQAN", "ONT-KITABAH", "ONT-AMANAH"]
---

# CRAFT Company OS — Monorepo Architecture

CRAFT Company OS is structured as a modular TypeScript monorepo where **every business capability is packaged as an Odoo-style addon** powered by `@craft/orm-engine` and MikroORM v7, while every operational module screen is rendered dynamically from declarative model metadata.

## Workspace Topology

```text
craft-company-os-monorepo/
├── apps/
│   ├── api/                        # Express REST & Web RPC API + AddonKernel (@craft/api)
│   └── ops/                        # React + Vite Operations Console (@craft/ops)
├── packages/
│   ├── contract/                   # Shared DTOs, Governance Zod Schemas & Metadata UI DSL (@craft/contract)
│   ├── design-tokens/              # Semantic CSS variables, typography, states, geometry & elevation (@craft/design-tokens)
│   ├── ui/                         # Centralized React component library, WorkspaceShell & Metadata Renderer (@craft/ui)
│   ├── canvas/                     # Lazy-loaded Spatial Orchestration Engine (@xyflow/react + elkjs) (@craft/canvas)
│   ├── divine-corpus/              # 4-Scripture Corpus, 8-Node Ontology & 8x5 Matrix (@craft/divine-corpus)
│   ├── orm-engine/                 # Odoo-parity fields.*, Registry, Recordset, CraftEnv & Domain AST (@craft/orm-engine)
│   ├── addon-base/                 # Kernel system tables (ir.*, res.*), onboarding, auth & observability
│   ├── addon-organization/         # Organization OS: org.unit, org.member (@craft/addon-organization)
│   ├── addon-finance/              # Financial OS: finance.invoice, finance.invoice.line (@craft/addon-finance)
│   ├── addon-workflow/             # Workflow OS: workflow.run (@craft/addon-workflow)
│   ├── addon-intelligence/         # Intelligence OS: intelligence.agent + _inherit extensions (@craft/addon-intelligence)
│   ├── addon-engineering/          # Engineering OS: engineering.job (@craft/addon-engineering)
│   └── addon-operations/           # Resource, Relationship, Communication, Integration (@craft/addon-operations)
├── schemas/                        # JSON Schema 2020-12 specs (plan, task, adr, doc, corpus, policy)
├── tools/                          # Local Gate, CI Gate, Docs Indexer & Schema Auditor
└── server.ts                       # Unified dev/prod entrypoint mounting apps/api + apps/ops
```

## Runtime Layers

1. **Odoo-Parity ORM & System of Record (`@craft/orm-engine` + `MikroORM v7` + `packages/addon-*`)**
   - Each addon declares slim models using `defineModel()` and `extendModel()` (`_inherit`) from `@craft/orm-engine`.
   - `CraftModelRegistry` resolves addon dependencies topologically (`resolveAddonLoadOrder`), merges `_inherit` fields, constraints, computed hooks, and Method Resolution Order (`MRO`) `super()` overrides in two phases, and auto-compiles unified `ModelMetadata` + MikroORM `EntitySchema` definitions.
   - `CraftRecordset` executes every CRUD mutation inside an immutable `CraftEnv` with magic audit columns (`id`, `companyId`, `active`, `createUid`, `createDate`, `writeUid`, `writeDate`), RBAC (`res.groups`, `ir.model.access`, `ir.rule`), field-level before/after audit diffs, and `Command` tuple normalization.

2. **System of Execution (`apps/api`)**
   - `AddonKernel` wraps `@craft/orm-engine`, configures Divine Corpus runtime gating via `beforePersist`, mounts system entities (`ir.sequence`, `ir.audit.log`, `mail.message`, `res.users`, `res.groups`), and exposes REST + Odoo Web RPC endpoints under `/api/v1`:
     - `GET /api/v1/health` & `GET /api/v1/meta/bootstrap`
     - `GET /api/v1/dashboard` & authenticated `GET /api/v1/events/stream` (SSE)
     - `POST /api/v1/orm/:model/web_search_read`, `web_save`, `onchange`, `read_group`, `unlink`
     - `POST /api/v1/models/:model/records/:id/actions/:actionName`
     - `GET /api/v1/governance/overview` & `/api/v1/corpus/*`

3. **System of Interaction (`apps/ops` + `@craft/ui` + `@craft/canvas` + `@craft/design-tokens`)**
   - `apps/ops` boots via composable hooks (`useAuthSession`, `useWorkspaceNavigation`, `useWorkbenchData`) and fetches `/api/v1/meta/bootstrap` to discover every installed addon, `AddonNavItem` (`surfaceId`, `domainGroup`), and compiled `ModelMetadata` schema.
   - Five-Surface `WorkspaceShell` (`01 Command Deck`, `02 Workbench`, `03 Canvas`, `04 Observatory`, `05 Studio`) provides URL-backed organization + workspace scoping, React Aria `CommandPalette` (`Cmd/Ctrl+K`), rail toggle (`[`), Co-Pilot shortcut (`Cmd/Ctrl+J`), and an `xl`-docked resizable `ContextualInspectorDrawer` (`380px`/`520px`) supporting live record hydration, clickable `many2one` relationships, authorized row actions, and AI agent execution.
   - Operational views delegate to `<MetadataModelView />` and `<MetadataFormView />` with virtualized tables, keyboard Kanban drag-and-drop, faceted SearchBar filters, GroupBy buckets, inline `one2many` tables, `many2many` tag chips, and docked Chatter + field audit timelines.
   - First-run admin onboarding (`AuthGateScreen`) secures unconfigured workspaces or opens demo RBAC sessions when `CRAFT_IS_DEMO=true`.

## Dependency Direction Rules (`BR-001`–`BR-007`)

```text
apps/ops  ──▶ @craft/ui ──▶ @craft/design-tokens
   │              │
   └──────────────┴──▶ @craft/contract ◀── @craft/orm-engine ◀── packages/addon-* ◀── apps/api
                             ▲
                             └── @craft/divine-corpus ◀── apps/api / tools
```

- `packages/contract`, `packages/design-tokens`, and `packages/divine-corpus` maintain strict leaf isolation (`BR-003`, `BR-004`, `BR-006`).
- `packages/orm-engine` depends solely on `@craft/contract` and `@mikro-orm/core` (`BR-007`).
- `apps/ops` and `packages/ui` never import backend ORM or addon packages (`BR-001`, `BR-002`).
- `apps/api` never imports React or `@craft/ui` (`BR-005`).

## Related Documents

- [Addon Authoring Guide](addon-authoring.md)
- [Metadata-Driven UI DSL Specification](metadata-ui-dsl.md)
- [ADR-0008: Dedicated ORM Engine Package](adr/ADR-0008-dedicated-orm-engine-package.md)
- [ADR-0009: Machine-Auditable Docs & ADR Schemas](adr/ADR-0009-machine-auditable-docs-and-adr-schemas.md)
