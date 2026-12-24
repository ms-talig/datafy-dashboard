import type { ReactNode } from 'react';
import styles from './VolumeDetailsDrawer.module.css';

/**
 * Must be a direct child of the drawer's scrolling body: it sticks to the
 * bottom of that container and so stays visible at every position (FR-27).
 */
export function DrawerFooter({ children }: { children: ReactNode }) {
  return (
    <div className={styles.footer} data-drawer-footer="">
      {children}
    </div>
  );
}
