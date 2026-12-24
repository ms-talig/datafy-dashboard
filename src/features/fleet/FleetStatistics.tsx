import { useStatistics } from '../../client/index.ts';
import { StatisticsCards } from './StatisticsCards.tsx';

/** Fleet-wide values from the server; independent of the Volume view filter (FR-4). */
export function FleetStatistics() {
  const statistics = useStatistics();
  return <StatisticsCards statistics={statistics.status === 'ready' ? statistics.data : null} />;
}
