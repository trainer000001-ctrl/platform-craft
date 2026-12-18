---
id: ADR-0007
title: Odoo-Parity Architecture Lock — ORM Engine, Addon Inheritance, Meta-Models and Audit Engine
status: Accepted
date: 2026-12-18
owners: ["CRAFT Company OS Enterprise Architecture Board"]
planRefs: ["PLAN-2026-006", "PLAN-2026-007", "PLAN-2026-008"]
corpusAnchors: ["QUR-002-282", "QUR-004-058", "QUR-067-003", "QUR-059-018", "TAU-EXO-18-21", "INJ-LUK-14-28"]
ontologyNodes: ["ONT-KITABAH", "ONT-AMANAH", "ONT-ITQAN", "ONT-MUHASABAH"]
extends: ["ADR-0002", "ADR-0003"]
---

# ADR-0007: Odoo-Parity Architecture Lock — ORM Engine, Addon Inheritance, `ir.*` Meta-Models, Field-Level Audit Trail & Metadata UI

- **Status**: Accepted (Architectural Lock)
- **Date**: 2026-12-18
- **Deciders**: CRAFT Company OS Enterprise Architecture Board
- **Related Plan**: `PLAN-2026-006`
- **Supersedes / Extends**: Extends `ADR-0002` (Addon Kernel & MikroORM) and `ADR-0003` (Metadata-Driven UI Engine)
- **Divine Corpus Anchors**: `QUR-002-282` (Kitabah), `QUR-004-058` (Amanah & Adl), `QUR-067-003` (Itqan), `QUR-059-018` (Muhasabah), `TAU-EXO-18-21` (Structured Delegation), `INJ-LUK-14-28` (Architectural Planning)
- **Reference Upstream Blueprint**: [`odoo/odoo`](https://github.com/odoo/odoo) (Odoo 18/19 `odoo/orm/`, `odoo/modules/`, `odoo/addons/base/models/`, `odoo/addons/mail/models/`, `odoo/addons/web/`) & [`OCA/server-tools`](https://github.com/OCA/server-tools) (`auditlog`)

---

## 1. Context

CRAFT Company OS v1.0.0 already ships a verified monorepo (`apps/api`, `apps/ops`, `packages/*`), 7 Odoo-inspired addons (`packages/addon-*`) booted via Kahn topological resolution, MikroORM v7 persistence, a basic Metadata UI engine (`List`, `Kanban`, `Schema`, Create Modal), a 4-Kitab Divine Corpus Engine (`@craft/divine-corpus`), live Gemini AI agents, and a decision-level Kitabah audit ledger (`craft_decision_audit`).

However, a deep architectural audit against **`github.com/odoo/odoo`** (documented in [`docs/odoo-architecture-parity-audit.md`](../odoo-architecture-parity-audit.md)) revealed that CRAFT currently achieves **~31% overall architectural parity** with Odoo's core platform engine. Specifically, CRAFT lacks:

1. True ORM model inheritance (`_inherit` / `_inherits`), Recordset execution contexts (`CraftEnv`), computed/related/inverse fields, Polish-notation `Domain` queries, and full `write`/`unlink`/soft-archive operations.
2. Persisted Information Repository (`ir.*`) meta-models (`ir.model`, `ir.model.fields`, `ir.model.data`, `ir.ui.view`, `ir.actions`, `ir.sequence`, `ir.cron`, `ir.module.module`).
3. Relational field types (`many2one`, `one2many`, `many2many`) and rich metadata attributes (`tracking`, `groups`, `compute`, `depends`, `domain`, dynamic modifiers).
4. **Field-level before/after audit diffs** (`mail.tracking.value` / OCA `auditlog.log.line`) and per-record **Chatter** (`mail.thread`, `mail.message`, `mail.activity`).
5. Multi-company row-level security (`ir.rule`) and model/field ACLs (`res.groups`, `ir.model.access`).
6. Odoo's unified Web RPC protocol (`get_views`, `fields_get`, `web_search_read`, `web_save`, `onchange`) and dedicated **Form View** (statusbar, notebook tabs, inline `one2many` tables, right-side chatter).

To prevent architectural drift while scaling from v1.0.0 to v2.0.0, this ADR **locks the target Odoo-Parity architecture in TypeScript + MikroORM v7**, preserving CRAFT's unique advantages (strict TypeScript types, zero-violation import boundaries `BR-001..BR-006`, Divine Corpus 8×5 Matrix runtime gating, and live AI agent fleet).

---

## 2. Architectural Decision (Locked Specification)

CRAFT Company OS locks a **5-Layer Odoo-Parity Kernel Architecture** across `packages/contract`, `packages/addon-base`, `packages/ui`, and `apps/api`:

### Layer A — Odoo-Parity ORM Engine & Model Registry (`odoo/orm/*` Equivalent)

1. **Three Model Archetypes**:
   - `CraftModel` (Odoo `models.Model`): Persisted MikroORM entity table with mandatory magic columns.
   - `CraftTransientModel` (Odoo `models.TransientModel`): Ephemeral wizard/dialog records auto-vacuumed by `ir.cron`.
   - `CraftAbstractModel` (Odoo `models.AbstractModel`): Reusable mixins without their own DB table (e.g., `craft.thread`, `craft.corpus.mixin`, `craft.activity.mixin`).
2. **Mandatory Magic Audit Columns on Every `CraftModel`**:
   - `id`, `companyId` (multi-company scoping), `active` (soft-archive default `true`), `createUid`, `createDate`, `writeUid`, `writeDate` (all ISO-8601 UTC).
3. **True Addon Inheritance in `ModelRegistry`**:
   - **`_inherit` (Extension & Mixin Inheritance)**: Multiple addons MAY extend the same model (e.g., `addon-finance` defines `finance.invoice`, while `addon-intelligence` extends `finance.invoice` with AI risk fields and hooks). The `ModelRegistry` deterministically merges fields, constraints, views, and method override chains (`super()` pipeline) in topological addon load order.
   - **`_inherits` (Delegation Composition)**: Supports delegating fields to a linked parent model via foreign key without duplicating columns.
4. **Execution Environment (`CraftEnv`)**:
   - Every ORM call runs inside an immutable `CraftEnv { em, uid, companyId, allowedCompanyIds, context, su, lang, tz }` with `.sudo()`, `.withContext(...)`, `.withUser(...)`, and `.withCompany(...)`.
5. **Computed, Related & Inverse Fields + Constraints**:
   - Declarative `compute`, `depends` (including dotted relational paths like `lineIds.subtotal`), `store` (`true | false`), `inverse`, and `related` field descriptors.
   - Application-level `constrains` hooks (`ValidationError`) and DB-level `sqlConstraints` (`UNIQUE` / `CHECK`).
6. **Polish-Notation Domain AST Engine (`odoo/orm/domains.py` Equivalent)**:
   - Standardized query tuples `['&', ['status', '=', 'Pending'], ['amount', '>', 1000]]` supporting `=`, `!=`, `>`, `>=`, `<`, `<=`, `in`, `not in`, `ilike`, `child_of`, `&`, `|`, `!`, compiled safely into parameterized MikroORM/SQL queries (zero raw SQL string interpolation).
7. **Complete Standard ORM Verbs**:
   - `search`, `searchCount`, `read`, `readGroup`, `create`, `write`, `unlink`, `copy`, `onchange`, `fieldsGet`, `getViews`, `webSearchRead`, `webSave`, `checkAccess`.

### Layer B — Information Repository Meta-Models (`ir.*` in `addon-base`)

`packages/addon-base` SHALL persist canonical Odoo-equivalent `ir.*` tables in MikroORM:

| Meta-Model | Odoo Equivalent | Responsibility |
| :--- | :--- | :--- |
| `ir.module.module` | `ir.module.module` | Tracks addon state (`uninstalled`, `installed`, `to_upgrade`), version, dependency graph, and lifecycle hooks (`preInit`, `postInit`, `uninstall`, versioned `migrations/`). |
| `ir.model` & `ir.model.fields` | `ir.model`, `ir.model.fields` | Persisted catalog of all registered models & fields, enabling runtime schema introspection and Studio-style custom fields (`x_*`). |
| `ir.model.data` | `ir.model.data` | Stable external IDs (`module.xml_id`) + `noupdate` flag for idempotent seed data and safe module upgrades. |
| `ir.model.access` | `ir.model.access` | Model-level CRUD permissions (`permRead`, `permWrite`, `permCreate`, `permUnlink`) bound to `res.groups`. |
| `ir.rule` | `ir.rule` | Row-level security rules expressed as Domain AST filters enforced automatically by `CraftEnv` (including multi-company isolation). |
| `ir.ui.view` | `ir.ui.view` | Inheritable declarative view definitions (`list`, `form`, `kanban`, `search`, `pivot`, `graph`, `calendar`) with priority & XPath/JSON-Patch inheritance. |
| `ir.actions` | `ir.actions.act_window` / `server` | Declarative window routing, contextual sidebar bindings, and automated server actions. |
| `ir.sequence` | `ir.sequence` | Atomic gap-safe sequence generator (e.g., `INV/2026/0001`, `AUD/2026/00042`). |
| `ir.cron` | `ir.cron` | Persisted scheduled jobs (auto-vacuum transients, recurring ledger checks, governance audits). |
| `ir.attachment` | `ir.attachment` | Centralized record-linked document/artifact store (`resModel`, `resId`, checksum, MIME). |

### Layer C — Dual-Layer Field Audit Trail, Chatter & Divine Kitabah Unification

CRAFT merges Odoo's `mail.thread` + OCA `auditlog` with CRAFT's existing Divine Corpus Kitabah ledger into one tamper-evident accountability engine:

1. **Field-Level `tracking` Metadata**:
   - Every `FieldMetadata` accepts `tracking?: boolean | number` (priority order).
2. **Automatic Before/After Diff Engine (`ir.audit.log` & `ir.audit.log.line`)**:
   - Every ORM `create`, `write`, and `unlink` intercepts tracked fields (and all fields on models governed by `ir.audit.rule`), computing exact `oldValue` → `newValue` diffs per field (`fieldName`, `fieldLabel`, `fieldType`, `oldValue`, `newValue`, `uid`, `companyId`, `timestampUtc`).
   - Sensitive fields (`password`, `token`, `secret`) are automatically redacted before persistence.
3. **Per-Record Chatter (`craft.thread` Mixin — `mail.message` + `mail.tracking.value` + `mail.activity`)**:
   - Any model inheriting `craft.thread` automatically gains an inline right-side Chatter timeline showing field-change diffs, internal notes, followers, scheduled follow-up activities, and linked **Divine Corpus Decision Audit (`craft_decision_audit`)** entries with 4-Kitab verse citations and 8×5 Matrix grades.

### Layer D — Relational Field Types & Full Odoo Metadata UI Engine (`@craft/contract` + `@craft/ui`)

1. **Expanded `FieldType` Contract**:
   - Scalar: `char` (`text`), `text` (`textarea`), `html`, `integer`, `float`, `monetary` (with `currencyField`), `percentage`, `boolean`, `date`, `datetime`, `selection` (`select`/`status`), `binary`, `json`.
   - Relational: `many2one` (`relation`, `domain`, `onDelete`), `one2many` (`relation`, `inverseName`), `many2many` (`relation`, `relationTable`).
   - Declarative Modifiers: `tracking`, `groups`, `compute`, `depends`, `related`, `store`, `readonlyExpr`, `invisibleExpr`, `requiredExpr`, `help`.
2. **Unified Web RPC Endpoints (`/api/v1/orm/*`)**:
   - `POST /api/v1/orm/:model/get_views`
   - `POST /api/v1/orm/:model/fields_get`
   - `POST /api/v1/orm/:model/web_search_read` (domain, order, limit, offset, groupBy)
   - `POST /api/v1/orm/:model/web_save` (create & write with field-level audit diffing)
   - `POST /api/v1/orm/:model/unlink` (with archive fallback & Corpus Gate check)
   - `POST /api/v1/orm/:model/onchange` (server-evaluated reactive field computation)
3. **Full Metadata Views in `@craft/ui`**:
   - **Form View**: Action header, clickable Statusbar ribbon, smart stat buttons, Notebook tabs, inline editable `one2many` sub-tables (e.g., Invoice Lines), and docked right-side **Chatter + Audit Diff Timeline**.
   - **List View**: Server-side pagination, column sorting, inline quick-edit, multi-row bulk actions, and CSV export.
   - **Kanban View**: Drag-and-drop stage transitions backed by `web_save` + Corpus Gate validation.
   - **Search View**: Structured filter facets, Group By (`read_group`), and saved filters.
   - **Analytics Views**: Declarative `pivot` and `graph` views powered by `read_group`.

### Layer E — Security & Multi-Company Enforcement (`res.users`, `res.groups`, `ir.model.access`, `ir.rule`)

- All ORM queries automatically enforce:
  1. `ir.model.access` (model-level CRUD permission per user group).
  2. `ir.rule` (row-level Domain filter, including strict `companyId IN allowedCompanyIds` tenant isolation).
  3. Field-level `groups` stripping on `read` and blocking on `write`.
  4. **CRAFT Runtime Divine Corpus Gate** (`evaluateOperationalAction`) on sensitive financial, workflow, and AI agent mutations — ensuring ethical accountability *on top of* Odoo RBAC.

---

## 3. Non-Negotiable Guardrails (Avoiding Odoo Anti-Patterns)

While matching Odoo's architecture, CRAFT explicitly **avoids** Odoo's historical weaknesses:

1. **Strict TypeScript Contracts Over Dynamic Monkey-Patching**: Addon extensions via `_inherit` MUST register typed field/method descriptors validated at boot; untyped runtime prototype mutation is forbidden.
2. **Strict Monorepo Import Boundaries (`BR-001`–`BR-006`)**: `apps/ops` and `packages/ui` NEVER import MikroORM or addon server code; all view and field schemas travel via `@craft/contract` JSON DTOs.
3. **Zero Raw SQL Domain Injection**: Domain AST operators are strictly allowlisted and compiled via parameterized MikroORM queries.
4. **Database Portability**: Every `ir.*` schema uses MikroORM v7 `EntitySchema` so local SQLite (`.data/craft-os.sqlite`) and production PostgreSQL behave identically.
5. **Corpus-First Autonomy**: Unlike vanilla Odoo, every AI agent call, workflow transition, and high-impact `write`/`unlink` remains gated by `@craft/divine-corpus` (`QUR-*` primary anchor + 8×5 Matrix score ≥ 75).

---

## 4. Phased Implementation Roadmap (`PLAN-2026-006`)

| Phase | Task ID | Target Release | Scope |
| :--- | :--- | :--- | :--- |
| **Phase 1** | `TASK-2026-015` | `v1.1.0` | ORM Engine (`CraftModel`/`AbstractModel`/`TransientModel`), `_inherit`/`_inherits` Registry merging, `CraftEnv`, magic columns, full CRUD (`write`/`unlink`/archive), and Polish-notation Domain AST engine. |
| **Phase 2** | `TASK-2026-016` | `v1.2.0` | Persisted `ir.*` Meta-Models (`ir.model`, `ir.model.fields`, `ir.model.data`, `ir.sequence`, `ir.cron`, `ir.module.module`), Relational Field Types (`many2one`, `one2many`, `many2many`), computed/related fields, and addon lifecycle hooks. |
| **Phase 3** | `TASK-2026-017` | `v1.3.0` | Field-level `tracking=True` diff engine (`ir.audit.log` + `ir.audit.log.line`), `craft.thread` Chatter (`mail.message` + `mail.tracking.value` + `mail.activity`) unified with Kitabah `craft_decision_audit`, plus `res.groups`/`ir.model.access`/`ir.rule` multi-company RBAC. |
| **Phase 4** | `TASK-2026-018` | `v2.0.0` | Unified Web RPC (`get_views`, `fields_get`, `web_search_read`, `web_save`, `onchange`), full dedicated **Form View** (statusbar, tabs, inline `one2many`, right-side Chatter), drag-and-drop Kanban, Search facets/Group-By, and Pivot/Graph views. |

---

## 5. Consequences

- **Positive**: Locks an unambiguous, battle-tested ERP kernel architecture modeled directly on `odoo/odoo` while keeping TypeScript type safety, clean monorepo boundaries, live Gemini AI agents, and 4-Kitab Divine Corpus governance.
- **Positive**: Any new business domain (CRM, Inventory, HR, Accounting, Manufacturing, Procurement) can be dropped in as a pure `packages/addon-*` package with cross-addon `_inherit` extensibility, automatic field-level audit trails, Chatter, RBAC, and zero custom UI boilerplate.
- **Trade-off**: Introducing `_inherit` registry merging, relational fields, and `ir.*` tables increases kernel complexity in `packages/addon-base` and `apps/api`; mitigated by phased delivery (`v1.1.0` → `v2.0.0`), strict unit tests per layer, and mandatory Local + CI Gates.

## References

- [Deep Architectural Audit & Odoo Parity Cross-Check](../odoo-architecture-parity-audit.md)
- [Dedicated ORM Engine Package (`@craft/orm-engine`)](ADR-0008-dedicated-orm-engine-package.md)
- [Plan PLAN-2026-006](../../governance/plans/PLAN-2026-006.json)
