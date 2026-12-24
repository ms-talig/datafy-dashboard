import type { Ref } from 'react';
import { formatPercent } from '../../../shared/domain/format.ts';
import type { VolumeId, VolumeItem } from '../../../shared/domain/types.ts';
import { AutoScaleStatus } from './cells/AutoScaleStatus.tsx';
import { EligibilityBadge } from './cells/EligibilityBadge.tsx';
import { InstanceChip } from './cells/InstanceChip.tsx';
import { ReviewStatus } from './cells/ReviewStatus.tsx';
import { SizeValue } from './cells/SizeValue.tsx';
import { VolumeCell } from './cells/VolumeCell.tsx';
import styles from './VolumesTable.module.css';

interface VolumeRowProps {
  volume: VolumeItem;
  /** Position among the loaded rows. */
  index: number;
  rowRef: Ref<HTMLTableRowElement>;
  onOpenVolume(id: VolumeId): void;
  /** The volume that holds focus, or null when focus leaves the row. */
  onFocusChange(id: VolumeId | null): void;
}

export function VolumeRow({ volume, index, rowRef, onOpenVolume, onFocusChange }: VolumeRowProps) {
  return (
    <tr
      ref={rowRef}
      data-index={index}
      // The header row is row 1.
      aria-rowindex={index + 2}
      onFocus={() => onFocusChange(volume.id)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onFocusChange(null);
      }}
    >
      <td>
        <VolumeCell id={volume.id} name={volume.name} onOpenVolume={onOpenVolume} />
      </td>
      <td className={styles.instanceCell}>
        <InstanceChip instanceId={volume.instanceId} />
      </td>
      <td>
        <SizeValue value={volume.currentSizeGiB} />
      </td>
      <td>{formatPercent(volume.utilizationPct)}</td>
      <td>
        <EligibilityBadge eligibility={volume.eligibility} />
      </td>
      <td>
        <AutoScaleStatus status={volume.autoscaleStatus} />
      </td>
      <td>
        <ReviewStatus reviewed={volume.reviewed} />
      </td>
    </tr>
  );
}
