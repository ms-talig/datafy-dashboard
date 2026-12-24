import type { BadgeProps } from '../../contracts/ui.ts';
import styles from './Badge.module.css';

export function Badge({ tone, children }: BadgeProps) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>;
}
