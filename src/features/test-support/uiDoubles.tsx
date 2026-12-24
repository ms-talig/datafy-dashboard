// Simplified test doubles for the src/ui components. They follow the props of
// src/contracts/ui.ts.
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type {
  ChartPanelProps,
  ModalDrawerProps,
  RangeSelectorProps,
  SelectProps,
  SkeletonProps,
  StatCardProps,
} from '../../contracts/ui.ts';

export function Select<T extends string>({ label, value, options, onChange, disabled }: SelectProps<T>) {
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(event) => {
        const next = options.find((option) => option.value === event.target.value);
        if (next) onChange(next.value);
      }}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function RangeSelector({ label, value, onChange }: RangeSelectorProps) {
  return (
    <Select
      label={label}
      value={value}
      onChange={onChange}
      options={[
        { value: '3h', label: 'Last 3 hours' },
        { value: '24h', label: 'Last 24 hours' },
      ]}
    />
  );
}

export function StatCard({ title, description, value }: StatCardProps) {
  return (
    <section aria-label={title}>
      <p>{description}</p>
      <p data-testid="stat-value">{value === null ? 'unknown' : value}</p>
    </section>
  );
}

export function ChartPanel({ title, points, unit, range, tone = 'primary', height }: ChartPanelProps) {
  return (
    <figure aria-label={title}>
      {points.length === 0 ? 'No Results' : `${points.length} points ${unit} ${range} ${tone} ${height}`}
      <span data-testid="chart-values">{points.map((point) => point.value).join(',')}</span>
    </figure>
  );
}

export function Skeleton({ height }: SkeletonProps) {
  return <div aria-hidden="true" data-testid="skeleton" data-height={height} />;
}

/** Portaled like the real drawer; applies the focus-return contract on unmount. */
export function ModalDrawer(props: ModalDrawerProps) {
  const latest = useRef(props);
  const surface = useRef<HTMLDivElement>(null);
  useEffect(() => {
    latest.current = props;
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { dismissDisabled, onClose } = latest.current;
      if (event.key === 'Escape' && !dismissDisabled) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    surface.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      latest.current.getReturnFocusTarget?.()?.focus();
    };
  }, []);
  return createPortal(
    <div ref={surface} role="dialog" aria-label={props.title} tabIndex={-1} data-drawer-surface="">
      {props.children}
    </div>,
    document.body,
  );
}

