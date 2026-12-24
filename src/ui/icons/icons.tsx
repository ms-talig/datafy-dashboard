// The local icon set. Each icon has its own default size, which a caller can change.
import type { NamedIconProps } from '../../contracts/ui.ts';
import { Icon } from '../Icon/Icon.tsx';

export const LogoIcon = (props: NamedIconProps) => (
  <Icon size={36} {...props}>
    <path d="M7 17H6a4 4 0 0 1-.6-7.96A6 6 0 0 1 17 8a4.5 4.5 0 0 1 1 8.9M9 21v-5M13 21v-9M17 21v-3" />
  </Icon>
);

export const LayersIcon = (props: NamedIconProps) => (
  <Icon {...props}>
    <path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5" />
  </Icon>
);

export const DatabaseIcon = (props: NamedIconProps) => (
  <Icon {...props}>
    <ellipse cx="12" cy="5" rx="8" ry="3" />
    <path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
  </Icon>
);

export const ShieldCheckIcon = (props: NamedIconProps) => (
  <Icon {...props}>
    <path d="M12 2.5 20 5.5v6c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10v-6l8-3ZM9 12l2 2 4-4" />
  </Icon>
);

export const ReportsIcon = (props: NamedIconProps) => (
  <Icon {...props}>
    <path d="M4 20h16M6 16v-3M10 16v-5M14 16v-4M18 16V9M5 9l5-4 4 3 5-5" />
  </Icon>
);

export const SearchIcon = (props: NamedIconProps) => (
  <Icon {...props}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </Icon>
);

export const SettingsIcon = (props: NamedIconProps) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
  </Icon>
);

export const HelpIcon = (props: NamedIconProps) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01" />
  </Icon>
);

export const FilterIcon = (props: NamedIconProps) => (
  <Icon size={16} {...props}>
    <path d="M3 4h18l-7 8v6l-4 2v-8L3 4Z" />
  </Icon>
);

export const InfoIcon = (props: NamedIconProps) => (
  <Icon size={16} {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v6M12 7h.01" />
  </Icon>
);

export const CheckIcon = (props: NamedIconProps) => (
  <Icon size={16} {...props}>
    <path d="m4 12 5 5L20 6" />
  </Icon>
);

export const ChevronDownIcon = (props: NamedIconProps) => (
  <Icon size={16} {...props}>
    <path d="m6 9 6 6 6-6" />
  </Icon>
);

export const ExternalArrowIcon = (props: NamedIconProps) => (
  <Icon size={16} {...props}>
    <path d="M6 18 18 6M8 6h10v10" />
  </Icon>
);

export const CloseIcon = (props: NamedIconProps) => (
  <Icon {...props}>
    <path d="M5 5l14 14M19 5 5 19" />
  </Icon>
);
