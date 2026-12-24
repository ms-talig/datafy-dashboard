// Server entry for tests and main.ts. Every call has its own state, and
// importing this module has no side effects.
import express, { type Express } from 'express';
import type { CreateAppOptions } from '../shared/api/contracts.ts';
import { errorHandler, notFoundHandler } from './http/errors.ts';
import { createRouter } from './http/routes.ts';
import { createRepository } from './store/repository.ts';

export function createApp({ defaultVolumes }: CreateAppOptions): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use('/api', express.json(), createRouter(createRepository(defaultVolumes)));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
