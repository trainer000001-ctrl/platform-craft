import fs from 'node:fs';
import path from 'node:path';
import type { GateCheckResult } from '@craft/contract';
import { resolveConfinedPath, runFastGovernanceGate } from './lib/governanceEngine';
import {
  CANONICAL_TEST_FILES,
  finalizeAndPrintGateReport,
  runCommandCheck,
} from './lib/gateRunner';

const rootDir = process.cwd();
const binDir = path.join(rootDir, 'node_modules', '.bin');

function runDependencyAudit(): GateCheckResult {
  const t0 = Date.now();
  if (fs.existsSync(resolveConfinedPath(rootDir, 'package-lock.json'))) {
    return runCommandCheck(rootDir, {
      id: 'security-audit',
      name: 'Dependency Vulnerability Audit (npm audit)',
      category: 'security',
      command: 'npm',
      args: ['audit', '--omit=dev', '--audit-level=high'],
    });
  }
  if (
    fs.existsSync(resolveConfinedPath(rootDir, 'bun.lock')) ||
    fs.existsSync(resolveConfinedPath(rootDir, 'bun.lockb'))
  ) {
    return runCommandCheck(rootDir, {
      id: 'security-audit',
      name: 'Dependency Vulnerability Audit (bun audit)',
      category: 'security',
      command: 'bun',
      args: ['audit'],
    });
  }
  return {
    id: 'security-audit',
    name: 'Dependency Vulnerability Audit',
    category: 'security',
    status: 'skipped',
    blocking: false,
    durationMs: Date.now() - t0,
    detail: 'No lockfile present in workspace; audit skipped.',
  };
}

const started = Date.now();
const baseReport = runFastGovernanceGate(rootDir, 'ci');
const ciChecks: GateCheckResult[] = [
  runCommandCheck(rootDir, {
    id: 'typecheck-tsc',
    name: 'TypeScript Strict Typecheck (tsc --noEmit)',
    category: 'typecheck',
    command: path.join(binDir, 'tsc'),
    args: ['--noEmit'],
  }),
  runCommandCheck(rootDir, {
    id: 'tests-full',
    name: `Full Automated Test Suite (${CANONICAL_TEST_FILES.length} suites)`,
    category: 'test',
    command: path.join(binDir, 'tsx'),
    args: ['--test', ...CANONICAL_TEST_FILES],
  }),
  runCommandCheck(rootDir, {
    id: 'tests-ui-a11y',
    name: 'Frontend UI & WCAG 2.2 AA Suite (Vitest + axe)',
    category: 'test',
    command: path.join(binDir, 'vitest'),
    args: ['run'],
  }),
  runCommandCheck(rootDir, {
    id: 'build-production',
    name: 'Production Monorepo Bundle (vite build)',
    category: 'build',
    command: path.join(binDir, 'vite'),
    args: ['build'],
  }),
  runDependencyAudit(),
];

const report = finalizeAndPrintGateReport(rootDir, 'ci', started, [
  ...baseReport.checks,
  ...ciChecks,
]);
process.exit(report.passed ? 0 : 1);
