// FR-47.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from './EmptyState.tsx';

describe('EmptyState (FR-47)', () => {
  it('shows its message', () => {
    render(<EmptyState message="No volumes match this view" />);
    expect(screen.getByText('No volumes match this view')).toBeInTheDocument();
  });
});
