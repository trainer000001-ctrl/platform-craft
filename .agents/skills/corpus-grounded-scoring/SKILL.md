---
name: corpus-grounded-scoring
description: Query the 4-scripture Divine Corpus (Al-Qur'an primary + Taurat, Zabur, Injil complementary), resolve Divine-Enterprise Ontology controls, evaluate work items on the 8x5 Domain Scoring Matrix, and attach verified corpusRef bindings to Plan/Task JSON.
---

# Skill: Corpus-Grounded Scoring & Ontological Binding

Use this skill whenever creating a new `PLAN-YYYY-NNN.json`, `TASK-YYYY-NNN.json`, ADR, or high-impact autonomous agent proposal.

## Step-by-Step Procedure

1. **Identify Target Enterprise Domain**:
   Select one of the 8 canonical domains: `governance`, `architecture`, `finance`, `intelligence`, `operations`, `relationships`, `strategy`, `ethics`.
2. **Resolve Ontology & Scriptural References**:
   - Inspect `packages/divine-corpus/src/datasets/quran.ts` (primary criterion `QUR-*`) and `complementaryScriptures.ts` (`TAU-*`, `ZAB-*`, `INJ-*`).
   - Select at least **1 primary `QUR-*` ID** and (recommended) **1–2 complementary `TAU-*`/`ZAB-*`/`INJ-*` IDs** harmonized to the domain.
   - Bind **1–3 `ONT-*` nodes** (`ONT-AMANAH`, `ONT-KITABAH`, `ONT-SHURA`, `ONT-MIZAN`, `ONT-TABAYYUN`, `ONT-MUHASABAH`, `ONT-IHSAN`, `ONT-ITQAN`).
3. **Score Across the 5 Matrix Dimensions (`0.0` – `5.0`)**:
   - `corpusAlignment` (`25%`): Direct traceability to verified scripture & ontology controls.
   - `amanahSecurity` (`20%`): Access control, secret hygiene, data sovereignty, Shura review.
   - `kitabahAuditability` (`20%`): JSON schema validity, UTC timestamps, Docs Index sync, audit trail.
   - `mizanPrecision` (`20%`): Exact math, unit tests, strict TypeScript, zero vanity metrics.
   - `ihsanImpact` (`15%`): Real user value, accessibility, fair economics, strategic advantage.
4. **Compute Deterministic Score & Grade**:
   - Run `evaluateWorkItem(...)` from `@craft/divine-corpus` or `POST /api/v1/corpus/evaluate`.
   - Confirm `verdict === 'APPROVED'` (`weightedScore >= 75.0`, `hasPrimaryQuranAnchor === true`, `unknownCorpusIds.length === 0`).
5. **Attach `corpusRef` & Verify Gates**:
   - Embed the verified `corpusRef` object into `governance/plans/*.json` and `governance/tasks/*.json`.
   - Run `npm run docs:index && npm run gate:local && npm run gate:ci`.
