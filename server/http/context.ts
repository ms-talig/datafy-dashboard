// Query parameters shared by the endpoints (IF-2). All of them are untrusted.
import type { Request } from 'express';
import { SCENARIO_TARGETS, type Scenario } from '../../shared/api/contracts.ts';
import { DATASETS, type Dataset } from '../../shared/domain/types.ts';
import { DomainError } from '../domain/errors.ts';

const SCENARIOS: readonly Scenario[] = [
  'normal',
  'empty',
  ...SCENARIO_TARGETS.flatMap((target) => [`error-${target}`, `delay-${target}`] as const),
];

export function invalidParameter(name: string): DomainError {
  return new DomainError('INVALID_REQUEST', `Invalid "${name}" parameter.`);
}

/** The single value of a query parameter; a repeated parameter is invalid. */
export function queryValue(query: Request['query'], name: string): string | undefined {
  const value = query[name];
  if (value === undefined || typeof value === 'string') return value;
  throw invalidParameter(name);
}

/** A parameter restricted to a fixed set of values, with a default when omitted. */
export function enumParameter<T extends string>(
  query: Request['query'],
  name: string,
  allowed: readonly T[],
  fallback: T,
): T {
  const value = queryValue(query, name);
  if (value === undefined) return fallback;
  const match = allowed.find((candidate) => candidate === value);
  if (match === undefined) throw invalidParameter(name);
  return match;
}

export const readDataset = (query: Request['query']): Dataset =>
  enumParameter(query, 'dataset', DATASETS, 'default');

export const readScenario = (query: Request['query']): Scenario =>
  enumParameter(query, 'scenario', SCENARIOS, 'normal');
