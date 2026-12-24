// Domain services, tested without HTTP (NFR-15).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DatasetStore, VolumeFilter } from '../../shared/domain/types.ts';
import { createRepository } from '../store/repository.ts';
import { history, REFERENCE_TIME, testVolumes, volume } from '../test-fixtures/volumes.ts';
import { decodeCursor } from './cursor.ts';
import { DomainError } from './errors.ts';
import { details, fleetHistory, list, saveReview, statistics, volumeHistory } from './services.ts';

const testStore = () => createRepository(testVolumes()).get('default');
const ids = (...numbers: number[]) =>
  numbers.map((number) => `vol-test-${String(number).padStart(2, '0')}`);

function allPages(store: DatasetStore, filter: VolumeFilter, limit: number) {
  const pages = [list('default', store, { filter, limit, after: null })];
  let cursor = pages[0].nextCursor;
  while (cursor !== null) {
    const after = decodeCursor(cursor, { dataset: 'default', filter, store });
    const page = list('default', store, { filter, limit, after });
    pages.push(page);
    cursor = page.nextCursor;
  }
  return pages;
}

describe('list (FR-8, FR-9, FR-10, FR-16, NFR-3)', () => {
  it.each([
    ['Supported', ids(1, 4, 7, 11)],
    ['Pending Setup', ids(2, 6, 10)],
    ['Unsupported', ids(3, 5, 8, 9, 12)],
  ] as const)('filters %s over the whole dataset before paginating', (filter, expected) => {
    const pages = allPages(testStore(), filter, 2);

    expect(pages.flatMap((page) => page.items.map(({ id }) => id))).toEqual(expected);
    expect(pages.every((page) => page.totalMatching === expected.length)).toBe(true);
  });

  it.each([1, 5, 12, 50])('covers every volume once, in order, with limit %i', (limit) => {
    const pages = allPages(testStore(), 'all', limit);

    expect(pages.flatMap((page) => page.items.map(({ id }) => id))).toEqual(
      ids(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12),
    );
    expect(pages).toHaveLength(Math.ceil(12 / limit));
    expect(pages.at(-1)!.nextCursor).toBeNull();
  });

  it('has no next page when a page ends exactly at the last match', () => {
    const pages = allPages(testStore(), 'Supported', 2);

    expect(pages).toHaveLength(2);
    expect(pages[1].nextCursor).toBeNull();
  });

  it('returns table rows only', () => {
    const [first] = list('default', testStore(), { filter: 'all', limit: 1, after: null }).items;

    expect(Object.keys(first).sort()).toEqual([
      'autoscaleStatus',
      'currentSizeGiB',
      'eligibility',
      'id',
      'instanceId',
      'name',
      'reviewed',
      'utilizationPct',
    ]);
  });

  it('returns an empty page for an empty dataset', () => {
    const empty = createRepository(testVolumes()).empty();

    expect(list('default', empty, { filter: 'all', limit: 50, after: null })).toEqual({
      items: [],
      totalMatching: 0,
      nextCursor: null,
    });
  });
});

describe('statistics (FR-3, FR-4, FR-5, FR-7)', () => {
  it('counts the whole dataset', () => {
    expect(statistics(testStore())).toEqual({
      totalVolumes: 12,
      needsReview: 10,
      eligibilityCounts: { Supported: 4, 'Pending Setup': 3, Unsupported: 5 },
    });
  });

  it('is all zero for an empty dataset', () => {
    expect(statistics(createRepository(testVolumes()).empty())).toEqual({
      totalVolumes: 0,
      needsReview: 0,
      eligibilityCounts: { Supported: 0, 'Pending Setup': 0, Unsupported: 0 },
    });
  });
});

describe('fleetHistory (FR-28, FR-29, FR-30, FR-31, FR-32)', () => {
  const sample = (at: string, value: number) => ({ at, utilizationPct: value, usedGiB: value });
  const storeOf = (...histories: ReturnType<typeof sample>[][]) =>
    createRepository(
      histories.map((utilizationHistory, index) =>
        volume({ id: `v${index}`, utilizationHistory }),
      ),
    ).get('default');

  it('averages utilization and sums usage, leaving missing samples out', () => {
    const store = storeOf(
      [sample('2030-01-01T23:30:00Z', 10), sample('2030-01-02T00:00:00Z', 20)],
      [sample('2030-01-02T00:00:00Z', 60)],
      [],
    );

    expect(fleetHistory(store, '3h')).toEqual({
      volumesWithData: 2,
      samples: [
        { at: '2030-01-01T23:30:00Z', averageUtilizationPct: 10, totalUsedGiB: 10 },
        { at: '2030-01-02T00:00:00Z', averageUtilizationPct: 40, totalUsedGiB: 80 },
      ],
    });
  });

  it('counts only volumes with a sample in the selected range', () => {
    const store = storeOf([sample('2030-01-01T12:00:00Z', 10)], [sample(REFERENCE_TIME, 30)]);

    expect(fleetHistory(store, '3h').volumesWithData).toBe(1);
    expect(fleetHistory(store, '24h').volumesWithData).toBe(2);
  });

  it('includes both ends of the range', () => {
    const store = storeOf(history(10));

    expect(fleetHistory(store, '3h').samples).toHaveLength(7);
    expect(fleetHistory(store, '3h').samples[0].at).toBe('2030-01-01T21:00:00Z');
    expect(fleetHistory(store, '3h').samples[6].at).toBe(REFERENCE_TIME);
    expect(fleetHistory(store, '24h').samples).toHaveLength(49);
  });

  it('returns ascending timestamps whatever the volume order', () => {
    const store = storeOf([sample(REFERENCE_TIME, 1)], [sample('2030-01-01T23:00:00Z', 1)]);

    expect(fleetHistory(store, '3h').samples.map(({ at }) => at)).toEqual([
      '2030-01-01T23:00:00Z',
      REFERENCE_TIME,
    ]);
  });

  it('is empty without samples', () => {
    const empty = { volumesWithData: 0, samples: [] };

    expect(fleetHistory(storeOf([]), '24h')).toEqual(empty);
    expect(fleetHistory(createRepository(testVolumes()).empty(), '3h')).toEqual(empty);
  });
});

describe('details (FR-22, FR-23, FR-24, FR-39)', () => {
  it('returns every field except the history, including the review', () => {
    const expected: Record<string, unknown> = { ...testVolumes()[1] };
    delete expected.utilizationHistory;

    const info = details(testStore(), 'vol-test-02');

    expect(info).toEqual(expected);
    expect(info).not.toHaveProperty('utilizationHistory');
    expect(info).toMatchObject({ reviewed: true, reviewedBy: 'Automation' });
  });

  it('returns a copy', () => {
    const store = testStore();

    details(store, 'vol-test-01').tags[0].value = 'changed';

    expect(details(store, 'vol-test-01').tags[0].value).toBe('vol-test-01');
  });

  it('throws NOT_FOUND for an unknown ID', () => {
    expect(() => details(testStore(), 'vol-missing')).toThrow(DomainError);
    expect(() => details(testStore(), 'vol-missing')).toThrow(/does not exist/);
  });
});

describe('volumeHistory (FR-33, FR-34, FR-35)', () => {
  it.each([
    ['3h', 7, '2030-01-01T21:00:00Z'],
    ['24h', 49, '2030-01-01T00:00:00Z'],
  ] as const)('returns the inclusive %s range in ascending order', (range, count, first) => {
    const times = volumeHistory(testStore(), 'vol-test-01', range).map(({ at }) => at);

    expect(times).toHaveLength(count);
    expect(times[0]).toBe(first);
    expect(times.at(-1)).toBe(REFERENCE_TIME);
    expect(times.slice().sort()).toEqual(times);
  });

  it('is empty for a volume without samples', () => {
    expect(volumeHistory(testStore(), 'vol-test-12', '24h')).toEqual([]);
  });

  it('anchors the range at the dataset time, not at the volume', () => {
    const store = createRepository([
      volume({
        id: 'old',
        utilizationHistory: [{ at: '2030-01-01T00:00:00Z', utilizationPct: 1, usedGiB: 1 }],
      }),
      volume({ id: 'new' }),
    ]).get('default');

    expect(volumeHistory(store, 'old', '3h')).toEqual([]);
    expect(volumeHistory(store, 'old', '24h')).toHaveLength(1);
  });

  it('returns copies', () => {
    const store = testStore();

    volumeHistory(store, 'vol-test-01', '3h')[0].usedGiB = 999;

    expect(volumeHistory(store, 'vol-test-01', '3h')[0].usedGiB).toBe(40);
  });

  it('throws NOT_FOUND for an unknown ID', () => {
    expect(() => volumeHistory(testStore(), 'vol-missing', '3h')).toThrow(/does not exist/);
  });
});

describe('saveReview (FR-37-43, FR-50, NFR-6)', () => {
  const SAVED_AT = '2031-05-06T07:08:09.000Z';

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(SAVED_AT));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const failure = (code: string) => expect.objectContaining({ code });
  const caught = (action: () => unknown) => {
    try {
      action();
    } catch (error) {
      return error;
    }
    return undefined;
  };

  it('changes the four review fields and nothing else', () => {
    const store = testStore();
    const original = testStore().volumes.get('vol-test-01')!;

    const result = saveReview(store, 'vol-test-01', '  Looks right  ');

    const review = {
      reviewed: true,
      reviewNote: 'Looks right',
      reviewedBy: 'Automation',
      reviewedAt: SAVED_AT,
    };
    expect(store.volumes.get('vol-test-01')).toEqual({ ...original, ...review });
    expect(result.volume).toEqual(details(store, 'vol-test-01'));
    expect(result.volume).not.toHaveProperty('utilizationHistory');
    expect(result.needsReview).toBe(9);
    expect(statistics(store).eligibilityCounts).toEqual(statistics(testStore()).eligibilityCounts);
  });

  it.each([1, 500])('accepts a note of %i characters after trimming', (length) => {
    const note = 'x'.repeat(length);

    expect(saveReview(testStore(), 'vol-test-01', ` ${note} `).volume.reviewNote).toBe(note);
  });

  it.each([
    ['missing', undefined],
    ['not a string', 7],
    ['empty', ''],
    ['only whitespace', '  \n\t '],
    ['501 characters', 'x'.repeat(501)],
  ])('rejects a note that is %s and saves nothing', (_, note) => {
    const store = testStore();

    expect(caught(() => saveReview(store, 'vol-test-01', note))).toEqual(failure('INVALID_NOTE'));
    expect([...store.volumes.values()].filter((item) => item.reviewed)).toHaveLength(2);
    expect(store.volumes.get('vol-test-01')!.reviewNote).toBeNull();
  });

  it('checks the ID first, then the review status, then the note', () => {
    const store = testStore();

    expect(caught(() => saveReview(store, 'vol-missing', ''))).toEqual(failure('NOT_FOUND'));
    expect(caught(() => saveReview(store, 'vol-test-02', ''))).toEqual(
      failure('ALREADY_REVIEWED'),
    );
  });

  it('rejects a second review and keeps the first', () => {
    const store = testStore();
    saveReview(store, 'vol-test-01', 'First');

    expect(caught(() => saveReview(store, 'vol-test-01', 'Second'))).toEqual(
      failure('ALREADY_REVIEWED'),
    );
    expect(details(store, 'vol-test-01').reviewNote).toBe('First');
  });
});
