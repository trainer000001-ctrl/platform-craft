---
name: run-enterprise-gates
description: Execute docs indexing, governance rule checks, Plan-Task JSON verification, Local Gate, and CI Gate before committing or releasing.
---

# Skill: Run Enterprise Quality Gates

## Commands

1. Regenerate documentation index after any Markdown edit:
   ```bash
   npm run docs:index
   ```
2. Check monorepo import boundaries & Plan↔Task integrity:
   ```bash
   npm run govern:check
   ```
3. Run pre-commit Local Gate (writes `.data/gate-report-local.json`):
   ```bash
   npm run gate:local
   ```
4. Run full autonomous CI Gate (writes `.data/gate-report-ci.json`):
   ```bash
   npm run gate:ci
   ```

## Failure Handling

- Never bypass a failing gate with `--no-verify`.
- Fix boundary violations, schema/timestamp mismatches, or stale `docs/index.json` before re-running.
