import { CheckIcon } from '../../../ui/index.ts';
import styles from './cells.module.css';

export function ReviewStatus({ reviewed }: { reviewed: boolean }) {
  if (!reviewed) return <span className={styles.secondary}>Needs review</span>;
  return (
    <span className={`${styles.withIcon} ${styles.reviewed}`}>
      <CheckIcon />
      Reviewed
    </span>
  );
}
