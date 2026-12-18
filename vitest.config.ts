import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    testTimeout: 10000,
    setupFiles: ['./apps/ops/src/__tests__/setup.ts'],
    include: ['apps/ops/src/__tests__/**/*.test.{ts,tsx}', 'packages/ui/src/**/*.test.tsx', 'packages/canvas/src/**/*.test.tsx'],
    css: false,
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
      '@craft/contract': path.resolve(import.meta.dirname, 'packages/contract/src/index.ts'),
      '@craft/sdk': path.resolve(import.meta.dirname, 'packages/sdk/src/index.ts'),
      '@craft/divine-corpus': path.resolve(import.meta.dirname, 'packages/divine-corpus/src/index.ts'),
      '@craft/design-tokens': path.resolve(import.meta.dirname, 'packages/design-tokens/src/index.ts'),
      '@craft/ui': path.resolve(import.meta.dirname, 'packages/ui/src/index.ts'),
      '@craft/canvas': path.resolve(import.meta.dirname, 'packages/canvas/src/index.ts'),
      '@craft/orm-engine': path.resolve(import.meta.dirname, 'packages/orm-engine/src/index.ts'),
    },
  },
});
