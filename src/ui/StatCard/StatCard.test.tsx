// NFR-12, NFR-13.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatCard } from './StatCard.tsx';

describe('StatCard (NFR-12, NFR-13)', () => {
  it('is a region named by its title, with description and formatted value', () => {
    render(<StatCard title="Total volumes" description="All volumes in account" value={5000} />);
    const card = screen.getByRole('region', { name: 'Total volumes' });
    expect(card).toHaveTextContent('All volumes in account');
    expect(card).toHaveTextContent('5,000');
  });

  it('shows an icon that is hidden from assistive technology', () => {
    render(<StatCard title="Total volumes" value={1} icon={<svg data-testid="icon" />} />);
    expect(screen.getByTestId('icon').closest('[aria-hidden="true"]')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Total volumes' })).toBeInTheDocument();
  });

  it('shows zero as a value, not as unknown', () => {
    render(<StatCard title="Needs review" value={0} />);
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.queryByText('Unknown')).not.toBeInTheDocument();
  });

  it('states that a null value is unknown', () => {
    render(<StatCard title="Needs review" value={null} />);
    expect(screen.getByRole('region', { name: 'Needs review' })).toHaveTextContent('Unknown');
  });
});
