---
id: ADR-0003
title: Metadata-Driven UI Engine
status: Accepted
date: 2026-12-17
owners: ["Enterprise Architecture Board"]
planRefs: ["PLAN-2026-001", "PLAN-2026-006"]
corpusAnchors: ["QUR-016-090", "QUR-067-003", "INJ-LUK-14-28"]
ontologyNodes: ["ONT-IHSAN", "ONT-ITQAN"]
---

# ADR-0003: Metadata-Driven UI Engine

- **Status**: Accepted
- **Date**: 2026-12-17

## Context

With 7+ addons exposing over a dozen distinct operational entities (Departments, Team Members, Invoices, Workflow Runs, AI Agents, Resources, Customers, Messages, Alerts, Connectors, Engineering Providers), hand-coding separate tables, Kanban boards, forms, and validation logic for every entity would multiply maintenance cost and cause visual drift.

## Decision

Implement a **Metadata-Driven UI Engine** split across two packages:

1. **Contract (`@craft/contract`)**: Defines `ModelMetadata`, `FieldMetadata`, `ActionMetadata`, `ViewMode`, and `validateModelPayload()`.
2. **Renderer (`@craft/ui`)**: Provides `<MetadataModelView />` and `<MetadataFormModal />`, which dynamically render:
   - Searchable, filterable **List** tables with type-aware cells (currency, percent progress bars, status badges, dates).
   - Drag-free status-grouped **Kanban** boards for any model specifying `kanbanGroupBy`.
   - Live **Schema Inspector** exposing the active `ModelMetadata` JSON contract and addon lineage.
   - Declarative **Create / Edit modals** and **Row Action triggers** bound directly to `/api/v1/models/:model/records`.

The **Command Center** remains a bespoke high-density executive view aggregating live MikroORM telemetry, while every OS sub-module uses the metadata engine.

## Consequences

- **Positive**: New addon models gain full CRUD, Kanban, search, validation, and action execution immediately upon registration; UI consistency is guaranteed across all modules.
- **Trade-off**: Highly specialized visual canvases (like the Command Center's 3-tier OS diagram) are still built as dedicated views alongside metadata-driven operational screens.

## References

- [Metadata-Driven UI DSL Specification](../metadata-ui-dsl.md)
- [Odoo-Parity Architecture Lock](ADR-0007-odoo-parity-orm-addon-metadata-audit-engine.md)
