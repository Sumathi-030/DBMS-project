import { Check, RotateCcw } from 'lucide-react';
import Button from './Button';
import CountChip from './CountChip';
import { EmptyState, InlineAlert, Skeleton } from './feedback';
import { cx } from '../lib/cx';
import { formatMoney, formatNumber, plural } from '../lib/format';
import { getErrorMessage } from '../lib/errors';

const lower = (s) => s.toLowerCase();

/* ------------------------------------------------------------------ rounds */

function RoundList({ pattern, validation, progress, currentNo }) {
  const { rounds, unit } = pattern;

  return (
    <ol className="mt-4 space-y-2.5">
      {rounds.map((r) => {
        const check = validation?.byRound?.[r.round_no];
        const done = progress.done.includes(r.round_no);
        const isCurrent = r.round_no === currentNo;
        const bad = Boolean(check && !check.ok);

        return (
          <li
            key={r.id}
            id={`round-${r.round_no}`}
            className={cx(
              'flex scroll-mt-24 items-start gap-3 rounded-xl border px-4 py-3',
              bad
                ? 'border-clay-200 bg-clay-100'
                : done
                  ? 'border-moss-200 bg-moss-100'
                  : isCurrent
                    ? 'border-tide-600 bg-lilac-50 ring-1 ring-tide-600'
                    : 'border-lilac-200 bg-lilac-50',
            )}
          >
            <button
              type="button"
              onClick={() => progress.toggle(r.round_no)}
              aria-pressed={done}
              aria-label={`${unit} ${r.round_no}: ${done ? 'mark as not done' : 'mark as done'}`}
              className={cx(
                'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                done
                  ? 'border-moss-600 bg-moss-600 text-white'
                  : bad
                    ? 'border-clay-500 bg-white/70'
                    : 'border-ink/35 bg-white/70 hover:border-ink',
              )}
            >
              {done && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
            </button>

            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-bold">
                  {unit} {r.round_no}
                </span>
                {r.stitch_count != null && <CountChip count={r.stitch_count} />}
                {bad && check.computed != null && (
                  <span className="rounded-md bg-white/70 px-1.5 py-0.5 font-mono text-xs font-semibold text-clay-700">
                    stated {check.stated} / computed {check.computed}
                  </span>
                )}
                {isCurrent && !bad && (
                  <span className="rounded-full bg-tide-50 px-2 py-0.5 text-xs font-bold text-tide-700">Up next</span>
                )}
              </p>
              <p className="mt-1 break-words text-sm leading-relaxed text-ink/90">{r.instruction}</p>
              {bad && check.message && <p className="mt-1.5 text-sm font-bold text-clay-700">{check.message}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function UpNext({ pattern, progress, current, doneCount }) {
  const { rounds, unit } = pattern;
  const noun = lower(unit);

  return (
    <div className="mt-5 rounded-xl border border-lilac-200 bg-lilac-50 p-4" aria-live="polite">
      {current ? (
        <>
          <p className="text-sm font-bold text-tide-600">
            Up next: {unit} {current.round_no} of {rounds.length}
          </p>
          <p className="mt-1 break-words text-lg font-bold leading-snug">{current.instruction}</p>
          {current.stitch_count != null && (
            <p className="mt-1 text-sm text-ink/80">{plural(current.stitch_count, 'stitch', 'stitches')} when finished</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => progress.markDone(current.round_no)}>
              <Check className="h-4 w-4" aria-hidden="true" />
              Mark {noun} done
            </Button>
            {doneCount > 0 && (
              <Button variant="outline" onClick={progress.undoLast}>
                Undo last
              </Button>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="text-lg font-bold">All {plural(rounds.length, noun)} done.</p>
          <p className="mt-1 text-sm text-ink/80">Fasten off and weave in your ends.</p>
          <Button variant="outline" className="mt-4" onClick={progress.reset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Start over
          </Button>
        </>
      )}
    </div>
  );
}

export function RoundsCard({ pattern, validation, progress }) {
  const { rounds, unit } = pattern;
  const noun = lower(unit);
  const doneSet = new Set(progress.done);
  const doneCount = rounds.filter((r) => doneSet.has(r.round_no)).length;
  const current = rounds.find((r) => !doneSet.has(r.round_no));

  return (
    <section aria-labelledby="rounds-heading" className="rounded-2xl bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id="rounds-heading" className="text-xl font-bold">
            Step-by-step {noun}s
          </h2>
          <p className="mt-0.5 text-sm text-ink/80">
            {doneCount} of {rounds.length} {noun}s completed
          </p>
        </div>
        <div
          role="progressbar"
          aria-label={`${unit}s completed`}
          aria-valuemin={0}
          aria-valuemax={rounds.length}
          aria-valuenow={doneCount}
          className="h-2.5 w-44 overflow-hidden rounded-full bg-lilac-100"
        >
          <div
            className="h-full rounded-full bg-ink transition-[width]"
            style={{ width: `${rounds.length ? (doneCount / rounds.length) * 100 : 0}%` }}
          />
        </div>
      </div>

      {rounds.length === 0 ? (
        <div className="mt-5">
          <EmptyState title="This pattern has no rounds">Generate a new version from the project page.</EmptyState>
        </div>
      ) : (
        <>
          <UpNext pattern={pattern} progress={progress} current={current} doneCount={doneCount} />
          <RoundList pattern={pattern} validation={validation} progress={progress} currentNo={current?.round_no} />
        </>
      )}
    </section>
  );
}

/* ------------------------------------------------------- stitch-count checker */

// Consecutive rounds that check out are shown as one row; every mismatch gets its own row.
function groupRanges(rounds, byRound) {
  const out = [];
  for (const r of rounds) {
    const check = byRound[r.round_no];
    const bad = Boolean(check && !check.ok);
    const last = out[out.length - 1];
    if (!bad && last && !last.bad) {
      last.to = r.round_no;
      last.sum += r.stitch_count || 0;
    } else {
      out.push({ bad, from: r.round_no, to: r.round_no, sum: r.stitch_count || 0, check });
    }
  }
  return out;
}

const chip = 'rounded-full px-2.5 py-0.5 text-xs font-bold';

export function ValidationPanel({ pattern, validation, validating, error, onValidate }) {
  const noun = lower(pattern.unit);
  const problems = validation?.problems ?? [];
  const [first, ...others] = problems;
  const ranges = validation ? groupRanges(pattern.rounds, validation.byRound) : [];

  let status;
  if (validation) {
    status = validation.isValid ? (
      <span className={cx(chip, 'bg-moss-100 text-moss-600')}>All counts match</span>
    ) : (
      <span className={cx(chip, 'bg-clay-100 text-clay-700')}>{plural(problems.length, 'mismatch', 'mismatches')}</span>
    );
  } else if (pattern.isValid) {
    status = <span className={cx(chip, 'bg-moss-100 text-moss-600')}>All counts match</span>;
  } else {
    status = <span className={cx(chip, 'bg-lilac-200 text-ink')}>Not checked yet</span>;
  }

  return (
    <section aria-labelledby="check-heading" className="rounded-2xl bg-surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="check-heading" className="text-lg font-bold">
          Stitch-count checker
        </h2>
        {status}
      </div>

      <div className="mt-4 space-y-3" aria-live="polite">
        {error && <InlineAlert>{error}</InlineAlert>}

        {!validation && (
          <>
            <p className="text-sm leading-relaxed text-ink/80">
              {pattern.isValid
                ? "This pattern's stitch counts add up. Run the check again any time."
                : `Not checked yet. We compare each ${noun}'s stitch count with what its instruction makes.`}
            </p>
            <Button variant="secondary" size="sm" onClick={onValidate} loading={validating}>
              {pattern.isValid ? 'Check again' : 'Check stitch counts'}
            </Button>
          </>
        )}

        {validation?.isValid && (
          <p className="text-sm font-bold text-moss-600">
            All {plural(pattern.rounds.length, noun)} add up
            {validation.totalStitches != null && `, ${formatNumber(validation.totalStitches)} stitches in total`}.
          </p>
        )}

        {first && (
          <div className="rounded-xl border border-honey-200 bg-honey-100 p-3.5 text-sm text-honey-700">
            <p className="font-bold">
              {pattern.unit} {first.round_no} needs a quick fix
            </p>
            <p className="mt-1 leading-relaxed">{first.message}</p>
            <p className="mt-2">
              <a href={`#round-${first.round_no}`} className="font-bold underline underline-offset-2">
                Go to {noun} {first.round_no}
              </a>
              {others.length > 0 && (
                <>
                  {'. Also check '}
                  {others.map((p, i) => (
                    <span key={p.round_no}>
                      {i > 0 && ', '}
                      <a href={`#round-${p.round_no}`} className="font-bold underline underline-offset-2">
                        {noun} {p.round_no}
                      </a>
                    </span>
                  ))}
                </>
              )}
              .
            </p>
          </div>
        )}

        {ranges.length > 0 && (
          <ul className="space-y-2">
            {ranges.map((g) => (
              <li
                key={g.from}
                className="flex items-center justify-between gap-3 rounded-lg bg-lilac-50 px-3 py-2 font-mono text-xs font-semibold"
              >
                <span>{g.from === g.to ? `${noun} ${g.from}` : `${noun}s ${g.from}–${g.to}`}</span>
                {g.bad ? (
                  <span className="rounded-md bg-clay-100 px-2 py-0.5 text-clay-700">
                    {g.check?.stated ?? '?'} vs {g.check?.computed ?? '?'} sts
                  </span>
                ) : (
                  <span className="rounded-md bg-moss-100 px-2 py-0.5 text-moss-600">{formatNumber(g.sum)} sts OK</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- estimate */

function Tile({ label, value, className }) {
  return (
    <div className={cx('rounded-xl px-3 py-3', className)}>
      <dt className="text-xs font-bold text-ink/80">{label}</dt>
      <dd className="mt-1 break-words text-xl font-extrabold tabular-nums">{value}</dd>
    </div>
  );
}

export function EstimatePanel({ query, pattern, yarn: yarnFromProject }) {
  const { data, loading, error, reload } = query;
  const total = data?.totalStitches ?? pattern.totalStitches;
  const yarn = data?.yarn ?? yarnFromProject ?? null;

  return (
    <section aria-labelledby="estimate-heading" className="rounded-2xl bg-surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="estimate-heading" className="text-lg font-bold">
          Yarn &amp; cost estimate
        </h2>
        {yarn?.name && <span className={cx(chip, 'bg-tide-50 text-tide-700')}>{yarn.name}</span>}
      </div>

      {loading && !data ? (
        <div className="mt-4 grid grid-cols-3 gap-3" aria-busy="true" aria-label="Loading estimate">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : error ? (
        <div className="mt-4">
          <p className="text-sm text-ink/80">{getErrorMessage(error, "We couldn't work out the yarn estimate.")}</p>
          <Button variant="secondary" size="sm" className="mt-3" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : data ? (
        <>
          <dl className="mt-4 grid grid-cols-3 gap-3">
            <Tile label="Yards" value={formatNumber(data.yards)} className="bg-lilac-100" />
            <Tile label="Skeins" value={formatNumber(data.skeins)} className="bg-tide-50" />
            <Tile label="Est. cost" value={formatMoney(data.cost)} className="bg-moss-100" />
          </dl>
          {yarn ? (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-lilac-50 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-bold">{yarn.name}</p>
                <p className="text-sm text-ink/80">
                  {formatNumber(yarn.yards_per_skein)} yds / skein, {formatMoney(yarn.price)} per skein
                </p>
              </div>
              <span className="shrink-0 font-mono text-sm font-semibold">{formatNumber(total)} sts</span>
            </div>
          ) : (
            <p className="mt-3 rounded-xl bg-lilac-50 px-4 py-3 text-sm text-ink/80">
              No yarn is set for this project, so skeins and cost can't be worked out. Edit the project and choose a yarn.
            </p>
          )}
        </>
      ) : null}
    </section>
  );
}

/* --------------------------------------------------------------- materials */

export function MaterialsCard({ pattern }) {
  const { materials, abbreviations, notes } = pattern;
  const notions = Array.isArray(materials.notions) ? materials.notions : [];
  const items = [
    materials.hook && `${materials.hook} hook`,
    materials.yarn_weight && `${materials.yarn_weight} weight yarn`,
    ...notions,
  ].filter(Boolean);
  const abbreviationList = Object.entries(abbreviations);

  if (!items.length && !abbreviationList.length && !notes.length) return null;

  return (
    <section aria-label="Materials, abbreviations and notes" className="rounded-2xl bg-surface p-5 sm:p-6">
      <div className="grid gap-6 sm:grid-cols-2">
        {items.length > 0 && (
          <div>
            <h2 className="text-lg font-bold">Materials</h2>
            <ul className="mt-3 space-y-1.5 text-sm text-ink/90">
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}
        {abbreviationList.length > 0 && (
          <div>
            <h2 className="text-lg font-bold">Abbreviations</h2>
            <dl className="mt-3 space-y-1.5 text-sm">
              {abbreviationList.map(([short, long]) => (
                <div key={short} className="flex justify-between gap-4">
                  <dt className="font-mono font-semibold">{short}</dt>
                  <dd className="text-right text-ink/80">{long}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {notes.length > 0 && (
        <div className="mt-6 border-t border-ink/10 pt-5">
          <h2 className="text-lg font-bold">Notes</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-ink/90 marker:text-lilac-600">
            {notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
