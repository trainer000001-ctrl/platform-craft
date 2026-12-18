---
id: DOC-UI-GRAND-PLAN
title: CRAFT Living Workspace — Autonomous Long-Run Master Execution Grand Plan
category: architecture
status: Active
updatedAt: "2026-12-18"
owners:
  - craft-architecture
  - craft-design-systems
adrRefs:
  - ADR-0003
  - ADR-0004
  - ADR-0010
  - ADR-0011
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
---

# CRAFT Living Workspace — Autonomous Long-Run Master Execution Grand Plan

**Purpose:** Actionable, zero-ambiguity execution runbook enabling a long-running autonomous coding agent (Claude Code, Codex, OpenCode, ACP, or Gemini) to execute **`PLAN-2026-010`** end-to-end across **Phase UI-01 (`TASK-2026-033`) → Phase UI-02 (`TASK-2026-034`) → Phase UI-03 (`TASK-2026-035`) → Phase UI-04 (`TASK-2026-036`) → Phase UI-05 (`TASK-2026-037`)** without human micro-management, without violating `governance/policy.json`, and without breaking CRAFT's MikroORM/Addon business engine.

**Governing Specifications:**
- Architecture & Decision: [`ADR-0011`](../adr/ADR-0011-craft-living-workspace-ui-engine.md)
- Plan Ledger: `governance/plans/PLAN-2026-010.json` (`97.9/100`, Grade S)
- Blueprint Suite: [`Audit`](./CRAFT_UI_UX_AUDIT.md) · [`Experience Architecture`](./CRAFT_EXPERIENCE_ARCHITECTURE.md) · [`Visual DNA`](./CRAFT_VISUAL_DNA.md) · [`Technology Decision`](./CRAFT_UI_TECHNOLOGY_DECISION.md) · [`Roadmap`](./CRAFT_IMPLEMENTATION_ROADMAP.md)

---

## 0. Long-Run Autonomous Control Loop & Non-Negotiable Guardrails

Every autonomous worker executing this Grand Plan MUST run the following closed loop per task (`TASK-2026-033` through `TASK-2026-037`):

```text
FOR EACH TASK IN [TASK-2026-033 .. TASK-2026-037]:
  1. PRE-CHECK:
     - Verify `dependsOn` tasks in `governance/tasks/*.json` have `status === "done"`.
     - Update current task `status` -> `"in_progress"`, set ISO-8601 UTC `startedAt` and `updatedAt`.
  2. IMPLEMENT WAVE:
     - Install only that wave's approved dependencies in a single batched command.
     - Apply contract/token/package/app changes strictly respecting BR-001..BR-009.
     - Never import `@craft/api`, `@mikro-orm/*`, `express`, or `@craft/addon-*` inside `apps/ops` or `packages/ui`.
     - Never duplicate `MetadataModelView`, `MetadataFormView`, or `@craft/sdk` business calls.
  3. TEST & LIVE BROWSER VERIFICATION:
     - Run `npm run lint`, `npm run test`, `npm run test:ui` (once Vitest is wired in UI-01), and `npm run build`.
     - Inspect rendered UI at `http://localhost:3000` (desktop 1440x900 + mobile 390x844), verifying 0 console/page errors, functional layout, keyboard accessibility, and real API persistence.
  4. GOVERNANCE CLOSE-OUT:
     - Set task `status` -> `"done"`, `completedAt`, `updatedAt` (strictly monotonic UTC), and `gateEvidence`.
     - Run `npm run docs:index` if any docs/rules changed.
     - Run `npm run docs:index:check && npm run govern:check && npm run gate:local`.
     - ONLY proceed to the next task after `gate:local` exits with code `0`.
  5. HALT CONDITION (ABORT & RECOVER):
     - If 3 consecutive fix attempts fail on build/gate/E2E, mark task `"blocked"`, preserve last green commit or toggle rollback flag, and report exact root cause + failing gate line.
```

### Hard Architectural Invariants (Zero Exception)
1. **Stack Preserved:** React 19, Vite 8, Tailwind CSS 4, TypeScript, Express, MikroORM v7, `@craft/contract`, `@craft/sdk`, `@craft/orm-engine`.
2. **No Business Logic in Frontend:** All ACL (`ir.model.access`), Record Rules (`ir.rule`), `onchange`, `compute`, sequences (`ir.sequence`), and Corpus verification remain server-side in `AddonKernel` / `OrmEngine`.
3. **Token Discipline:** Every new or refactored component MUST use `--craft-*` semantic tokens from `@craft/design-tokens` (no raw `bg-[#...]` / `text-[#...]` hex strings).
4. **License Ceiling:** Only Apache-2.0, MIT, BSD-3, or EPL-2.0 dependencies from the approved stack (`react-aria-components`, `motion`, `@tanstack/react-virtual`, `@xyflow/react`, `elkjs`, `vitest`, `@testing-library/react`, `vitest-axe`, `@playwright/test`). Zero `tldraw`, zero `Mekai UI`, zero `pixelfx`, zero `cmdk`.

---

## 1. Wave 1 — Phase UI-01 (`TASK-2026-033`, Vertical Slice #1)

**Goal:** Ship the **Five-Surface Shell**, fix **cosmetic `activeWorkspaceId`**, establish **URL routing**, replace the duplicated TopBar/LeftSidebar/RightRail/CommandCenter with **01 — COMMAND DECK** and the **On-Demand Inspector Drawer**, and install CRAFT's **first frontend + WCAG 2.2 AA test gate**.

### Step 1.1 — Batch Dependency Installation
```bash
npm install react-aria-components motion
npm install -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom vitest-axe axe-core
```

### Step 1.2 — Token & Contract Foundation
1. **`packages/design-tokens/src/tokens.css` & `index.ts`:**
   - Add Tailwind CSS v4 `@theme` semantic variables:
     - Surfaces: `--craft-surface-canvas: #07090E`, `--craft-surface-base: #0C0F17`, `--craft-surface-elevated: #121723`, `--craft-surface-interactive: #192030`, `--craft-surface-overlay: rgba(10, 13, 20, 0.90)`.
     - Borders: `--craft-border-subtle: rgba(148, 163, 184, 0.12)`, `--craft-border-default: rgba(148, 163, 184, 0.22)`, `--craft-border-strong: rgba(226, 232, 240, 0.36)`.
     - Text (AA verified): `--craft-text-primary: #F4F7FB`, `--craft-text-secondary: #A9B4C7`, `--craft-text-muted: #7C889E`, `--craft-text-inverse: #07090E`.
     - Signals: `--craft-accent-primary: #D4FF00`, `--craft-accent-telemetry: #22D3EE`, `--craft-accent-positive: #34D399`, `--craft-accent-warning: #F59E0B`, `--craft-accent-critical: #FF2E7E`, `--craft-accent-violet: #A78BFA`.
     - Density & Theme selectors: `[data-density="compact"]` and `[data-theme="high-contrast"]`.
2. **`packages/contract/src/types.ts`:**
   - Add:
     ```ts
     export type SurfaceId = 'deck' | 'workbench' | 'canvas' | 'observatory' | 'studio';

     export type WorkbenchDomainGroup =
       | 'people-accounts'
       | 'finance-assets'
       | 'delivery-automation';

     export interface WorkspaceScopeSpec {
       workspaceId: string;
       defaultSurface: SurfaceId;
       departmentFilter?: string[];
       orgUnitIds?: string[];
       pinnedModels: string[];
       agentDepartments?: string[];
     }

     export type InspectorTarget =
       | { kind: 'agent'; agentId: string }
       | { kind: 'record'; model: string; recordId: string; navId?: string }
       | { kind: 'node'; lens: string; nodeId: string; payload?: Record<string, unknown> };
     ```
   - Extend `AddonNavItem` (`packages/contract/src/types.ts:160`) with optional backward-compatible fields:
     `surfaceId?: SurfaceId;` and `domainGroup?: WorkbenchDomainGroup;`.
3. **`packages/addon-base/src/index.ts`:**
   - Seed default workspaces for `'novalabs'` and `'hyperion-ops'` alongside `'rocksoul-dx'` so switching organizations never produces an empty workspace list.

### Step 1.3 — Accessible Primitives & Five-Surface Shell (`packages/ui`)
1. **`packages/ui/src/primitives/AccessibleOverlays.tsx`:** React Aria `DialogTrigger` / `Modal` / `Dialog` / `Popover` / `Menu` wrappers with keyboard focus trap, `Escape` dismissal, focus return, and `Motion` `LazyMotion` spring reveal.
2. **`packages/ui/src/primitives/CommandPalette.tsx`:** React Aria `Dialog` + `Autocomplete`/`ListBox` fuzzy launcher (`⌘K` / `Ctrl+K`) indexing Surfaces, Workspaces, Workbench Models, Agents, and Quick Actions — full `ArrowUp`/`ArrowDown`/`Enter`/`Escape` keyboard support.
3. **`packages/ui/src/primitives/AiDisclosureBadge.tsx` & `StateViews.tsx`:** EU AI Act Art. 50 accessible `AI` indicator badge + `EmptyState` and `SkeletonRows` primitives.
4. **`packages/ui/src/shell/`:**
   - `MotionProvider.tsx`: `<MotionConfig reducedMotion="user"><LazyMotion features={domAnimation} strict>...</LazyMotion></MotionConfig>`.
   - `TopContextBar.tsx` (`48px` fixed): Single CRAFT hexagonal mark (`CraftHexLogo`) + Organization switcher + **functional Workspace Scope switcher** + `⌘K` search trigger + Notifications popover + Global Agent Co-Pilot toggle + User menu (containing ONLY session/density/high-contrast/sign-out controls — **zero duplicated page navigation**).
   - `SurfaceRail.tsx` (`64px` compact / `216px` expanded via `[` shortcut; `56px` mobile bottom bar): Renders strictly the 5 surfaces (`01 Deck`, `02 Workbench`, `03 Canvas`, `04 Observatory`, `05 Studio`).
   - `ContextualInspectorDrawer.tsx` (`0px` closed; `380px` open slide-over or `>= 1536px` split dock): Hosts `AgentInspector` (live Gemini + Corpus approval gate), `RecordQuickInspector`, or `CanvasNodeInspector`.
   - `WorkspaceShell.tsx`: Combines TopContextBar + SurfaceRail + Primary Stage (`min-w-0 flex-1`) + ContextualInspectorDrawer + `CommandPalette`.
5. Export cleanly from `packages/ui/src/index.ts` and configure subpath exports in `packages/ui/package.json`.

### Step 1.4 — URL Routing, Real Workspace Scope & Command Deck (`apps/ops`)
1. **`apps/ops/src/lib/workspaceRoute.ts`:** Pure functions `parseWorkspaceRoute(url)` and `serializeWorkspaceRoute(state)` supporting `/deck`, `/workbench/:model/:recordId?`, `/canvas/:lens`, `/observatory/:section`, `/studio/:section` + `?org=<companyId>&ws=<workspaceId>`, synced with `window.history.pushState` and `popstate`.
2. **`apps/ops/src/lib/workspaceScope.ts`:** Pure function `resolveWorkspaceScope(workspace, bootstrap)` mapping workspace (`company`, `engineering`, `product`, `operations`, `growth`, `finance`, or custom) to `WorkspaceScopeSpec` + helper `buildWorkspaceDomainFilter(scope, model)` returning non-intrusive `DomainLeaf[]` filters (`department` / `orgUnitId`) when not `'company'`.
3. **`apps/ops/src/surfaces/CommandDeckSurface.tsx`:** Replaces both `CommandCenterStage` and `ExecutiveOverview` with 4 concise zones: Context & Attention Bar → Active Missions (`workflow.pipeline` + `engineering.job`) → Agent Fleet Strip (scoped to `activeWorkspaceId`, removing hardcoded `"AI Agents (Company)"`) → Operational Pulse & SSE Activity Stream.
4. **`apps/ops/src/App.tsx`:**
   - Gate behind `const USE_SHELL_V2 = import.meta.env.VITE_CRAFT_SHELL_V2 !== 'false';` for safe instant rollback during soak.
   - Mount `<MotionProvider><WorkspaceShell>` wrapping the 5 surfaces (`Observatory` hosts existing `Health` + `AuditTrailView` + `GovernanceView` + `CorpusView`; `Studio` hosts `AdminConsoleView` + `AddonRegistry`; `Canvas` mounts Phase UI-01 architectural lens preview ready for `@craft/canvas` in UI-03).
   - Remove permanent `RightRail` from `Workbench`, `Observatory`, and `Studio`.
5. **`apps/ops/src/__tests__/workspaceShell.test.tsx` + `apps/ops/src/lib/workspaceScope.test.ts`:** Test URL route round-trips, real workspace filtering across all 3 tenants, keyboard `⌘K` palette, and `expect(await axe(container)).toHaveNoViolations()`.

### Wave 1 Verification Gate
```bash
npm run test && npx vitest run && npm run lint && npm run build && npm run govern:check && npm run gate:local
```

---

## 2. Wave 2 — Phase UI-02 (`TASK-2026-034`, Workbench Metadata Engine)

**Goal:** Eliminate monolithic DOM lag and accessibility failures in `MetadataModelView`, `MetadataFormView`, and `ChatterAuditPanel` while keeping 100% prop and Odoo-parity compatibility.

### Step 2.1 — Batch Dependency Installation
```bash
npm install @tanstack/react-virtual
```

### Step 2.2 — Execution Checklist
1. Decompose `packages/ui/src/metadata/MetadataModelView.tsx` (`1,356 LOC`) into:
   - `MetadataToolbar.tsx` (View mode switcher, density toggle `comfortable`/`compact`, Create CTA, removable `WorkspaceScope` facet chip)
   - `MetadataFilterBar.tsx` (Search input + presets + Custom Filter Builder pushing valid `DomainLeaf[]` tuples **directly into `webSearchRead` backend calls** instead of client-only post-filtering)
   - `MetadataVirtualTable.tsx` (`@tanstack/react-virtual` v3 with **`useFlushSync: false`** for React 19 compatibility, semantic `<table>` / `role="grid"`, right-aligned `tabular-nums` currency/numeric columns)
   - `MetadataKanbanBoard.tsx` (Replace mouse-only HTML5 DnD with **React Aria `useDragAndDrop`** + keyboard accessible `"Move to Stage..."` menu satisfying WCAG 2.2 SC 2.5.7)
   - `MetadataSchemaView.tsx` (Readable tabular field & `_inherit` addon lineage inspector)
2. Create pure `packages/ui/src/metadata/fieldExprEvaluator.ts` evaluating `readonlyExpr`, `invisibleExpr`, and `requiredExpr` safely against record state (strictly declarative expression parser, **never `eval` or `new Function`**) + unit tests.
3. Update `packages/ui/src/metadata/MetadataFormView.tsx`:
   - Wire `fieldExprEvaluator`.
   - Remove hardcoded `quantity * unitPrice` calculation assumption in favor of generic `onchange` preview values returned by backend.
   - Dock Chatter/Attachments/Relations inside a single clean right-hand tabbed inspector pane (`>= 1024px`) or tab (`< 1024px`).
4. Update `packages/ui/src/metadata/ChatterAuditPanel.tsx:34`: replace hardcoded `'2026-12-28'` default due date with dynamic `defaultDueDate(3)` (`YYYY-MM-DD` helper).
5. Delete legacy `TopBar.tsx`, `LeftSidebar.tsx`, `RightRail.tsx`, `CommandCenterStage.tsx`, `ExecutiveOverview.tsx` once `LegacyOpsShell` soak passes, and remove `VITE_CRAFT_SHELL_V2` fallback.

### Wave 2 Verification Gate
- Verify 1,000-row virtualized scroll at 60fps, keyboard-only Kanban stage movement (`Space`/`Enter` + `Move to...`), live `webSearchRead` filtering with custom domain chips, and zero `vitest-axe` violations.

---

## 3. Wave 3 — Phase UI-03 (`TASK-2026-035`, Lazy `@craft/canvas` Spatial Engine)

**Goal:** Deliver `03 — CANVAS` with 4 live ORM/Corpus-backed interactive node-graph lenses isolated inside `packages/canvas` (`React.lazy` loaded — `0 KB` overhead on other surfaces).

### Step 3.1 — Batch Package Creation & Dependency Installation
```bash
# Create packages/canvas/package.json (name: "@craft/canvas") before install
npm install @xyflow/react elkjs -w @craft/canvas
```

### Step 3.2 — Governance & Package Implementation
1. **`governance/policy.json`:**
   - Add **`BR-009`**: `packages/canvas/src` MUST NEVER import `apps/*`, `packages/addon-*`, `@craft/orm-engine`, `@craft/sdk`, `@mikro-orm/*`, or `express`.
   - Update **`BR-002`** (`packages/ui/src`): explicitly add `@craft/canvas` to `forbiddenImports` to enforce unidirectional dependency (`@craft/canvas` → `@craft/ui`, never reverse).
2. **`packages/canvas/src/`:**
   - `ElkAutoLayoutController.ts`: Async deterministic layout adapter (`elk.layered` for Workflow DAG & Org Hierarchy; `elk.stress` / radial for Divine Ontology).
   - `CraftCanvasViewport.tsx`: Wraps `<ReactFlow colorMode="dark">` + semantic zoom threshold (`< 0.6` macro / `0.6–1.1` standard / `> 1.1` telemetry detail) + accessible MiniMap & Keyboard Controls + `CanvasLensBar`.
   - **4 Live Adapters (pure functions with unit tests):**
     1. `workflowDagAdapter.ts`: Projects `workflow.pipeline` + `workflow.pipeline.step` (`One2many`) rows.
     2. `agentTopologyAdapter.ts`: Projects `intelligence.agent` + `engineering.job` providers + `ALLOWED_AGENT_TARGET_MODELS` + Corpus Gate checkpoint edges.
     3. `ontologyGraphAdapter.ts`: Projects `24` entries across `4` Scriptures → `8` Ontology Nodes (`ONT-*`) → `8` Enterprise Domains.
     4. `orgHierarchyAdapter.ts`: Projects `organization.unit` `parentUnitId` tree + linked `relationships.account` counts.
3. **`apps/ops/src/surfaces/CanvasSurface.tsx`:** Lazy-load `CraftCanvasViewport` via `React.lazy(() => import('@craft/canvas'))` with skeleton fallback; clicking any node opens `ContextualInspectorDrawer` (`kind: 'node'`) with live quick-actions (`Advance Step`, `Dispatch Agent`, `Open in Workbench`).

### Wave 3 Verification Gate
- Verify Vite production build emits a separate `canvas-*.js` chunk not preloaded on `/deck` or `/workbench`, `npm run govern:check` passes `BR-001`..`BR-009`, and all 4 adapters pass unit tests.

---

## 4. Wave 4 — Phase UI-04 (`TASK-2026-036`, Observatory & Character Presence)

**Goal:** Unify system evidence under `04 — OBSERVATORY`, eliminate bilingual UI copy drift, deploy the bounded Tier-1 character presence layer, and compress static assets (`3.1 MB` → `< 250 KB`).

### Step 4.1 — Execution Checklist
1. **`apps/ops/src/surfaces/ObservatorySurface.tsx`:**
   - Unified header toolbar (Section switcher `Health` / `Audit` / `Governance` / `Corpus` + Organization badge + Search + SSE Live badge).
   - Virtualize `AuditTrailView` decision + field audit diff tables with `@tanstack/react-virtual`.
   - Retire static 2-column card view from `OntologyGraphTab.tsx` (link directly to `Canvas → Divine Ontology Lens` while keeping compact ontological reference index accessible).
   - Add an explicit **`EN / ID` Locale Switch** in `CorpusView` (`CorpusExplorerTab`, `DomainMatrixTab`, `WorkEvaluatorTab`) rendering consistent English (`summaryEn` / `definitionEn`) or Indonesian (`summaryId` / `definitionId`), plus a unit test verifying all 24 corpus entries have complete English & Indonesian summaries.
2. **`packages/ui/src/presence/`:**
   - Build `AgentCompanionAvatar.tsx`: Tier-1 bespoke SVG + `motion/react` state-machine component supporting `state: 'idle' | 'thinking' | 'working' | 'verified' | 'alert'`, zero WASM, zero watermark, honoring `<MotionConfig reducedMotion="user">`.
   - Build `riveAdapter.ts`: Optional lazy interface (`@rive-app/react-canvas`, self-hosted `.wasm` path) decoupled so Rive is never required unless explicitly configured in Studio.
   - Mount strictly in approved zones (Command Deck lead briefing card `<= 1` character, `ContextualInspectorDrawer` Agent header `<= 1`, and `EmptyState` spot) — enforced never to appear inside financial tables, audit diffs, or RBAC grids.
3. **Asset Optimization (`src/assets/images/`):** Convert/replace the four `610 KB–1.2 MB` raw JPEGs (`3.1 MB` total) with optimized `< 250 KB` WebP/SVG assets and update imports cleanly.

---

## 5. Wave 5 — Phase UI-05 (`TASK-2026-037`, Studio & CI Enforcement)

**Goal:** Consolidate administration into `05 — STUDIO`, fix multi-company user access drift, retire all legacy overlays, and lock permanent quality gates into Local + CI pipelines.

### Step 5.1 — Execution Checklist
1. **`apps/ops/src/surfaces/StudioSurface.tsx`:**
   - Decompose `AdminConsoleView.tsx` (`1,155 LOC`) into `StudioAddonsPanel.tsx` (addon manifest DAG + `_inherit` extensions + `ir.model` inspector, retiring `AddonRegistryModal`), `StudioSecurityPanel.tsx` (`res.users`, `res.groups`, `ir.model.access`, `ir.rule` — **fixing line 587 to load all organizations dynamically from `bootstrap.organizations` instead of `['rocksoul-dx', 'novalabs']`**), `StudioAutomationPanel.tsx` (`ir.sequence`, `ir.cron`), and `StudioWorkspacePresencePanel.tsx` (workspace scope config + character presence mode `Illustrated / Monogram / Minimal` + delete stale `InfoModal` `v1.0.0` & sidebar cassette card).
2. **Gate Hardening (`tools/govern-check.ts`, `tools/lib/gateRunner.ts`, `package.json`, `.github/workflows/ci-gate.yml`):**
   - Install `@playwright/test` and configure Chromium headless E2E suite testing the 3 canonical end-to-end flows (`Exception-to-Resolution`, `Real Workspace Scoping`, `Keyboard ⌘K Agent Dispatch`).
   - Add raw-hex drift audit warning/error check in `tools/govern-check.ts` ensuring zero new `#[0-9A-Fa-f]{6}` Tailwind utility classes enter `packages/ui/src` or `apps/ops/src/surfaces`.
   - Wire `vitest run` (`unit` + `vitest-axe` WCAG 2.2 AA assertions) into `npm run test` / `tools/gate-local.ts` and `.github/workflows/ci-gate.yml`.
3. **Final Plan Close-Out:**
   - Mark `TASK-2026-033`..`TASK-2026-037` as `"done"` with verified `completedAt` and `gateEvidence`.
   - Update `governance/plans/PLAN-2026-010.json` `status` to `"completed"` and verify `npm run govern:check && npm run gate:local && npm run gate:ci`.

---

## 6. Long-Run Autonomous Execution Kickoff Prompt (Ready to Run)

Salin dan jalankan prompt berikut pada sesi agent coding Anda untuk mengeksekusi **PLAN-2026-010 (`TASK-2026-033` → `TASK-2026-037`)** secara berurutan dan terverifikasi gate:

```text
Execute PLAN-2026-010 cleanly using docs/ui/CRAFT_LIVING_WORKSPACE_GRAND_PLAN.md, docs/adr/ADR-0011-craft-living-workspace-ui-engine.md, and governance/plans/PLAN-2026-010.json as your authoritative specification.

Work sequentially through TASK-2026-033 (Wave 1), TASK-2026-034 (Wave 2), TASK-2026-035 (Wave 3), TASK-2026-036 (Wave 4), and TASK-2026-037 (Wave 5):
1. Before coding each task, update its governance/tasks/TASK-2026-XXX.json status to "in_progress" with valid UTC ISO-8601 startedAt/updatedAt.
2. Follow all monorepo boundary rules (governance/policy.json BR-001..BR-009), semantic token discipline (@craft/design-tokens, zero raw hex utilities), and React 19 / Vite 8 / Tailwind CSS 4 constraints. Never move backend ORM/RBAC logic to the client.
3. After each wave, run tests (unit + vitest-axe WCAG 2.2 AA), build, verify the live running app in a headless browser at http://localhost:3000 (desktop 1440x900 and mobile 390x844, zero console/page errors), and run `npm run docs:index && npm run govern:check && npm run gate:local` before marking the task "done" with gateEvidence and proceeding to the next wave.
4. Once TASK-2026-037 passes, mark PLAN-2026-010 "completed" and run `npm run gate:ci`. If any error repeats 3 times on the same wave, halt safely, preserve rollback safety, and report exact failing evidence.
```
