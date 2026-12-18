---
id: ADR-0002
title: Odoo-Style Addon Kernel and MikroORM v7 Persistence
status: Accepted
date: 2026-12-17
owners: ["Enterprise Architecture Board"]
planRefs: ["PLAN-2026-001", "PLAN-2026-003", "PLAN-2026-006"]
corpusAnchors: ["QUR-002-282", "QUR-067-003", "TAU-EXO-18-21"]
ontologyNodes: ["ONT-KITABAH", "ONT-ITQAN"]
---

# ADR-0002: Odoo-Style Addon Kernel & MikroORM v7 Persistence

- **Status**: Accepted
- **Date**: 2026-12-17

## Context

Enterprise operating systems span many orthogonal domains (Organization, Finance, Workflows, Intelligence, Engineering, Operations). Hardcoding every entity, seed script, and Express route into a monolithic backend creates tight coupling and slows feature delivery.

## Decision

Model the backend after **Odoo's modular addon architecture** backed by **MikroORM v7**:

1. **Everything is an Addon (`packages/addon-*`)**:
   - `addon-base` defines the kernel contract (`CraftAddonDefinition`), topological dependency resolver (`resolveAddonLoadOrder`), and core entities (`Workspace`, `ActivityEvent`, `HealthCheck`, `KpiMetric`).
   - Domain addons (`addon-organization`, `addon-finance`, `addon-workflow`, `addon-intelligence`, `addon-engineering`, `addon-operations`) declare `depends: ['addon-base', ...]`, export MikroORM `EntitySchema` definitions, metadata descriptors, idempotent seeders, and named record actions.
2. **MikroORM v7 `EntitySchema` (Zero-Decorator Pattern)**:
   - Using `new EntitySchema<T>(...)` works cleanly across `tsx`, `esbuild`, `vite`, and TypeScript without `reflect-metadata` runtime quirks.
3. **Driver Portability**:
   - Default local storage uses `@mikro-orm/sqlite` confined strictly inside `.data/` (with `:memory:` in unit tests). Because all addons interact solely with MikroORM's `EntityManager` and `EntitySchema`, swapping to `@mikro-orm/postgresql` requires changing only `apps/api/src/mikro-orm.config.ts`.

## Consequences

- **Positive**: Cyclic or missing addon dependencies fail fast at boot; adding a new business module does not touch existing routes or UI pages; full in-memory integration tests run in milliseconds.
- **Trade-off**: Dynamic generic CRUD endpoints require strict allowlist validation against model metadata (enforced in `@craft/contract`) so clients cannot write arbitrary columns.

## References

- [Addon Authoring Guide](../addon-authoring.md)
- [Odoo-Parity Architecture Lock](ADR-0007-odoo-parity-orm-addon-metadata-audit-engine.md)
- [Dedicated ORM Engine Package](ADR-0008-dedicated-orm-engine-package.md)
