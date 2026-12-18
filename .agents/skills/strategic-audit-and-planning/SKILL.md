---
name: strategic-audit-and-planning
description: Run the mandatory 8-stage CRAFT Strategic Intelligence & Planning Cycle (Evaluation, Inventory, Audit, 6-Source Research including Competitors & New Opportunities, Deep Insight, and Plan-Task JSON authoring).
---

# Skill: Strategic Audit, 6-Source Research & Planning Cycle

Invoke this skill whenever preparing a new milestone plan, quarterly review, competitive benchmark, or new addon proposal.

## Step-by-Step Execution

1. **Inventory the Monorepo**
   - Count files & LOC across `apps/*`, `packages/*`, `tools/*`, `docs/*`, `governance/*`, `.agents/*`, `.github/*`.
   - Read latest `.data/gate-report-local.json` and `.data/gate-report-ci.json`.
2. **Run Security & Quality Audit**
   - Scan for unsafe sinks, hardcoded secrets, boundary crossings, and run read-only dependency audit (`bun audit` / `npm audit`).
   - Document concrete production readiness gaps honestly.
3. **Execute 6-Source Live Research**
   - Query current sources across:
     1. GitHub Trending
     2. Al-Qur'an Governance & Ethical Principles (*Amanah, Adl, Kitabah, Tabayyun, Shura, Itqan, Maslahah*)
     3. Worldwide Enterprise AI & Regulatory News
     4. Academic Research Papers (arXiv / ACM / IEEE)
     5. Competitor Matrix (Modular ERPs, Enterprise Control Towers, Multi-Agent Frameworks)
     6. New Opportunities & Blue Ocean Whitespace
4. **Score New Opportunities (CRAFT Opportunity Rubric — 1 to 5 each)**
   - **Market Pain**: Urgency of buyer problem.
   - **Competitor Blind Spot**: Why incumbents (Odoo, ServiceNow, Palantir, CrewAI) cannot easily copy it.
   - **Architectural Fit**: Leverage of CRAFT's Odoo-style addons + Metadata UI + Governance Kernel.
   - **Ethical & Sovereign Fit**: Alignment with *Amanah*, *Kitabah*, *Shura*, and data sovereignty.
5. **Synthesize Deep Insights & Author Plan ↔ Task JSON**
   - Write or update living strategy docs under `docs/`.
   - Create `governance/plans/PLAN-YYYY-NNN.json` and linked `governance/tasks/TASK-YYYY-NNN.json` with valid UTC ISO-8601 timestamps.
6. **Sync & Verify Gates**
   - Run `npm run docs:index`, `npm run gate:local`, and `npm run gate:ci`.
