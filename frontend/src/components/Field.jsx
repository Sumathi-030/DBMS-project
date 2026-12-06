import { useId } from 'react';
import { cx } from '../lib/cx';

const control = (error) =>
  cx(
    'w-full rounded-lg border bg-surface px-3.5 text-base text-ink placeholder:text-ink/45',
    'transition-colors hover:border-ink/50 disabled:opacity-60',
    error ? 'border-clay-700' : 'border-ink/25',
  );

function Wrapper({ id, label, hint, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink/70">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-clay-700">
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id, hint, error) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function TextField({ label, hint, error, className, ...props }) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint} error={error}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cx(control(error), 'h-11', className)}
        {...props}
      />
    </Wrapper>
  );
}

export function TextAreaField({ label, hint, error, className, ...props }) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint} error={error}>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cx(control(error), 'py-2.5 leading-relaxed', className)}
        {...props}
      />
    </Wrapper>
  );
}

export function SelectField({ label, hint, error, className, children, ...props }) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} hint={hint} error={error}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cx(control(error), 'h-11', className)}
        {...props}
      >
        {children}
      </select>
    </Wrapper>
  );
}
