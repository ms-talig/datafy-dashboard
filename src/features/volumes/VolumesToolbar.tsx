import type { FleetStatistics, VolumeFilter } from '../../../shared/domain/types.ts';
import { Button, FilterIcon } from '../../ui/index.ts';
import { VolumeFilterSelect, type VolumeFilterOption } from './VolumeFilterSelect.tsx';
import styles from './VolumesToolbar.module.css';

interface VolumesToolbarProps {
  filter: VolumeFilter;
  /** Null while loading or unavailable. */
  statistics: FleetStatistics | null;
  onFilterChange(filter: VolumeFilter): void;
}

export function VolumesToolbar({ filter, statistics, onFilterChange }: VolumesToolbarProps) {
  const counts = statistics?.eligibilityCounts;
  const options: VolumeFilterOption[] = [
    { value: 'all', label: 'All Volumes', count: statistics?.totalVolumes ?? null },
    { value: 'Supported', label: 'Supported', count: counts?.Supported ?? null },
    { value: 'Pending Setup', label: 'Pending Setup', count: counts?.['Pending Setup'] ?? null },
    { value: 'Unsupported', label: 'Unsupported', count: counts?.Unsupported ?? null },
  ];

  return (
    <div className={styles.toolbar}>
      <div className={styles.view}>
        {/* The select carries the accessible name; this is its visible caption only. */}
        <span aria-hidden="true">Volume view</span>
        <VolumeFilterSelect value={filter} options={options} onChange={onFilterChange} />
      </div>
      {/* Decorative: the Filters panel is out of scope (FR-1). */}
      <Button>
        <FilterIcon />
        Filters
      </Button>
    </div>
  );
}
