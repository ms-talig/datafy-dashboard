import { describe, expect, it } from 'vitest';
import { NOTE_MAX_LENGTH, validateNote } from './validation.ts';

describe('validateNote (FR-38)', () => {
  it('accepts and trims a note', () => {
    expect(validateNote('  looks fine \n')).toEqual({ valid: true, note: 'looks fine' });
  });

  it('measures the length after trimming, at both limits', () => {
    expect(validateNote(' a ')).toEqual({ valid: true, note: 'a' });
    const longest = 'x'.repeat(NOTE_MAX_LENGTH);
    expect(validateNote(` ${longest} `)).toEqual({ valid: true, note: longest });
    expect(validateNote(`${longest}x`).valid).toBe(false);
  });

  it.each([undefined, null, 42, {}, ['note'], '', '  \n\t '])('rejects %j with a message', (note) => {
    const result = validateNote(note);
    expect(result).toEqual({ valid: false, message: expect.stringMatching(/\S/) });
  });
});
