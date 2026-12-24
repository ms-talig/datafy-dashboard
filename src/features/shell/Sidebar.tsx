import {
  Chip,
  ExternalArrowIcon,
  HelpIcon,
  LayersIcon,
  LogoIcon,
  ReportsIcon,
  SearchIcon,
  SettingsIcon,
} from '../../ui/index.ts';
import styles from './Sidebar.module.css';

const NAV_ITEMS = [
  { label: 'Fleet Manager', Icon: LayersIcon },
  { label: 'Reports', Icon: ReportsIcon },
  { label: 'Exploration', Icon: SearchIcon, badge: 'Beta' },
  { label: 'Settings', Icon: SettingsIcon },
];

interface SidebarProps {
  activeItem: string;
}

/** Decorative navigation: the items are deliberately not links or buttons. */
export function Sidebar({ activeItem }: SidebarProps) {
  return (
    <div className={styles.sidebar}>
      <p className={styles.logo}>
        <span className={styles.logoMark}>
          <LogoIcon />
        </span>
        datafy
      </p>
      <nav aria-label="Main">
        <ul className={styles.list}>
          {NAV_ITEMS.map(({ label, Icon, badge }) => (
            <li
              key={label}
              className={label === activeItem ? `${styles.item} ${styles.active}` : styles.item}
              aria-current={label === activeItem ? 'page' : undefined}
            >
              <Icon />
              <span>{label}</span>
              {badge && <Chip tone="accent">{badge}</Chip>}
            </li>
          ))}
        </ul>
      </nav>
      <p className={`${styles.item} ${styles.help}`}>
        <HelpIcon />
        <span>Help</span>
        <span className={styles.helpArrow}>
          <ExternalArrowIcon />
        </span>
      </p>
    </div>
  );
}
