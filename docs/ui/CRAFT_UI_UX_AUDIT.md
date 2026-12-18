---
id: DOC-UI-AUDIT
title: CRAFT UI/UX & Frontend Architecture Audit (Phase UI-00)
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
  - QUR-049-006
  - QUR-017-036
  - QUR-067-003
  - ZAB-PSA-119-105
---

# CRAFT UI/UX & Frontend Architecture Audit (Phase UI-00)

**Audit Scope:** Full source-level inspection of `apps/ops`, `packages/ui`, `packages/design-tokens`, `packages/contract`, `packages/addon-*`, `apps/api/src/router.ts`, `apps/api/src/kernel/AddonKernel.ts`, `governance/policy.json`, and `.github/workflows/*` on branch `main` (`craft-company-os-monorepo@2.0.0`, inspected `2026-12-18`).

**Core Verdict:** CRAFT already possesses a genuinely capable Odoo-parity business engine (declarative ORM models, relational `Many2one` / `One2many` / `Many2many` metadata rendering, multi-company `ir.rule` enforcement, RBAC, field-level Chatter audit trails, SSE live updates, and a deterministic 4-scripture Corpus governance gate). However, the frontend shell (`apps/ops`) wraps that engine in a fragmented, over-dense administration dashboard with **non-functional workspace switching**, **four-way navigation duplication**, **quadruple brand lockup repetition**, **persistent layout squeeze on dense operational views**, **raw-hex token drift**, **zero frontend test coverage**, and **critical WCAG 2.2 AA accessibility gaps**.

---

## 1. Repository Inventory & Scale Baseline

Verified line counts across frontend and shared UI contract packages (`wc -l`, `2026-12-18`):

| Workspace / Area | Files | Lines of Code | Primary Responsibility |
| :--- | ---: | ---: | :--- |
| `apps/ops/src/` (`App.tsx`, `main.tsx`, `lib/*`) | 4 | 1,498 | Root SPA shell, state container, API client facade, command search logic |
| `apps/ops/src/components/` (shell & domain views) | 12 | 6,556 | Auth gate, TopBar, LeftSidebar, RightRail, Command Center, Executive Overview, Governance, Audit, Admin, Corpus, Modals |
| `apps/ops/src/components/corpus/` | 5 | 739 | 4-Kitab Explorer, 8x5 Domain Matrix, Ontology Graph cards, Work Evaluator |
| `packages/ui/src/` | 8 | 3,221 | `Primitives.tsx`, `CraftLogo.tsx`, `MetadataModelView`, `MetadataFormView`, `MetadataFormModal`, `MetadataPivotGraphView`, `ChatterAuditPanel` |
| `packages/design-tokens/src/` | 2 | 200 | `tokens.css` (CSS variables + chamfer/hazard utilities) and `index.ts` (TS constants) |
| `packages/contract/src/` | 9 | 1,722 | Shared DTOs, metadata DSL, Zod API schemas, governance and corpus types |
| `src/assets/images/` | 4 | 3.1 MB | 4 static JPEG images (610 KB to 1.2 MB each, unoptimized raster assets) |
| **Frontend + Shared UI/Contract Total** | **40** | **13,936** | **0 frontend unit/component/E2E test files (all 10 existing test files cover backend/contract/tools)** |

### Existing Quality Gates & Test Coverage Baseline
- **`npm run govern:check`**: PASSING (131 ms) — 0 boundary violations across 69 source files (`BR-001`..`BR-008`), 9 plans linked to 31 tasks, 10 ADRs, 29 indexed markdown documents, 0 secret leaks, Corpus Matrix avg `94.8/100` (Grade S).
- **Automated Tests (`find apps packages tools -name "*.test.ts*"`)**: 10 test suites exist (`addonKernel.test.ts`, `corpusRuntimeGate.test.ts`, `router.test.ts`, `governance.test.ts`, `metadataValidator.test.ts`, `addonResolver.test.ts`, `ormEngine.test.ts`, `corpusEngine.test.ts`, `sdk.test.ts`, `governanceEngine.test.ts`). **Zero** unit, component, accessibility, or Playwright browser tests exist for `apps/ops` or `packages/ui`.

---

## 2. Source-to-Feature Traceability Matrix

| Capability Area | Source File(s) | Exact Implementation Evidence | Current Maturity & Verified Debt |
| :--- | :--- | :--- | :--- |
| **Root Shell & State Routing** | `apps/ops/src/App.tsx:55-934` | Pure `useState` switching (`activeNav`, `commandMode`, `activeOrgId`, `activeWorkspaceId`, `selectedModelRecordId`); zero URL routing or browser history sync. | **Fragile:** Deep-linking, browser Back/Forward, and multi-tab workflows do not work. `App.tsx` is a 934-line monolithic state hub. |
| **Authentication & Multi-Company Gate** | `apps/ops/src/components/AuthGateScreen.tsx:1-624`, `apps/ops/src/App.tsx:120-210` | Real session cookie/token flow (`craftSdk.auth.*`), initial admin bootstrap, and 3 demo company cards (`rocksoul-dx`, `novalabs`, `hyperion-ops`). | **Solid engine, drift bug:** `AuthGateScreen.tsx:25-29` knows 3 companies, whereas `AdminConsoleView.tsx:587` hardcodes only `['rocksoul-dx', 'novalabs']`. |
| **Global Top Bar** | `apps/ops/src/components/TopBar.tsx:1-507` | Renders CRAFT logo + version (`:110-118`), Org dropdown (`:121-165`), Search button (`:168-190`), 4 mode/destination buttons (`:203-275`), Notifications dropdown (`:280-360`), Profile menu repeating all nav routes (`:396-486`). | **Overloaded & redundant:** Custom dropdowns lack ARIA menu keyboard navigation (`ArrowDown`/`Escape` focus return); repeats brand logo and 6 destinations already in sidebar. |
| **Left Navigation Sidebar** | `apps/ops/src/components/LeftSidebar.tsx:1-318` | Renders second CRAFT logo + magenta diagonal stripe (`:106-143`), 11 addon nav items (`:145-178`), Governance & Audit links (`:180-213`), Workspaces list (`:216-267`), and RockSoul DX cassette card (`:272-313`). | **Broken semantics & wasted space:** Workspace click only updates visual highlight. Cassette card permanently consumes ~165px and opens stale `v1.0.0` `InfoModal` (`OpsModals.tsx:746`). |
| **Workspace Switching (`activeWorkspaceId`)** | `apps/ops/src/App.tsx:74,535-536,664-665`, `LeftSidebar.tsx:35,95,234`, `packages/addon-base/src/entities.ts:40-59`, `apps/api/src/kernel/AddonKernel.ts:1873-1940` | `grep` across entire repo confirms `activeWorkspaceId` exists ONLY in `App.tsx` and `LeftSidebar.tsx`. Zero entities carry a `workspaceId` foreign key; `getDashboardSnapshot` and `webSearchRead` never accept or filter by workspace. | **Critical P0 Defect:** Selecting Engineering/Product/Finance/Growth workspace changes zero data, zero API requests, and zero nav scope. Worse: `addon-base` only seeds workspaces for `rocksoul-dx`, leaving `novalabs` and `hyperion-ops` with an empty list. |
| **Command Center Stage** | `apps/ops/src/components/CommandCenterStage.tsx:1-793` | Renders a 3-tier glowing hex pedestal flanked by 9 module cards (`:195-370`), 3-4 visible CRAFT emblems, a 4-column KPI row, `Active Workflows`, `Company Health`, and `AI Coding Providers`. | **High visual clutter & duplication:** Duplicates all 9 OS modules from `LeftSidebar`, plus duplicates workflows and KPIs shown in `ExecutiveOverview`. Uses unoptimized 1.2 MB `hero_cyber_core_bg` backdrop. |
| **Executive Overview** | `apps/ops/src/components/ExecutiveOverview.tsx:1-311` | Toggleable alternate home screen (`commandMode === 'executive'`) with KPI cards, Active Workflows, Company Health, and an `AI Agents` panel (`:190-250`). | **Structural redundancy:** Duplicates Command Center metrics AND renders `AI Agents` immediately to the left of `RightRail` which ALSO renders `AI Agents` simultaneously. |
| **Persistent Right Rail** | `apps/ops/src/components/RightRail.tsx:1-305`, `apps/ops/src/App.tsx:853-864` | Always mounted (`292px-308px` wide) on Command Center, Executive Overview, AND every operational addon view (`MetadataModelView` / `MetadataFormView`). Hardcodes `"AI Agents (Company)"`, slices `filteredActivities.slice(0, 7)`, includes decorative `.hazard-stripes-magenta` and `.hazard-stripes-amber` (`:282-302`). | **Severe layout squeeze:** On 1440px viewports, `222px` LeftSidebar + `308px` RightRail leaves ~870px for dense tables and 4-column Kanban boards. On `MetadataFormView`, it creates **double right rails** next to `ChatterAuditPanel`. |
| **Metadata Model View (List/Kanban/Pivot/Graph/Schema)** | `packages/ui/src/metadata/MetadataModelView.tsx:1-1356`, `MetadataPivotGraphView.tsx:1-276` | Full Odoo-parity metadata renderer: `list`, `form`, `kanban` (HTML5 drag-and-drop), `pivot`, `graph`, `schema`; server-backed `webSearchRead` for search/presets/sort + client-side custom filters (`:317-332`); GroupBy buckets; row actions (`callModelAction`). | **Strong core, scalability & a11y gaps:** No virtualization (`limit: 200` rendered raw in DOM); HTML5 DnD Kanban is mouse-only (fails WCAG 2.2 keyboard operation); monolithic 1,356-line file; custom filters do not push to server domains. |
| **Metadata Form & Chatter** | `packages/ui/src/metadata/MetadataFormView.tsx:1-829`, `ChatterAuditPanel.tsx:1-276` | 8/4 responsive grid with `One2many` inline subtables + server `onchange`, `Many2one` relation jump, `Many2many` tag toggles, live `smartButtons`, `ir.attachment` CRUD, and `ChatterAuditPanel` (notes, activities, field tracking diffs). | **Strong core, minor hardcodes:** Ignores `readonlyExpr`, `invisibleExpr`, `requiredExpr` already declared in `packages/contract/src/types.ts:76-78`. Hardcodes `quantity * unitPrice` subtotal preview (`:255-259`) and static `activityDueDate = '2026-12-28'` (`ChatterAuditPanel.tsx:34`). |
| **Modals, Palette & Agent Drawer** | `apps/ops/src/components/OpsModals.tsx:1-804`, `AddonRegistryModal.tsx:1-109`, `apps/ops/src/lib/dashboardLogic.ts:1-220` | `CommandPaletteModal`, `AgentInspectorDrawer` (live Gemini execution + Corpus-gated proposed actions), `HealthModal`, `CreateWorkspaceModal`, `InfoModal`, `AddonRegistryModal`. | **Accessibility debt:** Zero focus traps, zero keyboard arrow navigation in `CommandPaletteModal`, zero `aria-modal` management. `AgentInspectorDrawer` works well functionally and is the blueprint for on-demand inspectors. |
| **Governance, Audit & Corpus Views** | `GovernanceView.tsx:1-705`, `AuditTrailView.tsx:1-400`, `CorpusView.tsx:1-226`, `corpus/*.tsx:1-739` | Real Plan/Task ledger, Gate runner, Decision + Field Audit diff tables, 4-Kitab Explorer, 8x5 Matrix, Work Evaluator, and Ontology cards. | **UX & locale inconsistency:** `OntologyGraphTab.tsx` renders static 2-column cards instead of a graph. `CorpusExplorerTab.tsx:129`, `DomainMatrixTab.tsx`, and `OntologyGraphTab.tsx` render Indonesian copy (`summaryId` / `definitionId`) inside an English UI without a language switch. |
| **Admin Console** | `apps/ops/src/components/AdminConsoleView.tsx:1-1155` | Complete CRUD for Users, Groups, `ir.model.access`, `ir.rule`, `ir.sequence`, `ir.cron`, and `ir.model` inspector. | **Monolithic & buried:** 1,155-line single file hidden behind a header chip; company editor hardcodes 2 of 3 seeded tenants (`:587`). |
| **Design Tokens & CSS** | `packages/design-tokens/src/tokens.css:1-111`, `packages/design-tokens/src/index.ts:1-89`, `apps/ops/src/index.css` | Defines `--craft-*` CSS variables, `.craft-chamfer`, `.craft-grid-bg`, `.hazard-stripes-*`. | **Token drift:** Over 80% of components hardcode raw hex strings (`bg-[#0D1019]`, `bg-[#07090E]`, `bg-[#080B12]`, `text-[#D4FF00]`) instead of semantic CSS variables; `.craft-chamfer` is duplicated across components via inline classes. |
| **Addon UI Extensibility** | `packages/addon-{base,organization,finance,workflow,intelligence,engineering,operations}/src/index.ts` | 7 addons register 11 operational models, 1 cross-addon `_inherit` extension (`financeRiskExtension` on `finance.invoice`), `smartButtons`, `searchFilters`, `actions`, and flat `navigation` items (`order: 1..11`). | **Flat IA ceiling:** Addon manifests only declare flat `navigation[]` items with integer `order`, with no `surfaceId` or `domainGroup` slot, causing sidebar bloat as new addons arrive. |

---

## 3. Critical Findings (Prioritized by Severity)

### P0 — Functional Integrity & Trust Defects

1. **Cosmetic-Only Workspace Switching (`activeWorkspaceId`)**
   - **Evidence:** `apps/ops/src/App.tsx:74,664-665` and `LeftSidebar.tsx:234`.
   - **Impact:** Users click "Engineering", "Finance", or "Growth" expecting scoped tasks, pipelines, and agents, yet every KPI, record list, workflow, and activity item remains identical company-wide data. Furthermore, `addon-base` (`packages/addon-base/src/index.ts:406-413`) only seeds workspaces for `rocksoul-dx`, leaving `novalabs` and `hyperion-ops` with zero workspaces.
   - **Resolution:** Separate **Tenant Isolation (`companyId`, enforced by `ir.rule`)** from **Workspace Lens (`workspaceId`, declarative scope preset filtering domain navigation, default surface, department/orgUnit domains, and agent roster)**.

2. **Zero URL State & Broken Browser Navigation**
   - **Evidence:** `apps/ops/src/App.tsx:66-92`.
   - **Impact:** Refreshing the browser, sharing a link to invoice `INV-0027`, or pressing Back returns the user to `Command Center`, breaking enterprise multi-tab workflows.

3. **Zero Frontend & Accessibility Test Coverage**
   - **Evidence:** All 10 existing `*.test.ts` files target backend/contract/governance tooling; `apps/ops` and `packages/ui` have 0 automated tests.
   - **Impact:** Regressions in `MetadataModelView`, RBAC UI gating, keyboard navigation, and workspace state transitions cannot be caught by `npm run gate:local` or `ci-gate.yml`.

### P1 — Information Architecture, Density & Visual Clutter Defects

4. **Four-Way Navigation Duplication & Quadruple Brand Repetition**
   - **Evidence:** `TopBar.tsx:110-118,203-275,396-486`, `LeftSidebar.tsx:106-143,180-213`, `CommandCenterStage.tsx:195-370`, `ExecutiveOverview.tsx:76-101`.
   - **Impact:** Users see the CRAFT logo up to 4 times simultaneously and encounter the same destinations (`Corpus`, `Governance`, `Audit`, `Admin`, `Addons`) in 4 separate menus, while `Command Center` and `Executive Overview` compete as dual home pages.

5. **Persistent RightRail Layout Squeeze & Double Right Rails**
   - **Evidence:** `App.tsx:853-864`, `RightRail.tsx:1-305`, `MetadataFormView.tsx:620-810`.
   - **Impact:** Permanently reserves `308px` on every operational model view, crushing Kanban boards and dense financial tables and placing `RightRail` directly beside `ChatterAuditPanel` on Form views.

6. **WCAG 2.2 AA & European Accessibility Act (EAA) Non-Compliance**
   - **Evidence:** `Primitives.tsx:80-141` (`ModalFrame` lacks focus trap and focus return), `OpsModals.tsx` (`CommandPaletteModal` has no arrow-key selection), `TopBar.tsx` (custom popovers lack roving focus), `MetadataModelView.tsx` (HTML5 DnD Kanban has no keyboard move alternative).
   - **Impact:** Fails WCAG 2.2 AA (2.1.1 Keyboard, 2.4.3 Focus Order, 2.4.11 Focus Not Obscured, 2.5.7 Dragging Movements) and blocks EU enterprise procurement under the EAA (effective June 28, 2025).

### P2 — Design System, Performance & Technical Debt

7. **Design Token Bypass (Raw Hex Sprawl)**
   - **Evidence:** Raw hex values (`#07090E`, `#080B12`, `#0D1019`, `#121622`, `#D4FF00`) hardcoded across `apps/ops/src/components/*` and `packages/ui/src/metadata/*` instead of consuming `packages/design-tokens/src/tokens.css`.
   - **Impact:** Prevents systematic contrast auditing, density modes, high-contrast accessibility themes, or visual DNA evolution without editing hundreds of class strings.

8. **Unvirtualized Lists & Heavy Unoptimized Static Assets**
   - **Evidence:** `MetadataModelView.tsx` renders up to `limit: 200` rows/cards directly into DOM; `AuditTrailView.tsx` and `CorpusExplorerTab.tsx` render full lists unvirtualized; `src/assets/images/` ships 3.1 MB of unoptimized JPEGs (`hero_cyber_core_bg` alone is 1.2 MB).

9. **Unwired Metadata Expressions & Hardcoded Domain Assumptions**
   - **Evidence:** `packages/contract/src/types.ts:76-78` defines `readonlyExpr`, `invisibleExpr`, `requiredExpr`, but `MetadataFormView.tsx` never evaluates them; `ChatterAuditPanel.tsx:34` hardcodes due date `'2026-12-28'`; `AdminConsoleView.tsx:587` omits `'hyperion-ops'`; `CorpusView` mixes Indonesian and English strings without a locale toggle; `OpsModals.tsx:746` displays stale `v1.0.0`.

---

## 4. Strengths to Explicitly Preserve

Any next-generation CRAFT experience MUST preserve — never discard — these proven architectural assets:
1. **Declarative Metadata & ORM Parity (`@craft/orm-engine` + `MetadataModelView` / `MetadataFormView`):** 6 view modes (`list`, `form`, `kanban`, `pivot`, `graph`, `schema`), server-side `webSearchRead` / `readGroup` / `onchange` / `webSave`, `smartButtons`, `ir.attachment`, and `mail.thread` Chatter.
2. **Addon Extensibility & `_inherit` Composition:** Cross-addon model extensions (verified in `addon-intelligence` extending `finance.invoice`) and zero-coupling package boundaries enforced by `governance/policy.json`.
3. **Real-Time Multi-Company Security & Corpus Runtime Gate:** `ir.rule` tenant isolation, SSE live stream updates (`subscribeEvents`), and human-in-the-loop Gemini agent approval workflows gated by `@craft/divine-corpus` (aligned with EU AI Act Article 14 & Article 50).
4. **Unified Client SDK (`@craft/sdk`) & Monorepo Discipline:** Single typed client boundary between `apps/ops` and `apps/api`.
