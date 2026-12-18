# Rule 01: Monorepo Boundaries & Import Graph

**Enforcement**: Blocking in `npm run govern:check`, `npm run gate:local`, and `npm run gate:ci`.

## Allowed Dependency DAG

```text
apps/ops ──▶ @craft/ui ──▶ @craft/design-tokens
   │             │
   └─────────────┴──▶ @craft/contract ◀── @craft/orm-engine ◀── packages/addon-* ◀── apps/api
                             ▲
                             └── @craft/divine-corpus ◀── apps/api / tools
```

## Forbidden Crossings (Checked Automatically via `BR-001`..`BR-007`)

1. `apps/ops/**` MUST NOT import `@craft/api`, `@mikro-orm/*`, `express`, `@craft/addon-*`, or `@craft/orm-engine` (`BR-001`).
2. `packages/ui/**` MUST NOT import `@craft/api`, `@mikro-orm/*`, `express`, `@craft/addon-*`, or `@craft/orm-engine` (`BR-002`).
3. `packages/contract/**` MUST NOT import `@craft/ui`, `@craft/api`, `@craft/addon-*`, `@craft/orm-engine`, `react`, or `@mikro-orm/*` (`BR-003`).
4. `packages/design-tokens/**` MUST NOT import any `@craft/*` package, `react`, `express`, or `@mikro-orm/*` (`BR-004`).
5. `apps/api/**` MUST NOT import `react`, `react-dom`, or `@craft/ui` (`BR-005`).
6. `packages/divine-corpus/**` MUST NOT import `react`, `express`, `@craft/ui`, `@craft/api`, `@craft/addon-*`, `@craft/orm-engine`, or `@mikro-orm/*` (`BR-006`).
7. `packages/orm-engine/**` MUST NOT import `react`, `react-dom`, `express`, `@craft/ui`, `@craft/api`, `@craft/addon-*`, or `@craft/design-tokens` (`BR-007`).

## Adding New Shared Capabilities

- Shared types or validators belong in `packages/contract`.
- Shared visual tokens belong in `packages/design-tokens`.
- Shared React UI primitives belong in `packages/ui`.
- Core Odoo-parity ORM primitives, field builders, Recordset, and Registry belong in `packages/orm-engine`.
- Domain persistence and business workflows belong in `packages/addon-<domain>`.
