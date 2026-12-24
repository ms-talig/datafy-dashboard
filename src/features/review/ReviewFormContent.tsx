import { useEffect, useId, useRef, type RefObject } from 'react';
import { NOTE_MAX_LENGTH } from '../../../shared/domain/validation.ts';
import type { ClientError } from '../../contracts/client.ts';
import { RetryState } from '../../ui/index.ts';
import { DrawerFooter } from '../drawer/DrawerFooter.tsx';
import { ReviewStatus } from '../volumes/cells/ReviewStatus.tsx';
import styles from './ReviewForm.module.css';
import { ReviewNoteInput } from './ReviewNoteInput.tsx';
import { SaveReviewButton } from './SaveReviewButton.tsx';

interface ReviewFormContentProps {
  draft: string;
  validationMessage: string | null;
  isSaving: boolean;
  error: ClientError | null;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onDraftChange(note: string): void;
  onSubmit(): void;
}

/**
 * Returns a fragment on purpose: DrawerFooter has to be a direct child of the
 * drawer's scrolling body to stay visible at every scroll position (FR-27).
 */
export function ReviewFormContent({
  draft,
  validationMessage,
  isSaving,
  error,
  inputRef,
  onDraftChange,
  onSubmit,
}: ReviewFormContentProps) {
  const titleId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const retryRef = useRef<HTMLDivElement>(null);
  // A rejected note belongs beside the input; any other failure can be retried as it is (FR-45).
  const noteError = error?.code === 'INVALID_NOTE' ? error.message : null;
  const submissionError = !isSaving && error !== null && noteError === null ? error : null;

  // Saving disables or removes the pressed button, and a browser then drops focus on the
  // page body. Focus waits on the heading and then follows the failure.
  const awaitingOutcome = useRef(false);
  useEffect(() => {
    if (isSaving) {
      awaitingOutcome.current = true;
      headingRef.current?.focus();
    } else if (awaitingOutcome.current && error) {
      awaitingOutcome.current = false;
      const target = error.code === 'INVALID_NOTE' ? inputRef : retryRef;
      target.current?.focus();
    }
  }, [isSaving, error, inputRef]);

  // The button is always visible, so its failure may appear outside the scrolled area.
  useEffect(() => {
    if (error) feedbackRef.current?.scrollIntoView({ block: 'nearest' });
  }, [error]);

  return (
    <>
      <section aria-labelledby={titleId} className={styles.review}>
        <h3 id={titleId} ref={headingRef} tabIndex={-1} className={styles.title}>
          Review status
        </h3>
        <ReviewStatus reviewed={false} />
        <div ref={feedbackRef}>
          <ReviewNoteInput
            value={draft}
            maxLength={NOTE_MAX_LENGTH}
            disabled={isSaving}
            error={validationMessage ?? noteError}
            inputRef={inputRef}
            onChange={onDraftChange}
          />
          {submissionError && (
            <div ref={retryRef} tabIndex={-1}>
              <RetryState message={submissionError.message} onRetry={onSubmit} />
            </div>
          )}
        </div>
      </section>
      <DrawerFooter>
        <SaveReviewButton isSaving={isSaving} disabled={isSaving} onClick={onSubmit} />
        <p className={styles.notice}>Only your review is saved. Nothing changes in AWS.</p>
      </DrawerFooter>
    </>
  );
}
