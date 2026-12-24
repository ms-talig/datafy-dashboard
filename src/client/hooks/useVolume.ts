// Details of one volume, cached by ID (FR-22, FR-23, FR-46).
import type { VolumeId, VolumeInfo } from '../../../shared/domain/types.ts';
import type { LoadState } from '../../contracts/client.ts';
import { api } from '../api/api.ts';
import { toLoadState } from './loadState.ts';

export function useVolume(id: VolumeId): LoadState<VolumeInfo> {
  const query = api.useGetVolumeQuery(id);
  return toLoadState(query, () => void query.refetch());
}
