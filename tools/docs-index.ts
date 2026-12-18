import { checkDocsIndexFreshness, writeDocsIndex } from './lib/governanceEngine';

const rootDir = process.cwd();
const checkOnly = process.argv.includes('--check');

if (checkOnly) {
  const result = checkDocsIndexFreshness(rootDir);
  if (!result.fresh) {
    console.error('[docs:index] Drift detected:');
    result.diffs.forEach((d) => console.error(`  - ${d}`));
    process.exit(1);
  }
  console.log(`[docs:index] OK — ${result.indexedCount} documents verified with matching SHA-256 hashes.`);
  process.exit(0);
}

const index = writeDocsIndex(rootDir);
console.log(
  `[docs:index] Generated docs/index.json & docs/INDEX.md (${index.totalDocs} documents @ ${index.generatedAt}).`,
);
