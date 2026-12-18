# AGENTS.md — CRAFT Company OS Autonomous Engineering Constitution

This repository is governed for both human engineers and autonomous coding agents (Claude, Codex, OpenCode, ACP). Every change MUST comply with these rules and pass the automated **Local Gate** and **CI Gate**.

## 1. Repository Topology & Non-Negotiable Boundaries

- `apps/api`: Express REST API + MikroORM v7 `AddonKernel`. Never imports React or `@craft/ui`.
- `apps/ops`: React + Vite Operations Console. Never imports `@craft/api`, `@craft/addon-*`, or `@mikro-orm/*`.
- `packages/contract`: Shared DTOs, Metadata UI DSL, and Governance JSON Schemas. Zero imports from `apps/*`, `packages/ui`, or `packages/addon-*`.
- `packages/divine-corpus`: Executable 4-scripture corpus dataset (Al-Qur'an primary + Taurat, Zabur, Injil complementary), 8-node Divine ↔ Enterprise Ontology graph, and 8×5 Domain Scoring Matrix engine. Depends only on `@craft/contract`.
- `packages/design-tokens`: Centralized theme tokens & CSS variables. Zero internal dependencies.
- `packages/ui`: Centralized React primitives & `<MetadataModelView />`. Depends only on `@craft/contract` and `@craft/design-tokens`.
- `packages/addon-*`: Self-contained Odoo-style domain modules exporting MikroORM `EntitySchema`s, `ModelMetadata`, seeders, and declarative row actions.

Full boundary enforcement policy is machine-checked from `governance/policy.json`.

## 2. Mandatory Rulebooks (`.agents/rules/`)

Before modifying code, autonomous agents MUST consult:

1. `.agents/rules/01-monorepo-boundaries.md` — Import graph enforcement & package isolation.
2. `.agents/rules/02-addon-and-mikroorm.md` — Odoo-style `AddonModule` contracts, `EntitySchema` rules, allowlist validation.
3. `.agents/rules/03-plan-task-protocol.md` — Bidirectional `PLAN-YYYY-NNN` ↔ `TASK-YYYY-NNN` JSON ledger & UTC timestamp discipline.
4. `.agents/rules/04-security-and-gates.md` — Security invariants, zero-bypass Local Gate, and autonomous CI Gate.
5. `.agents/rules/05-strategic-intelligence-and-planning.md` — Mandatory 8-stage Evaluation, Inventory, Audit, 6-Source Research (GitHub Trending, Al-Qur'an, Worldwide News, Research Papers, Competitors, New Opportunities), Deep Insight, and Roadmap Planning protocol.
6. `.agents/rules/06-divine-corpus-and-scoring-matrix.md` — Mandatory Divine Corpus (`Al-Qur'an` primary + `Taurat`/`Zabur`/`Injil` complementary), 8-Node Ontology binding (`ONT-*`), and 8×5 Domain Scoring Matrix compliance (`>= 75/100`) for every Plan, Task, and Agent action.

## 3. Repeatable Agent Skills (`.agents/skills/`)

- `.agents/skills/create-addon/SKILL.md` — Scaffold a compliant `packages/addon-*` module.
- `.agents/skills/write-adr/SKILL.md` — Author a numbered Architecture Decision Record under `docs/adr/`.
- `.agents/skills/run-enterprise-gates/SKILL.md` — Execute docs indexing, governance validation, Local Gate, and CI Gate.
- `.agents/skills/strategic-audit-and-planning/SKILL.md` — Execute the permanent 8-stage evaluation, audit, 6-source research (incl. competitors & new opportunities), and Plan ↔ Task cycle.
- `.agents/skills/corpus-grounded-scoring/SKILL.md` — Query the 4-scripture corpus, resolve ontological controls, evaluate work items on the 8×5 Scoring Matrix, and attach verified `corpusRef` bindings.

## 4. Autonomous Delivery Protocol (Plan ↔ Task ↔ Corpus ↔ Gate)

1. **Plan & Corpus First**: Every non-trivial change is tracked under `governance/plans/PLAN-YYYY-NNN.json` with linked tasks under `governance/tasks/TASK-YYYY-NNN.json`, each carrying a verified `corpusRef` (`QUR-*` primary anchor + `ONT-*` ontology + deterministic `scoringMatrix >= 75/100`).
2. **Timestamp Discipline**: All timestamps MUST be ISO-8601 UTC (`YYYY-MM-DDTHH:mm:ssZ`). `updatedAt >= createdAt`, and `done` tasks MUST include `completedAt` + `gateEvidence`.
3. **Docs Index Freshness**: After creating or editing any Markdown file under `docs/` or `.agents/`, run `npm run docs:index` so `docs/index.json` and `docs/INDEX.md` stay synchronized.
4. **Local Gate Before Commit**: Run `npm run gate:local` before committing or opening a PR.
5. **CI Gate Before Merge/Release**: Pull requests and releases are gated autonomously by `.github/workflows/ci-gate.yml` (`npm run gate:ci`).
