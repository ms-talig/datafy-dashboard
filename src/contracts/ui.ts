// Props of the shared UI library, src/ui/index.ts (IF-17). Domain-independent except TimeRange.
import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { ISODateTime, TimeRange } from '../../shared/domain/types.ts';

// ---------- controls ----------

export interface IconProps {
  /** SVG content in a 24 by 24 view box. */
  children: ReactNode;
  /** Pixels. */
  size?: number;
  strokeWidth?: number;
}

export type NamedIconProps = Omit<IconProps, 'children'>;

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  /** Default: 'secondary'. */
  variant?: 'primary' | 'secondary';
  /** 'large' is the drawer's primary action (at least 44 px). Default: 'medium'. */
  size?: 'medium' | 'large';
  /** Shows an indicator inside the button. It does not disable the button by itself. */
  loading?: boolean;
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface SelectProps<T extends string> {
  /** Accessible label (NFR-8). */
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange(value: T): void;
  disabled?: boolean;
}

export interface RangeSelectorProps {
  /** Accessible label (NFR-8). */
  label: string;
  value: TimeRange;
  onChange(range: TimeRange): void;
}

// ---------- display ----------

export type BadgeTone = 'success' | 'warning' | 'neutral';

export interface BadgeProps {
  tone: BadgeTone;
  children: ReactNode;
}

export interface ChipProps {
  /** Default: 'neutral'. 'accent' is the light blue chip. */
  tone?: 'neutral' | 'accent';
  children: ReactNode;
}

export interface StatCardProps {
  title: string;
  description?: string;
  /** Null: unknown. */
  value: number | null;
  /** Decorative; shown in a colored tile beside the title. */
  icon?: ReactNode;
  iconTone?: 'accent' | 'warning';
}

export interface LabelValueProps {
  label: string;
  value: ReactNode;
}

export interface KeyValueItem {
  key: string;
  value: string;
  /** Stable identity within the list, for items whose key may repeat. Default: key. */
  id?: string;
}

export interface KeyValueListProps {
  items: readonly KeyValueItem[];
}

// ---------- feedback ----------

export interface RetryStateProps {
  /** Optional heading above the message. */
  title?: string;
  message: string;
  onRetry(): void;
}

export interface EmptyStateProps {
  message: string;
}

export interface SkeletonProps {
  width?: string | number;
  height?: string | number;
}

// ---------- overlay ----------

/**
 * Modal surface, 428 px wide, opening from the right. It renders no
 * close button: DrawerHeader in features has the only one. Escape and
 * a click outside call onClose unless dismissDisabled (FR-25).
 */
export interface ModalDrawerProps {
  open: boolean;
  /** Accessible name; not rendered visibly. */
  title: string;
  dismissDisabled: boolean;
  children: ReactNode;
  onClose(): void;
  /** Called on close, including unmount; the returned element gets focus (NFR-9, D3-13). */
  getReturnFocusTarget?(): HTMLElement | null;
}

// ---------- charts ----------

export interface ChartPoint {
  at: ISODateTime;
  value: number;
}

/** Line color: 'primary' for Utilization, 'secondary' for Usage. */
export type ChartSeriesTone = 'primary' | 'secondary';

export interface LineChartProps {
  points: readonly ChartPoint[];
  /** '%' or 'GiB'. */
  unit: string;
  range: TimeRange;
  /** Default: 'primary'. */
  tone?: ChartSeriesTone;
}

export interface ChartPanelProps extends LineChartProps {
  title: string;
  /** Panel height in px: about 180 in the fleet section, about 160 in the drawer. Default: 180. */
  height?: number;
}
