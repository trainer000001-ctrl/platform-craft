---
id: DOC-ENTERPRISE-AUDIT-ROADMAP
title: CRAFT Company OS Enterprise Evaluation, Audit, Research and Roadmap
category: audit
status: Active
owner: Strategic Intelligence Board
updatedAt: 2026-12-18T02:40:00Z
planRefs: ["PLAN-2026-003", "PLAN-2026-004", "PLAN-2026-005"]
adrRefs: ["ADR-0005", "ADR-0006"]
corpusAnchors: ["QUR-004-058", "QUR-002-282", "QUR-049-006", "QUR-042-038", "QUR-059-018"]
ontologyNodes: ["ONT-AMANAH", "ONT-KITABAH", "ONT-TABAYYUN", "ONT-SHURA", "ONT-MUHASABAH", "ONT-ITQAN"]
---

# CRAFT Company OS — Enterprise Evaluation, Audit, Research & Roadmap (2026)

- **Generated At (UTC)**: `2026-12-17T23:08:00Z`
- **Baseline Release**: `v0.9.0` (Monorepo + Odoo-Style MikroORM Addons + Enterprise Governance & Gates)
- **Next Target Release**: `v1.0.0` (`PLAN-2026-003`)

## 1. Progress Inventory (As-Built Snapshot)

| Layer | Packages / Paths | Files | Code LOC | Status |
| :--- | :--- | ---: | ---: | :--- |
| **Backend API & Kernel** | `apps/api` (`server.ts`, `AddonKernel`, REST `/api/v1`) | 7 | 830 | Verified (`PASS`) |
| **Operations Console** | `apps/ops` (Command Center, Metadata Views, Governance Console) | 13 | 3,723 | Verified (`PASS`) |
| **Shared Contract & Schemas** | `packages/contract`, `schemas/*.schema.json` | 11 | 804 | Verified (`PASS`) |
| **Design Tokens & Centralized UI** | `packages/design-tokens`, `packages/ui` | 9 | 1,095 | Verified (`PASS`) |
| **Odoo-Style Addons (7)** | `addon-base`, `organization`, `finance`, `workflow`, `intelligence`, `engineering`, `operations` | 18 | 1,635 | Verified (`PASS`) |
| **Enterprise Tooling & Gates** | `tools/docs-index.ts`, `govern-check.ts`, `gate-local.ts`, `gate-ci.ts` | 6 | — | Local 7/7, CI 9/9 `PASS` |
| **Governance, Agents & CI/CD** | `AGENTS.md`, `.agents/`, `governance/`, `.github/workflows/`, `.githooks/` | 19 | — | Synchronized |
| **Documentation & ADRs** | `docs/architecture.md`, `addon-authoring.md`, `metadata-ui-dsl.md`, `ADR-0001..0005`, `docs/index.json` | 10 | — | 16+ indexed docs |

## 2. Architecture, Quality & Security Audit

### Verified Strengths
1. **Strict Monorepo Isolation**: 5 automated boundary rules (`BR-001`..`BR-005`) enforce zero forbidden imports across 26 source files (`apps/ops` never imports backend ORM or API code).
2. **Real Modular Persistence**: 7 Odoo-style addons boot in topological dependency order (`addon-base` first) on MikroORM v7 `EntitySchema` with parameterized queries and `.data/` path confinement.
3. **Zero High-Risk Code Defects**: Static sink inspection confirmed zero raw HTML injection sinks, zero command injection surfaces, zero hardcoded secrets across 63 workspace files, and 0/265 vulnerable dependencies (`bun audit`).
4. **Autonomous Quality Gates**: Both Local Gate (`3.4s`) and CI Gate (`4.5s`) execute deterministically and emit timestamped JSON reports.

### Enterprise Production Gaps Identified
1. **Authentication, RBAC & Multi-Tenant Row Isolation**: Current `/api/v1/*` routes operate in open preview mode without signed-in identity, role permissions (`Admin`, `Operator`, `Auditor`, `Agent`), or strict `organizationId` row filtering.
2. **Tamper-Evident Audit Ledger**: `ActivityEvent` records operational actions, but lacks cryptographic hash-chaining (`prevHash` → `entryHash`) for non-repudiation and regulatory conformity.
3. **Human-in-the-Loop Approval Gate**: High-impact mutations (invoice settlement, production deploy, database reset) execute immediately without a configurable policy approval queue.
4. **Full CRUD + PostgreSQL Migration Profile**: `PATCH` / soft-`DELETE` endpoints and versioned MikroORM SQL migrations (`@mikro-orm/migrations` + PostgreSQL driver profile) are needed before multi-instance production hosting.
5. **Agent Runtime Quotas & MCP Tool Sandbox**: AI Agents need kernel-level token/action budgets, connector permission scopes, and replayable execution traces.

## 3. Four-Pillar Research Synthesis

### A. GitHub Trending (Agent OS, Orchestration & Company-as-Code)
- Open-source momentum has pivoted from standalone chatbots to **Agent Operating Systems**, **CLI-to-Fleet coding orchestrators** (coordinating Claude, Codex, OpenCode, ACP), **MCP tool hubs**, and **Policy-as-Code monorepos** with tamper-evident audit logs.
- **Implication for CRAFT**: Our monorepo + `AGENTS.md` + `Engineering OS` bar already matches the exact frontier architecture; adding an MCP tool registry and kernel policy engine turns CRAFT from a dashboard into a true Agent Control Plane.

### B. Al-Qur'an Governance Principles (Ethical & Structural Bedrock)
- **Amanah & Adl (QS An-Nisa 4:58)** — Authority and access are sacred trusts assigned by merit and enforced with impartiality → maps directly to **Least-Privilege RBAC & Tenant Isolation**.
- **Kitabah (QS Al-Baqarah 2:282)** — Recording every obligation small or large transparently to prevent doubt → maps directly to **Hash-Chained Append-Only Audit Logs & Bidirectional Plan ↔ Task Ledgers**.
- **Tabayyun (QS Al-Hujurat 49:6)** — Mandatory verification before acting on reports so no harm is done out of ignorance → maps directly to **Automated Local/CI Gates & Evidence-Backed Verification**.
- **Shura (QS Ash-Shura 42:38)** — Participatory consultation rather than unilateral action → maps directly to **Human-in-the-Loop Approval Workflows** for high-stakes agent actions.
- **Itqan (Prophetic excellence in craft)** — Continuous precision and quality discipline → maps directly to **Design Tokens, Strict Typecheck & Zero-Bypass Gates**.

### C. Worldwide Enterprise AI News & Standards
- Global enterprise adoption faces the **"Shadow Agent"** risk (unsanctioned agents leaking data or acting without oversight).
- Regulatory convergence around **EU AI Act (EN 18286:2026)**, **ISO/IEC 42001**, and **NIST AI RMF (Govern, Map, Measure, Manage)** mandates *continuous runtime governance* and verifiable "receipt chains" rather than one-off checklists.

### D. Research Papers (AIOS & Multi-Agent Software Engineering)
- Foundational research (*AIOS: LLM Agent Operating System*, arXiv) proves multi-agent systems require a **Kernel Layer** handling **Agent Scheduling**, **Context/Memory Management**, **Tool Sandboxing via System Calls**, **Resource Quotas**, and **State Interruption/Inspection** mid-execution before committing irreversible actions.

## 4. Next-Phase Roadmap (`PLAN-2026-003` — Target `v1.0.0`)

1. **`TASK-2026-005` (P0) — Identity, RBAC & Multi-Tenant Row Isolation (`Amanah`)**: Add authenticated sessions, role matrix (`admin`, `operator`, `auditor`, `agent`), and tenant-scoped queries across all addons.
2. **`TASK-2026-006` (P0) — Cryptographic Audit Ledger (`Kitabah`) & Full CRUD (`PATCH`/`DELETE`)**: Add SHA-256 hash-chained `AuditReceipt` entity with chain-integrity verification plus metadata-validated `PATCH` and soft-`DELETE` routes.
3. **`TASK-2026-007` (P1) — `Shura` & `Tabayyun` Human-in-the-Loop Approval Engine**: Add `packages/addon-governance` with policy thresholds that pause high-risk actions into an approval queue before commit.
4. **`TASK-2026-008` (P1) — AIOS Kernel Quotas, MCP Tool Registry & PostgreSQL Migration Profile**: Add per-agent budget/rate limits, declarative MCP tool scopes, and versioned PostgreSQL MikroORM migrations.
