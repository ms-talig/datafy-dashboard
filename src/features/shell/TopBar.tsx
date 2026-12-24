import { ChevronDownIcon } from '../../ui/index.ts';
import styles from './TopBar.module.css';

interface TopBarProps {
  title: string;
  accountName: string;
}

export function TopBar({ title, accountName }: TopBarProps) {
  return (
    <header className={styles.topbar}>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.account}>
        <span aria-hidden="true" className={styles.avatar}>
          SZ
        </span>
        {accountName}
        <span className={styles.chevron}>
          <ChevronDownIcon size={18} />
        </span>
      </p>
    </header>
  );
}
