import { formatDateTime } from '../../../shared/domain/format.ts';
import type { ISODateTime } from '../../../shared/domain/types.ts';
import { LabelValue } from '../../ui/index.ts';
import styles from './SavedReview.module.css';

interface ReviewRecordProps {
  reviewedBy: string;
  reviewedAt: ISODateTime;
}

export function ReviewRecord({ reviewedBy, reviewedAt }: ReviewRecordProps) {
  return (
    <dl className={styles.record}>
      <LabelValue label="Type" value="Review" />
      <LabelValue label="By" value={reviewedBy} />
      <LabelValue label="Start Time" value={formatDateTime(reviewedAt)} />
    </dl>
  );
}
