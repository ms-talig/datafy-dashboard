import type { VolumeFilter } from '../../../shared/domain/types.ts';
import { Select } from '../../ui/index.ts';

export interface VolumeFilterOption {
  value: VolumeFilter;
  label: string;
  /** Null: unknown; the select is then disabled. */
  count: number | null;
}

interface VolumeFilterSelectProps {
  value: VolumeFilter;
  options: VolumeFilterOption[];
  onChange(filter: VolumeFilter): void;
}

export function VolumeFilterSelect({ value, options, onChange }: VolumeFilterSelectProps) {
  return (
    <Select
      label="Volume view"
      value={value}
      options={options.map((option) => ({
        value: option.value,
        label: `${option.label} ${option.count ?? '—'}`,
      }))}
      onChange={onChange}
      disabled={options.some((option) => option.count === null)}
    />
  );
}
