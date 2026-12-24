import type { AppShellProps } from '../../contracts/features.ts';
import styles from './AppShell.module.css';
import { Sidebar } from './Sidebar.tsx';
import { TopBar } from './TopBar.tsx';

/** Static application frame; navigation and account chip are decorative (FR-1). */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className={styles.shell}>
      <Sidebar activeItem="Fleet Manager" />
      <div className={styles.column}>
        <TopBar title="Fleet Manager" accountName="Automation" />
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
