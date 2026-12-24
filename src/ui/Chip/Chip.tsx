import type { ChipProps } from '../../contracts/ui.ts';
import styles from './Chip.module.css';

export function Chip({ tone = 'neutral', children }: ChipProps) {
  return <span className={`${styles.chip} ${styles[tone]}`}>{children}</span>;
}
