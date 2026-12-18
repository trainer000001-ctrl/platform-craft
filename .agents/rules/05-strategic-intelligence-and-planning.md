# Rule 05: Strategic Intelligence, 6-Source Research & Planning Protocol

**Enforcement**: Permanently required by `governance/policy.json` (`requiredAgentRules`), `npm run govern:check`, `npm run gate:local`, and `npm run gate:ci`.

## Purpose

Every major milestone, quarterly roadmap, architectural pivot, or new product initiative in **CRAFT Company OS** MUST follow this mandatory 8-stage strategic cycle before committing new plans or building new domain addons. No roadmap may be authored in a vacuum without evidence from internal audits and external 6-pillar intelligence.

## Mandatory 8-Stage Strategic Cycle

1. **Comprehensive Evaluation (*Evaluasi Menyeluruh*)**
   - Measure delivery velocity, gate pass rates, architectural health, and alignment against prior `PLAN-YYYY-NNN` acceptance criteria.
2. **Full Workspace Inventory (*Inventarisasi*)**
   - Catalog all `apps/*`, `packages/*` (including every `packages/addon-*`), `schemas/*`, `tools/*`, `.agents/*`, `.github/workflows/*`, LOC metrics, and indexed docs.
3. **Architecture, Quality & Security Audit**
   - Inspect monorepo import boundaries, static security sinks, filesystem confinement, secret hygiene, dependency vulnerabilities, and production readiness gaps.
4. **6-Source Cross-Domain Research (*Riset Lintas-Sumber*)**
   Every strategic cycle MUST gather live, verifiable insights across ALL 6 mandatory intelligence pillars:
   - **Pillar 1 — GitHub Trending**: Frontier open-source patterns (Agent OS, orchestration, MCP/ACP, Policy-as-Code, monorepo tooling).
   - **Pillar 2 — Al-Qur'an Ethical & Governance Principles**: Ground system invariants in *Amanah* & *Adl* (QS An-Nisa 4:58), *Kitabah* (QS Al-Baqarah 2:282), *Tabayyun* (QS Al-Hujurat 49:6), *Shura* (QS Ash-Shura 42:38), *Itqan* (professional excellence), and *Maslahah* (sustainable public benefit).
   - **Pillar 3 — Worldwide News & Regulations**: Global enterprise AI shifts, compliance mandates (EU AI Act, ISO/IEC 42001, NIST AI RMF), and macroeconomic signals.
   - **Pillar 4 — Research Papers**: Academic breakthroughs (arXiv, ACM, IEEE) on multi-agent operating systems (AIOS), verification, memory/context scheduling, and formal guardrails.
   - **Pillar 5 — Competitor Landscape**: Direct & adjacent benchmarking (e.g., Odoo, ERPNext, ServiceNow, Palantir AIP, CrewAI, OpenHands) across architecture, governance, pricing, and blind spots.
   - **Pillar 6 — New Opportunity & Blue Ocean Discovery**: Identify underserved market wedges, defensible moats, revenue streams, and channel ecosystems where CRAFT wins cleanly.
5. **Deep Insight Synthesis**
   - Distill non-obvious cross-pillar connections—never merely summarize sources; translate every insight into concrete engineering or product decisions.
6. **Bidirectional Plan ↔ Task Authoring**
   - Persist decisions into `governance/plans/PLAN-YYYY-NNN.json` and linked `governance/tasks/TASK-YYYY-NNN.json` with strict ISO-8601 UTC timestamps, ADR references, and gate requirements.
7. **Documentation & Index Synchronization**
   - Update living strategy docs (`docs/`) and run `npm run docs:index` so `docs/index.json` and `docs/INDEX.md` stay cryptographically synchronized.
8. **Gate Verification**
   - Pass `npm run gate:local` and `npm run gate:ci` before publishing the plan.
