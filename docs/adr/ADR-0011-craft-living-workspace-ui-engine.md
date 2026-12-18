---
id: ADR-0011
title: CRAFT Living Workspace Five-Surface Experience Architecture and UI Engine Foundation
status: Accepted
date: 2026-12-18
owners:
  - CRAFT Company OS Enterprise Architecture Board
  - CRAFT Design Systems Guild
planRefs:
  - PLAN-2026-010
corpusAnchors:
  - QUR-067-003
  - QUR-002-282
  - QUR-042-038
  - QUR-004-058
  - QUR-049-006
  - INJ-LUK-14-28
  - ZAB-PSA-119-105
ontologyNodes:
  - ONT-ITQAN
  - ONT-KITABAH
  - ONT-SHURA
  - ONT-AMANAH
  - ONT-TABAYYUN
extends:
  - ADR-0003
  - ADR-0004
  - ADR-0010
---

# ADR-0011: CRAFT Living Workspace Five-Surface Experience Architecture and UI Engine Foundation

- **Status**: Accepted
- **Date**: 2026-12-18
- **Plan Reference**: `PLAN-2026-010`
- **Extends**: `ADR-0003`, `ADR-0004`, `ADR-0010`

## Context

Following the completion of Odoo-parity ORM, unified client SDK (`@craft/sdk`), and hardened multi-company session persistence in `ADR-0010`, a source-level Phase UI-00 audit ([CRAFT UI/UX Audit](../ui/CRAFT_UI_UX_AUDIT.md)) identified structural UX, accessibility, and frontend architecture defects in `apps/ops` and `packages/ui`:

1. **Cosmetic Workspace Switching (`activeWorkspaceId`)**: Selecting a workspace in `LeftSidebar.tsx` toggles only local visual highlight state in `App.tsx:74,664-665`. It triggers zero API queries, filters zero records or workflows, and is unseeded for secondary tenants (`novalabs`, `hyperion-ops`), violating truthful stewardship (`ONT-AMANAH`).
2. **Navigation Fragmentation & Viewport Squeeze**: Governance, Audit, Corpus, Admin, and Addon Registry destinations are duplicated across four UI zones (`TopBar`, `LeftSidebar`, `Profile` menu, `ExecutiveOverview`), brand emblems repeat up to four times simultaneously, and a persistent `308px` `RightRail` compresses `MetadataModelView` tables/Kanban boards and creates double right rails beside `ChatterAuditPanel` on `MetadataFormView`.
3. **WCAG 2.2 AA & Regulatory Compliance Gaps**: Custom overlays (`ModalFrame`, `CommandPaletteModal`, `TopBar` dropdowns) lack focus traps and arrow-key navigation; HTML5 Kanban drag-and-drop lacks keyboard operability (failing WCAG 2.2 SC 2.1.1 and 2.5.7 under the European Accessibility Act effective June 28, 2025); raw hex classes bypass `@craft/design-tokens` with sub-AA muted contrast.
4. **Scalability & Zero Frontend Test Coverage**: `MetadataModelView` (1,356 lines) renders records unvirtualized without evaluating `readonlyExpr`/`invisibleExpr`/`requiredExpr`; `apps/ops` and `packages/ui` contain zero automated unit, accessibility, or E2E tests.

At the same time, CRAFT's underlying React 19, Vite 8, Tailwind CSS 4, `@craft/contract`, `@craft/sdk`, Express, MikroORM, and metadata-driven ORM engine are proven assets that must be preserved without framework churn or business-logic leakage into the client.

## Decision

CRAFT adopts the **Five-Surface Living Workspace OS** experience architecture and a modular, permissively licensed **UI Engine Foundation**:

1. **Five-Surface Experience Architecture ([CRAFT Experience Architecture](../ui/CRAFT_EXPERIENCE_ARCHITECTURE.md))**:
   - Consolidate all operational, spatial, analytical, and administrative workflows into five unambiguous surfaces: `01 — COMMAND DECK`, `02 — WORKBENCH`, `03 — CANVAS`, `04 — OBSERVATORY`, and `05 — STUDIO`.
   - Replace the legacy fixed 3-column shell with an **Adaptive Surface Rail** (`64px` compact / `216px` expanded), a **48px Top Context & Command Bar**, a fluid primary stage, and an **On-Demand Contextual Inspector Drawer** (`0px` closed by default; `380px` open for Agent dispatch, Record quick-inspect, or Canvas node inspection), reclaiming `+58%` horizontal width on Workbench views.
   - Standardize the `DISCOVER → SELECT → INSPECT → ACT → VERIFY` loop backed by shareable URL route state (`/deck`, `/workbench/:model/:id?`, `/canvas/:lens`, `/observatory/:section`, `/studio/:section` + `?org=&ws=`).
   - Elevate `workspaceId` into a real declarative `WorkspaceScopeSpec` (scoping Command Deck missions, Agent Fleet, and visible Workbench `webSearchRead` domain facets) strictly nested inside server-enforced multi-company `ir.rule` tenant isolation (`companyId`).

2. **Visual DNA & Character Presence Policy ([CRAFT Visual DNA](../ui/CRAFT_VISUAL_DNA.md))**:
   - Codify CRAFT's **Industrial Editorial × Experimental Computing × Disciplined Character Presence** design language inside `@craft/design-tokens` mapped to Tailwind CSS 4 `@theme` variables, banning raw hex sprawl in new and refactored UI code.
   - Confine anime/cartoon AI companions strictly to designated presence zones (Command Deck lead companion, Agent Inspector header, Empty/Onboarding states, Studio presence configurator; maximum 1 animated character per viewport) and explicitly prohibit decorative mascots or particle VFX inside financial ledgers, dense tables, audit trails, and RBAC matrices.
   - Standardize accessible EU AI Act Article 50 `AI` disclosure badges and Article 14 human-in-the-loop confirmation controls across all autonomous agent surfaces.

3. **Committed UI Engine Technology Stack ([Technology Decision Matrix](../ui/CRAFT_UI_TECHNOLOGY_DECISION.md))**:
   - **L1 Headless Accessibility:** Adopt `react-aria-components` (Apache-2.0, React 19 native, WCAG 2.2 AA dialogs, popovers, command palette, keyboard `useDragAndDrop`).
   - **L2 Motion:** Adopt `motion` (`motion/react` MIT) strictly via `<LazyMotion features={domAnimation} strict>` (~5 KB initial payload) wrapped in `<MotionConfig reducedMotion="user">`.
   - **L3 Virtualization:** Adopt `@tanstack/react-virtual` v3 (MIT, configured with `useFlushSync: false` for React 19) for Workbench tables, Kanban columns, and Observatory audit streams.
   - **L4 Spatial Canvas:** Adopt `@xyflow/react` v12+ (MIT core) + `elkjs` (EPL-2.0) isolated inside a lazy-loaded `@craft/canvas` package (0 KB impact on non-Canvas surfaces). Reject commercial watermark/license-locked `tldraw SDK 4.0`.
   - **L5 Character Runtime:** Default to Tier-1 zero-WASM SVG + `motion/react` state-machine rigs; permit optional lazy `@rive-app/react-canvas` (self-hosted WASM) only in Phase UI-04+ if commercial `.riv` export licensing is provisioned.
   - **Excluded from Core Engine:** Reject `Mekai UI` (split freemium license + game-HUD visual mismatch), `PixelArtUI` / `pixelfx` (legibility/CPU mismatch on ERP surfaces), and defer `PixiJS + @pixi/react` unless Studio telemetry exceeds 5,000 animated nodes.

4. **Package Boundaries & Phased Migration ([Implementation Roadmap](../ui/CRAFT_IMPLEMENTATION_ROADMAP.md))**:
   - Retain `@craft/ui` as the single public UI entry point (`@craft/ui/primitives`, `@craft/ui/shell`, `@craft/ui/metadata`, `@craft/ui/presence`) preserving `BR-001`..`BR-008`.
   - Introduce `packages/canvas` (`@craft/canvas`) in Phase UI-03 governed by new boundary rule `BR-009` (depends only on `@craft/contract`, `@craft/design-tokens`, `@craft/ui`; never imported by `@craft/ui`).
   - Execute incrementally across five phases (`UI-01` through `UI-05`, tracked in `PLAN-2026-010` / `TASK-2026-033`..`TASK-2026-037`) with `vitest` + `@testing-library/react` + `vitest-axe` + Playwright E2E gates integrated into `npm run gate:local` and `ci-gate.yml`.

## Consequences

### Positive
- Eliminates cosmetic workspace state, four-way navigation clutter, double right rails, and brand lockup repetition while preserving 100% of CRAFT's MikroORM backend, addon contracts, and Odoo-parity metadata views.
- Achieves verifiable WCAG 2.2 AA (EAA) and EU AI Act Article 14/50 UI compliance with automated `vitest-axe` and Playwright gates.
- Keeps core initial bundle lean (~5 KB LazyMotion + ~14 KB Virtualizer) while isolating spatial graph weight (`@xyflow/react` + `elkjs`) strictly behind `React.lazy` on `03 — CANVAS`.
- Establishes a distinctive, cohesive visual identity with clear legal and licensing hygiene (100% Apache-2.0 / MIT / EPL-2.0 core stack).

### Trade-Offs & Mitigations
- **Learning Curve on React Aria Collection APIs**: Mitigated by encapsulating `react-aria-components` inside `@craft/ui/primitives` so `apps/ops` engineers consume ergonomic CRAFT primitives rather than raw low-level ARIA hooks.
- **Temporary Dual-Shell Maintenance During Phase UI-01 Soak**: Mitigated via a single `VITE_CRAFT_SHELL_V2` switch removed cleanly at the start of Phase UI-02 once E2E parity passes.
- **Deferred Rich Skeletal Character Export**: Defaulting to Tier-1 SVG+Motion rigs avoids Rive paid-tier export watermarks and 222–648 KB WASM weight while preserving a clean adapter seam for future `.riv` upgrades.

## References

- [CRAFT UI/UX & Frontend Architecture Audit (Phase UI-00)](../ui/CRAFT_UI_UX_AUDIT.md)
- [CRAFT Experience Architecture — Five-Surface Living Workspace OS](../ui/CRAFT_EXPERIENCE_ARCHITECTURE.md)
- [CRAFT Visual DNA Specification](../ui/CRAFT_VISUAL_DNA.md)
- [CRAFT UI Technology Decision Matrix & Six-Source Research](../ui/CRAFT_UI_TECHNOLOGY_DECISION.md)
- [CRAFT UI Engine Package Architecture & Migration Roadmap](../ui/CRAFT_IMPLEMENTATION_ROADMAP.md)
- [ADR-0003: Metadata-Driven UI Engine](./0003-metadata-driven-ui-engine.md)
- [ADR-0004: Design Tokens and Centralized UI](./0004-design-tokens-and-centralized-ui.md)
- [ADR-0010: Unified Client SDK, Pure ORM Relational Engine, and Hardened Sessions](./ADR-0010-unified-client-sdk-pure-orm-and-hardened-sessions.md)
- Plan Ledger: `governance/plans/PLAN-2026-010.json`
- Linked Tasks: `governance/tasks/TASK-2026-032.json` through `governance/tasks/TASK-2026-037.json`
