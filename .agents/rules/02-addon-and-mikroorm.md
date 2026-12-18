# Rule 02: Odoo-Style Addons, `@craft/orm-engine` & MikroORM v7

**Enforcement**: Blocking via `AddonKernel` topological resolver, `docs-schema-audit`, and `addonKernel.test.ts`.

## Addon Package Requirements

1. Every business capability lives under `packages/addon-<name>` with its own `package.json` (`@craft/addon-<name>`).
2. Domain addons author models declaratively using `fields.*`, `defineModel()`, and `extendModel()` (`_inherit`) from `@craft/orm-engine` so `CraftModelRegistry` compiles both `ModelMetadata` and MikroORM v7 `EntitySchema` from a single source of truth.
3. Every addon MUST export an `AddonModule` object with:
   - `manifest`: `name`, `displayName`, `version`, `category`, `summary`, `depends`, `autoInstall`, `models`.
   - `modelConfigs` (and/or `entities` + `models` for legacy/system tables) and optional `modelExtensions` for `_inherit` extensions.
   - `seed(em, env)`: strictly idempotent seeder checking `await em.count(Schema) > 0` before inserting, resolving compiled entities via `env?.registry?.get(model)?.entity` when models receive `_inherit` extensions.
   - MRO `methods` on `defineModel()` / `extendModel()` (calling `superCall()` safely) or optional `executeAction(ctx)`.

## MikroORM v7 & Documentation Standards

- Always pass the resolved `EntitySchema` object from `CraftModelRegistry` (or `compileEntitySchema()`) directly to `em.count()`, `em.find()`, `em.findOne()`, and `em.create()`.
- Never construct raw SQL strings with interpolated input.
- Every client mutation MUST pass metadata allowlist validation (`validateRecordPayload()` in `@craft/contract`) and RBAC/row rules (`ir.model.access`, `ir.rule`).
- Local SQLite databases MUST remain confined inside `.data/` via `resolveSafeDbPath()`.
- Any architectural decision (`docs/adr/*.md`) or documentation file (`docs/*.md`) MUST conform to `schemas/adr.schema.json` or `schemas/doc.schema.json` and pass `docs-schema-audit` in `npm run gate:local`.
