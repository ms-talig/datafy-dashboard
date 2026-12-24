import type { RetryStateProps } from '../../contracts/ui.ts';
import { Button } from '../Button/Button.tsx';
import { InfoIcon } from '../icons/icons.tsx';
import styles from './RetryState.module.css';

export function RetryState({ title, message, onRetry }: RetryStateProps) {
  return (
    <div className={styles.state} role="alert">
      <span className={styles.badge}>
        <InfoIcon size={24} strokeWidth={2} />
      </span>
      {title && <p className={styles.title}>{title}</p>}
      <p className={styles.message}>{message}</p>
      <Button variant="primary" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
