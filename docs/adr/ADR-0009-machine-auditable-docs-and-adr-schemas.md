---
id: ADR-0009
title: Machine-Auditable Documentation and ADR Schema Enforcement
status: Accepted
date: 2026-12-18
owners: ["CRAFT Company OS Enterprise Architecture Board"]
planRefs: ["PLAN-2026-008"]
corpusAnchors: ["QUR-002-282", "QUR-049-006", "QUR-059-018", "TAU-DEU-19-15"]
ontologyNodes: ["ONT-KITABAH", "ONT-TABAYYUN", "ONT-MUHASABAH"]
extends: ["ADR-0005", "ADR-0006"]
---

# ADR-0009: Machine-Auditable Documentation & ADR Schema Enforcement

- **Status**: Accepted
- **Date**: 2026-12-18
- **Plan Reference**: `PLAN-2026-008`
- **Extends**: `ADR-0005`, `ADR-0006`

## Context

Prior to this decision, `docs/index.json` tracked file paths, word counts, and SHA-256 content hashes via `npm run docs:index`, while `governance/plans/` and `governance/tasks/` enforced JSON Schema contracts (`plan.schema.json`, `task.schema.json`). However, Markdown technical docs (`docs/*.md`) and Architecture Decision Records (`docs/adr/*.md`) remained freeform prose: nothing prevented empty stubs, broken relative links, missing `Context`/`Decision`/`Consequences`/`References` sections, unfinished marker tokens, or fabricated `PLAN-*` / `QUR-*` / `ONT-*` citations inside documentation.

## Decision

1. **Canonical JSON Schemas (`schemas/adr.schema.json` & `schemas/doc.schema.json`)**:
   - Every ADR in `docs/adr/` and non-generated doc in `docs/` (excluding auto-generated `docs/INDEX.md`) MUST include strict YAML frontmatter validated by `AdrFrontmatterSchema` and `DocFrontmatterSchema` in `@craft/contract`.
   - ADRs require: `id` (`ADR-NNNN`), `title`, `status`, `date` (`YYYY-MM-DD`), `owners`, `planRefs` (`PLAN-YYYY-NNN`), `corpusAnchors` (including at least one verified `QUR-*` primary anchor), `ontologyNodes` (`ONT-*`), and optional `supersedes`/`extends` (`ADR-NNNN`).
   - Docs require: `id` (`DOC-*`), `title`, `category`, `status`, `owner`, `updatedAt` (ISO-8601 UTC), `planRefs`, `adrRefs`, `corpusAnchors` (`QUR-*`), and `ontologyNodes`.
2. **Deterministic Structural, Cross-Link & Integrity Auditing (`auditDocsAndAdrs` in `tools/lib/governanceEngine.ts`)**:
   - Parses YAML frontmatter with a zero-dependency parser and validates strict schema keys (`additionalProperties: false`).
   - Verifies ADR required headings (`Context`, `Decision`, `Consequences`, `References`), doc structure (H1 + >= 2 H2 sections), minimum substantive content (`>= 100` words), and zero unfinished marker tokens (outside fenced/inline code blocks).
   - Verifies every `planRefs`, `adrRefs`, `corpusAnchors`, and `ontologyNodes` ID against live workspace plans, ADRs, `@craft/divine-corpus` entries, and `DIVINE_ONTOLOGY_NODES`.
   - Verifies every relative Markdown link resolves within the workspace root to an existing file on disk.
3. **Blocking Local & CI Gate Integration + UI Visibility**:
   - Registers `docs-schema-audit` as a blocking check in `runFastGovernanceGate()` (`npm run govern:check`, `npm run gate:local`, `npm run gate:ci`).
   - Exposes `docsAudit` on `EnterpriseGovernanceOverview` and renders live per-file compliance diagnostics inside the **Enterprise Governance Console** (`Docs Index` tab).

## Consequences

- **Positive**: Documentation and ADRs become first-class, machine-auditable Kitabah artifacts; AI agents and engineers cannot merge low-effort stub specs, stale references, or broken cross-links.
- **Positive**: 100% traceability links every ADR and technical doc to concrete `PLAN-*` roadmaps, `QUR-*` scriptural anchors, and `ONT-*` governance controls.
- **Trade-off**: Authors adding or modifying docs must maintain valid YAML frontmatter, complete required headings, and run `npm run docs:index`; automated by `npm run gate:local`.

## References

- [Enterprise Governance & Autonomous Gates](0005-enterprise-governance-and-autonomous-gates.md)
- [Plan ↔ Task Protocol](../../.agents/rules/03-plan-task-protocol.md)
- [ADR JSON Schema](../../schemas/adr.schema.json)
- [Doc JSON Schema](../../schemas/doc.schema.json)
