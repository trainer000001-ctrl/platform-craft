import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'lucide-react',
        'react-aria-components',
        'motion/react',
        '@tanstack/react-virtual',
        '@xyflow/react',
        'elkjs/lib/elk.bundled.js',
      ],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
        '@craft/contract': path.resolve(__dirname, 'packages/contract/src/index.ts'),
        '@craft/sdk': path.resolve(__dirname, 'packages/sdk/src/index.ts'),
        '@craft/divine-corpus': path.resolve(__dirname, 'packages/divine-corpus/src/index.ts'),
        '@craft/design-tokens': path.resolve(__dirname, 'packages/design-tokens/src/index.ts'),
        '@craft/ui': path.resolve(__dirname, 'packages/ui/src/index.ts'),
        '@craft/canvas': path.resolve(__dirname, 'packages/canvas/src/index.ts'),
        '@craft/orm-engine': path.resolve(__dirname, 'packages/orm-engine/src/index.ts'),
        '@craft/addon-base': path.resolve(__dirname, 'packages/addon-base/src/index.ts'),
        '@craft/addon-organization': path.resolve(__dirname, 'packages/addon-organization/src/index.ts'),
        '@craft/addon-finance': path.resolve(__dirname, 'packages/addon-finance/src/index.ts'),
        '@craft/addon-workflow': path.resolve(__dirname, 'packages/addon-workflow/src/index.ts'),
        '@craft/addon-intelligence': path.resolve(__dirname, 'packages/addon-intelligence/src/index.ts'),
        '@craft/addon-engineering': path.resolve(__dirname, 'packages/addon-engineering/src/index.ts'),
        '@craft/addon-operations': path.resolve(__dirname, 'packages/addon-operations/src/index.ts'),
        '@craft/api': path.resolve(__dirname, 'apps/api/src/index.ts'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
