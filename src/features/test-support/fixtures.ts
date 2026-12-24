// Synthetic test data with the REQUIREMENTS.md section 3.4 counts: 12 volumes,
// 4 Supported / 3 Pending Setup / 5 Unsupported, 10 unreviewed, one without samples.
import type {
  Eligibility,
  FleetStatistics,
  FleetUtilizationHistory,
  UtilizationSample,
  VolumeInfo,
  VolumeItem,
} from '../../../shared/domain/types.ts';

const ELIGIBILITY: Eligibility[] = [
  ...Array<Eligibility>(4).fill('Supported'),
  ...Array<Eligibility>(3).fill('Pending Setup'),
  ...Array<Eligibility>(5).fill('Unsupported'),
];

export const volumeId = (index: number) => `vol-${String(index).padStart(4, '0')}`;

export function makeVolume(index: number, overrides: Partial<VolumeInfo> = {}): VolumeInfo {
  const reviewed = index >= 10 && index < 12;
  return {
    id: volumeId(index),
    name: `data-${index}`,
    instanceId: `i-${String(index).padStart(4, '0')}`,
    region: 'eu-west-1',
    volumeType: 'gp3',
    state: 'in-use',
    lastAttached: '2026-02-11T09:05:00Z',
    currentSizeGiB: 2048,
    originalSizeGiB: 4096,
    usedGiB: 1024,
    utilizationPct: 36,
    iops: 3000,
    throughputMiBps: 125,
    cluster: 'prod',
    nodeGroup: 'workers',
    eligibility: ELIGIBILITY[index % ELIGIBILITY.length] ?? 'Supported',
    autoscaleStatus: 'No AutoScaler',
    eligibilityNotes: [{ title: 'Size', detail: 'Within limits' }],
    tags: [
      { key: 'team', value: 'storage' },
      { key: 'env', value: 'prod' },
    ],
    reviewed,
    reviewNote: reviewed ? 'Looks fine' : null,
    reviewedBy: reviewed ? 'Automation' : null,
    reviewedAt: reviewed ? '2026-12-15T09:21:01Z' : null,
    ...overrides,
  };
}

export function toItem(volume: VolumeInfo): VolumeItem {
  const { id, name, instanceId, currentSizeGiB, utilizationPct, eligibility, autoscaleStatus, reviewed } =
    volume;
  return { id, name, instanceId, currentSizeGiB, utilizationPct, eligibility, autoscaleStatus, reviewed };
}

export const makeVolumes = (count = 12) => Array.from({ length: count }, (_, index) => makeVolume(index));

export const statistics: FleetStatistics = {
  totalVolumes: 12,
  needsReview: 10,
  eligibilityCounts: { Supported: 4, 'Pending Setup': 3, Unsupported: 5 },
};

export const emptyStatistics: FleetStatistics = {
  totalVolumes: 0,
  needsReview: 0,
  eligibilityCounts: { Supported: 0, 'Pending Setup': 0, Unsupported: 0 },
};

export function makeSamples(count: number, utilizationPct = 30): UtilizationSample[] {
  return Array.from({ length: count }, (_, index) => ({
    at: new Date(Date.UTC(2026, 11, 15, 9, index * 30)).toISOString(),
    utilizationPct,
    usedGiB: utilizationPct * 10,
  }));
}

export function makeFleetHistory(count: number): FleetUtilizationHistory {
  return {
    volumesWithData: count === 0 ? 0 : 9,
    samples: makeSamples(count).map(({ at }) => ({ at, averageUtilizationPct: 40, totalUsedGiB: 900 })),
  };
}
