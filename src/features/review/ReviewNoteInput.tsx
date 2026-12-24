import { useId, type Ref } from 'react';
import styles from './ReviewForm.module.css';

interface ReviewNoteInputProps {
  value: string;
  maxLength: number;
  disabled: boolean;
  error: string | null;
  inputRef: Ref<HTMLTextAreaElement>;
  onChange(value: string): void;
}

export function ReviewNoteInput({ value, maxLength, disabled, error, inputRef, onChange }: ReviewNoteInputProps) {
  const inputId = useId();
  const errorId = useId();
  const counterId = useId();
  return (
    <div>
      <label htmlFor={inputId} className={styles.label}>
        Review note
      </label>
      {/* No native maxLength: it would cut pasted text silently. */}
      <textarea
        id={inputId}
        ref={inputRef}
        className={styles.input}
        rows={5}
        placeholder="Add your assessment of this volume..."
        value={value}
        disabled={disabled}
        aria-invalid={error !== null}
        aria-describedby={error === null ? counterId : `${errorId} ${counterId}`}
        onChange={(event) => onChange(event.target.value)}
      />
      <div className={styles.meta}>
        {error !== null && (
          <span id={errorId} role="alert" className={styles.error}>
            {error}
          </span>
        )}
        <span id={counterId} className={styles.counter}>
          {`${value.length}/${maxLength}`}
        </span>
      </div>
    </div>
  );
}
