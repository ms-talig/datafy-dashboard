import type { ButtonProps } from '../../contracts/ui.ts';
import styles from './Button.module.css';

export function Button({
  variant = 'secondary',
  size = 'medium',
  loading,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  const classes = [
    styles.button,
    variant === 'primary' && styles.primary,
    size === 'large' && styles.large,
    className,
  ];
  return (
    <button type={type} className={classes.filter(Boolean).join(' ')} aria-busy={loading || undefined} {...rest}>
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  );
}
