import { cx } from '../lib/cx';

// "24 sts" in the monospace face. Screen readers hear "24 stitches".
export default function CountChip({ count, className }) {
  return (
    <span className={cx('rounded-md bg-white/70 px-1.5 py-0.5 font-mono text-xs font-semibold', className)}>
      <span className="sr-only">{count} stitches</span>
      <span aria-hidden="true">{count} sts</span>
    </span>
  );
}
