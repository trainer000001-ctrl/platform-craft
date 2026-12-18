# Rule 06 — Divine Corpus, Ontology & Domain Scoring Matrix Mandate

> **Status**: Permanent · Blocking in Local Gate (`npm run gate:local`) and CI Gate (`npm run gate:ci`).

Every autonomous coding agent, human architect, Plan (`PLAN-YYYY-NNN`), Task (`TASK-YYYY-NNN`), and major engineering decision in CRAFT Company OS **MUST** be grounded in the verified `@craft/divine-corpus` dataset and pass the quantitative **Domain Scoring Matrix**.

## 1. Scriptural Authority Hierarchy (4-Kitab Corpus)

1. **Al-Qur'an (`QUR-*`) — Primary Authoritative Criterion (*Al-Muhaymin* & *Al-Furqan*, QS 5:48)**:
   - Authority weight: `1.0`.
   - Every Plan, Task, and consequential Agent action MUST cite **at least one verified `QUR-*` entry** from `packages/divine-corpus/src/datasets/quran.ts`.
   - Missing a primary Al-Qur'an anchor incurs an automatic `-15` point penalty and blocks an `APPROVED` verdict.
2. **3 Kitab Pelengkap (`TAU-*`, `ZAB-*`, `INJ-*`) — Complementary Comparative Corpus**:
   - **Taurat** (Law, Covenant & Impartial Justice), **Zabur** (Wisdom, Temporal Stewardship & Ethical Finance), and **Injil** (Micro-Stewardship, Feasibility Planning & Ethical Reciprocity).
   - Authority weight: `0.75`, explicitly harmonized against primary Al-Qur'an criterion entries (`harmonizesWithQuranIds`).
   - Recommended on every cross-cutting Plan/Task to deepen universal ethical alignment.

## 2. Divine ↔ Enterprise Ontology Binding (`ONT-*`)

Every work item MUST bind to at least one canonical ontology node in `packages/divine-corpus/src/ontology.ts`:
- `ONT-AMANAH` (Trusteeship & Zero-Trust Security)
- `ONT-KITABAH` (Immutable Written Ledger & Schema Validation)
- `ONT-SHURA` (Consultative Human-in-the-Loop Governance)
- `ONT-MIZAN` (Exact Measurement & Anti-Manipulation Fairness)
- `ONT-TABAYYUN` (Verification & Epistemic Rigor)
- `ONT-MUHASABAH` (Continuous Audit & Strategic Foresight)
- `ONT-IHSAN` (Benevolent Excellence & Positive Human Impact)
- `ONT-ITQAN` (Zero-Defect Engineering Craftsmanship)

## 3. Mandatory 5-Dimension × 8-Domain Scoring Matrix

Every Plan and Task JSON MUST include a `corpusRef` object conforming to `schemas/corpus-scoring.schema.json`:
- **Target Domain** (`governance`, `architecture`, `finance`, `intelligence`, `operations`, `relationships`, `strategy`, `ethics`).
- **5 Weighted Dimensions (scale `0..5`)**:
  - `corpusAlignment` (`25%`)
  - `amanahSecurity` (`20%`)
  - `kitabahAuditability` (`20%`)
  - `mizanPrecision` (`20%`)
  - `ihsanImpact` (`15%`)
- **Deterministic Score & Grade**:
  - `weightedScore = ((corpusAlignment/5)*0.25 + (amanahSecurity/5)*0.20 + (kitabahAuditability/5)*0.20 + (mizanPrecision/5)*0.20 + (ihsanImpact/5)*0.15) * 100`
  - Grades: `S` (`>= 92`), `A` (`>= 84`), `B` (`>= 75`), `C` (`>= 65`), `D` (`< 65`).
- **Blocking Gate Threshold**:
  - Minimum passing score for Plans and Tasks in `governance/plans/` and `governance/tasks/` is **`75.0 / 100` (Grade `B` or higher)** with **0 unknown corpus/ontology IDs** and **exact formula match** (`<= 0.2` tolerance).

## 4. Non-Bypass Enforcement

- Never fabricate scripture IDs (`QUR-*`, `TAU-*`, `ZAB-*`, `INJ-*`) or ontology IDs (`ONT-*`).
- `tools/lib/governanceEngine.ts` runs `divine-corpus-scoring` as a blocking check in both Local Gate and CI Gate.
- Use the live **Corpus Matrix** console (`POST /api/v1/corpus/evaluate`) or `@craft/divine-corpus` functions before authoring any new Plan or Task.
