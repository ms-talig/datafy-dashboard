import type { ChartPanelProps } from '../../contracts/ui.ts';
import type { TimeRange } from '../../../shared/domain/types.ts';
import hidden from '../visuallyHidden.module.css';
import { formatValue } from './chartFormat.ts';
import { LineChart } from './LineChart.tsx';
import styles from './ChartPanel.module.css';

const RANGE_TEXT: Record<TimeRange, string> = {
  '3h': 'the last 3 hours',
  '24h': 'the last 24 hours',
};

export function ChartPanel({ title, height = 180, ...chart }: ChartPanelProps) {
  const { points, unit, range, tone = 'primary' } = chart;
  const latest = points.at(-1);
  // Text alternative of the decorative chart (NFR-10, D5-13).
  const summary = latest
    ? `${title}: latest value ${formatValue(latest.value, unit)}, over ${RANGE_TEXT[range]}.`
    : `${title}: No Results for ${RANGE_TEXT[range]}.`;

  return (
    <section className={styles.panel} style={{ height }} aria-label={title}>
      <div className={styles.header}>
        <span className={`${styles.dot} ${styles[tone]}`} aria-hidden="true" />
        <h3 className={styles.title}>{title}</h3>
        <span className={styles.unit}>{unit}</span>
      </div>
      <div className={styles.body}>
        {latest ? (
          <LineChart {...chart} />
        ) : (
          // Read once, through the summary below.
          <p className={styles.empty} aria-hidden="true">
            No Results
          </p>
        )}
      </div>
      <p className={hidden.visuallyHidden}>{summary}</p>
    </section>
  );
}
