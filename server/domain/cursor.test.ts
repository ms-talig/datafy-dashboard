// FR-8, FR-9, NFR-15
import { describe, expect, it } from 'vitest';
import { createRepository } from '../store/repository.ts';
import { testVolumes } from '../test-fixtures/volumes.ts';
import { decodeCursor, encodeCursor, type CursorPayload } from './cursor.ts';
import { DomainError } from './errors.ts';

const store = createRepository(testVolumes()).get('default');
const payload: CursorPayload = {
  v: 1,
  dataset: 'default',
  filter: 'Supported',
  afterId: 'vol-test-04',
};
const expected = { dataset: 'default', filter: 'Supported', store } as const;
const encodeRaw = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

describe('list cursor', () => {
  it('round-trips', () => {
    expect(decodeCursor(encodeCursor(payload), expected)).toEqual(payload);
  });

  it.each([
    ['an empty string', ''],
    ['text that is not a cursor', 'not-a-cursor'],
    ['a JSON value that is not an object', encodeRaw(null)],
    ['a missing field', encodeRaw({ v: 1, dataset: 'default', filter: 'Supported' })],
    ['another version', encodeRaw({ ...payload, v: 2 })],
    ['another dataset', encodeRaw({ ...payload, dataset: 'scale' })],
    ['another filter', encodeRaw({ ...payload, filter: 'all' })],
    ['an unknown afterId', encodeRaw({ ...payload, afterId: 'vol-missing' })],
    ['an afterId outside the filter', encodeRaw({ ...payload, afterId: 'vol-test-02' })],
  ])('rejects %s', (_, raw) => {
    expect(() => decodeCursor(raw, expected)).toThrow(DomainError);
    expect(() => decodeCursor(raw, expected)).toThrow(/cursor/);
  });
});
