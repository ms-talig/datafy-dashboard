import { Button, CloseIcon } from '../../ui/index.ts';
import styles from './VolumeDetailsDrawer.module.css';

interface DrawerHeaderProps {
  title: string;
  subtitle?: string;
  isCloseDisabled: boolean;
  onClose(): void;
}

/** Visible title and the only close button of the drawer. */
export function DrawerHeader({ title, subtitle, isCloseDisabled, onClose }: DrawerHeaderProps) {
  return (
    <header className={styles.header}>
      <div>
        <h2 className={styles.title}>{title}</h2>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      <Button aria-label="Close volume details" disabled={isCloseDisabled} onClick={onClose}>
        <CloseIcon />
      </Button>
    </header>
  );
}
