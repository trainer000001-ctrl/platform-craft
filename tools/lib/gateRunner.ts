import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { GateCheckResult, GateRunReport } from '@craft/contract';
import { resolveConfinedPath } from './governanceEngine';

/**
 * Single source of truth for all automated test suites executed across
 * Local Gate, CI Gate, and `npm test`.
 */
export const CANONICAL_TEST_FILES = [
  'packages/contract/src/metadataValidator.test.ts',
  'packages/contract/src/governance.test.ts',
  'packages/divine-corpus/src/corpusEngine.test.ts',
  'packages/divine-corpus/src/bilingualParity.test.ts',
  'packages/orm-engine/src/ormEngine.test.ts',
  'packages/sdk/src/sdk.test.ts',
  'packages/addon-base/src/addonResolver.test.ts',
  'packages/ui/src/metadata/fieldExprEvaluator.test.ts',
  'packages/canvas/src/adapters/adapters.test.ts',
  'apps/ops/src/lib/workspaceRoute.test.ts',
  'apps/ops/src/lib/workspaceScope.test.ts',
  'apps/api/src/kernel/addonKernel.test.ts',
  'apps/api/src/services/corpusRuntimeGate.test.ts',
  'apps/api/src/router.test.ts',
  'tools/lib/governanceEngine.test.ts',
] as const;

export function runCommandCheck(
  rootDir: string,
  options: {
    id: string;
    name: string;
    category: GateCheckResult['category'];
    command: string;
    args: string[];
  },
): GateCheckResult {
  const t0 = Date.now();
  try {
    execFileSync(options.command, options.args, {
      cwd: rootDir,
      stdio: 'pipe',
      encoding: 'utf8',
    });
    return {
      id: options.id,
      name: options.name,
      category: options.category,
      status: 'pass',
      blocking: true,
      durationMs: Date.now() - t0,
      detail: 'Completed with exit code 0.',
    };
  } catch (err) {
    const obj = err && typeof err === 'object' ? (err as Record<string, unknown>) : {};
    const raw = String(obj.stderr ?? '') || String(obj.stdout ?? '') || (err instanceof Error ? err.message : 'Command failed');
    return {
      id: options.id,
      name: options.name,
      category: options.category,
      status: 'fail',
      blocking: true,
      durationMs: Date.now() - t0,
      detail: raw.trim().split('\n').slice(-4).join(' | '),
    };
  }
}

export function finalizeAndPrintGateReport(
  rootDir: string,
  scope: 'local' | 'ci',
  startedMs: number,
  checks: GateCheckResult[],
): GateRunReport {
  const passed = checks.every((c) => !c.blocking || c.status === 'pass');
  const report: GateRunReport = {
    schemaVersion: '1.0.0',
    scope,
    ranAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    passed,
    totalDurationMs: Date.now() - startedMs,
    checks,
  };

  const relPath = `.data/gate-report-${scope}.json`;
  const absPath = resolveConfinedPath(rootDir, relPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(report, null, 2) + '\n', 'utf8');

  const label = scope === 'local' ? 'LOCAL GATE' : 'CI GATE';
  console.log(`\n================ CRAFT ${label} (${report.ranAt}) ================`);
  for (const c of report.checks) {
    console.log(`[${c.status.toUpperCase()}] ${c.name} (${c.durationMs}ms)\n       ${c.detail}`);
  }
  console.log(
    `${label}: ${report.passed ? 'PASSED' : 'FAILED'} (${report.totalDurationMs}ms) -> ${relPath}\n`,
  );

  return report;
}
