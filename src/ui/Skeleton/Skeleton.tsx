import type { SkeletonProps } from '../../contracts/ui.ts';
import styles from './Skeleton.module.css';

export function Skeleton({ width, height }: SkeletonProps) {
  return <span className={styles.skeleton} aria-hidden="true" data-testid="skeleton" style={{ width, height }} />;
}
