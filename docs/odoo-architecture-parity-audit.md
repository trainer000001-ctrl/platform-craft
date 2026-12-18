---
id: DOC-ODOO-PARITY-AUDIT
title: CRAFT Company OS Deep Architectural Audit and Odoo Parity Cross-Check
category: audit
status: Active
owner: Enterprise Architecture Board
updatedAt: 2026-12-18T02:40:00Z
planRefs: ["PLAN-2026-006", "PLAN-2026-007", "PLAN-2026-008"]
adrRefs: ["ADR-0007", "ADR-0008"]
corpusAnchors: ["QUR-067-003", "QUR-002-282", "QUR-004-058", "QUR-059-018", "TAU-EXO-18-21", "INJ-LUK-14-28"]
ontologyNodes: ["ONT-ITQAN", "ONT-KITABAH", "ONT-AMANAH", "ONT-MUHASABAH"]
---

# CRAFT Company OS v1.0.0 — Deep Architectural Audit & Odoo (`github.com/odoo/odoo`) Parity Cross-Check

- **Audit Date (UTC)**: `2026-12-18T00:50:00Z`
- **Audited Release**: CRAFT Company OS `v1.0.0`
- **Upstream Benchmark**: [`github.com/odoo/odoo`](https://github.com/odoo/odoo) (Odoo 18/19 core ORM, `base`, `mail`, `web`) & [`github.com/OCA/server-tools`](https://github.com/OCA/server-tools) (`auditlog`)
- **Locked Decision**: [`ADR-0007`](adr/ADR-0007-odoo-parity-orm-addon-metadata-audit-engine.md)
- **Master Roadmap Plan**: `governance/plans/PLAN-2026-006.json` (`TASK-2026-015` → `TASK-2026-018`)

---

## 1. Executive Summary & Overall Parity Score

CRAFT Company OS v1.0.0 has built an exceptionally clean **monorepo + governance + Divine Corpus + live AI agent** foundation. When cross-checked rigorously against the real **`odoo/odoo`** source architecture on GitHub, CRAFT currently sits at **~31% core Odoo engine parity** while **surpassing vanilla Odoo** in four strategic areas (strict TypeScript boundaries, 4-Kitab Divine Corpus runtime gating, native Gemini AI fleet, and autonomous Local/CI governance gates).

| # | Architectural Pillar | Odoo Upstream Reference (`odoo/odoo`) | CRAFT OS v1.0.0 Implementation | Parity | Status |
| :-: | :--- | :--- | :--- | :-: | :--- |
| 1 | **ORM Engine & Recordset Core** | `odoo/orm/models.py`, `registry.py`, `domains.py`, `environments.py` | `AddonKernel.ts` + MikroORM v7 `EntitySchema` (basic `list`/`create`/action) | **25%** | Gap P0 |
| 2 | **Model Inheritance (`_inherit` / `_inherits`)** | `Registry.setup_models()`, MRO `super()` chain, `AbstractModel`, `TransientModel` | Single-addon 1:1 model ownership (`Map<model, binding>`) | **10%** | Gap P0 |
| 3 | **Field Type & Descriptor System** | `odoo/orm/fields.py` (20+ types incl. `Many2one`, `One2many`, `Many2many`, `compute`, `inverse`, `related`) | `FieldType` (8 scalar types only; zero relational or computed descriptors) | **30%** | Gap P0 |
| 4 | **Information Repository (`ir.*`)** | `ir.model`, `ir.model.fields`, `ir.model.data`, `ir.ui.view`, `ir.actions`, `ir.sequence`, `ir.cron`, `ir.attachment` | In-memory `ModelMetadata` bootstrap JSON only; no persisted `ir.*` tables | **15%** | Gap P0 |
| 5 | **Addon Lifecycle & Module Loader** | `__manifest__.py`, `odoo/modules/loading.py`, `ir.module.module`, `migrations/`, `pre/post_init_hook` | `resolveAddonLoadOrder()` (Kahn DAG) + 7 static `packages/addon-*` modules | **40%** | Gap P1 |
| 6 | **Audit Trail & Chatter** | `mail.thread`, `mail.message`, `mail.tracking.value` (`tracking=True`) + OCA `auditlog.log.line` | `craft_decision_audit` (decision-level Kitabah + CSV/JSON export), zero field-level `old→new` diffs, zero per-record Chatter | **45%** | Gap P0 |
| 7 | **Security, ACL & Multi-Company RBAC** | `res.users`, `res.groups`, `res.company`, `ir.model.access`, `ir.rule` (row-level domains) | Tenant selector UI + Zod validation + Runtime Divine Corpus Gate; no RBAC or SQL `companyId` isolation | **15%** | Gap P0 |
| 8 | **Metadata Views & Web RPC** | `get_views`, `fields_get`, `web_search_read`, `web_save`, `onchange`; Form, List, Drag Kanban, Search, Pivot, Graph | `<MetadataModelView />` (List, static Kanban, Schema, Create Modal; no Form View, no Edit/Delete, client-side search) | **35%** | Gap P1 |
| 9 | **Automation & Platform Services** | `ir.cron`, `ir.sequence`, `ir.actions.server`, `base.automation` | Manual codes (`INV-0027`), manual workflow advance buttons | **10%** | Gap P1 |
| 10 | **Governance, AI & Divine Ethics** | *(Not native to vanilla Odoo)* | `@craft/divine-corpus` (4-Kitab + 8×5 Matrix), live `gemini-4-hydrogen` agents, Local/CI Gates, Plan↔Task JSON | **150%** | Superpower |

**Weighted Odoo Core Engine Parity (Pillars 1–9)**: **~25%–31%**  
**Target Locked by `ADR-0007`**: **≥ 90% Odoo Core Engine Parity by `v2.0.0`** while retaining **100% of Pillar 10 superpowers**.

---

## 2. Detailed Pillar-by-Pillar Gap Cross-Check

### 2.1 ORM Engine, Recordset & Execution Environment (`odoo/orm/`)
- **What Odoo (`odoo/odoo`) Has**:
  - `BaseModel` subclasses: `Model` (persisted), `TransientModel` (auto-vacuumed wizard dialogs), `AbstractModel` (reusable mixins).
  - Immutable `Environment` (`env.cr`, `env.uid`, `env.context`, `env.company`, `env.su`) propagated through every business call.
  - Magic columns automatically maintained on every table: `create_uid`, `create_date`, `write_uid`, `write_date`, `active`.
  - Complete CRUD lifecycle: `search`, `search_count`, `read`, `read_group`, `create`, `write`, `unlink`, `copy`.
  - Polish-notation `Domain` engine (`odoo/orm/domains.py`) supporting arbitrary boolean trees (`&`, `|`, `!`) and relational traversals (`partner_id.country_id.code = 'ID'`) compiled safely into SQL.
  - `@api.constrains` (application multi-field invariants) and `models.Constraint` / `_sql_constraints` (DB `UNIQUE`/`CHECK`).
- **What CRAFT v1.0.0 Has (`apps/api/src/kernel/AddonKernel.ts`)**:
  - Clean MikroORM v7 `EntitySchema` persistence (`@mikro-orm/sqlite`), `listRecords`, `createRecord`, `executeModelAction`.
- **What Is Missing**:
  - `PATCH/PUT` (`write`) and `DELETE` (`unlink` / soft-archive `active=false`) are **not implemented** in `AddonKernel` or `router.ts`!
  - No `CraftEnv` request context, no magic audit columns (`createUid`/`writeUid`/`createDate`/`writeDate`/`active`/`companyId`).
  - No `AbstractModel` / `TransientModel` distinction and no Polish-notation Domain query engine or `read_group` aggregation API.

### 2.2 Addon Inheritance & Registry (`odoo/orm/registry.py` & `odoo/modules/`)
- **What Odoo (`odoo/odoo`) Has**:
  - `_inherit = 'account.move'` allows *any* downstream addon to inject fields, constraints, computed logic, and `super()` method overrides into an existing model without touching the original module's source code.
  - `_inherits = {'res.partner': 'partner_id'}` allows delegation inheritance across tables.
  - `ir.module.module` persists installed/uninstalled/upgradable states in DB with `pre_init_hook`, `post_init_hook`, `uninstall_hook`, and versioned `migrations/<ver>/`.
  - `ir.model.data` binds seeded records to stable XML-IDs (`addon.record_key`) with `noupdate=True` so upgrading an addon never duplicates or clobbers user-edited records.
- **What CRAFT v1.0.0 Has (`packages/addon-base/src/addonResolver.ts`)**:
  - Excellent Kahn topological dependency resolver (`resolveAddonLoadOrder`) catching missing dependencies and circular graphs deterministically.
- **What Is Missing**:
  - `AddonKernel` registers models in a flat `Map<string, entry>` where two addons cannot extend the same model (`_inherit`).
  - All 7 addons are statically imported in `AddonKernel.ts`; there is no `ir.module.module` DB lifecycle (`install` / `upgrade` / `uninstall`) and no `ir.model.data` external ID table.

### 2.3 Metadata Field Types & Computed Graph (`odoo/orm/fields.py`)
- **What Odoo (`odoo/odoo`) Has**:
  - **Relational Fields**: `Many2one` (FK + domain + `ondelete`), `One2many` (virtual inverse lines like Invoice → Invoice Lines), `Many2many` (join table tags/groups), `Reference`.
  - **Rich Scalars**: `Boolean`, `Date`, `Datetime`, `Monetary` (paired with `currency_id`), `Html`, `Binary`, `Image`, `Json`, `Properties`.
  - **Reactive Computation**: `compute=`, `@api.depends('line_ids.price_subtotal')`, `store=True`, `inverse=`, `related=`.
  - **Metadata Attributes**: `tracking=True | int`, `groups=`, `company_dependent=True`, `help=`, `copy=`.
- **What CRAFT v1.0.0 Has (`packages/contract/src/types.ts`)**:
  - 8 scalar field types (`text`, `textarea`, `number`, `currency`, `percentage`, `select`, `status`, `datetime`) validated by `validateRecordPayload()`.
- **What Is Missing**:
  - **Zero relational field types** (`many2one`, `one2many`, `many2many`) — meaning Financial OS invoices cannot yet hold structured `finance.invoice.line` line items or link relationally to `relationship.customer`!
  - Zero `compute`/`depends`/`store`/`inverse`/`related` descriptors; KPI calculations are currently hardcoded in `AddonKernel.getDashboardSnapshot()`.
  - Zero `tracking`, `groups`, `boolean`, `date`, `monetary`, `binary`, or `json` field metadata.

### 2.4 Audit Trail & Chatter (`mail.thread`, `mail.tracking.value` + OCA `auditlog`)
- **What Odoo + OCA Have**:
  - **Chatter (`mail.thread`)**: Mixin giving every record a live right-side timeline (`mail.message`), follower list (`mail.followers`), and scheduled reminders (`mail.activity`).
  - **Field-Level Tracking (`mail.tracking.value`)**: Any field declared with `tracking=True` automatically logs exact `old_value` → `new_value` per field on every `write()`.
  - **Compliance Audit Trail (OCA `auditlog`)**: Declarative `auditlog.rule` hooks `create`/`write`/`unlink` across entire models, recording atomic before/after field diffs (`auditlog.log` + `auditlog.log.line`), user ID, and timestamp — independent of chatter visibility.
- **What CRAFT v1.0.0 Has (`DecisionAuditSchema` + `AuditTrailView.tsx`)**:
  - Strong **decision-level Kitabah audit ledger** (`craft_decision_audit`) with 4-Kitab verse citations, 8×5 Matrix score/grade, and CSV/JSON export.
- **What Is Missing**:
  - **Field-level before/after diff tracking** (`old_value` → `new_value` per mutated field on `create`, `write`, `unlink`).
  - `tracking` attribute on `FieldMetadata`.
  - Per-record **Chatter** panel (`mail.message` + `mail.tracking.value` + `mail.activity`) unified with Kitabah decision records inside every record's Form View.

### 2.5 Security, RBAC & Multi-Company Isolation (`ir.model.access`, `ir.rule`)
- **What Odoo (`odoo/odoo`) Has**:
  - 3-layer security enforced inside ORM `check_access()`:
    1. `res.users` + `res.groups` (hierarchical roles).
    2. `ir.model.access` (CRUD matrix per model per group).
    3. `ir.rule` (row-level Domain filters automatically injected into every SQL `WHERE`, enforcing strict multi-company `company_id in company_ids`).
- **What CRAFT v1.0.0 Has**:
  - Organization switcher UI (`OrganizationSchema`), Zod validation, rate limiting, and Runtime Divine Corpus Gate.
- **What Is Missing**:
  - Switching organization in the TopBar does **not** filter SQLite records by `companyId` yet!
  - No `res.users`, `res.groups`, `ir.model.access`, `ir.rule`, or field-level `groups` checks.

### 2.6 Metadata UI Engine & Web RPC (`odoo/addons/web/`)
- **What Odoo (`odoo/odoo`) Has**:
  - Unified RPC contract: `get_views`, `fields_get`, `web_search_read` (server-side filter/sort/pagination/groupBy), `web_save`, `onchange`.
  - Full **Form View** (header buttons, clickable statusbar, smart buttons, notebook tabs, inline `One2many` editable table, right-side Chatter), **Drag-and-Drop Kanban**, **Search View** (facets, saved filters, Group By), **Pivot**, **Graph**, **Calendar**.
- **What CRAFT v1.0.0 Has (`packages/ui/src/metadata/`)**:
  - `<MetadataModelView />` with List, static Kanban, Schema Inspector, and `<MetadataFormModal />` (Create only), client-side filtering.
- **What Is Missing**:
  - Dedicated **Form View** (inspect, edit, delete/archive, inline `one2many` lines, right-side Chatter + field audit diffs).
  - Server-side `web_search_read` pagination/sorting/grouping, `onchange` reactive forms, drag-and-drop Kanban stage transitions, and Pivot/Graph views.

---

## 3. Deep Architectural Insights (Why This Direction Is a Category Winner)

1. **Don't Clone Odoo's Technical Debt — Clone Its Meta-Architecture in Strict TypeScript**:
   Odoo's power comes from *four* brilliant ideas: (a) composable `_inherit` addons, (b) DB-backed `ir.*` self-describing metadata, (c) automatic field-level `tracking` + Chatter, and (d) declarative multi-view rendering from one schema. By implementing these four pillars in **strict TypeScript + MikroORM v7 + React**, CRAFT avoids Odoo's fragile Python dynamic monkey-patching and XML XPath debugging pain while gaining compile-time safety and zero-violation monorepo boundaries (`BR-001..BR-006`).
2. **Unifying Odoo `mail.tracking.value` + OCA `auditlog` + CRAFT Kitabah Creates an Unmatched Compliance Moat**:
   Vanilla Odoo splits operational chatter (`mail.tracking.value`) from compliance audit trails (requiring third-party OCA `auditlog`), and has zero ethical/AI governance gating. By binding field-level `old→new` diffs directly to `craft_decision_audit` (with 4-Kitab verse citations and 8×5 Matrix grades), every single field mutation *and* AI agent action becomes cryptographically traceable and exportable for ISO/SOX/Sharia/Enterprise audits.
3. **Why `Many2one` + `One2many` + `ir.sequence` Is the Single Highest-Leverage ERP Unlock**:
   The moment `FieldMetadata` supports `many2one` and `one2many` plus `compute/depends`, CRAFT transforms from flat CRUD tables into a **real relational ERP**: `finance.invoice` links relationally to `relationship.customer` (`many2one`), embeds `finance.invoice.line` (`one2many`), auto-computes `amountTotal = sum(lineIds.subtotal)`, generates atomic codes via `ir.sequence` (`INV/2026/0028`), and feeds live Financial OS KPIs with zero hardcoded glue!

---

## 4. Locked Execution Blueprint (`PLAN-2026-006`)

All gaps identified above are locked in [`ADR-0007`](adr/ADR-0007-odoo-parity-orm-addon-metadata-audit-engine.md) and decomposed into 4 governed, corpus-verified tasks under `governance/plans/PLAN-2026-006.json`:

1. **`TASK-2026-015` (Phase 1 — `v1.1.0`)**: ORM Engine (`CraftModel`/`AbstractModel`/`TransientModel`), `_inherit`/`_inherits` Registry merging, `CraftEnv`, magic columns, full CRUD (`write`/`unlink`/archive), and Polish-notation Domain AST engine.
2. **`TASK-2026-016` (Phase 2 — `v1.2.0`)**: Persisted `ir.*` Meta-Models (`ir.model`, `ir.model.fields`, `ir.model.data`, `ir.sequence`, `ir.cron`, `ir.module.module`), Relational Field Types (`many2one`, `one2many`, `many2many`), computed/related fields, and addon lifecycle hooks.
3. **`TASK-2026-017` (Phase 3 — `v1.3.0`)**: Field-level `tracking=True` diff engine (`ir.audit.log` + `ir.audit.log.line`), `craft.thread` Chatter (`mail.message`, `mail.tracking.value`, `mail.activity`) unified with Kitabah `craft_decision_audit`, plus `res.groups`/`ir.model.access`/`ir.rule` multi-company RBAC.
4. **`TASK-2026-018` (Phase 4 — `v2.0.0`)**: Unified Web RPC (`get_views`, `fields_get`, `web_search_read`, `web_save`, `onchange`), full dedicated Form View (statusbar, notebook tabs, inline `one2many` lines, right-side Chatter), drag-and-drop Kanban, Search facets/Group-By, and Pivot/Graph views.
