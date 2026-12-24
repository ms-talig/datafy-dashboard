import {
  formatDate,
  formatNumber,
  formatPercent,
  NOT_AVAILABLE,
} from '../../../shared/domain/format.ts';
import type { VolumeInfo } from '../../../shared/domain/types.ts';
import { LabelValue } from '../../ui/index.ts';
import { AutoScaleStatus } from '../volumes/cells/AutoScaleStatus.tsx';
import { EligibilityBadge } from '../volumes/cells/EligibilityBadge.tsx';
import { InstanceChip } from '../volumes/cells/InstanceChip.tsx';
import { SizeValue } from '../volumes/cells/SizeValue.tsx';
import styles from './VolumeDetailsContent.module.css';

/** The label/value rows of FR-22, in its order. */
export function VolumeDetailsSection({ volume }: { volume: VolumeInfo }) {
  return (
    <dl className={styles.details}>
      <LabelValue label="Volume ID" value={volume.id} />
      <LabelValue
        label="Name tag"
        value={volume.name ?? <span className={styles.missing}>No Name tag</span>}
      />
      <LabelValue label="Instance ID" value={<InstanceChip instanceId={volume.instanceId} />} />
      <LabelValue label="Region" value={volume.region} />
      <LabelValue label="Volume Type" value={volume.volumeType} />
      <LabelValue label="State" value={volume.state} />
      <LabelValue label="Last attached (UTC)" value={formatDate(volume.lastAttached)} />
      <LabelValue label="Utilization" value={formatPercent(volume.utilizationPct)} />
      <LabelValue label="Used" value={<SizeValue value={volume.usedGiB} />} />
      <LabelValue label="Current Size" value={<SizeValue value={volume.currentSizeGiB} />} />
      <LabelValue label="Original Size" value={<SizeValue value={volume.originalSizeGiB} />} />
      <LabelValue label="IOPS" value={formatNumber(volume.iops)} />
      <LabelValue label="Throughput" value={formatNumber(volume.throughputMiBps)} />
      <LabelValue label="Cluster" value={volume.cluster ?? NOT_AVAILABLE} />
      <LabelValue label="Node Group" value={volume.nodeGroup ?? NOT_AVAILABLE} />
      <LabelValue label="Eligibility" value={<EligibilityBadge eligibility={volume.eligibility} />} />
      <LabelValue label="AutoScale status" value={<AutoScaleStatus status={volume.autoscaleStatus} />} />
    </dl>
  );
}
