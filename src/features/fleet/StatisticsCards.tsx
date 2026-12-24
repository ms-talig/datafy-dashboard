import type { FleetStatistics } from '../../../shared/domain/types.ts';
import { DatabaseIcon, ShieldCheckIcon, StatCard } from '../../ui/index.ts';
import styles from './StatisticsCards.module.css';

interface StatisticsCardsProps {
  /** Null: unknown. */
  statistics: FleetStatistics | null;
}

export function StatisticsCards({ statistics }: StatisticsCardsProps) {
  return (
    <div className={styles.cards}>
      <StatCard
        title="Total volumes"
        description="All volumes in account"
        value={statistics?.totalVolumes ?? null}
        icon={<DatabaseIcon />}
      />
      <StatCard
        title="Needs review"
        description="Volumes without a saved review"
        value={statistics?.needsReview ?? null}
        icon={<ShieldCheckIcon />}
        iconTone="warning"
      />
    </div>
  );
}
