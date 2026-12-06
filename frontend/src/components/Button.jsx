import { Link } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { cx } from '../lib/cx';

const VARIANTS = {
  primary: 'bg-ink text-white hover:bg-tide-700', // navy
  secondary: 'bg-lilac-100 text-ink hover:bg-lilac-200', // pale lilac, e.g. "View pattern"
  accent: 'bg-lilac-200 text-ink hover:bg-lilac-100', // lilac on navy surfaces
  outline: 'border border-ink/20 bg-surface text-ink hover:bg-lilac-50',
  outlineLight: 'border border-white/40 text-white hover:bg-white/10',
  ghost: 'text-ink hover:bg-ink/5',
  danger: 'bg-clay-700 text-white hover:bg-clay-700/90',
};

const SIZES = {
  sm: 'h-9 px-3.5 text-sm gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

export const buttonClasses = ({ variant = 'primary', size = 'md', className } = {}) =>
  cx(
    'inline-flex shrink-0 items-center justify-center rounded-lg font-bold transition-colors',
    'disabled:cursor-not-allowed disabled:opacity-55',
    VARIANTS[variant],
    SIZES[size],
    className,
  );

export default function Button({
  variant,
  size,
  className,
  loading = false,
  disabled,
  children,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {loading && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, className, children, ...props }) {
  return (
    <Link className={buttonClasses({ variant, size, className })} {...props}>
      {children}
    </Link>
  );
}
