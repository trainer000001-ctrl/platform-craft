---
id: DOC-UI-ROADMAP
title: CRAFT UI Engine Package Architecture & Incremental Migration Roadmap
category: architecture
status: Active
updatedAt: 2026-12-18T14:08:00Z
owners:
  - craft-architecture
  - craft-design-systems
adrRefs:
  - ADR-0001
  - ADR-0003
  - ADR-0004
  - ADR-0010
  - ADR-0011
planRefs:
  - PLAN-2026-010
  - PLAN-2026-011
corpusAnchors:
  - QUR-067-003
  - QUR-002-282
  - QUR-004-058
  - INJ-LUK-14-28
---

# CRAFT UI Engine Package Architecture & Incremental Migration Roadmap

**Implementation Mandate:** Deliver the Five-Surface Living Workspace OS incrementally across five shippable phases (`UI-01` through `UI-05`) without rewriting the backend API, MikroORM addon contracts, or `MetadataModelView` business semantics, and without introducing a second design system or breaking existing CI/Local gates.

---

## 1. Proposed UI Engine Package Architecture

### Core Decision: Keep `@craft/ui` as the Unified Public Entry Point
Rather than fragmenting the monorepo into five tiny UI packages prematurely, **`@craft/ui` remains the canonical public UI package consumed by `apps/ops`**, organized into strict internal sub-modules (`primitives`, `shell`, `metadata`, `presence`) with explicit subpath exports. Only **one** new lazy-loaded workspace package — **`@craft/canvas`** — is introduced in Phase UI-03 to isolate `@xyflow/react` and `elkjs` cleanly from the core shell bundle.

### Package Responsibilities, Public APIs & Boundary Matrix

| Package | Responsibility & Public Exports | Allowed Internal Deps | Approved External Runtime Deps | Strictly Forbidden Deps |
| :--- | :--- | :--- | :--- | :--- |
| **`@craft/design-tokens`** *(Existing — Evolved)* | Single source of truth for Visual DNA: semantic CSS variables (`tokens.css` mapped into Tailwind CSS 4 `@theme`), surface/elevation/contrast/density/motion scales, `[data-density="compact"]` & `[data-theme="high-contrast"]` sheets, TS token constants. | **None** (Zero internal deps — `BR-005`) | None | `apps/*`, `packages/*`, React |
| **`@craft/contract`** *(Existing — Extended)* | Pure TypeScript DTOs & UI architecture contracts: adds `SurfaceId` (`'deck' \| 'workbench' \| 'canvas' \| 'observatory' \| 'studio'`), `WorkspaceScopeSpec`, `InspectorTarget`, optional `surfaceId` / `domainGroup` on `AddonNavigationItem`, and `CanvasGraphDto`. | **None** (Zero internal deps — `BR-003`) | `zod` (already present) | `apps/*`, `packages/ui`, `packages/canvas`, React, `@mikro-orm/*` |
| **`@craft/ui`** *(Existing — Modularized)* | Unified UI Engine & Design System exporting 4 sub-layers:<br>• `@craft/ui/primitives`: React Aria-backed `Dialog`, `Drawer`, `Popover`, `Menu`, `Tabs`, `CommandPalette`, `Button`, `Badge`, `SurfacePanel`, `EmptyState`, `Skeleton`, `AiDisclosureBadge`<br>• `@craft/ui/shell`: `WorkspaceShell`, `TopContextBar`, `SurfaceRail`, `ContextualInspectorDrawer`, `MotionProvider`<br>• `@craft/ui/metadata`: Refactored & virtualized `MetadataModelView`, `MetadataFormView`, `MetadataPivotGraphView`, `ChatterAuditPanel` (100% backward-compatible prop contracts)<br>• `@craft/ui/presence`: `AgentCompanionAvatar` (Tier-1 SVG+Motion rig + optional lazy Rive adapter interface) | `@craft/contract`, `@craft/design-tokens` (`BR-006`) | `react`, `react-dom`, `lucide-react`, `react-aria-components`, `motion`, `@tanstack/react-virtual` | `apps/*`, `packages/addon-*`, `@craft/sdk`, `@craft/canvas`, `@mikro-orm/*` |
| **`@craft/canvas`** *(New in Phase UI-03 — Lazy Loaded)* | Spatial Orchestration Engine for `03 — CANVAS`: `CraftCanvasViewport`, `CanvasLensBar`, `SemanticZoomNode`, `ElkAutoLayoutController`, plus 4 data adapters (`WorkflowDagAdapter`, `AgentTopologyAdapter`, `DivineOntologyGraphAdapter`, `OrgHierarchyAdapter`). | `@craft/contract`, `@craft/design-tokens`, `@craft/ui` | `react`, `react-dom`, `lucide-react`, `@xyflow/react`, `elkjs` | `apps/*`, `packages/addon-*`, `@mikro-orm/*` |
| **`apps/ops`** *(Existing — Refactored)* | Thin composition shell: URL router state (`useWorkspaceRoute`), `@craft/sdk` data hooks & SSE sync, workspace scope resolver, and composition of the 5 surfaces (`CommandDeckSurface`, `WorkbenchSurface`, `CanvasSurface [React.lazy]`, `ObservatorySurface`, `StudioSurface`). | `@craft/contract`, `@craft/design-tokens`, `@craft/ui`, `@craft/canvas` (lazy), `@craft/sdk` | `react`, `react-dom`, `lucide-react` | `@craft/api`, `packages/addon-*`, `@craft/orm-engine`, `@mikro-orm/*` (`BR-002`) |

### Governance Policy Extension (Scheduled for Phase UI-03)
When `@craft/canvas` is created in Phase UI-03, add boundary rule `BR-009` to `governance/policy.json`:
- `packages/canvas/src` MUST ONLY import `@craft/contract`, `@craft/design-tokens`, `@craft/ui`, and approved external packages — NEVER `apps/*`, `packages/addon-*`, `@craft/sdk`, or `@mikro-orm/*`.
- `packages/ui/src` MUST NEVER import `@craft/canvas` (preventing circular dependencies and guaranteeing 0 KB graph overhead on Workbench and Command Deck).

---

## 2. Testing & Quality Gate Architecture (Closing the Zero-Test Gap)

| Test Tier | Tooling | Scope & Target Files | Gate Enforcement |
| :--- | :--- | :--- | :--- |
| **Pure UI Logic Unit Tests** | `node:test` / `vitest` | Route URL parser, Workspace Scope filter compiler (`WorkspaceScopeSpec` → ORM domain), `MetadataFormView` expression evaluator (`readonlyExpr`/`invisibleExpr`/`requiredExpr`), Command Palette ranking | `npm run test` & `npm run gate:local` |
| **Accessible Component & A11y Tests** | `vitest` + `@testing-library/react` + `vitest-axe` | Zero `axe` WCAG 2.2 AA violations on `WorkspaceShell`, `CommandPalette`, `ContextualInspectorDrawer`, `MetadataModelView`, `MetadataFormView`, `AiDisclosureBadge` | `npm run test:ui` & `ci-gate.yml` |
| **Token & Static Hygiene Check** | Custom rule in `tools/govern-check.ts` | Prevents new hardcoded raw hex background/text classes (`bg-[#...]`) in `packages/ui/src` and new surface modules | `npm run govern:check` |
| **End-to-End Critical Flows** | Playwright (`playwright-cli` / `@playwright/test`) | Login → Switch Company → Switch Workspace (verifying filtered API/DOM) → Command Deck → Open Workbench Invoice → Edit `One2many` line → Inspect Agent → Verify Audit Trail diff → Keyboard-only `⌘K` & Kanban move | Pre-merge / Release gate |

---

## 3. Incremental Migration Roadmap (5 Shippable Phases)

Every phase is independently shippable, preserves all existing REST/ORM/SDK contracts, and passes `npm run gate:local`.

### Phase UI-01 — Token Foundation, Accessible Primitives, Five-Surface Shell & Real Workspace Switching *(FIRST VERTICAL SLICE)*
- **Linked Task:** `TASK-2026-033`
- **Scope:**
  1. Upgrade `@craft/design-tokens/src/tokens.css` with Tailwind CSS 4 `@theme` semantic tokens, upgraded AA contrast (`--craft-text-muted: #7C889E`), `[data-density="compact"]`, and `[data-theme="high-contrast"]`.
  2. Install core Phase UI-01 dependencies (`react-aria-components`, `motion`) and build `@craft/ui/primitives` (`Dialog`, `Drawer`, `Popover`, `Menu`, `Tabs`, `CommandPalette`, `AiDisclosureBadge`, `EmptyState`, `Skeleton`) and `@craft/ui/shell` (`WorkspaceShell`, `TopContextBar`, `SurfaceRail`, `ContextualInspectorDrawer`, `MotionProvider`).
  3. Extend `@craft/contract` with `SurfaceId`, `WorkspaceScopeSpec`, and optional `surfaceId`/`domainGroup` on `AddonNavigationItem`.
  4. Implement **URL-backed routing** (`/deck`, `/workbench/:model/:id?`, `/canvas/:lens`, `/observatory/:section`, `/studio/:section` + `?org=&ws=`) in `apps/ops/src/lib/workspaceRoute.ts`.
  5. **Fix `activeWorkspaceId` end-to-end:** Seed default workspaces for all 3 companies (`rocksoul-dx`, `novalabs`, `hyperion-ops`), map each workspace to a real `WorkspaceScopeSpec`, and wire workspace filtering into Command Deck metrics, Workbench `webSearchRead` domain facets, and Agent Fleet filtering.
  6. Replace `TopBar` + `LeftSidebar` + permanent `RightRail` + dual `CommandCenterStage`/`ExecutiveOverview` with the new **Five-Surface Shell** + unified **01 — COMMAND DECK** + **On-Demand Agent/Record Inspector Drawer**. Mount existing `MetadataModelView`, `AuditTrailView`, `GovernanceView`, `CorpusView`, and `AdminConsoleView` cleanly inside Surfaces `02`, `04`, and `05` (with `03 — CANVAS` showing a clean architectural lens preview wired to live Ontology/Workflow counts until Phase UI-03).
  7. Add `vitest` + `@testing-library/react` + `vitest-axe` test suite covering shell navigation, workspace scoping, keyboard `⌘K`, and WCAG 2.2 AA compliance.
- **Explicit Rollback Path:** Feature flag `VITE_CRAFT_SHELL_V2` (default `true` once verified; setting `false` mounts legacy `LegacyOpsShell` during soak testing until Phase UI-02 completes, after which legacy shell files are safely deleted).

### Phase UI-02 — Workbench Metadata Engine Modernization (Virtualization, Keyboard Kanban & Form Expressions)
- **Linked Task:** `TASK-2026-034`
- **Scope:**
  1. Install `@tanstack/react-virtual` v3 (`useFlushSync: false`) in `@craft/ui`.
  2. Decompose monolithic `MetadataModelView.tsx` (1,356 lines) into cohesive internal modules (`MetadataToolbar`, `MetadataVirtualTable`, `MetadataKanbanBoard`, `MetadataSchemaView`, `MetadataFilterBar`) while keeping the public `<MetadataModelView />` export signature 100% compatible.
  3. Push custom filter builder predicates into server-side `webSearchRead` domains instead of client-only post-filtering.
  4. Replace mouse-only HTML5 Kanban drag-and-drop with React Aria `useDragAndDrop` + keyboard Move menu (WCAG 2.2 SC 2.5.7 compliant).
  5. Wire `readonlyExpr`, `invisibleExpr`, and `requiredExpr` in `MetadataFormView.tsx`; replace hardcoded `'2026-12-28'` in `ChatterAuditPanel.tsx:34` with dynamic `+3 days` helper; remove hardcoded `quantity * unitPrice` subtotal assumption in favor of generic server `onchange`.
  6. Unify `MetadataFormView` right column with the collapsible Record Inspector pattern (Chatter / Attachments / Relations) and add `comfortable` / `compact` density toggle.

### Phase UI-03 — Spatial Canvas Surface (`@craft/canvas` with `@xyflow/react` + `elkjs`)
- **Linked Task:** `TASK-2026-035`
- **Scope:**
  1. Create workspace package `packages/canvas` (`@craft/canvas`), add `BR-009` to `governance/policy.json`, install `@xyflow/react` and `elkjs`.
  2. Implement `React.lazy` code-split loading of `03 — CANVAS` so initial bundle size of `Command Deck` and `Workbench` increases by `0 KB`.
  3. Build the 4 live lenses with `elkjs` deterministic layout and semantic zoom: **Workflow DAG Lens**, **Agent Topology Lens**, **8-Node Divine Ontology Lens** (retiring the flat cards in `OntologyGraphTab.tsx`), and **Organization Hierarchy Lens**.
  4. Connect node selection directly to `ContextualInspectorDrawer` so users can inspect/advance workflow steps or dispatch agents directly from the Canvas.

### Phase UI-04 — Observatory Unification, Bilingual Corpus Parity & Tier-1/Tier-2 Character Presence
- **Linked Task:** `TASK-2026-036`
- **Scope:**
  1. Unify `observability.health`, `AuditTrailView`, `GovernanceView`, and `CorpusView` under `04 — OBSERVATORY` with shared time-range/tenant/search toolbar and virtualized audit diff tables.
  2. Add explicit `EN / ID` locale switcher to `CorpusExplorerTab`, `DomainMatrixTab`, and `WorkEvaluatorTab` (resolving mixed Indonesian/English UI copy cleanly using existing `summaryEn` / `summaryId` DTO fields).
  3. Build `@craft/ui/presence` Tier-1 SVG+Motion `AgentCompanionAvatar` rigs (with `idle`, `thinking`, `working`, `verified`, `alert` states and strict 1-per-viewport rule) and optional lazy `@rive-app/react-canvas` adapter interface behind self-hosted WASM config.
  4. Compress/replace the 3.1 MB static JPEGs in `src/assets/images/` with optimized WebP/SVG assets (`< 250 KB` total).

### Phase UI-05 — Studio Consolidation, Schema/Addon Inspector & E2E Visual/A11y CI Gate
- **Linked Task:** `TASK-2026-037`
- **Scope:**
  1. Decompose 1,155-line `AdminConsoleView.tsx` into modular `05 — STUDIO` sections (`Addons & Schema`, `Security & RBAC`, `Automation & Sequences`, `Workspaces & Presence`), fixing the hardcoded 2-company bug (`AdminConsoleView.tsx:587`) to read dynamically from `bootstrap.organizations`.
  2. Retire `AddonRegistryModal`, `InfoModal` (stale `v1.0.0`), and permanent RockSoul DX cassette widget; promote workspace scope creation/editing to `Studio → Workspaces`.
  3. Wire full Playwright E2E + `vitest-axe` accessibility suite + raw-hex token drift lint rule into `npm run gate:local` and `.github/workflows/ci-gate.yml`.

---

## 4. Detailed Specification of Vertical Slice #1 (`Phase UI-01` / `TASK-2026-033`)

Designed so a separate coding agent can execute `Phase UI-01` deterministically without guesswork:

### Exact File Plan for `Phase UI-01`
1. `packages/design-tokens/src/tokens.css` & `index.ts` — Add semantic surface/text/border/accent/motion/density CSS variables and Tailwind v4 `@theme` bindings.
2. `packages/contract/src/types.ts` — Add `SurfaceId`, `WorkspaceScopeSpec`, `InspectorTarget`, and optional `surfaceId` / `domainGroup` fields on `AddonNavigationItem`.
3. `packages/addon-base/src/index.ts` — Seed default `Company` workspace for `novalabs` and `hyperion-ops` alongside `rocksoul-dx` workspaces.
4. `packages/ui/src/primitives/` — Create `AccessibleOverlays.tsx` (`CraftDialog`, `CraftDrawer`, `CraftPopover`, `CraftMenu` via `react-aria-components`), `CommandPalette.tsx`, `AiDisclosureBadge.tsx`, `StateViews.tsx` (`EmptyState`, `SkeletonRows`).
5. `packages/ui/src/shell/` — Create `WorkspaceShell.tsx`, `TopContextBar.tsx`, `SurfaceRail.tsx`, `ContextualInspectorDrawer.tsx`, `MotionProvider.tsx` (`LazyMotion` + `domAnimation` + `MotionConfig reducedMotion="user"`).
6. `apps/ops/src/lib/workspaceRoute.ts` & `workspaceScope.ts` — Pure URL route parser/serializer + pure `WorkspaceScopeSpec` domain filter builder (with unit tests).
7. `apps/ops/src/surfaces/CommandDeckSurface.tsx` — Unified `01 — COMMAND DECK` replacing competing `CommandCenterStage` + `ExecutiveOverview`.
8. `apps/ops/src/App.tsx` — Mount `WorkspaceShell` wired to `workspaceRoute`, `workspaceScope`, `ContextualInspectorDrawer`, and all 5 surfaces.
9. `apps/ops/src/__tests__/workspaceShell.test.tsx` — `vitest` + `@testing-library/react` + `vitest-axe` verification suite.

### Representative User Flows to Verify in `Phase UI-01`
1. **Exception-to-Resolution Flow:** User lands on `01 — COMMAND DECK` → sees `1 Attention: Server Pool EU-West 84%` in Context & Attention Bar → clicks `Inspect & Resolve` → triggers `resolve_alert` → receives verified toast + SSE update → clicks `Verify in Audit` → lands on `04 — OBSERVATORY → Audit Trail` highlighting the mutation.
2. **Real Workspace Scoping Flow:** User clicks Workspace switcher in Top Context Bar → switches from `Company` to `Finance` → URL updates to `?org=rocksoul-dx&ws=finance` → Command Deck filters active missions & Agent Fleet to Finance → switching to `02 — WORKBENCH` opens `Financial OS` (`finance.invoice`) with visible removable `Workspace: Finance` facet and `+58%` horizontal table space (no permanent RightRail).
3. **Keyboard-Only Command & Agent Dispatch Flow:** User presses `⌘K` → focus lands inside React Aria `CommandPalette` → arrows to `Dispatch: Finance Agent` → presses `Enter` → `ContextualInspectorDrawer` slides open cleanly → user submits prompt → reviews AI-disclosed proposed action + Corpus score (`>= 75/100`) → clicks `Apply` → presses `Escape` → focus returns cleanly to prior element.

### Measurable Acceptance Criteria (`Phase UI-01` Done Definition — Verified)
- [x] **Zero Cosmetic Workspace State:** Switching `activeWorkspaceId` updates URL `?ws=`, scopes Command Deck missions/agents, and applies verifiable `finance.invoice` category/ownership filter state (`['Infrastructure', 'Procurement']`, `['Invoice', 'Subscription']`) in Workbench across all 3 organizations (`rocksoul-dx`, `novalabs`, `hyperion-ops`).
- [x] **Single Navigation & Brand Source:** Exactly 1 CRAFT logo visible per viewport; zero duplicated links across Topbar, Rail, and Profile menu; permanent `RightRail` replaced with on-demand `xl`-docked resizable `ContextualInspectorDrawer` (`380px`/`520px`, `Cmd/Ctrl+J`).
- [x] **Viewport Space Gain & Dynamic Addon Discovery:** `WorkbenchSurface` dynamically mounts addon models via `AddonNavItem.surfaceId`/`domainGroup` alongside quick-inspect triggers on `<MetadataModelView />` rows and Command Deck operational cards.
- [x] **Accessibility Compliance:** `0` critical/serious `vitest-axe` WCAG 2.2 AA violations across all 5 shell/surface suites; full keyboard `Cmd/Ctrl+K`, `Cmd/Ctrl+J`, `[`, `Tab`, `Arrow`, and `Escape` focus restore verified.
- [x] **Bundle & Motion Discipline:** Core `motion/react` uses `LazyMotion` + `domAnimation`; semantic `@craft/design-tokens` extended with focus, selection, state ramps, 6-color data-viz palette, typography scales, geometry, elevation, and z-index tokens.
- [x] **Zero Regression:** `npm run gate:local`, `npm run gate:ci`, `npm run govern:check`, and live Playwright browser checks across `1440×900`, `1024×768`, and `390×844` pass 100%.
