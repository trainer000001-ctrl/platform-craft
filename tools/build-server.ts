import esbuild from 'esbuild';
import path from 'node:path';
import fs from 'node:fs';

async function buildServer() {
  const root = process.cwd();
  const outfile = path.join(root, 'dist', 'server.mjs');
  const distDir = path.join(root, 'dist');
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  console.log('[build-server] Bundling server.ts -> dist/server.mjs via esbuild...');
  await esbuild.build({
    entryPoints: [path.join(root, 'server.ts')],
    outfile,
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    packages: 'external',
    sourcemap: true,
    banner: {
      js: `// CRAFT Company OS Production Server Bundle\nimport { createRequire } from 'node:module';\nconst require = createRequire(import.meta.url);`,
    },
  });
  console.log('[build-server] Successfully bundled dist/server.mjs');
}

buildServer().catch((err) => {
  console.error('[build-server] Error bundling server:', err);
  process.exit(1);
});
