// FR-32, FR-35, NFR-10.
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChartPoint } from '../../contracts/ui.ts';
import { ChartPanel } from './ChartPanel.tsx';

const points = (...values: number[]): ChartPoint[] =>
  values.map((value, index) => ({ at: `2026-02-11T1${index}:00:00.000Z`, value }));

describe('ChartPanel (FR-32, FR-35, NFR-10)', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(340);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(120);
  });

  it('is a titled region that draws the chart', () => {
    const { container } = render(<ChartPanel title="Utilization" unit="%" range="3h" points={points(10, 12)} />);

    const panel = screen.getByRole('region', { name: 'Utilization' });
    expect(screen.getByRole('heading', { name: 'Utilization' })).toBeInTheDocument();
    expect(panel).toHaveStyle({ height: '180px' });
    expect(container.querySelector('.recharts-line-curve')).toBeInTheDocument();
    expect(screen.queryByText('No Results')).not.toBeInTheDocument();
  });

  it('takes the height from its prop', () => {
    render(<ChartPanel title="Usage" unit="GiB" range="3h" points={[]} height={160} />);
    expect(screen.getByRole('region', { name: 'Usage' })).toHaveStyle({ height: '160px' });
  });

  it.each([
    ['Utilization', '%', '3h', 'Utilization: latest value 36%, over the last 3 hours.'],
    ['Usage', 'GiB', '24h', 'Usage: latest value 36 GiB, over the last 24 hours.'],
  ] as const)('summarizes the last %s value in text', (title, unit, range, summary) => {
    render(<ChartPanel title={title} unit={unit} range={range} points={points(80, 36)} />);
    expect(screen.getByText(summary)).toBeInTheDocument();
  });

  it('formats a large latest value with separators', () => {
    render(<ChartPanel title="Usage" unit="GiB" range="3h" points={points(2048)} />);
    expect(screen.getByText('Usage: latest value 2,048 GiB, over the last 3 hours.')).toBeInTheDocument();
  });

  it.each([
    ['3h', 'Usage: No Results for the last 3 hours.'],
    ['24h', 'Usage: No Results for the last 24 hours.'],
  ] as const)('shows "No Results" and says so for the %s range when empty', (range, summary) => {
    const { container } = render(<ChartPanel title="Usage" unit="GiB" range={range} points={[]} />);

    expect(screen.getByText('No Results')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText(summary)).toBeInTheDocument();
    expect(container.querySelector('.recharts-responsive-container')).not.toBeInTheDocument();
  });
});
