// Writes a confirmed review into every cached copy, without refetching (IF-13,
// D3-11). Loaded pages, cursors and all other counts stay as they are.
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import type { SaveReviewResult } from '../../../shared/api/contracts.ts';
import type { VolumeFilter, VolumeInfo, VolumeItem } from '../../../shared/domain/types.ts';
import { api } from './api.ts';

export type ApiState = Parameters<typeof api.util.selectInvalidatedBy>[0];
export type ApiDispatch = ThunkDispatch<ApiState, unknown, UnknownAction>;

function toVolumeItem(volume: VolumeInfo): VolumeItem {
  const { id, name, instanceId, currentSizeGiB, utilizationPct, eligibility } = volume;
  const { autoscaleStatus, reviewed } = volume;
  return {
    id,
    name,
    instanceId,
    currentSizeGiB,
    utilizationPct,
    eligibility,
    autoscaleStatus,
    reviewed,
  };
}

export function applyReviewResult(
  dispatch: ApiDispatch,
  state: ApiState,
  { volume, needsReview }: SaveReviewResult,
) {
  const tagged = api.util.selectInvalidatedBy(state, [{ type: 'Volume', id: volume.id }]);
  for (const { endpointName, originalArgs } of tagged) {
    if (endpointName !== 'listVolumes') continue;
    // The arguments of a listVolumes entry, untyped in the tag lookup.
    const args = originalArgs as { filter: VolumeFilter };
    dispatch(
      api.util.updateQueryData('listVolumes', args, (draft) => {
        for (const page of draft.pages) {
          const index = page.items.findIndex((item) => item.id === volume.id);
          if (index >= 0) page.items[index] = toVolumeItem(volume);
        }
      }),
    );
  }
  dispatch(api.util.updateQueryData('getVolume', volume.id, () => volume));
  dispatch(
    api.util.updateQueryData('getStatistics', undefined, (draft) => {
      draft.needsReview = needsReview;
    }),
  );
}
