// HTTP behavior of the API: FR-49, NFR-14, NFR-15 and the requirements named per group.
import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { SCENARIO_DELAY_MS, SCENARIO_TARGETS } from '../shared/api/contracts.ts';
import { createApp } from './app.ts';
import { errorHandler } from './http/errors.ts';
import { testVolumes } from './test-fixtures/volumes.ts';

const testApp = () => createApp({ defaultVolumes: testVolumes() });

const apiError = (code: string) => ({ code, message: expect.any(String) });

describe('request infrastructure', () => {
  it.each([
    'dataset=other',
    'scenario=error-everything',
    'dataset=default&dataset=scale',
    'scenario=normal&scenario=empty',
  ])('rejects "%s" with 400', async (query) => {
    const response = await request(testApp()).get(`/api/volumes?${query}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual(apiError('INVALID_REQUEST'));
  });

  it('rejects malformed JSON with 400', async () => {
    const response = await request(testApp())
      .post('/api/volumes/vol-test-01/review')
      .set('Content-Type', 'application/json')
      .send('{"note":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual(apiError('INVALID_REQUEST'));
  });

  it('rejects an oversized body with 400', async () => {
    const response = await request(testApp())
      .post('/api/volumes/vol-test-01/review')
      .send({ note: 'x'.repeat(200_000) });

    expect(response.status).toBe(400);
    expect(response.body).toEqual(apiError('INVALID_REQUEST'));
  });

  it('answers an unknown path with 404', async () => {
    const response = await request(testApp()).get('/api/unknown');

    expect(response.status).toBe(404);
    expect(response.body).toEqual(apiError('NOT_FOUND'));
  });

  it('reports an unexpected failure as 500 without its details', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failing = express();
    failing.get('/', () => {
      throw new Error('internal detail');
    });
    failing.use(errorHandler);

    const response = await request(failing).get('/');

    expect(response.status).toBe(500);
    expect(response.body).toEqual(apiError('SERVER_ERROR'));
    expect(response.text).not.toContain('internal detail');
    expect(log).toHaveBeenCalledOnce();
  });
});

describe('GET /api/volumes (FR-7-10, FR-16, NFR-3)', () => {
  it('returns every volume of the Default dataset in one default page', async () => {
    const response = await request(testApp()).get('/api/volumes');

    expect(response.status).toBe(200);
    expect(response.body.items).toHaveLength(12);
    expect(response.body).toMatchObject({ totalMatching: 12, nextCursor: null });
  });

  it('pages the Scale dataset with the default limit of 50', async () => {
    const app = testApp();

    const first = await request(app).get('/api/volumes?dataset=scale');
    const second = await request(app)
      .get('/api/volumes')
      .query({ dataset: 'scale', cursor: first.body.nextCursor });

    expect(first.body.items).toHaveLength(50);
    expect(first.body.totalMatching).toBe(5000);
    expect(second.body.items[0].id).toBe('vol-scale-00051');
  });

  it('filters by the wire filter value', async () => {
    const response = await request(testApp()).get('/api/volumes?filter=pending-setup&limit=2');

    expect(response.body.totalMatching).toBe(3);
    expect(response.body.items.map((item: { id: string }) => item.id)).toEqual([
      'vol-test-02',
      'vol-test-06',
    ]);
    expect(response.body.nextCursor).toEqual(expect.any(String));
  });

  it.each([
    'filter=Supported',
    'limit=0',
    'limit=-1',
    'limit=1.5',
    'limit=ten',
    'limit=',
    'limit=99999999999999999999',
    'cursor=',
    'cursor=broken',
    'cursor=a&cursor=b',
  ])('rejects "%s" with 400', async (query) => {
    const response = await request(testApp()).get(`/api/volumes?${query}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual(apiError('INVALID_REQUEST'));
  });

  it('rejects a cursor of another filter', async () => {
    const app = testApp();
    const first = await request(app).get('/api/volumes?filter=supported&limit=1');

    const response = await request(app)
      .get('/api/volumes')
      .query({ filter: 'all', cursor: first.body.nextCursor });

    expect(response.status).toBe(400);
  });
});

describe('GET /api/fleet/statistics (FR-3-5, FR-7)', () => {
  it('returns the fleet counts, whatever filter is sent', async () => {
    const response = await request(testApp()).get('/api/fleet/statistics?filter=supported');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      totalVolumes: 12,
      needsReview: 10,
      eligibilityCounts: { Supported: 4, 'Pending Setup': 3, Unsupported: 5 },
    });
  });
});

describe('GET /api/fleet/history (FR-28-32)', () => {
  it('uses the 3h range by default', async () => {
    const response = await request(testApp()).get('/api/fleet/history');

    expect(response.status).toBe(200);
    expect(response.body.volumesWithData).toBe(11);
    expect(response.body.samples).toHaveLength(7);
    expect(response.body.samples[0]).toEqual({
      at: '2030-01-01T21:00:00Z',
      averageUtilizationPct: 40,
      totalUsedGiB: 440,
    });
  });

  it('returns the 24h range', async () => {
    const response = await request(testApp()).get('/api/fleet/history?range=24h');

    expect(response.body.samples).toHaveLength(49);
  });

  it('rejects an invalid range with 400', async () => {
    const response = await request(testApp()).get('/api/fleet/history?range=1h');

    expect(response.status).toBe(400);
    expect(response.body).toEqual(apiError('INVALID_REQUEST'));
  });
});

describe('GET /api/volumes/:id (FR-22-24, FR-39, FR-50)', () => {
  it('returns the volume without its history', async () => {
    const response = await request(testApp()).get('/api/volumes/vol-test-02');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: 'vol-test-02', reviewed: true });
    expect(response.body).not.toHaveProperty('utilizationHistory');
  });

  it('decodes an encoded ID', async () => {
    const response = await request(testApp()).get('/api/volumes/vol%2Dtest%2D01');

    expect(response.body.id).toBe('vol-test-01');
  });

  it('answers an unknown ID with 404', async () => {
    const response = await request(testApp()).get('/api/volumes/vol-missing');

    expect(response.status).toBe(404);
    expect(response.body).toEqual(apiError('NOT_FOUND'));
  });

  it('answers a badly encoded ID with 400', async () => {
    const response = await request(testApp()).get('/api/volumes/%E0%A4%A');

    expect(response.status).toBe(400);
    expect(response.body).toEqual(apiError('INVALID_REQUEST'));
  });
});

describe('GET /api/volumes/:id/history (FR-33-35)', () => {
  it.each([
    ['', 7],
    ['?range=3h', 7],
    ['?range=24h', 49],
  ])('returns the samples for "%s"', async (query, count) => {
    const response = await request(testApp()).get(`/api/volumes/vol-test-01/history${query}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(count);
  });

  it('returns an empty array without samples', async () => {
    const response = await request(testApp()).get('/api/volumes/vol-test-12/history');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it.each([
    ['vol-test-01/history?range=week', 400, 'INVALID_REQUEST'],
    ['vol-missing/history', 404, 'NOT_FOUND'],
  ])('rejects %s', async (path, status, code) => {
    const response = await request(testApp()).get(`/api/volumes/${path}`);

    expect(response.status).toBe(status);
    expect(response.body).toEqual(apiError(code));
  });
});

describe('POST /api/volumes/:id/review (FR-37-43, FR-50)', () => {
  const review = (app: ReturnType<typeof testApp>, id: string, body: object) =>
    request(app).post(`/api/volumes/${id}/review`).send(body);

  it('saves the review and shows it in later responses', async () => {
    const app = testApp();

    const response = await review(app, 'vol-test-01', { note: ' Checked ' });

    expect(response.status).toBe(200);
    expect(response.body.needsReview).toBe(9);
    expect(response.body.volume).toMatchObject({
      id: 'vol-test-01',
      reviewed: true,
      reviewNote: 'Checked',
      reviewedBy: 'Automation',
    });
    const details = await request(app).get('/api/volumes/vol-test-01');
    expect(details.body).toEqual(response.body.volume);
    const statistics = await request(app).get('/api/fleet/statistics');
    expect(statistics.body.needsReview).toBe(9);
    const page = await request(app).get('/api/volumes?limit=1');
    expect(page.body.items[0].reviewed).toBe(true);
  });

  it('ignores review fields sent by the client', async () => {
    const response = await review(testApp(), 'vol-test-01', {
      note: 'Checked',
      reviewedBy: 'Someone',
      reviewedAt: '2000-01-01T00:00:00Z',
      eligibility: 'Unsupported',
    });

    expect(response.body.volume.reviewedBy).toBe('Automation');
    expect(response.body.volume.reviewedAt).not.toBe('2000-01-01T00:00:00Z');
    expect(response.body.volume.eligibility).toBe('Supported');
  });

  it.each([
    ['vol-missing', { note: 'x' }, 404, 'NOT_FOUND'],
    ['vol-test-02', { note: '' }, 409, 'ALREADY_REVIEWED'],
    ['vol-test-01', { note: '   ' }, 400, 'INVALID_NOTE'],
    ['vol-test-01', {}, 400, 'INVALID_NOTE'],
    ['vol-test-01', ['x'], 400, 'INVALID_NOTE'],
  ])('rejects %s with body %j', async (id, body, status, code) => {
    const response = await review(testApp(), id, body);

    expect(response.status).toBe(status);
    expect(response.body).toEqual(apiError(code));
  });

  it('rejects a body that is not JSON as a missing note', async () => {
    const response = await request(testApp())
      .post('/api/volumes/vol-test-01/review')
      .set('Content-Type', 'text/plain')
      .send('note');

    expect(response.status).toBe(400);
    expect(response.body).toEqual(apiError('INVALID_NOTE'));
  });

  it('keeps the state of each application separate', async () => {
    const [first, second] = [testApp(), testApp()];

    await review(first, 'vol-test-01', { note: 'Checked' });
    const other = await request(second).get('/api/volumes/vol-test-01');

    expect(other.body.reviewed).toBe(false);
  });
});

describe('demo scenarios (FR-46-48, FR-52)', () => {
  const REQUESTS = {
    list: { method: 'get', path: '/api/volumes' },
    listMore: { method: 'get', path: '/api/volumes' },
    statistics: { method: 'get', path: '/api/fleet/statistics' },
    fleet3h: { method: 'get', path: '/api/fleet/history?range=3h' },
    fleet24h: { method: 'get', path: '/api/fleet/history?range=24h' },
    details: { method: 'get', path: '/api/volumes/vol-test-01' },
    volumeHistory: { method: 'get', path: '/api/volumes/vol-test-01/history' },
    review: { method: 'post', path: '/api/volumes/vol-test-01/review' },
  } as const;
  type Name = keyof typeof REQUESTS;

  const TARGETED: Record<(typeof SCENARIO_TARGETS)[number], Name[]> = {
    initial: ['list', 'statistics', 'fleet3h'],
    'list-more': ['listMore'],
    details: ['details'],
    'fleet-history': ['fleet24h'],
    'volume-history': ['volumeHistory'],
    review: ['review'],
  };

  async function cursorOf(app: ReturnType<typeof testApp>): Promise<string> {
    const first = await request(app).get('/api/volumes?limit=1');
    return first.body.nextCursor;
  }

  async function send(
    app: ReturnType<typeof testApp>,
    name: Name,
    scenario: string,
    cursor: string,
  ) {
    const { method, path } = REQUESTS[name];
    const query = name === 'listMore' ? { scenario, cursor, limit: 1 } : { scenario };
    return request(app)[method](path).query(query).send(method === 'post' ? { note: 'x' } : undefined);
  }

  it.each(SCENARIO_TARGETS)('error-%s fails only its targets and changes no data', async (target) => {
    const app = testApp();
    const cursor = await cursorOf(app);

    for (const name of Object.keys(REQUESTS) as Name[]) {
      if (name === 'review' && target !== 'review') continue;
      const response = await send(app, name, `error-${target}`, cursor);

      expect([name, response.status]).toEqual([name, TARGETED[target].includes(name) ? 500 : 200]);
      if (response.status === 500) expect(response.body).toEqual(apiError('SERVER_ERROR'));
    }
    if (target === 'review') {
      const details = await request(app).get('/api/volumes/vol-test-01');
      expect(details.body.reviewed).toBe(false);
    }
  });

  it('delays a targeted request by the fixed duration, then handles it', async () => {
    const app = testApp();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const done = vi.fn();
      const pending = request(app)
        .get('/api/volumes/vol-test-01?scenario=delay-details')
        .then((response) => {
          done();
          return response;
        });
      // Yield until the server has started the delay. vi.waitFor would advance
      // the fake clock, and setImmediate is not faked here.
      while (vi.getTimerCount() === 0) await new Promise((resolve) => setImmediate(resolve));
      await vi.advanceTimersByTimeAsync(SCENARIO_DELAY_MS - 1);
      expect(done).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);

      expect((await pending).status).toBe(200);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    ['/api/volumes', { items: [], totalMatching: 0, nextCursor: null }],
    [
      '/api/fleet/statistics',
      {
        totalVolumes: 0,
        needsReview: 0,
        eligibilityCounts: { Supported: 0, 'Pending Setup': 0, Unsupported: 0 },
      },
    ],
    ['/api/fleet/history', { volumesWithData: 0, samples: [] }],
    ['/api/fleet/history?range=24h', { volumesWithData: 0, samples: [] }],
  ])('answers %s from an empty dataset under "empty"', async (path, body) => {
    const response = await request(testApp()).get(path).query({ scenario: 'empty' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual(body);
  });

  it.each(['details', 'volumeHistory', 'review'] as const)(
    'answers %s with 404 under "empty" without changing data',
    async (name) => {
      const app = testApp();

      const response = await send(app, name, 'empty', '');

      expect(response.status).toBe(404);
      const statistics = await request(app).get('/api/fleet/statistics');
      expect(statistics.body).toMatchObject({ totalVolumes: 12, needsReview: 10 });
    },
  );

  it('accepts a valid cursor under "empty" and returns the empty page', async () => {
    const app = testApp();

    const response = await send(app, 'listMore', 'empty', await cursorOf(app));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ items: [], totalMatching: 0, nextCursor: null });
  });

  it.each([
    ['/api/volumes?cursor=broken', 'error-initial'],
    ['/api/volumes?cursor=broken', 'error-list-more'],
    ['/api/volumes?cursor=broken', 'empty'],
    ['/api/volumes?limit=0', 'error-initial'],
    ['/api/fleet/history?range=1h', 'error-initial'],
    ['/api/volumes/vol-test-01/history?range=1h', 'error-volume-history'],
    ['/api/volumes?dataset=other', 'error-initial'],
  ])('rejects the invalid request %s with 400 under "%s"', async (path, scenario) => {
    const response = await request(testApp()).get(`${path}&scenario=${scenario}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual(apiError('INVALID_REQUEST'));
  });
});

describe('dataset isolation (FR-52, FR-66)', () => {
  const needsReview = async (app: ReturnType<typeof testApp>, dataset: string) => {
    const response = await request(app).get('/api/fleet/statistics').query({ dataset });
    return response.body.needsReview;
  };

  it('keeps reviews per dataset', async () => {
    const app = testApp();
    const scaleBefore = await needsReview(app, 'scale');

    await request(app).post('/api/volumes/vol-test-01/review').send({ note: 'x' });

    expect(await needsReview(app, 'default')).toBe(9);
    expect(await needsReview(app, 'scale')).toBe(scaleBefore);

    await request(app)
      .post('/api/volumes/vol-scale-00001/review?dataset=scale')
      .send({ note: 'x' });

    expect(await needsReview(app, 'default')).toBe(9);
    expect(await needsReview(app, 'scale')).toBe(scaleBefore - 1);
  });
});
