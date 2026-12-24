// Fleet history of one range, with its own loading and error (FR-28 to FR-32).
import type { FleetUtilizationHistory, TimeRange } from '../../../shared/domain/types.ts';
import type { LoadState } from '../../contracts/client.ts';
import { api } from '../api/api.ts';
import { toLoadState } from './loadState.ts';

export function useFleetHistory(range: TimeRange): LoadState<FleetUtilizationHistory> {
  const query = api.useGetFleetHistoryQuery(range);
  return toLoadState(query, () => void query.refetch());
}
