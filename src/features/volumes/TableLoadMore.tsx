import type { NextPageState } from '../../contracts/client.ts';
import { RetryState } from '../../ui/index.ts';
import styles from './VolumesTable.module.css';

interface TableLoadMoreProps {
  state: NextPageState;
  onRetry(): void;
}

/** Sits below the rows, so the loaded ones neither move nor disappear (FR-19, FR-20). */
export function TableLoadMore({ state, onRetry }: TableLoadMoreProps) {
  return (
    <div className={styles.loadMore}>
      {/* Always present, so that the loading message is announced. */}
      <p role="status" className={styles.note}>
        {state === 'loading' ? 'Loading more volumes…' : ''}
      </p>
      {state === 'error' && <RetryState message="Unable to load more volumes." onRetry={onRetry} />}
    </div>
  );
}
