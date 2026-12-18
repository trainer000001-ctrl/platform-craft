---
id: DOC-UI-EXPERIENCE
title: CRAFT Experience Architecture — Five-Surface Living Workspace OS
category: architecture
status: Active
updatedAt: "2026-12-18"
owners:
  - craft-architecture
  - craft-design-systems
adrRefs:
  - ADR-0003
  - ADR-0004
  - ADR-0011
planRefs:
  - PLAN-2026-010
corpusAnchors:
  - QUR-042-038
  - QUR-067-003
  - QUR-004-058
  - INJ-LUK-14-28
---

# CRAFT Experience Architecture — Five-Surface Living Workspace OS

**Architectural Decision:** CRAFT transitions from a conventional 11-module admin dashboard with competing home views and a permanent right rail into a **Five-Surface Living Workspace OS** structured around **Command-First Spatial Clarity** and an **On-Demand Contextual Inspector**.

---

## 1. Core Experience Philosophy

CRAFT operates as a **Living Workspace OS** where human operators, structured business records, autonomous AI agents, and verifiable governance rules share a single coherent operating environment. Every screen obeys three structural invariants:

1. **One Surface, One Cognitive Job:** Every destination belongs to exactly one of five primary surfaces. No destination is duplicated across competing sidebars, topbars, hero cards, and profile dropdowns.
2. **Evidence Before Ornament:** Metrics, agent states, and corpus verdicts are backed by live ORM queries, field-level audit diffs, and SSE events — never static decorative telemetry or redundant KPI strips.
3. **Progressive Spatial Disclosure (`DISCOVER → SELECT → INSPECT → ACT → VERIFY`):** The primary canvas remains unobstructed by default; inspection drawers, agent co-pilots, and Chatter threads open in-context when an entity is selected and collapse cleanly when dismissed.

---

## 2. The Five-Surface Product Model

| Surface | Code | Primary User Intent | Replaces / Consolidates Today | Primary Viewport Layout |
| :--- | :--- | :--- | :--- | :--- |
| **01 — COMMAND DECK** | `deck` | Situational awareness, exception triage, mission orchestration, fleet supervision | Unifies `CommandCenterStage` + `ExecutiveOverview` + ambient `RightRail` widgets | Adaptive Bento Mission Grid (Priority Queue + Active Missions + Agent Fleet Strip + Resource/Treasury Pulse) |
| **02 — WORKBENCH** | `workbench` | Transactional CRUD, relational records, approvals, Kanban/Pivot/Graph analysis | All operational addon views (`Organization`, `Resources`, `Relationships`, `Finance`, `Workflow`, `Intelligence`, `Communication`, `Integrations`, `Engineering`) | Full-bleed Metadata Stage (`MetadataModelView` / `MetadataFormView`) with slim Domain Sub-Navigation |
| **03 — CANVAS** | `canvas` | Spatial thinking, workflow orchestration, agent topology, ontology & org mapping | Replaces flat cards in `OntologyGraphTab` + adds interactive Workflow DAG & Agent Topology | Interactive Infinite Graph Viewport (`@xyflow/react` + `elkjs`) with floating Lens Switcher & Node Inspector |
| **04 — OBSERVATORY** | `observatory` | System evidence, auditability, metering, health, corpus compliance & governance | Unifies `Observability OS` (`observability.health`), `AuditTrailView`, `GovernanceView`, `CorpusView` | Evidence Ledger Shell (Summary Strip + Filterable Streams / 8x5 Matrix / Diff Viewer) |
| **05 — STUDIO** | `studio` | System construction, schema/addon management, RBAC/rules, agent & workspace config | Unifies `AdminConsoleView`, `AddonRegistryModal`, Workspace editor, future View/Agent builders | Two-Pane Builder Shell (Registry Tree + Configuration/Preview Editor) |

### Detailed Surface Blueprints

#### 01 — COMMAND DECK (`route: /deck`)
Replaces both `CommandCenterStage` (glowing pedestal duplicating 9 sidebar modules) and `ExecutiveOverview` (duplicating KPIs and AI Agents).
- **Zone A — Context & Attention Bar:** Active Organization + active Workspace Lens + live Exception Pills (e.g., `1 Subsystem Attention: EU-West 84%`, `2 Pending Approvals`). Clicking an exception opens its actionable inspector or jumps directly to the filtered Workbench/Observatory record.
- **Zone B — Active Missions & Workflow Stream (Left 7 cols):** High-signal cards for in-flight company workflows (`workflow.pipeline`) and engineering delivery jobs (`engineering.job`) with inline one-click `Advance Step` / `Inspect` actions — zero redundant module launcher tiles.
- **Zone C — Agent Fleet & Presence Strip (Right 5 cols):** Live roster of `intelligence.agent` personas with compact state indicators (`Online`, `Working`, `Busy`, `Paused`), current task line, and **CRAFT Lead Companion** presence slot (max 1 animated character). Clicking any agent opens the on-demand **Agent Inspector Drawer** to dispatch live Gemini tasks or review Corpus-gated proposals.
- **Zone D — Operational Pulse & Verified Ledger Activity (Bottom 12 cols):** Compact 4-metric strip (Revenue/Treasury, Active Accounts, Resource Utilization, Corpus Compliance Grade) alongside a live SSE-fed Activity Stream filterable by `All / Business / Agent / System`.

#### 02 — WORKBENCH (`route: /workbench/:model/:recordId?`)
The operational heart of CRAFT. Preserves 100% of `@craft/ui`'s metadata-driven engine (`MetadataModelView`, `MetadataFormView`, `MetadataPivotGraphView`, `ChatterAuditPanel`) while removing layout friction:
- **Zero Permanent Right Rail:** Reclaims `308px` of horizontal space so List tables, 4-column Kanban boards, Pivot tables, and Graphs breathe naturally at `1280px–1920px`.
- **Domain Grouping Sub-Rail (collapsible `200px` inside Workbench only, or top domain tabs on narrow viewports):** Organizes addon models cleanly without duplicating global navigation:
  - *People & Accounts*: Organization (`organization.unit`), Relationships / CRM (`relationships.account`), Communication (`communication.thread`)
  - *Finance & Assets*: Finance & Billing (`finance.invoice`), Resources & Inventory (`resources.asset`)
  - *Delivery & Automation*: Workflows (`workflow.pipeline`), Engineering (`engineering.job`), Integrations (`integrations.connector`), AI Agents (`intelligence.agent`)
- **Single Unified Record Form:** When opening a record (`recordId`), `MetadataFormView` owns the full stage with a collapsible right-docked **Record Inspector / Chatter** tab (`Chatter`, `Attachments`, `Relations & Audit`). No double right rails.

#### 03 — CANVAS (`route: /canvas/:lens`)
CRAFT's dedicated spatial orchestration surface (lazy-loaded `@craft/canvas` bundle so other surfaces pay 0 KB):
- **Four Live Data Lenses** (switched via top lens bar, all hydrated from real CRAFT APIs):
  1. **Workflow DAG Lens:** Visualizes `workflow.pipeline` and `workflow.pipeline.step` (`One2many`) as interactive directed graphs with live progress states and step-advancement triggers.
  2. **Agent Topology Lens:** Maps `intelligence.agent` nodes, `engineering.job` providers (`Claude`, `Codex`, `OpenCode`, `ACP`), and target ORM models (`ALLOWED_AGENT_TARGET_MODELS`) showing live dispatch edges and Corpus Gate checkpoints.
  3. **Divine Ontology Lens:** Replaces the static 2-column card list in `OntologyGraphTab.tsx` with an interactive force/layered graph connecting `4 Scriptures (24 entries)` → `8 Ontology Nodes (ONT-*)` → `8 Enterprise Domains` → `Active CRAFT Models`.
  4. **Organization & Relational Map Lens:** Visualizes `organization.unit` parent hierarchies (`parentUnitId`) linked to accounts (`relationships.account`) and active pipelines.
- **Semantic Zoom:** Zoomed out (`< 0.6x`) shows compact status/title blocks; default (`0.6x–1.1x`) shows owner, progress, and health badges; zoomed in (`> 1.1x`) reveals metrics, corpus citations, and quick action buttons.

#### 04 — OBSERVATORY (`route: /observatory/:section`)
Unifies every system-of-evidence and compliance capability under a clean analytical frame:
- **Health & Telemetry (`health`):** Live `observability.health` subsystems, latency/uptime trends, SSE connection event stream, and one-click `Rebalance & Resolve`.
- **Audit & Lineage (`audit`):** Unified Decision Audit (Corpus-gated verdicts) + Field-Level Audit Trail (`ir.audit.log` before/after diffs) with cross-linking directly back to the source Workbench record.
- **Governance Ledger (`governance`):** Plan ↔ Task bidirectional graph, Gate Execution history (`Local Gate` / `CI Gate`), and Monorepo Boundary status.
- **Corpus Matrix (`corpus`):** 4-Kitab Explorer (`Al-Qur'an` primary + `Taurat`, `Zabur`, `Injil` complementary), 8×5 Domain Scoring Matrix, and live Work Evaluator (`POST /api/v1/corpus/evaluate`) with explicit `EN / ID` locale selector to resolve current bilingual copy mixing.

#### 05 — STUDIO (`route: /studio/:section`)
Promotes scattered administration modals and config panels into a coherent builder and governance workspace:
- **Addon & Model Registry (`addons`):** Upgrades `AddonRegistryModal` into a full catalog showing installed addons, load-order DAG, `_inherit` model extensions (e.g., `addon-intelligence` extending `finance.invoice`), and live `ModelMetadata` schema previews.
- **Security & Access Studio (`security`):** Structured tabs from `AdminConsoleView` — Users (`res.users`), Groups (`res.groups`), Model ACL Matrix (`ir.model.access`), and Record Rules (`ir.rule`), fixing the hardcoded 2-company bug by dynamically loading `organizations` from bootstrap.
- **Automation & Numbering (`automation`):** `ir.sequence` numbering templates and `ir.cron` scheduled jobs with one-click run history.
- **Workspace & Agent Studio (`workspaces`):** Configure **Workspace Scopes** (defining scoped domains, pinned views, default surface, and assigned agents) and customize AI agent directives and character presence preferences (`Minimal / Expressive / Reduced Motion`).

---

## 3. Recommended Layout Architecture & Trade-Off Analysis

### Evaluated Spatial Shell Options
| Option | Structure | Trade-Offs | Verdict |
| :--- | :--- | :--- | :--- |
| **A. Legacy 3-Column Fixed Shell** (Current) | `222px` Left Sidebar + Center + `308px` Permanent Right Rail | Severe horizontal squeeze on tables/Kanban; double right rails on Forms; duplicated nav | **REJECT** |
| **B. Top-Nav Only (Linear/Vercel Hybrid)** | Topbar with 5 surface tabs + full-width main canvas | Clean width, but forces deep nested dropdowns for 9+ Workbench addons and lacks quick Workspace/Surface spatial memory | **REJECT** |
| **C. Adaptive Surface Rail + Slim Top Context Bar + On-Demand Inspector** | `64px` Icon Surface Rail (expandable to `216px` via toggle/hotkey `[`) + `48px` Top Context & Command Bar + Fluid Primary Stage + `0px` Default / `380px` On-Demand Right Inspector Drawer | Maximizes stage width (`1376px` available on `1440px` screen vs `870px` today — **+58% usable width**); eliminates dual rails; keeps 5 surfaces 1 click away; adapts smoothly to tablet/mobile bottom bar | **RECOMMENDED (SINGLE CHOSEN DIRECTION)** |

### Exact Layout Geometry (Desktop `>= 1280px`)
```text
┌──────────────────────────────────────────────────────────────────────────────────┐
│ TOP CONTEXT BAR (48px fixed height, 1px hairline bottom border)                  │
│ [CRAFT Mark] [Org Switcher ▾] / [Workspace Lens ▾]   [⌘K Search / Command...]    │
│                                      [Alerts ●] [Agent Co-Pilot] [User Avatar ▾] │
├──────┬──────────────────────────────────────────────────────────┬────────────────┤
│ RAIL │ PRIMARY SURFACE STAGE (Fluid 100%, min-w-0)              │ ON-DEMAND      │
│ 64px │                                                          │ INSPECTOR      │
│ (or  │  • 01 Command Deck  → Adaptive 12-col Mission Grid       │ (0px closed;   │
│ 216) │  • 02 Workbench     → Optional 200px Domain Sub-Rail +   │  380px open    │
│      │                       Full-width MetadataModel/FormView  │  as overlay or │
│ [01] │  • 03 Canvas        → Edge-to-edge @xyflow/react stage   │  split pane on │
│ [02] │  • 04 Observatory   → Tabbed Evidence & Matrix stage     │  >= 1440px)    │
│ [03] │  • 05 Studio        → Registry Tree + Config Editor      │                │
│ [04] │                                                          │ Hosts:         │
│ [05] │                                                          │ • Agent Runner │
│      │                                                          │ • Record Quick │
│ [⌘K] │                                                          │   Inspect      │
│ [◧]  │                                                          │ • Canvas Node  │
└──────┴──────────────────────────────────────────────────────────┴────────────────┘
```

### Responsive Breakpoint Behavior
- **Ultrawide (`>= 1536px`):** Surface Rail defaults expanded (`216px`) or user-pinned; On-Demand Inspector can dock side-by-side (`380px`) without squeezing Workbench tables below `940px`.
- **Desktop (`1280px–1535px`):** Surface Rail defaults compact (`64px` icon + tooltip + numeric shortcut `1–5`); On-Demand Inspector slides over cleanly with subtle scrim; Workbench Domain Sub-Rail collapses to a horizontal pill-free underlined domain bar on request.
- **Tablet (`768px–1279px`):** Surface Rail stays `56px` compact; Workbench Sub-Rail becomes a top horizontal domain switcher; Inspector opens as a slide-over sheet (`400px`); Kanban scrolls horizontally with column snap.
- **Mobile (`< 768px`):** Left Rail converts to a fixed `56px` **5-Surface Bottom Navigation Bar**; Top Context Bar keeps Org/Workspace switcher + `⌘K` search button + Alerts; Metadata tables switch automatically to compact stacked record cards; Inspector opens as a full-height sheet.

---

## 4. Core Interaction Loop: `DISCOVER → SELECT → INSPECT → ACT → VERIFY`

Every operational and AI-assisted flow across all five surfaces follows one predictable 5-stage interaction grammar:

1. **DISCOVER** — Locate signals via **Command Deck** exception queues, **Global Command Palette (`⌘K`)** (unified fuzzy search across surfaces, models, records, agents, and commands), **Workbench** faceted search/filters, or **Canvas** visual topology.
2. **SELECT** — Choose a record, workflow, agent, or graph node. Selection highlights crisply with a `1px` semantic accent outline (`--craft-accent-primary`) and updates URL route/search state (`/workbench/finance.invoice/fin-1?org=rocksoul-dx&ws=finance`) so context is shareable and Back-button safe.
3. **INSPECT** — Open the **On-Demand Inspector Drawer** (or full `MetadataFormView` for deep editing) showing structured properties, relational links (`Many2one` / `smartButtons`), Chatter history, and live AI context without losing spatial orientation on the parent surface.
4. **ACT** — Execute declarative ORM actions (`Approve & Settle`, `Advance Step`, `Rebalance & Resolve`), inline edits (`webSave` + `onchange`), or **Human-in-the-Loop AI Agent Dispatches** (review proposed action payload + Corpus compliance score before clicking `Apply`).
5. **VERIFY** — Receive immediate confirmation via non-blocking toast + live SSE refresh + clickable deep-link into **Observatory → Audit Trail** showing the persisted `ir.audit.log` field diff and `DecisionAudit` corpus verdict (`QUR-*` / `ONT-*` / Score).

---

## 5. Functional Workspace Semantics (Fixing `activeWorkspaceId`)

To eliminate the current cosmetic-only workspace bug without violating multi-company `ir.rule` isolation:

1. **Two Distinct Context Axes in Top Context Bar:**
   - **Organization (`companyId`):** Hard security boundary enforced server-side by `rule-multi-company-global` (`[['companyId', '=', '$companyId']]`). Switching organization triggers `POST /api/v1/auth/company`, flushes cached records, and reloads company-scoped workspaces.
   - **Workspace (`workspaceId`):** Functional operational scope *inside* the active organization (e.g., `Company Overview`, `Engineering`, `Finance`, `Operations`, `Growth`, `Product`).
2. **Declarative Workspace Scope Contract (`WorkspaceScopeSpec` in `@craft/contract`):**
   - Each workspace defines: `defaultSurface`, `departmentFilter?: string[]`, `orgUnitIds?: string[]`, `pinnedModels: string[]`, `agentFilter?: string[]`.
   - Selecting `Finance` workspace: (a) updates `?ws=finance` in URL, (b) scopes Command Deck missions, KPIs, and activity stream to `Finance`, (c) prioritizes `finance.invoice` and `relationships.account` in Workbench, (d) applies a visible, removable `Workspace: Finance` facet chip in `MetadataModelView` queries (`webSearchRead` domain), and (e) updates the Agent Fleet strip header from hardcoded `"AI Agents (Company)"` to `"AI Agents (Finance)"`.
   - Selecting `Company` workspace removes department scoping and displays full organization-wide state.
3. **Multi-Company Seeding Parity:** Ensure every seeded organization (`rocksoul-dx`, `novalabs`, `hyperion-ops`) receives at least a default `Company` workspace so tenant switching never renders an empty workspace switcher.

---

## 6. Addon-to-Surface Mapping (Zero Navigation Duplication)

Extend `AddonNavigationItem` in `@craft/contract` (backward-compatible optional fields) with `surfaceId` and `domainGroup`:

| Existing Addon | Models | Assigned Surface | Workbench / Surface Group | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `addon-base` | `observability.health` | `observatory` (+ `deck` summary) | Observatory → Health & Telemetry | Removes duplicate `Command Center` nav item (now Surface `01`) |
| `addon-organization` | `organization.unit` | `workbench` (+ `canvas` Org Map) | Workbench → People & Accounts | Hierarchy feeds Canvas Org Lens |
| `addon-operations` | `relationships.account`, `communication.thread`, `resources.asset`, `integrations.connector` | `workbench` | Workbench → People & Accounts (`relationships`, `communication`) / Assets & Infra (`resources`, `integrations`) | Unified under domain groups; zero topbar duplication |
| `addon-finance` | `finance.invoice`, `finance.invoice.line` | `workbench` | Workbench → Finance & Billing | Preserves `_inherit` risk fields from `addon-intelligence` |
| `addon-workflow` | `workflow.pipeline`, `workflow.pipeline.step` | `workbench` (+ `canvas` Workflow DAG, `deck` Missions) | Workbench → Delivery & Automation | Live DAG projection in Canvas |
| `addon-engineering` | `engineering.job` | `workbench` (+ `canvas` Agent Topology) | Workbench → Delivery & Automation | Provider stats integrated into Workbench header & Deck |
| `addon-intelligence` | `intelligence.agent` | `workbench` (+ `deck` Fleet Strip, `canvas` Topology, global Inspector) | Workbench → Delivery & Automation | Agent Inspector accessible globally via Topbar button or `⌘J` |
| Core Governance / Audit / Corpus | Plans, Tasks, Audits, Corpus | `observatory` | Observatory → Governance / Audit / Corpus | Removed from Topbar chips, LeftSidebar bottom links, and Profile dropdown |
| Core Admin & Addon Registry | `res.*`, `ir.*` | `studio` | Studio → Security / Automation / Addons | Removed from Topbar chips and Profile dropdown |

### Single-Source Brand Lockup Rule
- The CRAFT hexagonal mark appears **once** in the Top Context Bar (`24px` geometric mark + compact `CRAFT` wordmark). All redundant logos in the Left Sidebar, Command Center hero backdrop, and floating badges are removed.
