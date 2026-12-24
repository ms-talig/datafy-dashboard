import { useId, type ReactNode } from 'react';
import styles from './VolumesSection.module.css';

interface VolumesSectionProps {
  children: ReactNode;
}

/** Tab strip with its single, always active tab (FR-2). */
export function VolumesSection({ children }: VolumesSectionProps) {
  const tabId = useId();
  const panelId = useId();
  return (
    <div>
      <div role="tablist" aria-label="Volume views" className={styles.tablist}>
        <button type="button" role="tab" id={tabId} aria-selected="true" aria-controls={panelId} className={styles.tab}>
          Volume Review
        </button>
      </div>
      <div role="tabpanel" id={panelId} aria-labelledby={tabId} className={styles.panel}>
        {children}
      </div>
    </div>
  );
}
