import { Check, CircleDashed, CircleX } from 'lucide-react';
import { cx } from '../lib/cx';
import { capitalize } from '../lib/format';
import { normalizeStatus } from '../lib/normalize';

const base = 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold';

const STATUS = {
  draft: { label: 'Draft', cls: 'bg-lilac-200 text-ink' },
  in_progress: { label: 'In progress', cls: 'bg-tide-50 text-tide-700' },
  completed: { label: 'Completed', cls: 'bg-moss-100 text-moss-600' },
};

export const STATUS_OPTIONS = Object.entries(STATUS).map(([value, { label }]) => ({ value, label }));

export function StatusBadge({ status }) {
  const key = normalizeStatus(status);
  const s = STATUS[key] || { label: capitalize(key.replace(/_/g, ' ')), cls: 'bg-lilac-200 text-ink' };
  return (
    <span className={cx(base, s.cls)}>
      {key === 'completed' && <Check className="h-3 w-3" aria-hidden="true" />}
      {s.label}
    </span>
  );
}

const LEVELS = {
  beginner: 'bg-moss-100 text-moss-600',
  intermediate: 'bg-tide-50 text-tide-700',
  advanced: 'bg-honey-100 text-honey-700',
};

export function LevelBadge({ level }) {
  const key = String(level || '').toLowerCase();
  return <span className={cx(base, LEVELS[key] || 'bg-lilac-200 text-ink')}>{capitalize(key) || 'All levels'}</span>;
}

// state: 'valid' | 'invalid' | 'unchecked'
export function ValidityBadge({ state }) {
  if (state === 'valid') {
    return (
      <span className={cx(base, 'bg-moss-100 text-moss-600')}>
        <Check className="h-3 w-3" aria-hidden="true" />
        Counts add up
      </span>
    );
  }
  if (state === 'invalid') {
    return (
      <span className={cx(base, 'bg-clay-100 text-clay-700')}>
        <CircleX className="h-3 w-3" aria-hidden="true" />
        Needs fixing
      </span>
    );
  }
  return (
    <span className={cx(base, 'bg-lilac-200 text-ink')}>
      <CircleDashed className="h-3 w-3" aria-hidden="true" />
      Not checked yet
    </span>
  );
}
