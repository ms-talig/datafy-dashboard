import { useId, useMemo } from 'react';
import type { FleetUtilizationHistory, TimeRange } from '../../../shared/domain/types.ts';
import type { LoadState } from '../../contracts/client.ts';
import { ChartPanel, RangeSelector, RetryState, Skeleton } from '../../ui/index.ts';
import a11y from '../a11y.module.css';
import styles from './FleetChartsContent.module.css';

const PANEL_HEIGHT = 180;

interface FleetChartsContentProps {
  history: LoadState<FleetUtilizationHistory>;
  totalVolumes: number | null;
  range: TimeRange;
  onRangeChange(range: TimeRange): void;
}

export function FleetChartsContent({ history, totalVolumes, range, onRangeChange }: FleetChartsContentProps) {
  const titleId = useId();
  const samples = history.status === 'ready' ? history.data.samples : undefined;
  const points = useMemo(
    () => ({
      utilization: (samples ?? []).map((s) => ({ at: s.at, value: s.averageUtilizationPct })),
      usage: (samples ?? []).map((s) => ({ at: s.at, value: s.totalUsedGiB })),
    }),
    [samples],
  );

  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <div className={styles.head}>
        <div>
          <h2 id={titleId} className={styles.title}>
            Utilization over time
          </h2>
          {history.status === 'ready' && totalVolumes !== null && (
            <p className={styles.caption}>
              {`${history.data.volumesWithData} of ${totalVolumes} volumes with utilization data`}
            </p>
          )}
        </div>
        <RangeSelector label="Fleet time range" value={range} onChange={onRangeChange} />
      </div>
      {history.status === 'loading' && (
        <div role="status" className={styles.panels}>
          <span className={a11y.visuallyHidden}>Loading fleet utilization</span>
          <Skeleton height={PANEL_HEIGHT} />
          <Skeleton height={PANEL_HEIGHT} />
        </div>
      )}
      {history.status === 'error' && (
        <RetryState message="Unable to load fleet utilization." onRetry={history.retry} />
      )}
      {history.status === 'ready' && (
        <div className={styles.panels}>
          <ChartPanel title="Utilization" unit="%" range={range} points={points.utilization} height={PANEL_HEIGHT} />
          <ChartPanel
            title="Usage"
            unit="GiB"
            tone="secondary"
            range={range}
            points={points.usage}
            height={PANEL_HEIGHT}
          />
        </div>
      )}
    </section>
  );
}
