// History of one volume and range, cached by both (FR-33 to FR-36).
import type { TimeRange, UtilizationSample, VolumeId } from '../../../shared/domain/types.ts';
import type { LoadState } from '../../contracts/client.ts';
import { api } from '../api/api.ts';
import { toLoadState } from './loadState.ts';

export function useVolumeHistory(id: VolumeId, range: TimeRange): LoadState<UtilizationSample[]> {
  const query = api.useGetVolumeHistoryQuery({ id, range });
  return toLoadState(query, () => void query.refetch());
}
