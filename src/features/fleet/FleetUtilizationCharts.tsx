import { useState } from 'react';
import type { TimeRange } from '../../../shared/domain/types.ts';
import { useFleetHistory, useStatistics } from '../../client/index.ts';
import { FleetChartsContent } from './FleetChartsContent.tsx';

/** Fleet series for its own range; ignores the Volume view filter (FR-31). */
export function FleetUtilizationCharts() {
  const [range, setRange] = useState<TimeRange>('3h');
  const history = useFleetHistory(range);
  const statistics = useStatistics();

  return (
    <FleetChartsContent
      history={history}
      totalVolumes={statistics.status === 'ready' ? statistics.data.totalVolumes : null}
      range={range}
      onRangeChange={setRange}
    />
  );
}
