// NFR-12, NFR-13.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LabelValue } from './LabelValue.tsx';

describe('LabelValue (NFR-12, NFR-13)', () => {
  it('pairs the label as a term with its value', () => {
    render(
      <dl>
        <LabelValue label="Region" value={<span>eu-west-1</span>} />
      </dl>,
    );
    expect(screen.getByRole('term')).toHaveTextContent('Region');
    expect(screen.getByRole('definition')).toHaveTextContent('eu-west-1');
  });

  it('renders a long value in full', () => {
    const long = 'x'.repeat(300);
    render(
      <dl>
        <LabelValue label="Cluster" value={long} />
      </dl>,
    );
    expect(screen.getByRole('definition')).toHaveTextContent(long);
  });
});
