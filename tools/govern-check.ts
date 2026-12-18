import { runFastGovernanceGate } from './lib/governanceEngine';

const report = runFastGovernanceGate(process.cwd(), 'local');

console.log(`\n=== CRAFT Enterprise Governance Check (${report.ranAt}) ===`);
for (const check of report.checks) {
  const badge = check.status === 'pass' ? 'PASS' : 'FAIL';
  console.log(`[${badge}] ${check.name} (${check.durationMs}ms) — ${check.detail}`);
}
console.log(`Result: ${report.passed ? 'PASSED' : 'FAILED'} in ${report.totalDurationMs}ms\n`);

process.exit(report.passed ? 0 : 1);
