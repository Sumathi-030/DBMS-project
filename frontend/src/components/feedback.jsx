import { LoaderCircle, TriangleAlert } from 'lucide-react';
import { cx } from '../lib/cx';
import Button from './Button';

export function Spinner({ label = 'Loading', className }) {
  return (
    <span className={cx('inline-flex items-center gap-2 text-sm text-ink/80', className)} role="status">
      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      {label}
    </span>
  );
}

export function PageSpinner({ label = 'Loading' }) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner label={label} />
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx('animate-pulse rounded-lg bg-ink/10', className)} aria-hidden="true" />;
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="rounded-xl border border-dashed border-ink/30 bg-surface/60 px-6 py-12 text-center">
      {Icon && (
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-lilac-100 text-ink">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
      )}
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <p className="mx-auto mt-1.5 max-w-sm text-ink/80">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = "We couldn't load this", message, onRetry }) {
  return (
    <div role="alert" className="rounded-xl border border-clay-500 bg-clay-100 px-6 py-8 text-center text-clay-700">
      <TriangleAlert className="mx-auto mb-3 h-7 w-7" aria-hidden="true" />
      <h2 className="text-lg font-semibold">{title}</h2>
      {message && <p className="mx-auto mt-1.5 max-w-md">{message}</p>}
      {onRetry && (
        <div className="mt-5 flex justify-center">
          <Button variant="danger" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

export function InlineAlert({ children, tone = 'error', className }) {
  const tones = {
    error: 'border-clay-500 bg-clay-100 text-clay-700',
    info: 'border-tide-100 bg-tide-50 text-tide-700',
  };
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx('rounded-lg border px-4 py-3 text-sm font-medium', tones[tone], className)}>
      {children}
    </div>
  );
}
