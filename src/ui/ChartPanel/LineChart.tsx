import {
  CartesianGrid,
  Line,
  LineChart as RechartsLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { LineChartProps } from '../../contracts/ui.ts';
import { formatDateTime, formatNumber, formatPercent } from '../../../shared/domain/format.ts';
import { formatTime, formatValue } from './chartFormat.ts';
import styles from './LineChart.module.css';

/** Size of the first render, before the container is measured; avoids an invalid size. */
const INITIAL_SIZE = { width: 340, height: 120 };
/** Space above the highest value. */
const HEADROOM = 1.2;
const AXIS_TICK = { fill: 'var(--color-chart-axis)', fontSize: 'var(--font-size-caption)' };

/** Top of the value axis: above the highest value, and at most 100 for percentages. */
function axisTop(highest: number, unit: string): number {
  const top = Math.max(1, Math.ceil(highest * HEADROOM));
  return unit === '%' ? Math.min(100, top) : top;
}

/**
 * Decorative for assistive technology: ChartPanel provides the text
 * alternative (D5-13). The tooltip is for pointer users.
 */
export function LineChart({ points, unit, tone = 'primary' }: LineChartProps) {
  const data = points.map(({ at, value }) => ({ at, value }));
  const top = axisTop(Math.max(0, ...points.map((point) => point.value)), unit);
  const first = points.at(0)?.at;
  const last = points.at(-1)?.at;
  const timeTicks = [...new Set([first, last])].filter((at) => at !== undefined);
  const color = `var(--color-chart-${tone})`;

  return (
    <div className={styles.chart} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%" initialDimension={INITIAL_SIZE}>
        <RechartsLineChart data={data} accessibilityLayer={false} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-chart-grid)" />
          <XAxis
            dataKey="at"
            ticks={timeTicks}
            interval={0}
            tickFormatter={formatTime}
            padding={{ left: 16, right: 16 }}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, top]}
            ticks={[0, top / 2, top]}
            interval={0}
            tickFormatter={(value: number) => (unit === '%' ? formatPercent(value) : formatNumber(value))}
            width="auto"
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            isAnimationActive={false}
            labelFormatter={(at) => formatDateTime(String(at))}
            formatter={(value) => [formatValue(Number(value), unit), null]}
            separator=""
          />
          <Line
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            // A single sample has no segment to draw.
            dot={points.length === 1}
            isAnimationActive={false}
          />
        </RechartsLineChart>
      </ResponsiveContainer>
    </div>
  );
}
