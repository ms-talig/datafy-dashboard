import { useId, type ReactNode } from 'react';
import { Chip } from '../../ui/index.ts';
import styles from './VolumeDetailsContent.module.css';

interface DrawerSectionProps {
  title: string;
  count?: number;
  children: ReactNode;
}

export function DrawerSection({ title, count, children }: DrawerSectionProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId}>
      <h3 id={titleId} className={styles.sectionTitle}>
        {title} {count !== undefined && <Chip>{count}</Chip>}
      </h3>
      {children}
    </section>
  );
}
