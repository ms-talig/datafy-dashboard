// Domain types shared by server and client (C-20, DATA_MODEL.md sections 1, 2 and 4).

export type VolumeId = string;
/** UTC, ISO 8601. */
export type ISODateTime = string;

export type Eligibility = 'Supported' | 'Pending Setup' | 'Unsupported';
export type AutoScaleStatus =
  | 'No AutoScaler'
  | 'Boot Volume'
  | 'Instance Stopped'
  | 'Unattached'
  | 'Unsupported Volume Size';
export type VolumeType = 'gp2' | 'gp3' | 'io2';
export type VolumeState = 'available' | 'in-use';

export const TIME_RANGES = ['3h', '24h'] as const;
export type TimeRange = (typeof TIME_RANGES)[number];

export const DATASETS = ['default', 'scale'] as const;
export type Dataset = (typeof DATASETS)[number];

export type VolumeFilter = 'all' | Eligibility;

export interface VolumeTag {
  key: string;
  value: string;
}

export interface EligibilityNote {
  title: string;
  detail: string;
}

export interface UtilizationSample {
  at: ISODateTime;
  utilizationPct: number;
  usedGiB: number;
}

/**
 * Drawer details: every volume field except the history.
 * Review invariant: when `reviewed` is false the other three review fields
 * are null; when it is true all three are set.
 */
export interface VolumeInfo {
  id: VolumeId;
  name: string | null;
  instanceId: string | null;
  region: string;
  volumeType: VolumeType;
  state: VolumeState;
  lastAttached: ISODateTime | null;

  currentSizeGiB: number;
  originalSizeGiB: number;
  usedGiB: number | null;
  utilizationPct: number | null;
  iops: number;
  throughputMiBps: number;

  cluster: string | null;
  nodeGroup: string | null;

  eligibility: Eligibility;
  autoscaleStatus: AutoScaleStatus;
  eligibilityNotes: EligibilityNote[];
  tags: VolumeTag[];

  reviewed: boolean;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedAt: ISODateTime | null;
}

/** Table row. */
export type VolumeItem = Pick<
  VolumeInfo,
  | 'id'
  | 'name'
  | 'instanceId'
  | 'currentSizeGiB'
  | 'utilizationPct'
  | 'eligibility'
  | 'autoscaleStatus'
  | 'reviewed'
>;

export interface FleetStatistics {
  totalVolumes: number;
  needsReview: number;
  eligibilityCounts: Record<Eligibility, number>;
}

export interface FleetUtilizationSample {
  at: ISODateTime;
  averageUtilizationPct: number;
  totalUsedGiB: number;
}

export interface FleetUtilizationHistory {
  /** Volumes with at least one sample in the selected range. */
  volumesWithData: number;
  samples: FleetUtilizationSample[];
}

/** Server storage only: the authoritative volume, with its history ascending by `at`. */
export interface StoredVolume extends VolumeInfo {
  utilizationHistory: UtilizationSample[];
}

/** Server storage only: one per dataset. Map insertion order is the fixture order. */
export interface DatasetStore {
  volumes: Map<VolumeId, StoredVolume>;
  referenceTime: ISODateTime | null;
}
