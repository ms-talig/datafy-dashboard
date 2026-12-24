import type { AutoScaleStatus as Status } from '../../../../shared/domain/types.ts';
import { InfoIcon } from '../../../ui/index.ts';
import styles from './cells.module.css';

export function AutoScaleStatus({ status }: { status: Status }) {
  return (
    <span className={styles.withIcon}>
      <InfoIcon />
      {status}
    </span>
  );
}
