---
name: write-adr
description: Author a numbered Architecture Decision Record under docs/adr/ and synchronize the Docs Index.
---

# Skill: Write Architecture Decision Record (ADR)

## Steps

1. Inspect `docs/adr/` to determine the next zero-padded sequence number (`NNNN`).
2. Create `docs/adr/NNNN-kebab-case-title.md` with standard sections:
   - `# ADR-NNNN: <Decision Title>`
   - `- **Status**: Accepted | Proposed | Superseded`
   - `- **Date**: YYYY-MM-DD`
   - `## Context`
   - `## Decision`
   - `## Consequences` (Positive & Trade-offs)
3. Reference `ADR-NNNN` inside the relevant `governance/plans/PLAN-YYYY-NNN.json` `adrRefs` array.
4. Run `npm run docs:index` to regenerate `docs/index.json` and `docs/INDEX.md`.
5. Verify with `npm run gate:local`.
