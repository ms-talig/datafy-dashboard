// Invented test data: 4 Supported, 3 Pending Setup, 5 Unsupported; 10 unreviewed.
import type {
  Eligibility,
  StoredVolume,
  UtilizationSample,
} from '../../shared/domain/types.ts';

export const REFERENCE_TIME = '2030-01-02T00:00:00Z';

const HALF_HOUR_MS = 30 * 60 * 1000;
/** 24 hours of 30-minute samples, both ends included. */
export const SAMPLES_PER_DAY = 49;

/** Ascending samples that end at REFERENCE_TIME, with a constant utilization. */
export function history(utilizationPct: number, count = SAMPLES_PER_DAY): UtilizationSample[] {
  return Array.from({ length: count }, (_, index) => ({
    at: new Date(Date.parse(REFERENCE_TIME) - (count - 1 - index) * HALF_HOUR_MS)
      .toISOString()
      .replace('.000Z', 'Z'),
    utilizationPct,
    usedGiB: utilizationPct,
  }));
}

export function volume(overrides: Partial<StoredVolume> & { id: string }): StoredVolume {
  return {
    name: overrides.id,
    instanceId: `i-${overrides.id}`,
    region: 'test-region-1',
    volumeType: 'gp3',
    state: 'in-use',
    lastAttached: '2029-12-01T08:00:00Z',
    currentSizeGiB: 100,
    originalSizeGiB: 100,
    usedGiB: 40,
    utilizationPct: 40,
    iops: 3000,
    throughputMiBps: 125,
    cluster: 'test-cluster',
    nodeGroup: 'test-group',
    eligibility: 'Supported',
    autoscaleStatus: 'No AutoScaler',
    eligibilityNotes: [{ title: 'Test note', detail: 'Invented detail' }],
    tags: overrides.name === null ? [] : [{ key: 'Name', value: overrides.name ?? overrides.id }],
    reviewed: false,
    reviewNote: null,
    reviewedBy: null,
    reviewedAt: null,
    utilizationHistory: history(40),
    ...overrides,
  };
}

const ELIGIBILITY: Eligibility[] = [
  'Supported',
  'Pending Setup',
  'Unsupported',
  'Supported',
  'Unsupported',
  'Pending Setup',
  'Supported',
  'Unsupported',
  'Unsupported',
  'Pending Setup',
  'Supported',
  'Unsupported',
];

const reviewed: Partial<StoredVolume> = {
  reviewed: true,
  reviewNote: 'Checked for the test',
  reviewedBy: 'Automation',
  reviewedAt: '2029-12-15T10:00:00Z',
};

/** Fresh objects on every call, so no test can affect another. */
export function testVolumes(): StoredVolume[] {
  return ELIGIBILITY.map((eligibility, index) =>
    volume({
      id: `vol-test-${String(index + 1).padStart(2, '0')}`,
      eligibility,
      ...(index === 1 || index === 4 ? reviewed : {}),
      // Null-valued fields and no samples.
      ...(index === 11
        ? {
            name: null,
            instanceId: null,
            state: 'available' as const,
            lastAttached: null,
            usedGiB: null,
            utilizationPct: null,
            cluster: null,
            nodeGroup: null,
            autoscaleStatus: 'Unattached' as const,
            utilizationHistory: [],
          }
        : {}),
    }),
  );
}
