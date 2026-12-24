import { useId, type Ref } from 'react';
import type { ISODateTime } from '../../../shared/domain/types.ts';
import { ReviewStatus } from '../volumes/cells/ReviewStatus.tsx';
import { ReviewRecord } from './ReviewRecord.tsx';
import styles from './SavedReview.module.css';

interface SavedReviewProps {
  reviewNote: string;
  reviewedBy: string;
  reviewedAt: ISODateTime;
  /** Focus target after a save (D3-13). */
  headingRef: Ref<HTMLHeadingElement>;
}

/** Read-only: a saved review cannot be edited or repeated (FR-24). */
export function SavedReview({ reviewNote, reviewedBy, reviewedAt, headingRef }: SavedReviewProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={styles.saved}>
      <h3 id={titleId} ref={headingRef} tabIndex={-1} className={styles.title}>
        Review status
      </h3>
      <ReviewStatus reviewed />
      <p className={styles.note}>{reviewNote}</p>
      <ReviewRecord reviewedBy={reviewedBy} reviewedAt={reviewedAt} />
    </section>
  );
}
