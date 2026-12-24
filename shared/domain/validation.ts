export const NOTE_MAX_LENGTH = 500;

export type NoteValidation =
  | { valid: true; note: string }
  | { valid: false; message: string };

/** Validates a review note after trimming it (FR-38). The server's result is authoritative. */
export function validateNote(note: unknown): NoteValidation {
  if (typeof note !== 'string') {
    return { valid: false, message: 'Enter a review note.' };
  }
  const trimmed = note.trim();
  if (trimmed.length === 0) {
    return { valid: false, message: 'Enter a review note.' };
  }
  if (trimmed.length > NOTE_MAX_LENGTH) {
    return {
      valid: false,
      message: `The review note can have at most ${NOTE_MAX_LENGTH} characters.`,
    };
  }
  return { valid: true, note: trimmed };
}
