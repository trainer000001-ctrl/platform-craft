---
id: ADR-0008
title: Dedicated Odoo-Parity ORM Engine Package (@craft/orm-engine)
status: Accepted
date: 2026-12-18
owners: ["CRAFT Company OS Enterprise Architecture Board"]
planRefs: ["PLAN-2026-008"]
corpusAnchors: ["QUR-067-003", "QUR-004-058", "QUR-002-282", "TAU-EXO-18-21", "INJ-LUK-14-28"]
ontologyNodes: ["ONT-ITQAN", "ONT-AMANAH", "ONT-KITABAH", "ONT-TABAYYUN"]
extends: ["ADR-0002", "ADR-0007"]
---

# ADR-0008: Dedicated Odoo-Parity ORM Engine Package (`@craft/orm-engine`)

- **Status**: Accepted
- **Date**: 2026-12-18
- **Plan Reference**: `PLAN-2026-008`
- **Extends**: `ADR-0002`, `ADR-0007`

## Context

Following `ADR-0007`, CRAFT Company OS implemented Odoo-style ORM primitives (`CraftEnv`, `ModelRegistry`, `domainCompiler`, `CraftRecordset`, `Command`, `SecurityEngine`) directly inside `packages/addon-base` and `apps/api/src/kernel/`. Meanwhile, every domain addon (`addon-finance`, `addon-intelligence`, `addon-operations`, etc.) still had to author duplicate manual MikroORM `EntitySchema` definitions alongside separate `ModelMetadata` dictionaries, creating schema drift risk and bloated addon packages (~180–400 LOC per model).

In upstream `odoo/odoo`, ORM machinery lives cleanly inside `odoo/orm/` (`fields.py`, `models.py`, `registry.py`, `domains.py`, `environments.py`, `commands.py`), allowing business addons to declare slim domain models where DB tables, `_inherit` extension columns, Method Resolution Order (MRO) `super()` overrides, computed hooks, constraints, and `read_group` queries work automatically without manual DDL duplication.

## Decision

1. **Extract `packages/orm-engine` (`@craft/orm-engine`)**:
   - Protected by boundary rule `BR-007` in `governance/policy.json`: depends only on `@craft/contract` and `@mikro-orm/core`, never importing `@craft/api`, `@craft/addon-*`, `@craft/ui`, `express`, or `react`.
2. **Odoo-Style Slim Model DSL (`fields.*`, `defineModel`, `extendModel`)**:
   - Domain addons author slim model declarations using typed `fields.char`, `fields.text`, `fields.integer`, `fields.monetary`, `fields.float`, `fields.percentage`, `fields.boolean`, `fields.date`, `fields.datetime`, `fields.selection`, `fields.status`, `fields.many2one`, `fields.one2many`, and `fields.many2many`.
   - Each field holds DB persistence options, UI view hints, `compute`, `depends`, `tracking`, and `groups` in a single source of truth.
   - `extendModel(targetModel, config)` lets downstream addons inject fields, UI modifiers, `computeHooks`, `onchangeHooks`, `constrains`, and MRO `methods` onto any upstream model without touching upstream packages (for example, `addon-intelligence` extends `finance.invoice` with `corpusRiskLevel` and `aiAuditSummary`).
3. **Two-Phase `CraftModelRegistry` & Auto-Compiled `EntitySchema`**:
   - Phase 1 loads addon configurations in topological order (`resolveAddonLoadOrder`) and merges base models with `_inherit` extensions (`OrderedDict`-style method MRO stack + merged field maps).
   - Phase 2 (`setupModels()`) compiles unified `ModelMetadata` DTOs and MikroORM v7 `EntitySchema` definitions automatically (injecting magic audit columns `id`, `companyId`, `active`, `createUid`, `createDate`, `writeUid`, `writeDate` plus relational storage columns `fooId` / `barJson`).
4. **Pure Recordset & Kernel Delegation (`CraftRecordset` & `CraftEnv`)**:
   - Immutable `CraftEnv` carries `em`, `uid`, `userGroups`, `companyId`, `allowedCompanyIds`, `su`, `context`, and `.sudo()` / `.withCompany()` / `.withContext()`.
   - `CraftRecordset` encapsulates `search`, `searchCount`, `browse`, `create`, `write`, `unlink`, `readGroup`, `onchange`, `webSearchRead`, `webSave`, and MRO `call(method, ...args)` with full `super()` chaining, `Command` tuple normalization (`create`/`update`/`delete`/`unlink`/`link`/`clear`/`set`), ACL/row-rule checks, sensitive-field diff redaction, and `beforePersist` runtime hooks (for `evaluateOperationalAction` Corpus Gate enforcement in `apps/api`).

## Consequences

- **Positive**: Business addons drop boilerplate `EntitySchema` declarations and duplicate column mappings; single source of truth eliminates metadata-vs-SQLite schema drift.
- **Positive**: Downstream `_inherit` extensions automatically materialize columns in SQLite/PostgreSQL without hand-editing base tables.
- **Positive**: `apps/api/src/kernel/AddonKernel.ts`, `OrmEngine.ts`, and `SecurityEngine.ts` shrink into thin orchestration adapters over `@craft/orm-engine`.
- **Trade-off**: Callers querying auto-compiled entities directly must obtain the resolved `EntitySchema` from `registry.get(model).entity` after `setupModels()` so `_inherit` extension columns are present.

## References

- [Odoo-Parity Architecture Lock](ADR-0007-odoo-parity-orm-addon-metadata-audit-engine.md)
- [Addon Authoring Guide](../addon-authoring.md)
- [System Architecture Specification](../architecture.md)
- [Monorepo Import Boundaries](../../.agents/rules/01-monorepo-boundaries.md)
