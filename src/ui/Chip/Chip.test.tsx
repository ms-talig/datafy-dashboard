// NFR-12.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Chip } from './Chip.tsx';

describe('Chip (NFR-12)', () => {
  it.each([undefined, 'neutral', 'accent'] as const)('renders its content for the %s tone', (tone) => {
    render(<Chip tone={tone}>i-0b7e1c9a2d4f58601</Chip>);
    expect(screen.getByText('i-0b7e1c9a2d4f58601')).toBeInTheDocument();
  });
});
