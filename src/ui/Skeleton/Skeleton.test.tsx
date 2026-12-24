// FR-46.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Skeleton } from './Skeleton.tsx';

describe('Skeleton (FR-46)', () => {
  it('is hidden from assistive technology and takes the given size', () => {
    render(<Skeleton width="50%" height={32} />);
    const skeleton = screen.getByTestId('skeleton');
    expect(skeleton).toHaveAttribute('aria-hidden', 'true');
    expect(skeleton).toHaveStyle({ width: '50%', height: '32px' });
    expect(skeleton).toBeEmptyDOMElement();
  });
});
