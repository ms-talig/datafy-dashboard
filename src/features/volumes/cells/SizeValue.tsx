import { formatNumber, NOT_AVAILABLE, SIZE_UNIT } from '../../../../shared/domain/format.ts';
import styles from './cells.module.css';

/** Size with a muted unit (FR-55); shared by the table and the drawer. */
export function SizeValue({ value }: { value: number | null }) {
  if (value === null) return NOT_AVAILABLE;
  return (
    <span>
      {formatNumber(value)} <span className={styles.unit}>{SIZE_UNIT}</span>
    </span>
  );
}
