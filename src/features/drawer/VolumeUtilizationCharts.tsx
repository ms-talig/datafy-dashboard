import { useState } from 'react';
import type { TimeRange, VolumeId } from '../../../shared/domain/types.ts';
import { useVolumeHistory } from '../../client/index.ts';
import { VolumeChartsContent } from './VolumeChartsContent.tsx';

/** Key this component by volume, so that the range restarts and no data carries over (FR-36). */
export function VolumeUtilizationCharts({ volumeId }: { volumeId: VolumeId }) {
  const [range, setRange] = useState<TimeRange>('3h');
  const history = useVolumeHistory(volumeId, range);
  return <VolumeChartsContent history={history} range={range} onRangeChange={setRange} />;
}
