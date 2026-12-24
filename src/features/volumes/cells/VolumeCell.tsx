import type { VolumeId } from '../../../../shared/domain/types.ts';
import styles from './cells.module.css';

interface VolumeCellProps {
  id: VolumeId;
  name: string | null;
  onOpenVolume(id: VolumeId): void;
}

export function VolumeCell({ id, name, onOpenVolume }: VolumeCellProps) {
  return (
    <>
      {/* data-volume-id identifies the focus-return target of the drawer. */}
      <button type="button" className={styles.link} data-volume-id={id} onClick={() => onOpenVolume(id)}>
        {id}
      </button>
      <span className={styles.secondary}>{name ?? 'No Name tag'}</span>
    </>
  );
}
