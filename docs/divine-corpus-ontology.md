---
id: DOC-DIVINE-CORPUS-ONTOLOGY
title: CRAFT Divine Ontology Corpus Engine and Domain Scoring Matrix
category: specification
status: Active
owner: Governance & Ethics Architecture Board
updatedAt: 2026-12-18T02:40:00Z
planRefs: ["PLAN-2026-005", "PLAN-2026-008"]
adrRefs: ["ADR-0006"]
corpusAnchors: ["QUR-002-282", "QUR-004-058", "QUR-042-038", "QUR-049-006", "QUR-083-001"]
ontologyNodes: ["ONT-AMANAH", "ONT-KITABAH", "ONT-SHURA", "ONT-MIZAN", "ONT-TABAYYUN", "ONT-MUHASABAH", "ONT-IHSAN", "ONT-ITQAN"]
---

# CRAFT Divine ↔ Ontology ↔ Corpus Engine & Domain Scoring Matrix

> **Package**: `@craft/divine-corpus` (`packages/divine-corpus`) · **Schema**: `schemas/corpus-scoring.schema.json` · **Rule**: `.agents/rules/06-divine-corpus-and-scoring-matrix.md`

## 1. Purpose & Epistemic Architecture

CRAFT Company OS embeds an executable, deterministic **Divine ↔ Enterprise Ontology & Corpus Engine** directly into the monorepo so that autonomous agents, human engineers, Plans, and Tasks cannot operate in an ethical or epistemic vacuum.

```
[ 4-Scripture Corpus Dataset ]
  ├── Al-Qur'an (12 Primary Criterion entries — Al-Muhaymin, weight 1.0)
  └── 3 Kitab Pelengkap (Complementary Harmonized Corpus, weight 0.75)
        ├── Taurat (4 entries: Delegation, Honest Scales, Impartial Law, Multi-Witness)
        ├── Zabur  (4 entries: Oath Fidelity, Temporal Wisdom, Righteous Leadership, Guidance)
        └── Injil  (4 entries: Micro-Stewardship, Cost Planning, Reciprocity, Productive Capital)
                │
                ▼  (Semantic Mapping & Harmonization)
[ 8-Node Divine ↔ Enterprise Ontology Graph ]
  ONT-AMANAH · ONT-KITABAH · ONT-SHURA · ONT-MIZAN
  ONT-TABAYYUN · ONT-MUHASABAH · ONT-IHSAN · ONT-ITQAN
                │
                ▼  (Weighted Deterministic Evaluation)
[ 8 Domains × 5 Dimensions Scoring Matrix ]
  governance · architecture · finance · intelligence
  operations · relationships · strategy · ethics
                │
                ▼  (Machine-Enforced Governance Gate)
[ Local Gate & CI Gate (`divine-corpus-scoring`) ]
```

## 2. Scoring Matrix Formula & Guardrails

Every work item is evaluated on a `0..5` scale across five weighted dimensions:

| Dimension | Weight | Ontological Anchor | Focus |
| :--- | ---: | :--- | :--- |
| `corpusAlignment` | 25% | `ONT-TABAYYUN` | Grounding in verified `QUR-*` + complementary scripture refs |
| `amanahSecurity` | 20% | `ONT-AMANAH` | Least-privilege RBAC, secret hygiene, Shura safeguards |
| `kitabahAuditability` | 20% | `ONT-KITABAH` | Schema validity, UTC monotonic timestamps, audit logs |
| `mizanPrecision` | 20% | `ONT-MIZAN` | Exact deterministic metrics, tests, zero-defect boundaries |
| `ihsanImpact` | 15% | `ONT-IHSAN` | Real user benefit, dignified UX, ethical differentiation |

### Guardrail Penalties & Verdicts
- **Missing primary Al-Qur'an anchor (`QUR-*`)**: `-15` points, verdict downgraded to `CONDITIONAL_SHURA` (cannot be `APPROVED`).
- **Missing ontology anchor (`ONT-*`)**: `-10` points.
- **Fabricated / unknown corpus or ontology ID**: `-20` points, verdict immediately `REJECTED`.
- **Grade Scale**: `S` (`92–100`), `A` (`84–91.9`), `B` (`75–83.9`), `C` (`65–74.9`), `D` (`< 65`).
- **Enterprise Gate Requirement**: All Plans and Tasks must score `>= 75.0` with `0` invalid references and exact deterministic formula parity.

## 3. Live API & Console Integration

- `GET /api/v1/corpus/overview` — Full 4-scripture dataset, 8 ontology nodes, live 8×5 domain matrix aggregated from all Plans & Tasks, and compliance summary.
- `GET /api/v1/corpus/search` — Query by `q`, `scripture`, `domain`, and `ontology`.
- `POST /api/v1/corpus/evaluate` — Score any custom agent action, task, or proposal in real time with actionable ontological controls.
- **UI**: Accessible via the **Corpus Matrix** button in the top bar of `apps/ops`.
