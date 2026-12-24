// NFR-11.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge.tsx';

describe('Badge (NFR-11)', () => {
  it.each(['success', 'warning', 'neutral'] as const)('renders its text for the %s tone', (tone) => {
    render(<Badge tone={tone}>Pending Setup</Badge>);
    expect(screen.getByText('Pending Setup')).toBeInTheDocument();
  });
});
