---
id: ADR-0004
title: Centralized Design Tokens and Shared UI Library
status: Accepted
date: 2026-12-17
owners: ["Enterprise Architecture Board"]
planRefs: ["PLAN-2026-001"]
corpusAnchors: ["QUR-016-090", "QUR-067-003"]
ontologyNodes: ["ONT-IHSAN", "ONT-ITQAN"]
---

# ADR-0004: Centralized Design Tokens & Shared UI Library

- **Status**: Accepted
- **Date**: 2026-12-17

## Context

CRAFT Company OS relies on a distinct cyber-industrial visual language: deep obsidian surfaces (`#07090E`, `#0D1119`), high-voltage chartreuse accents (`#D4FF00`), electric cyan (`#00E5FF`), neon magenta (`#FF2A85`), chamfered metallic panels, and monospace numeric readouts. Scattering raw hex codes and repeated card chrome across apps would erode visual fidelity.

## Decision

1. **Centralize tokens in `@craft/design-tokens`**:
   - Export strongly typed token maps (`colors`, `typography`, `surfaces`, `accentPalette`) in TypeScript (`src/index.ts`) and matching CSS custom properties + chamfer/hazard utility classes (`src/tokens.css`).
2. **Centralize reusable primitives in `@craft/ui`**:
   - Consolidate `CraftHexLogo`, `PanelShell`, `Sparkline`, `RadialGauge`, `ModalFrame`, `MetadataModelView`, and `MetadataFormModal` in one React library consumed by `apps/ops`.
   - Keep `@craft/ui` strictly presentation-focused: callbacks receive data and emit intents; API calls stay in `apps/ops`.

## Consequences

- **Positive**: Any future frontend app (e.g., `apps/portal` or `apps/mobile-ops`) inherits identical typography, chamfer surfaces, and metadata renderers without duplicating styling.
- **Trade-off**: Component APIs in `@craft/ui` must remain decoupled from `apps/ops`-specific state or router hooks.

## References

- [System Architecture Specification](../architecture.md)
- [Metadata-Driven UI DSL Specification](../metadata-ui-dsl.md)
