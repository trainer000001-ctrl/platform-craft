---
id: ADR-0005
title: Enterprise Governance, Autonomous CI/CD and Quality Gates
status: Accepted
date: 2026-12-17
owners: ["Enterprise Architecture Board"]
planRefs: ["PLAN-2026-002", "PLAN-2026-003", "PLAN-2026-004", "PLAN-2026-005"]
corpusAnchors: ["QUR-002-282", "QUR-049-006", "QUR-059-018"]
ontologyNodes: ["ONT-KITABAH", "ONT-TABAYYUN", "ONT-MUHASABAH"]
---

# ADR-0005: Enterprise Governance, Autonomous CI/CD & Quality Gates

- **Status**: Accepted
- **Date**: 2026-12-17

## Context

Scaling a modular monorepo with both human engineers and autonomous coding agents requires machine-enforced architecture rules, deterministic documentation discovery, traceable Plan↔Task execution ledgers, and repeatable local/CI verification gates. Relying solely on manual code review leads to import boundary drift, stale documentation, and broken addon contracts.

## Decision

Introduce a 5-pillar Enterprise Engineering Foundation:

1. **Agent Constitution, Rules & Skills (`AGENTS.md`, `.agents/rules/`, `.agents/skills/`)**: Codify non-negotiable workspace boundaries, MikroORM addon standards, Plan↔Task protocols, and repeatable agent workflows in versioned Markdown.
2. **Machine-Enforced Governance Policy (`governance/policy.json`, `tools/govern-check.ts`)**: Statically verify import boundaries across `apps/*` and `packages/*`, required repository artifacts, and addon manifest compliance.
3. **Plan ↔ Task Bidirectional JSON Schema (`schemas/*.schema.json`, `governance/plans/`, `governance/tasks/`)**: Enforce strict Draft 2020-12 / Zod validation with UTC ISO-8601 timestamps, monotonic lifecycle ordering, acyclic task dependencies, and gate evidence.
4. **Deterministic Docs Indexing (`tools/docs-index.ts`, `docs/index.json`, `docs/INDEX.md`)**: Generate SHA-256 content-hashed documentation catalogs automatically and enforce zero drift in CI (`--check`).
5. **Two-Tier Quality Gates & Autonomous CI/CD (`tools/gate-local.ts`, `tools/gate-ci.ts`, `.githooks/pre-commit`, `.github/workflows/*.yml`)**: Run fast Local Gates on developer/agent machines and full CI Gates (including production build and dependency audit) autonomously on every PR, push, and release, with live visibility inside the **Enterprise Governance Console** of `apps/ops`.

## Consequences

- **Positive**: Architectural boundaries cannot silently decay; agents have deterministic context via `docs/index.json` and `.agents/`; every release carries verifiable timestamped gate evidence.
- **Trade-off**: Contributors must run `npm run docs:index` after editing docs and maintain Plan↔Task JSON links, automated via `npm run gate:local`.

## References

- [Machine-Auditable Docs & ADR Schemas](ADR-0009-machine-auditable-docs-and-adr-schemas.md)
- [Plan ↔ Task Protocol](../../.agents/rules/03-plan-task-protocol.md)
- [Security & Quality Gates](../../.agents/rules/04-security-and-gates.md)
