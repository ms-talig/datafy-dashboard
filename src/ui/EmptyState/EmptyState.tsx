import type { EmptyStateProps } from '../../contracts/ui.ts';
import styles from './EmptyState.module.css';

export function EmptyState({ message }: EmptyStateProps) {
  return <p className={styles.state}>{message}</p>;
}
