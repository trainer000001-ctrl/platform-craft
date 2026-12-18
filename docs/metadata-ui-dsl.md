---
id: DOC-METADATA-UI-DSL
title: Metadata-Driven UI DSL Specification
category: specification
status: Active
owner: Operations Console Team
updatedAt: 2026-12-18T14:08:00Z
planRefs: ["PLAN-2026-001", "PLAN-2026-006", "PLAN-2026-007", "PLAN-2026-010", "PLAN-2026-011"]
adrRefs: ["ADR-0003", "ADR-0004", "ADR-0007", "ADR-0011"]
corpusAnchors: ["QUR-016-090", "QUR-067-003", "QUR-002-282"]
ontologyNodes: ["ONT-IHSAN", "ONT-ITQAN", "ONT-KITABAH"]
---

# Metadata-Driven UI DSL Specification

The Metadata UI DSL in `@craft/contract` decouples domain data modeling from frontend view implementation. Every addon describes its models declaratively; `@craft/ui` renders complete interactive workspaces from that schema, and `apps/api` validates mutations against the exact same schema.

## Core Schema Types

### `ModelMetadata`

| Property | Type | Purpose |
| :--- | :--- | :--- |
| `model` | `string` | Canonical Odoo-style dotted identifier (e.g. `finance.invoice`, `workflow.pipeline`). |
| `addonName` | `string` | Owning addon package identifier (e.g. `addon-finance`). |
| `navId` | `string` | Navigation slot in `apps/ops` where the model is mounted. |
| `title` / `singularTitle` | `string` | Module screen headline and singular entity label. |
| `layer` | `'record' \| 'execution' \| 'intelligence'` | OS architectural tier displayed in the schema badge. |
| `accent` | `'lime' \| 'cyan' \| 'magenta' \| 'amber'` | Semantic accent from `@craft/design-tokens`. |
| `fields` | `FieldMetadata[]` | Ordered field definitions driving table columns, form inputs, and server allowlists. |
| `view` | `ViewConfig` | Default view mode (`list` / `kanban` / `schema`), `kanbanGroupBy`, `searchFields`, and empty state copy. |
| `actions` | `ActionMetadata[]` | Declarative server-executed row actions (optionally declaring a `promptField` for directives). |

### `FieldMetadata`

Supported field types:

- `text` — single-line text input and cell renderer.
- `textarea` — multi-line textarea input.
- `number` — numeric input and tabular monospace readout.
- `currency` — USD-formatted tabular number cell and numeric input.
- `percentage` — `0–100%` progress bar cell and numeric input.
- `select` — constrained enum with `options: FieldOption[]`.
- `status` — semantic status badge with `options: FieldOption[]` and Kanban column grouping.
- `boolean` — toggle checkbox and boolean indicator.

## Single Source of Truth for Validation

`@craft/contract` exports `validateRecordPayload(fields, rawInput)`:

1. Strips unknown/undeclared field keys and `readOnly` keys (mass-assignment protection).
2. Applies field `defaultValue` when omitted.
3. Enforces `required: true` checks.
4. Validates numeric coercion for `number`, `currency`, and `percentage`.
5. Verifies `select` and `status` values strictly belong to `field.options`.

Both `AddonKernel.createRecord()` (`apps/api`) and `<MetadataFormModal />` (`packages/ui`) consume the exact same `ModelMetadata` contract.

## Addon Navigation Extensibility & Quick Inspect

- Every addon's `navigation: AddonNavItem[]` may declare optional `surfaceId` (`'deck' | 'workbench' | 'canvas' | 'observatory' | 'studio'`) and `domainGroup` (`'people-accounts' | 'finance-assets' | 'delivery-automation'`) so `WorkbenchSurface` dynamically discovers and groups newly installed modules without hardcoded frontend lists.
- `<MetadataModelView />` exposes optional `onInspectRecord?: (id: string) => void` row/card triggers so any table row or Kanban card opens the resizable `ContextualInspectorDrawer` with live hydrated summary fields, clickable `many2one` relationships, smart button counts, Chatter/file counts, and authorized row actions.

## Related Documents

- [System Architecture Specification](architecture.md)
- [Addon Authoring Guide](addon-authoring.md)
- [ADR-0003: Metadata-Driven UI Engine](adr/0003-metadata-driven-ui-engine.md)
