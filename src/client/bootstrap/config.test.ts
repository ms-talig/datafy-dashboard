// IF-1, FR-51, FR-52.
import { describe, expect, it } from 'vitest';
import { readConfig } from './config.ts';

const read = (query: string) => readConfig(new URL(`http://localhost:5173/${query}`));

describe('readConfig', () => {
  it('takes the defaults for missing parameters', () => {
    expect(read('')).toEqual({ dataset: 'default', scenario: 'normal' });
  });

  it('reads dataset and scenario', () => {
    expect(read('?dataset=scale&scenario=error-review')).toEqual({
      dataset: 'scale',
      scenario: 'error-review',
    });
  });

  it('passes unknown values on for the server to reject', () => {
    expect(read('?dataset=other')).toMatchObject({ dataset: 'other' });
  });
});
