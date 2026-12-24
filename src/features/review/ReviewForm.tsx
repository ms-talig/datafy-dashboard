import { useRef, useState } from 'react';
import type { VolumeId } from '../../../shared/domain/types.ts';
import { validateNote } from '../../../shared/domain/validation.ts';
import { useVolumeDraft } from '../../client/index.ts';
import type { ClientError } from '../../contracts/client.ts';
import { ReviewFormContent } from './ReviewFormContent.tsx';

interface ReviewFormProps {
  volumeId: VolumeId;
  isSaving: boolean;
  error: ClientError | null;
  onSubmit(note: string): void;
}

/**
 * Key this component by volume. The client check only gives earlier feedback;
 * the server validates every request (FR-38).
 */
export function ReviewForm({ volumeId, isSaving, error, onSubmit }: ReviewFormProps) {
  const { draft, setDraft } = useVolumeDraft(volumeId);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  // A failure from before the drawer was reopened belongs to a note that was discarded.
  const [submitted, setSubmitted] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const validation = validateNote(draft);

  const submit = () => {
    setSubmitAttempted(true);
    if (validation.valid) {
      setSubmitted(true);
      onSubmit(validation.note);
    } else {
      // The input may be scrolled away from the always visible button.
      inputRef.current?.focus();
    }
  };

  return (
    <ReviewFormContent
      draft={draft}
      validationMessage={submitAttempted && !validation.valid ? validation.message : null}
      isSaving={isSaving}
      error={submitted ? error : null}
      inputRef={inputRef}
      onDraftChange={setDraft}
      onSubmit={submit}
    />
  );
}
