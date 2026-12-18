import path from 'node:path';
import { runFastGovernanceGate } from './lib/governanceEngine';
import {
  CANONICAL_TEST_FILES,
  finalizeAndPrintGateReport,
  runCommandCheck,
} from './lib/gateRunner';

const rootDir = process.cwd();
const binDir = path.join(rootDir, 'node_modules', '.bin');
const started = Date.now();

const baseReport = runFastGovernanceGate(rootDir, 'local');
const extraChecks = [
  runCommandCheck(rootDir, {
    id: 'typecheck-tsc',
    name: 'TypeScript Strict Typecheck (tsc --noEmit)',
    category: 'typecheck',
    command: path.join(binDir, 'tsc'),
    args: ['--noEmit'],
  }),
  runCommandCheck(rootDir, {
    id: 'tests-unit-kernel',
    name: `Automated Test Suite (${CANONICAL_TEST_FILES.length} suites)`,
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
];

const report = finalizeAndPrintGateReport(rootDir, 'local', started, [
  ...baseReport.checks,
  ...extraChecks,
]);
process.exit(report.passed ? 0 : 1);
