---
id: DOC-UI-VISUAL-DNA
title: CRAFT Visual DNA — Industrial Editorial × Experimental Computing × Character Presence
category: architecture
status: Active
updatedAt: "2026-12-18"
owners:
  - craft-design-systems
  - craft-architecture
adrRefs:
  - ADR-0004
  - ADR-0011
planRefs:
  - PLAN-2026-010
corpusAnchors:
  - QUR-067-003
  - QUR-016-090
  - QUR-083-001
  - INJ-MAT-07-12
---

# CRAFT Visual DNA — Industrial Editorial × Experimental Computing × Character Presence

**Design Thesis:** CRAFT is neither a sterile grey enterprise ERP nor a neon-drenched gaming HUD. Its visual identity fuses **Industrial Editorial** precision (architectural grids, crisp 1px hairlines, authoritative tabular typography, restrained negative space), **Experimental Computing** tactility (high-contrast obsidian surfaces, deliberate chamfered structural accents, crisp monospaced telemetry), and **Disciplined Anime/Cartoon Character Presence** (expressive, state-driven AI companions confined strictly to designated presence zones — never polluting transactional data).

---

## 1. Visual Pillar Synthesis

| Pillar | What CRAFT Adopts | What CRAFT Explicitly Rejects |
| :--- | :--- | :--- |
| **Industrial Editorial** | Structural 1px grid rules, generous breathing room around headings, disciplined typographic scale (`Space Grotesk` + `Inter` + `JetBrains Mono`), right-aligned `tabular-nums` in financial/telemetry columns, clear surface elevation steps | Generic SaaS rounded-pill soup, soft pastel gradients, decorative KPI sparklines without scales, marketing hero banners inside workspace apps |
| **Experimental Computing** | Deep graphite/obsidian surfaces, surgical acid-lime (`#D4FF00`) primary focus/action signal, cyan telemetry indicators, subtle 8px architectural corner chamfers reserved for hero containers and active command frames, keyboard shortcut keycaps (`⌘K`, `1–5`) | Unreadable CRT scanlines, permanent hazard-stripe filler bars (`.hazard-stripes-*`), glowing neon box-shadows on every card, 1.2 MB background wallpapers behind operational widgets |
| **Anime / Cartoon Character Presence** | Expressive state-reactive AI companions (`CRAFT Bot` & department agent avatars) with clear visual mood states (`idle`, `thinking`, `working`, `verified`, `alert`) that humanize autonomous orchestration and onboarding | Mascot stickers on invoices or audit logs, busy 120Hz particle fireworks during data entry, anime landing-page clichés, more than one animated character visible in a single viewport |

---

## 2. Color System & Semantic Token Architecture

All UI components MUST consume CSS custom properties exported by `@craft/design-tokens` (mapped into Tailwind CSS 4 via `@theme`). Hardcoded hex strings (`bg-[#0D1019]`, `text-[#D4FF00]`) in `apps/ops` and `packages/ui` are prohibited in new/refactored code.

### Surface Elevation Ramp (Dark Industrial Primary Theme)

| Semantic Token | Hex Value | Contrast Role & Usage |
| :--- | :--- | :--- |
| `--craft-surface-canvas` | `#07090E` | Deepest viewport floor (Canvas, Observatory backdrop, Rail base) |
| `--craft-surface-base` | `#0C0F17` | Primary workspace stage and main containers |
| `--craft-surface-elevated` | `#121723` | Cards, table headers, Inspector drawer, active panels |
| `--craft-surface-interactive` | `#192030` | Hover states, selected rows, input fields, dropdown surfaces |
| `--craft-surface-overlay` | `#0A0D14E6` | Modal/Drawer backdrop scrim (`90%` opacity + `backdrop-blur-sm`) |

### Border & Hairline Hierarchy

| Semantic Token | Value | Usage |
| :--- | :--- | :--- |
| `--craft-border-subtle` | `rgba(148, 163, 184, 0.12)` | Hairline structural dividers, table row rules, grid lines |
| `--craft-border-default` | `rgba(148, 163, 184, 0.22)` | Panel outlines, input borders, button frames |
| `--craft-border-strong` | `rgba(226, 232, 240, 0.36)` | Focused inputs, active table headers, selected Canvas nodes |

### Typography Contrast Ramp (WCAG 2.2 AA Verified on `#0C0F17` / `#121723`)

| Semantic Token | Hex Value | Min Contrast on `#121723` | Usage |
| :--- | :--- | ---: | :--- |
| `--craft-text-primary` | `#F4F7FB` | `16.4 : 1` (AAA) | Primary titles, table values, form inputs, active labels |
| `--craft-text-secondary` | `#A9B4C7` | `8.5 : 1` (AAA) | Subtitles, metadata labels, helper copy, inactive tabs |
| `--craft-text-muted` | `#7C889E` | `4.9 : 1` (AA) | Timestamps, secondary column hints, disabled chrome (upgraded from low-contrast `slate-500` which failed AA on `#0D1019`) |
| `--craft-text-inverse` | `#07090E` | `15.6 : 1` on `#D4FF00` | Text on acid-lime primary action buttons |

### Semantic Signal & Accent Palette

| Semantic Token | Hex Value | Reserved Meaning (Strict Discipline) |
| :--- | :--- | :--- |
| `--craft-accent-primary` | `#D4FF00` | Primary CTA, active focus ring (`2px`), active surface indicator, Grade S Corpus anchor |
| `--craft-accent-telemetry` | `#22D3EE` | AI Agent live state, Ontology nodes, Canvas data flow edges, Info highlights |
| `--craft-accent-positive` | `#34D399` | Healthy subsystems, Approved/Paid/Completed states, Passing gates |
| `--craft-accent-warning` | `#F59E0B` | Pending approvals, Attention thresholds (`>80%`), Financial ledger highlights |
| `--craft-accent-critical` | `#FF2E7E` | Destructive actions, Blocked Corpus verdicts, Error states, Escalations |
| `--craft-accent-violet` | `#A78BFA` | Complementary Zabur scripture badges, Studio schema/extension markers |

**High-Contrast & Light-Editorial Readiness:** Because every component binds to semantic `--craft-*` tokens, adding a `[data-theme="high-contrast"]` (WCAG AAA borders and `#000000` floor) or future `[data-theme="paper-editorial"]` light mode requires only a token override sheet in `@craft/design-tokens` with zero component edits.

---

## 3. Typography System

Preserve CRAFT's proven 3-font stack (`index.html` / `packages/design-tokens/src/tokens.css`), enforced via strict role tokens:

| Role | Font Family | Size / Line-Height | Weight & Tracking | Strict Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display / Surface Title** | `Space Grotesk` | `20px–24px` / `1.2` | `700`, `-0.02em` | Surface header title, Modal titles, Key Hero KPI numerals |
| **Section / Panel Heading** | `Space Grotesk` | `14px–15px` / `1.3` | `600`, `-0.01em` | Panel headers, Inspector entity titles, Canvas group headers |
| **UI Body / Form Input** | `Inter` | `13px–14px` / `1.45` | `400–500`, `0` | Table cells, form fields, Chatter notes, descriptions |
| **UI Label / Micro-Header** | `JetBrains Mono` | `11px` / `1.3` | `600`, `+0.06em`, uppercase | Column headers, section eyebrows, surface codes (`01 DECK`), metadata field types |
| **Data / Code / Currency** | `JetBrains Mono` | `12px–13px` / `1.4` | `500`, `tabular-nums` | Invoice amounts, latency ms, corpus scores (`94.8`), IDs (`INV-0027`, `QUR-002-282`), git branches |

**Legibility Floor:** No readable UI prose or interactive button label may drop below `11px` (replacing current `9px` and `10px` labels in `LeftSidebar`, `RightRail`, and `MetadataModelView`).

---

## 4. Grid, Spacing, Density & Corner Language

### Spacing & 4px Architectural Scale
- Base rhythm: `4px` unit (`4, 8, 12, 16, 20, 24, 32`).
- Outer surface stage padding: `16px` (`compact`) or `20px` (`comfortable`) on desktop; `12px` on mobile.
- Inter-panel gutter: `12px` across Command Deck bento grid and Observatory splits.
- Touch / Pointer Target Floor: Minimum `32px` height for desktop dense controls; `44px` minimum on coarse pointers (`@media (pointer: coarse)`) per WCAG 2.2 SC 2.5.8.

### Dual Density Modes (User & Surface Aware)
- **`comfortable` (Default for Command Deck, Studio, Forms):** Table row height `40px`, panel padding `16px`, form field height `36px`.
- **`compact` (Optional toggle for Workbench Tables, Audit Logs, ACL Matrices):** Table row height `32px`, panel padding `12px`, form field height `32px`. Controlled via `[data-density="compact"]` on root shell without duplicating components.

### Disciplined Corner Geometry (Eliminating Chaotic Mixing)
| Element Category | Corner Treatment | Rationale |
| :--- | :--- | :--- |
| **Primary Frames, Command Deck Priority Cards, Active Inspector Header** | `6px` crisp radius OR optional `8px` top-right architectural chamfer (`--craft-radius-chamfer`) | Preserves CRAFT's industrial signature selectively where it signals structural authority |
| **Standard Panels, Cards, Form Inputs, Buttons, Dropdowns** | `6px` (`--craft-radius-md`) | Clean, technical, scannable — never bloated `rounded-2xl` consumer bubbles |
| **Badges, Status Chips, Keycaps (`⌘K`), Table Tags** | `4px` (`--craft-radius-sm`) | Zero pill bloat; sharp editorial tags with subtle `1px` tinted border |
| **Avatars & Status Dots** | `4px` squircle for Agent/User avatars; `9999px` circle ONLY for `6px–8px` live status indicators | Immediately distinguishes status lights from tags and buttons |

---

## 5. Elevation, Shadows & Lighting Discipline

- **Primary depth cue is Surface Tone + 1px Hairline Border**, NOT blurred drop shadows.
- **No decorative neon glows** on static cards, KPIs, or sidebar links.
- **Permitted lighting accents (maximum 3 uses):**
  1. **Keyboard Focus Ring:** Crisp `2px solid var(--craft-accent-primary)` with `2px` offset (`focus-visible` only — WCAG 2.2 SC 2.4.11 & 2.4.13 compliant).
  2. **Overlay Elevation Shadow:** Modals, Popovers, Command Palette, and slide-over Inspector use `--craft-shadow-overlay` (`0 16px 40px rgba(0, 0, 0, 0.55)`) plus `1px solid var(--craft-border-strong)`.
  3. **Active Telemetry Pulse:** Subtle `6px` status dot pulse ONLY for genuinely active SSE streams or currently executing AI agents (automatically disabled under `prefers-reduced-motion`).

---

## 6. Motion & Micro-Interaction Specification

Powered by `motion/react` inside `<MotionConfig reducedMotion="user">` with `<LazyMotion features={domAnimation} strict>`:

| Interaction Type | Duration & Easing | Implementation Rule |
| :--- | :--- | :--- |
| **Micro-Feedback (Hover, Press, Toggle)** | `120ms`, `cubic-bezier(0.2, 0, 0, 1)` | CSS transitions preferred for hover/color; Motion reserved for mount/layout transitions |
| **Drawer / Inspector Slide-Over** | `200ms` enter / `160ms` exit, crisp spring (`stiffness: 420, damping: 36`) | GPU-composited `transform` + `opacity` only; zero `width` animation thrashing |
| **Surface Switch & Tab Indicator** | `160ms` opacity crossfade + `layoutId` underline slide | Instantaneous feel; never block pointer input during transition |
| **Command Palette & Modal Dialog** | `150ms` scale (`0.98 → 1`) + opacity | Focus lands immediately inside search input via React Aria `Dialog` |
| **Reduced Motion Mode** | `0ms` / opacity-only instant state swap | Mandatory honor of OS `prefers-reduced-motion: reduce` AND in-app Studio toggle |

---

## 7. Iconography, Illustrations & Character Presence Layer

### Iconography
- Standardize on `lucide-react` (already installed) at `16px` (`strokeWidth: 1.75`) for navigation/buttons and `14px` (`strokeWidth: 1.75`) inside dense table toolbars.
- Retire ad-hoc inline SVGs except for the canonical geometric `CraftHexLogo` (`packages/ui/src/primitives/CraftLogo.tsx`) and custom vector agent companions.

### Anime / Cartoon Character Presence Policy (Where Allowed vs Prohibited)
CRAFT's character layer gives autonomous operations memorable warmth and immediate state legibility without turning the OS into a novelty game:

- **ALLOWED Presence Zones (Strict Cap: Max 1 Animated Character per Viewport):**
  1. **Command Deck — Lead Companion Briefing Badge (`48px–64px`):** Displays `CRAFT Bot` / `Executive Assistant` reflecting live system posture (`nominal`, `attention`, `agent_working`, `gate_verified`).
  2. **Agent Inspector Drawer Header (`56px`):** Displays the selected department agent's illustrated portrait reacting live to Gemini prompt dispatch (`listening` → `thinking` → `proposing` → `approved` / `blocked`).
  3. **Empty States & First-Run Onboarding (`96px–120px`):** Warm, expressive illustrated spot companion guiding the user to create their first record, workflow, or workspace.
  4. **Studio → Presence Configurator:** Preview canvas where admins choose between `Illustrated Companion`, `Geometric Monogram`, or `Minimal Icon` mode per workspace.
- **STRICTLY PROHIBITED Zones:**
  - Inside `MetadataModelView` data tables, financial invoice rows (`finance.invoice`), or `MetadataFormView` inputs.
  - Inside `Observatory → Audit Trail` diffs, `Governance` compliance tables, or `Studio → Security` ACL / `ir.rule` matrices.
  - Inside persistent sidebars (retiring the permanent `165px` RockSoul DX cassette card from `LeftSidebar` — move workspace branding/theme to Studio and a compact Topbar organization badge).
  - Running ambient 60–120fps looping particle effects behind readable text.

### Character Rendering Tier Strategy
- **Tier 1 (Default, Phase UI-01–UI-03, 0 KB WASM):** Bespoke layered SVG character rigs animated cleanly via `motion/react` state variants (`idle`, `thinking`, `working`, `alert`, `celebrate`) — crisp at every DPI, instant load, zero licensing fees, zero watermark.
- **Tier 2 (Optional Lazy Upgrade, Phase UI-04+):** State-machine `.riv` files loaded asynchronously via `@rive-app/react-canvas` (self-hosted WASM) ONLY inside the Companion/Inspector slot when Rive Studio export licensing is provisioned, falling back seamlessly to Tier 1 SVG rig on reduced motion or offline/CSP environments.

---

## 8. Empty, Loading, Error & Verification States

- **Loading States:** Structural skeleton rows matching exact table column widths and bento card heights (never a blank screen or centered spinner inside a dense table). Subtle `1px` top progress shimmer during background `webSearchRead` / SSE re-sync.
- **Empty States:** Clear structural icon or Tier-1 companion spot (`Workbench` / `Canvas`), one-line diagnostic explanation (distinguishing *"No records exist yet"* vs *"No records match active filter / Workspace: Finance"*), and one primary action button (`Create Record` or `Reset Filters`).
- **Error & Corpus-Blocked States:** Inline non-destructive alert banner displaying exact reason code (e.g., `ACL Denied`, `Corpus Gate < 75/100`, `Network Offline`) with direct remediation action (`Inspect Rule`, `View Corpus Feedback`, `Retry`).
- **AI Transparency Disclosures (EU AI Act Art. 50 Alignment):** Every AI-generated summary, proposed action, or agent-authored Chatter note carries a crisp high-contrast `AI` monospace badge (`--craft-accent-telemetry`) with `aria-label="AI-generated by <Agent Name>"` and a mandatory human confirmation step before mutating persistent business records.
