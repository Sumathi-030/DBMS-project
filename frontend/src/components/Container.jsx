import { cx } from '../lib/cx';

export default function Container({ className, as: Tag = 'div', ...props }) {
  return <Tag className={cx('mx-auto w-full max-w-6xl px-4 sm:px-6', className)} {...props} />;
}

export function PageHeader({ title, children, actions }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        {children && <p className="mt-2 max-w-xl text-ink/80">{children}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
