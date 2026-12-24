import { useInitialPageData } from '../../client/index.ts';
import { FleetChartsContent } from '../fleet/FleetChartsContent.tsx';
import { FleetStatistics } from '../fleet/FleetStatistics.tsx';
import { FleetUtilizationCharts } from '../fleet/FleetUtilizationCharts.tsx';
import { StatisticsCards } from '../fleet/StatisticsCards.tsx';
import { VolumeReviewPanel } from '../volumes/VolumeReviewPanel.tsx';
import { VolumesSection } from '../volumes/VolumesSection.tsx';

/** Composes the screen and applies the initial page states (D3-14). */
export function VolumeReviewPage() {
  const page = useInitialPageData();

  return (
    <>
      {page.state === 'loading' || page.state === 'error' ? (
        <>
          <StatisticsCards statistics={null} />
          {/* Not drawn on an error (FR-48). The range is fixed until the page is ready. */}
          {page.state === 'loading' && (
            <FleetChartsContent
              history={{ status: 'loading' }}
              totalVolumes={null}
              range="3h"
              onRangeChange={() => {}}
            />
          )}
        </>
      ) : (
        <>
          <FleetStatistics />
          <FleetUtilizationCharts />
        </>
      )}
      <VolumesSection>
        <VolumeReviewPanel />
      </VolumesSection>
    </>
  );
}
