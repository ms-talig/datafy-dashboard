// HTTP handlers (C-17): parse the request, apply the scenario, call the domain
// services, shape the response. Parameters are validated before the scenario,
// so an invalid request is always rejected (IF-2).
import { Router, type Request, type Response } from 'express';
import {
  FILTER_BY_WIRE_FILTER,
  LIST_PAGE_LIMIT,
  type Scenario,
  type ScenarioTarget,
  type WireFilter,
} from '../../shared/api/contracts.ts';
import {
  TIME_RANGES,
  type Dataset,
  type DatasetStore,
  type TimeRange,
} from '../../shared/domain/types.ts';
import { decodeCursor } from '../domain/cursor.ts';
import {
  details,
  fleetHistory,
  list,
  saveReview,
  statistics,
  volumeHistory,
} from '../domain/services.ts';
import type { DatasetRepository } from '../store/repository.ts';
import {
  enumParameter,
  invalidParameter,
  queryValue,
  readDataset,
  readScenario,
} from './context.ts';
import { applyScenario } from './scenarios.ts';

interface DataContext {
  dataset: Dataset;
  scenario: Scenario;
}

const contextOf = (response: Response): DataContext => response.locals as DataContext;

const readRange = (query: Request['query']): TimeRange =>
  enumParameter(query, 'range', TIME_RANGES, '3h');

/** The submitted note, unchecked: the domain service validates it (FR-38). */
function noteOf(body: unknown): unknown {
  return typeof body === 'object' && body !== null && 'note' in body ? body.note : undefined;
}

const WIRE_FILTERS = Object.keys(FILTER_BY_WIRE_FILTER) as WireFilter[];

function readLimit(query: Request['query']): number {
  const value = queryValue(query, 'limit');
  if (value === undefined) return LIST_PAGE_LIMIT;
  const limit = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(limit) || limit < 1) {
    throw invalidParameter('limit');
  }
  return limit;
}

export function createRouter(repository: DatasetRepository): Router {
  const router = Router();

  router.use((request, response, next) => {
    Object.assign(response.locals, {
      dataset: readDataset(request.query),
      scenario: readScenario(request.query),
    });
    next();
  });

  /** Applies the scenario, then returns the store that answers the request. */
  async function simulate(response: Response, target: ScenarioTarget): Promise<DatasetStore> {
    const { dataset, scenario } = contextOf(response);
    await applyScenario(scenario, target);
    return scenario === 'empty' ? repository.empty() : repository.get(dataset);
  }

  router.get('/volumes', async (request, response) => {
    const { dataset } = contextOf(response);
    const filter =
      FILTER_BY_WIRE_FILTER[enumParameter(request.query, 'filter', WIRE_FILTERS, 'all')];
    const limit = readLimit(request.query);
    const cursor = queryValue(request.query, 'cursor');
    // Checked against the real dataset, also under the `empty` scenario.
    const after =
      cursor === undefined
        ? null
        : decodeCursor(cursor, { dataset, filter, store: repository.get(dataset) });
    const store = await simulate(response, after ? 'list-more' : 'initial');
    response.json(list(dataset, store, { filter, limit, after }));
  });

  router.get('/fleet/statistics', async (_request, response) => {
    response.json(statistics(await simulate(response, 'initial')));
  });

  router.get('/fleet/history', async (request, response) => {
    const range = readRange(request.query);
    // The page's first load uses 3h; a later change to 24h can fail on its own (A5-1).
    const store = await simulate(response, range === '3h' ? 'initial' : 'fleet-history');
    response.json(fleetHistory(store, range));
  });

  router.get('/volumes/:id', async (request, response) => {
    response.json(details(await simulate(response, 'details'), request.params.id));
  });

  router.get('/volumes/:id/history', async (request, response) => {
    const range = readRange(request.query);
    const store = await simulate(response, 'volume-history');
    response.json(volumeHistory(store, request.params.id, range));
  });

  router.post('/volumes/:id/review', async (request, response) => {
    const store = await simulate(response, 'review');
    response.json(saveReview(store, request.params.id, noteOf(request.body)));
  });

  return router;
}
