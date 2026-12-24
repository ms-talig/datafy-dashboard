// FR-9, FR-49-51, NFR-15
import { describe, expect, it } from 'vitest';
import { REFERENCE_TIME, testVolumes, volume } from '../test-fixtures/volumes.ts';
import { createRepository, referenceTime } from './repository.ts';

describe('dataset repository', () => {
  it('loads the 12 volumes of the Default dataset in source order (FR-9, FR-51)', () => {
    const source = testVolumes();

    const store = createRepository(source).get('default');

    expect([...store.volumes.keys()]).toEqual(source.map(({ id }) => id));
    expect([...store.volumes.values()]).toEqual(source);
  });

  it('returns deep copies that share nothing with the source or another repository', () => {
    const source = testVolumes();
    const first = createRepository(source);
    const second = createRepository(source);
    const stored = first.get('default').volumes.get(source[0].id)!;

    stored.reviewed = true;
    stored.tags[0].value = 'changed';
    stored.utilizationHistory[0].usedGiB = 999;

    expect(source).toEqual(testVolumes());
    expect([...second.get('default').volumes.values()]).toEqual(testVolumes());
  });

  it('derives referenceTime from the latest sample of any volume', () => {
    expect(createRepository(testVolumes()).get('default').referenceTime).toBe(REFERENCE_TIME);
    expect(
      referenceTime([
        volume({
          id: 'a',
          utilizationHistory: [{ at: '2030-01-03T00:00:00Z', utilizationPct: 1, usedGiB: 1 }],
        }),
        volume({ id: 'b' }),
      ]),
    ).toBe('2030-01-03T00:00:00Z');
  });

  it('has a null referenceTime without samples', () => {
    const repository = createRepository([volume({ id: 'a', utilizationHistory: [] })]);

    expect(repository.get('default').referenceTime).toBeNull();
  });

  it('offers an empty view that does not affect the stores', () => {
    const repository = createRepository(testVolumes());

    const empty = repository.empty();

    expect(empty.volumes.size).toBe(0);
    expect(empty.referenceTime).toBeNull();
    expect(repository.get('default').volumes.size).toBe(12);
  });
});

describe('dataset isolation (FR-66)', () => {
  it.each([
    ['default', 'scale', 'vol-test-01'],
    ['scale', 'default', 'vol-scale-00001'],
  ] as const)('keeps a change in %s out of the other dataset', (dataset, other, id) => {
    const repository = createRepository(testVolumes());
    const before = structuredClone([...repository.get(other).volumes.values()]);

    const changed = repository.get(dataset).volumes.get(id)!;
    changed.reviewed = true;
    changed.tags[0].value = 'changed';

    expect([...repository.get(other).volumes.values()]).toEqual(before);
  });
});
