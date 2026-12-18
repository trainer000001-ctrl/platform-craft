---
name: create-addon
description: Scaffold a new Odoo-style domain addon package under packages/addon-<name> with MikroORM v7 EntitySchema, ModelMetadata, and kernel registration.
---

# Skill: Create Odoo-Style Addon (`packages/addon-<name>`)

## Steps

1. Choose a lowercase hyphenated domain name (e.g., `packages/addon-billing`).
2. Create `packages/addon-<name>/package.json` with `"name": "@craft/addon-<name>"` and `"type": "module"`.
3. Create `packages/addon-<name>/src/index.ts` exporting:
   - Record interface and `new EntitySchema<Record>(...)` (MikroORM v7, no decorators).
   - `ModelMetadata` declaring fields, view modes (`list`, `kanban`, `schema`), and row actions.
   - `AddonModule` object declaring `depends: ['addon-base', ...]`, idempotent `seed(em)`, and `executeAction(ctx)`.
4. Wire `@craft/addon-<name>` path aliases in root `tsconfig.json` and `vite.config.ts`.
5. Register the addon in `DEFAULT_ADDONS` inside `apps/api/src/kernel/AddonKernel.ts`.
6. Create or link a `TASK-YYYY-NNN.json` entry under `governance/tasks/` and run `npm run gate:local`.
