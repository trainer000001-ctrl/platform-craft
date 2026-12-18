import express from 'express';
import { AddonKernel } from './kernel/AddonKernel';
import { createApiRouter } from './router';

async function startStandaloneApi() {
  const kernel = new AddonKernel();
  await kernel.boot();

  const app = express();
  app.use('/api/v1', createApiRouter(kernel));

  const port = Number(process.env.API_PORT ?? 4000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`[craft/api] standalone API listening on http://localhost:${port}`);
  });
}

startStandaloneApi().catch((err) => {
  console.error('[craft/api] failed to boot:', err);
  process.exit(1);
});
