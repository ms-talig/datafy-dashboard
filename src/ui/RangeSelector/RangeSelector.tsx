import type { RangeSelectorProps } from '../../contracts/ui.ts';
import type { SelectOption } from '../../contracts/ui.ts';
import { TIME_RANGES, type TimeRange } from '../../../shared/domain/types.ts';
import { Select } from '../Select/Select.tsx';

const RANGE_LABELS: Record<TimeRange, string> = {
  '3h': 'Last 3 hours',
  '24h': 'Last 24 hours',
};

const RANGE_OPTIONS: readonly SelectOption<TimeRange>[] = TIME_RANGES.map((value) => ({
  value,
  label: RANGE_LABELS[value],
}));

export function RangeSelector({ label, value, onChange }: RangeSelectorProps) {
  return <Select label={label} value={value} options={RANGE_OPTIONS} onChange={onChange} />;
}
