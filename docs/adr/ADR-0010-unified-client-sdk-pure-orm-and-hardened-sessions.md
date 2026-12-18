---
id: ADR-0010
title: Unified Client SDK, Pure ORM Relational Engine, and Hardened Sessions
status: Accepted
date: 2026-12-18
owners: ["CRAFT Company OS Enterprise Architecture Board"]
planRefs: ["PLAN-2026-009"]
corpusAnchors: ["QUR-002-282", "QUR-004-058", "QUR-016-090", "QUR-067-003", "TAU-EXO-18-21", "INJ-LUK-14-28"]
ontologyNodes: ["ONT-ITQAN", "ONT-KITABAH", "ONT-AMANAH", "ONT-MIZAN", "ONT-TABAYYUN"]
extends: ["ADR-0008", "ADR-0009"]
---

# ADR-0010: Unified Client SDK, Pure ORM Relational Engine, and Hardened Sessions

- **Status**: Accepted
- **Date**: 2026-12-18
- **Plan Reference**: `PLAN-2026-009`
- **Extends**: `ADR-0008`, `ADR-0009`

## Context

Following the extraction of `@craft/orm-engine` and the migration of the seven domain addons in `ADR-0008`, an exhaustive architectural audit uncovered critical gaps:
1. **Frontend Gate Inconsistency**: Frontend calls in `apps/ops` and `packages/ui` made scattered raw `fetch('/api/v1')` requests, which caused session loss on page refreshes and lacked typed contracts.
2. **Strict Non-Negotiable Pure ORM Policy**: The platform constitution mandates zero raw SQL queries and zero manual SQL migrations. Query criteria, sorting, filtering, and attachments must execute purely through `@craft/orm-engine` and MikroORM.
3. **Session Persistence**: Authentication state failed to persist across browser reloads when cookies were not configured with partitioned HttpOnly properties and CSRF validation headers.
4. **Odoo-Parity UX Gaps**: Table views lacked interactive clickable column sorting pushed to the backend, SearchBar lacked custom filter builders, and Form views lacked live relational Smart Buttons with aggregate badge counts.

## Decision

1. **Dedicated `@craft/sdk` Unified Client Package**:
   - Implemented `packages/sdk` exposing `CraftClientSdk` and singleton `craftSdk`.
   - Governed by boundary rule `BR-008` in `governance/policy.json` (pure client library depending only on `@craft/contract`, with zero Express, MikroORM, UI, or Addon dependencies).
   - Serves as the sole network gate for `apps/ops` and `packages/ui`.
2. **100% Pure ORM Query Pushdown & Relational Attachment Drive**:
   - Enhanced `domainCompiler` to map `DomainLeaf` tuples directly into MikroORM `FilterQuery` criteria without raw SQL strings.
   - Built relational file storage via `IrAttachmentSchema` (`ir.attachment`) indexed by `resModel` and `resId` with sha256 checksums and 5MB payload limit.
   - Wired background `ir.cron` scheduler to execute actual registered model methods via `env.model(cron.model).browse(ids).call(cron.methodName)`.
3. **Hardened Multi-Tenant Security & Session Persistence**:
   - Implemented Partitioned, HttpOnly, SameSite cookie authentication (`craft_session`) alongside Bearer token support.
   - Enforced Origin and `X-Craft-Client` header CSRF defense on state-changing endpoints.
   - Scoped decision audits, notifications, and workspaces strictly to the authenticated `companyId`.
4. **Odoo-Parity UX Upgrades**:
   - Added interactive clickable table column headers that toggle `asc`/`desc` sorting pushed to the ORM backend.
   - Added interactive Custom Filter Builder popover in `SearchBar` with Field, Operator, and Value inputs appending removable facet chips.
   - Implemented header Smart Buttons with live aggregate counts and dedicated Attachments drawer with file upload, preview, download, and deletion.
5. **Standalone Production Server Bundler**:
   - Implemented `tools/build-server.ts` using `esbuild` to compile `server.ts` into a self-contained `dist/server.mjs` alongside `vite build`.

## Consequences

- **Positive**: Complete frontend-backend decoupling through a single typed `@craft/sdk` gate with zero raw fetch leaks.
- **Positive**: Session state persists seamlessly across browser reloads without localStorage credential vulnerability.
- **Positive**: 100% pure ORM execution guarantees zero raw SQL injections and zero manual migration drift.
- **Positive**: Rich Odoo-parity interactions (smart buttons, custom filters, sortable tables) improve daily workflow efficiency.
- **Trade-off**: Adding new API endpoints now requires registering them within `@craft/sdk` to maintain strict boundary compliance.

## References

- [Dedicated @craft/orm-engine Package](ADR-0008-dedicated-orm-engine-package.md)
- [Machine-Auditable Documentation & ADR Schema Enforcement](ADR-0009-machine-auditable-docs-and-adr-schemas.md)
- [Repository Topology & Non-Negotiable Boundaries](../../.agents/rules/01-monorepo-boundaries.md)
- [Enterprise Governance Policy](../../governance/policy.json)
