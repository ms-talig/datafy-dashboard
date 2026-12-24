import type { KeyValueListProps } from '../../contracts/ui.ts';
import styles from './KeyValueList.module.css';

export function KeyValueList({ items }: KeyValueListProps) {
  return (
    <dl className={styles.list}>
      {items.map((item) => (
        <div key={item.id ?? item.key} className={styles.row}>
          <dt className={styles.key}>{item.key}</dt>
          <dd className={styles.value}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
