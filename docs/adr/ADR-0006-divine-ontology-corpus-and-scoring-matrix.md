---
id: ADR-0006
title: Divine Ontology Corpus Engine and Mandatory Domain Scoring Matrix
status: Accepted
date: 2026-12-17
owners: ["CRAFT Company OS Enterprise Architecture Board"]
planRefs: ["PLAN-2026-005"]
corpusAnchors: ["QUR-002-282", "QUR-004-058", "QUR-042-038", "QUR-049-006", "QUR-083-001"]
ontologyNodes: ["ONT-AMANAH", "ONT-KITABAH", "ONT-SHURA", "ONT-MIZAN", "ONT-TABAYYUN"]
extends: ["ADR-0005"]
---

# ADR-0006: Divine ↔ Ontology ↔ Corpus Engine & Mandatory Domain Scoring Matrix

- **Status**: Accepted
- **Date**: 2026-12-17
- **Deciders**: CRAFT Company OS Enterprise Architecture Board
- **Related Plan**: `PLAN-2026-005`

## Context

Previous governance rules (`Rule 01`–`Rule 05`) established monorepo isolation, Plan ↔ Task bidirectional schemas, Docs Indexing, and 6-source strategic research including Al-Qur'an principles. However, scriptural ethics and evaluation matrices remained prose-only documentation rather than an executable, machine-verified dependency of every Plan, Task, and autonomous agent action.

## Decision

1. Introduce a pure, zero-framework workspace package **`packages/divine-corpus` (`@craft/divine-corpus`)** protected by import boundary rule **`BR-006`**.
2. Embed a curated, structured **4-Scripture Corpus Dataset** (`24` canonical entries):
   - **Al-Qur'an (`12` entries)** as the Primary Authoritative Criterion (*Al-Muhaymin*, weight `1.0`).
   - **Taurat (`4`), Zabur (`4`), and Injil (`4`)** as Complementary Comparative Corpus (weight `0.75`), explicitly harmonized with primary Al-Qur'an entries.
3. Build an **8-Node Divine ↔ Enterprise Ontology Graph** (`ONT-AMANAH`..`ONT-ITQAN`) linking corpus entries to concrete technical controls.
4. Implement a deterministic **8-Domain × 5-Dimension Scoring Matrix Engine** (`0..100`, Grades `S`–`D`, Verdicts `APPROVED` / `CONDITIONAL_SHURA` / `REJECTED`) with automatic penalties for missing Al-Qur'an anchors or fabricated citations.
5. Extend `PlanDocumentSchema` and `TaskDocumentSchema` with `corpusRef`, and enforce compliance via a blocking **`divine-corpus-scoring`** check in both Local Gate and CI Gate.

## Consequences

- **Positive**: Every agent and engineer must anchor Plans and Tasks to real, verifiable corpus IDs and pass objective domain scoring before commit or merge.
- **Positive**: Live REST APIs (`/api/v1/corpus/*`) and the **Corpus Matrix** console in `apps/ops` give executives real-time transparency into ethical alignment across all 8 domains.
- **Trade-off**: Creating new Plans/Tasks requires selecting valid `QUR-*` and `ONT-*` IDs and verifying weighted score parity; mitigated by the `corpus-grounded-scoring` skill and interactive evaluator UI.

## References

- [Divine ↔ Ontology ↔ Corpus Engine Specification](../divine-corpus-ontology.md)
- [Divine Corpus Rulebook](../../.agents/rules/06-divine-corpus-and-scoring-matrix.md)
