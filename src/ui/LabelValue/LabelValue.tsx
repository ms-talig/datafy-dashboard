import type { LabelValueProps } from '../../contracts/ui.ts';
import styles from './LabelValue.module.css';

/** One term and its value; the caller provides the surrounding `dl`. */
export function LabelValue({ label, value }: LabelValueProps) {
  return (
    <div className={styles.row}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{value}</dd>
    </div>
  );
}
