// Synthetic volumes for client tests (C-21).
import type { Eligibility, StoredVolume } from '../../../shared/domain/types.ts';

export const SAMPLE_TIMES = ['2026-01-01T00:00:00.000Z', '2026-01-01T00:30:00.000Z'];

const ELIGIBILITIES: Eligibility[] = ['Supported', 'Pending Setup', 'Unsupported'];

export function makeVolume(index: number, overrides: Partial<StoredVolume> = {}): StoredVolume {
  return {
    id: `vol-${String(index).padStart(4, '0')}`,
    name: `volume-${index}`,
    instanceId: `i-${index}`,
    region: 'us-east-1',
    volumeType: 'gp3',
    state: 'in-use',
    lastAttached: SAMPLE_TIMES[0],
    currentSizeGiB: 100,
    originalSizeGiB: 100,
    usedGiB: 40,
    utilizationPct: 40,
    iops: 3000,
    throughputMiBps: 125,
    cluster: null,
    nodeGroup: null,
    eligibility: ELIGIBILITIES[(index - 1) % ELIGIBILITIES.length],
    autoscaleStatus: 'No AutoScaler',
    eligibilityNotes: [],
    tags: [],
    reviewed: false,
    reviewNote: null,
    reviewedBy: null,
    reviewedAt: null,
    utilizationHistory: SAMPLE_TIMES.map((at) => ({ at, utilizationPct: 40, usedGiB: 40 })),
    ...overrides,
  };
}

export function makeVolumes(count: number): StoredVolume[] {
  return Array.from({ length: count }, (_, index) => makeVolume(index + 1));
}
