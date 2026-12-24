// NFR-12, NFR-13, IF-17. jsdom has no layout: the container's size is
// mocked so that the chart renders, and no geometry is asserted.
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChartPoint } from '../../contracts/ui.ts';
import { LineChart } from './LineChart.tsx';

const POINTS: ChartPoint[] = [
  { at: '2026-02-11T09:00:00.000Z', value: 12 },
  { at: '2026-02-11T10:30:00.000Z', value: 40 },
  { at: '2026-02-11T12:00:00.000Z', value: 20 },
];

const tickLabels = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.recharts-cartesian-axis-tick-value'), (node) => node.textContent);

describe('LineChart (NFR-12, NFR-13, IF-17)', () => {
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(340);
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(120);
  });

  it('draws one line with UTC first and last times and percent values', () => {
    const { container } = render(<LineChart points={POINTS} unit="%" range="3h" />);

    expect(container.querySelectorAll('.recharts-line-curve')).toHaveLength(1);
    expect(tickLabels(container)).toEqual(expect.arrayContaining(['09:00', '12:00', '0%', '24%', '48%']));
    expect(tickLabels(container)).not.toContain('10:30');
  });

  it('labels GiB values as plain numbers with thousands separators', () => {
    const points = [{ at: POINTS[0].at, value: 2000 }, POINTS[2]];
    const { container } = render(<LineChart points={points} unit="GiB" range="24h" />);

    expect(tickLabels(container)).toEqual(expect.arrayContaining(['0', '1,200', '2,400']));
  });

  it('does not extend a percentage axis past 100', () => {
    const { container } = render(<LineChart points={[{ at: POINTS[0].at, value: 95 }]} unit="%" range="3h" />);

    expect(tickLabels(container)).toContain('100%');
  });

  it.each([
    ['primary', 'var(--color-chart-primary)'],
    ['secondary', 'var(--color-chart-secondary)'],
  ] as const)('colors the %s line from its token', (tone, color) => {
    const { container } = render(<LineChart points={POINTS} unit="%" range="3h" tone={tone} />);

    expect(container.querySelector('.recharts-line-curve')).toHaveAttribute('stroke', color);
  });

  it('marks a single sample with a dot', () => {
    const { container } = render(<LineChart points={[POINTS[0]]} unit="%" range="3h" />);

    expect(container.querySelector('.recharts-line-dot')).toBeInTheDocument();
  });

  it('is hidden from assistive technology and has nothing focusable', () => {
    const { container } = render(<LineChart points={POINTS} unit="%" range="3h" />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('[tabindex]:not([tabindex="-1"])')).not.toBeInTheDocument();
  });
});
