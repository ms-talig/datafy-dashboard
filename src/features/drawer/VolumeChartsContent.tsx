import { useId, useMemo } from 'react';
import type { TimeRange, UtilizationSample } from '../../../shared/domain/types.ts';
import type { LoadState } from '../../contracts/client.ts';
import { ChartPanel, RangeSelector, RetryState, Skeleton } from '../../ui/index.ts';
import a11y from '../a11y.module.css';
import styles from './VolumeChartsContent.module.css';

const PANEL_HEIGHT = 160;

interface VolumeChartsContentProps {
  history: LoadState<UtilizationSample[]>;
  range: TimeRange;
  onRangeChange(range: TimeRange): void;
}

export function VolumeChartsContent({ history, range, onRangeChange }: VolumeChartsContentProps) {
  const titleId = useId();
  const samples = history.status === 'ready' ? history.data : undefined;
  const points = useMemo(
    () => ({
      utilization: (samples ?? []).map((s) => ({ at: s.at, value: s.utilizationPct })),
      usage: (samples ?? []).map((s) => ({ at: s.at, value: s.usedGiB })),
    }),
    [samples],
  );

  return (
    <section aria-labelledby={titleId}>
      <div className={styles.head}>
        <h3 id={titleId} className={styles.title}>
          Utilization over time
        </h3>
        <RangeSelector label="Volume time range" value={range} onChange={onRangeChange} />
      </div>
      <div className={styles.panels}>
        {history.status === 'loading' && (
          <div role="status" className={styles.panels}>
            <span className={a11y.visuallyHidden}>Loading volume utilization</span>
            <Skeleton height={PANEL_HEIGHT} />
            <Skeleton height={PANEL_HEIGHT} />
          </div>
        )}
        {history.status === 'error' && (
          <RetryState message="Unable to load utilization history." onRetry={history.retry} />
        )}
        {history.status === 'ready' && (
          <>
            <ChartPanel
              title="Utilization"
              unit="%"
              range={range}
              points={points.utilization}
              height={PANEL_HEIGHT}
            />
            <ChartPanel
              title="Usage"
              unit="GiB"
              tone="secondary"
              range={range}
              points={points.usage}
              height={PANEL_HEIGHT}
            />
          </>
        )}
      </div>
    </section>
  );
}
