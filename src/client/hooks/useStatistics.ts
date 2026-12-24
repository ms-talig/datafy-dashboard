// Fleet statistics, independent of the table filter (FR-3 to FR-5, FR-7).
import type { FleetStatistics } from '../../../shared/domain/types.ts';
import type { LoadState } from '../../contracts/client.ts';
import { api } from '../api/api.ts';
import { toLoadState } from './loadState.ts';

export function useStatistics(): LoadState<FleetStatistics> {
  const query = api.useGetStatisticsQuery();
  return toLoadState(query, () => void query.refetch());
}
