# Rule 04: Security Invariants & Local/CI Gates

**Enforcement**: Blocking in `npm run gate:local`, `npm run gate:ci`, and `.github/workflows/ci-gate.yml`.

## Security Baseline

1. **Zero Hardcoded Secrets**: Never commit API keys, tokens, or credentials. Document variables in `.env.example`.
2. **Strict Input Validation**: Validate all HTTP payloads with Zod or `validateRecordPayload()`. Reject unknown fields and oversized bodies (`256kb` limit).
3. **Filesystem Confinement**: Normalize all filesystem paths with `path.resolve()` and enforce a trailing `path.sep` boundary inside the workspace root or `.data/`.
4. **Safe Process Execution**: Never invoke shell commands with untrusted input (`shell: true` with external input is forbidden).
5. **Least-Privilege CI**: Every GitHub Actions workflow MUST declare minimal `permissions:` and explicit `timeout-minutes`.

## Two-Tier Gate Architecture

- **Local Gate (`npm run gate:local`)**: Runs governance rules, Plan↔Task schema validation, Docs Index freshness, TypeScript typecheck (`tsc --noEmit`), and unit + MikroORM tests. Installed via `npm run hooks:install` into `.githooks/pre-commit`.
- **CI Gate (`npm run gate:ci`)**: Runs the complete Local Gate plus Vite production build, dependency vulnerability audit, and strict Docs Index drift verification.
