import { useEffect, useRef, useState } from 'react';
import type { VolumeId } from '../../../shared/domain/types.ts';
import { useReviewSubmission, useVolume } from '../../client/index.ts';
import { ModalDrawer, RetryState, Skeleton } from '../../ui/index.ts';
import a11y from '../a11y.module.css';
import { ReviewForm } from '../review/ReviewForm.tsx';
import { SavedReview } from '../review/SavedReview.tsx';
import { DrawerHeader } from './DrawerHeader.tsx';
import { VolumeDetailsContent } from './VolumeDetailsContent.tsx';
import { VolumeUtilizationCharts } from './VolumeUtilizationCharts.tsx';
import styles from './VolumeDetailsDrawer.module.css';

interface VolumeDetailsDrawerProps {
  volumeId: VolumeId;
  onClose(): void;
  getReturnFocusTarget(): HTMLElement | null;
}

export function VolumeDetailsDrawer({ volumeId, onClose, getReturnFocusTarget }: VolumeDetailsDrawerProps) {
  const details = useVolume(volumeId);
  const { isSaving, error, submit } = useReviewSubmission(volumeId);
  const name = details.status === 'ready' ? details.data.name : null;
  const title = name ?? volumeId;

  // Focus and announcement follow only a save made here, not the opening of a reviewed volume.
  const [submittedId, setSubmittedId] = useState<VolumeId | null>(null);
  const savedHere = submittedId === volumeId && details.status === 'ready' && details.data.reviewed;
  const savedHeadingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (savedHere) savedHeadingRef.current?.focus();
  }, [savedHere]);

  const save = (note: string) => {
    setSubmittedId(volumeId);
    submit(note);
  };

  return (
    <ModalDrawer
      open
      title={`Volume details: ${title}`}
      dismissDisabled={isSaving}
      onClose={onClose}
      getReturnFocusTarget={getReturnFocusTarget}
    >
      <div className={styles.surface}>
        <DrawerHeader
          title={title}
          subtitle={name === null ? undefined : volumeId}
          isCloseDisabled={isSaving}
          onClose={onClose}
        />
        <div className={styles.body} data-drawer-body="">
          {details.status === 'loading' && (
            <div role="status">
              <span className={a11y.visuallyHidden}>Loading volume details</span>
              <Skeleton height={320} />
            </div>
          )}
          {details.status === 'error' && (
            <RetryState message="Unable to load volume details." onRetry={details.retry} />
          )}
          {details.status === 'ready' && <VolumeDetailsContent volume={details.data} />}
          <VolumeUtilizationCharts key={`charts-${volumeId}`} volumeId={volumeId} />
          {details.status === 'ready' && !details.data.reviewed && (
            <ReviewForm
              key={`review-${volumeId}`}
              volumeId={volumeId}
              isSaving={isSaving}
              error={error}
              onSubmit={save}
            />
          )}
          {details.status === 'ready' && details.data.reviewed && (
            <SavedReview
              // The three review fields are set whenever `reviewed` is true (DATA_MODEL).
              reviewNote={details.data.reviewNote ?? ''}
              reviewedBy={details.data.reviewedBy ?? ''}
              reviewedAt={details.data.reviewedAt ?? ''}
              headingRef={savedHeadingRef}
            />
          )}
        </div>
        {/* Rendered before any save finishes, so that the change is announced. */}
        <p role="status" className={a11y.visuallyHidden}>
          {savedHere ? 'Review saved.' : ''}
        </p>
      </div>
    </ModalDrawer>
  );
}
