import styles from './VolumesTable.module.css';

interface TableResultCountProps {
  loadedCount: number;
  totalMatching: number;
}

/** Loaded range out of all matching volumes, without separators (FR-10). */
export function TableResultCount({ loadedCount, totalMatching }: TableResultCountProps) {
  const first = loadedCount === 0 ? 0 : 1;
  return <p className={styles.note}>{`${first} - ${loadedCount} out of ${totalMatching} volumes`}</p>;
}
