import type { StatCardProps } from '../../contracts/ui.ts';
import { formatNumber } from '../../../shared/domain/format.ts';
import hidden from '../visuallyHidden.module.css';
import styles from './StatCard.module.css';

export function StatCard({ title, description, value, icon, iconTone = 'accent' }: StatCardProps) {
  return (
    <section className={styles.card} aria-label={title}>
      <div className={styles.head}>
        {icon && (
          <span className={`${styles.icon} ${styles[iconTone]}`} aria-hidden="true">
            {icon}
          </span>
        )}
        <div className={styles.text}>
          <h2 className={styles.title}>{title}</h2>
          {description && <p className={styles.description}>{description}</p>}
        </div>
      </div>
      <p className={styles.value}>
        {value === null ? (
          <>
            <span className={styles.placeholder} aria-hidden="true" />
            <span className={hidden.visuallyHidden}>Unknown</span>
          </>
        ) : (
          formatNumber(value)
        )}
      </p>
    </section>
  );
}
