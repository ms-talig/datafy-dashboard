import { NOT_AVAILABLE } from '../../../../shared/domain/format.ts';
import { Chip } from '../../../ui/index.ts';

export function InstanceChip({ instanceId }: { instanceId: string | null }) {
  return instanceId === null ? NOT_AVAILABLE : <Chip tone="accent">{instanceId}</Chip>;
}
