// NFR-8, NFR-12.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CheckIcon } from '../icons/icons.tsx';
import { Icon } from './Icon.tsx';

describe('Icon', () => {
  it('draws its content at the default size, hidden from assistive technology', () => {
    const { container } = render(
      <Icon>
        <path d="M0 0h24" />
      </Icon>,
    );
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('width', '20');
    expect(svg?.querySelector('path')).toBeInTheDocument();
  });

  it('lets a named icon keep its own default size or take another', () => {
    const { container, rerender } = render(<CheckIcon />);
    expect(container.querySelector('svg')).toHaveAttribute('width', '16');
    rerender(<CheckIcon size={24} />);
    expect(container.querySelector('svg')).toHaveAttribute('width', '24');
  });
});
