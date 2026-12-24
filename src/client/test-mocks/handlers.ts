// Request interception for client tests only (C-21): the HTTP contract of
// IF-4 to IF-9 over an in-memory list.
import { http, HttpResponse } from 'msw/http';
import {
  API_PATHS,
  FILTER_BY_WIRE_FILTER,
  LIST_PAGE_LIMIT,
  type ApiError,
  type SaveReviewBody,
  type WireFilter,
} from '../../../shared/api/contracts.ts';
import type { StoredVolume, VolumeInfo, VolumeItem } from '../../../shared/domain/types.ts';
import { validateNote } from '../../../shared/domain/validation.ts';
import { makeVolumes } from './data.ts';

export const BASE_URL = 'http://localhost:4000';

/** Full URL of an API path, for handler overrides. */
export const apiUrl = (path: string) => `${BASE_URL}${path}`;

export function toInfo(volume: StoredVolume): VolumeInfo {
  const info: VolumeInfo & { utilizationHistory?: unknown } = { ...volume };
  delete info.utilizationHistory;
  return info;
}

export function toItem(volume: StoredVolume): VolumeItem {
  const { id, name, instanceId, currentSizeGiB, utilizationPct, eligibility } = volume;
  const { autoscaleStatus, reviewed } = volume;
  return {
    id,
    name,
    instanceId,
    currentSizeGiB,
    utilizationPct,
    eligibility,
    autoscaleStatus,
    reviewed,
  };
}

export const apiError = (status: number, code: ApiError['code'], message: string) =>
  HttpResponse.json({ code, message } satisfies ApiError, { status });

export function createMockApi(volumes: StoredVolume[] = makeVolumes(12)) {
  const db = { volumes };
  const needsReview = () => db.volumes.filter((volume) => !volume.reviewed).length;
  const find = (id: unknown) => db.volumes.find((volume) => volume.id === id);
  const notFound = () => apiError(404, 'NOT_FOUND', 'Volume not found.');

  const statistics = () => {
    const count = (eligibility: string) =>
      db.volumes.filter((v) => v.eligibility === eligibility).length;
    return {
      totalVolumes: db.volumes.length,
      needsReview: needsReview(),
      eligibilityCounts: {
        Supported: count('Supported'),
        'Pending Setup': count('Pending Setup'),
        Unsupported: count('Unsupported'),
      },
    };
  };

  const listPage = (requestUrl: string) => {
    const params = new URL(requestUrl).searchParams;
    // The mock trusts the client's wire value.
    const filter = FILTER_BY_WIRE_FILTER[(params.get('filter') ?? 'all') as WireFilter];
    const limit = Number(params.get('limit') ?? LIST_PAGE_LIMIT);
    const matching = db.volumes.filter((v) => filter === 'all' || v.eligibility === filter);
    const cursor = params.get('cursor');
    const start = cursor === null ? 0 : matching.findIndex((v) => `after:${v.id}` === cursor) + 1;
    const page = matching.slice(start, start + limit);
    return {
      items: page.map(toItem),
      totalMatching: matching.length,
      nextCursor: start + limit < matching.length ? `after:${page[page.length - 1].id}` : null,
    };
  };

  const save = (id: unknown, note: unknown) => {
    const volume = find(id);
    if (!volume) return notFound();
    if (volume.reviewed) {
      return apiError(409, 'ALREADY_REVIEWED', 'This volume is already reviewed.');
    }
    const validation = validateNote(note);
    if (!validation.valid) return apiError(400, 'INVALID_NOTE', validation.message);
    const saved: StoredVolume = {
      ...volume,
      reviewed: true,
      reviewNote: validation.note,
      reviewedBy: 'analyst',
      reviewedAt: '2026-01-02T00:00:00.000Z',
    };
    db.volumes = db.volumes.map((v) => (v.id === saved.id ? saved : v));
    return HttpResponse.json({ volume: toInfo(saved), needsReview: needsReview() });
  };

  const handlers = [
    http.get(apiUrl(API_PATHS.volumes), ({ request }) => HttpResponse.json(listPage(request.url))),
    http.get(apiUrl(API_PATHS.fleetStatistics), () => HttpResponse.json(statistics())),
    http.get(apiUrl(API_PATHS.fleetHistory), ({ request }) => {
      const range = new URL(request.url).searchParams.get('range');
      const value = range === '24h' ? 80 : 40;
      return HttpResponse.json({
        volumesWithData: db.volumes.length,
        samples: db.volumes.length
          ? [{ at: '2026-01-01T00:00:00.000Z', averageUtilizationPct: value, totalUsedGiB: value }]
          : [],
      });
    }),
    http.get(`${BASE_URL}/api/volumes/:id`, ({ params }) => {
      const volume = find(params.id);
      return volume ? HttpResponse.json(toInfo(volume)) : notFound();
    }),
    http.get(`${BASE_URL}/api/volumes/:id/history`, ({ params }) => {
      const volume = find(params.id);
      return volume ? HttpResponse.json(volume.utilizationHistory) : notFound();
    }),
    http.post(`${BASE_URL}/api/volumes/:id/review`, async ({ params, request }) => {
      const body = (await request.json()) as SaveReviewBody;
      return save(params.id, body.note);
    }),
  ];

  return { db, handlers, listPage, statistics };
}
