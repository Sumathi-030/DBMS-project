import { useMemo, useState } from 'react';
import { Package } from 'lucide-react';
import * as yarnsApi from '../api/yarns';
import Container, { PageHeader } from '../components/Container';
import { EmptyState, ErrorState, Skeleton } from '../components/feedback';
import useAsync from '../hooks/useAsync';
import usePageTitle from '../hooks/usePageTitle';
import { cx } from '../lib/cx';
import { getErrorMessage } from '../lib/errors';
import { formatMoney, formatNumber, formatWeight } from '../lib/format';

// Thinnest to thickest, so the filter reads in a natural order.
const WEIGHT_ORDER = ['lace', 'fingering', 'sport', 'dk', 'worsted', 'aran', 'bulky', 'super bulky'];
const rank = (w) => {
  const i = WEIGHT_ORDER.indexOf(String(w).toLowerCase().replace(/[_-]+/g, ' '));
  return i === -1 ? 99 : i;
};

function YarnCard({ yarn }) {
  const per100 = yarn.yards_per_skein ? (Number(yarn.price) / Number(yarn.yards_per_skein)) * 100 : null;
  return (
    <li className="rounded-xl border border-ink/15 bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold leading-snug">{yarn.name}</h2>
        <span className="shrink-0 rounded-full bg-lilac-100 px-2.5 py-0.5 text-xs font-bold">{formatWeight(yarn.weight)}</span>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <dt className="text-sm text-ink/70">Per skein</dt>
          <dd className="mt-0.5 font-display text-xl font-semibold">{formatMoney(yarn.price)}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink/70">Yardage</dt>
          <dd className="mt-0.5 font-display text-xl font-semibold">{formatNumber(yarn.yards_per_skein)} yd</dd>
        </div>
      </dl>
      {per100 != null && (
        <p className="mt-4 border-t border-ink/10 pt-3 text-sm text-ink/80">{formatMoney(per100)} per 100 yards</p>
      )}
    </li>
  );
}

export default function Yarns() {
  usePageTitle('Yarns');
  const yarnsQ = useAsync(() => yarnsApi.list(), []);
  const [weight, setWeight] = useState('all');

  const yarns = yarnsQ.data ?? [];
  const weights = useMemo(
    () => [...new Set(yarns.map((y) => y.weight))].sort((a, b) => rank(a) - rank(b)),
    [yarns],
  );
  const visible = weight === 'all' ? yarns : yarns.filter((y) => y.weight === weight);

  return (
    <Container className="py-8 sm:py-10">
      <PageHeader title="Yarns">
        The yarns you can choose for a project. The yarn sets your hook size and the cost estimate.
      </PageHeader>

      {weights.length > 1 && (
        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter by yarn weight">
          {['all', ...weights].map((w) => (
            <button
              key={w}
              type="button"
              aria-pressed={weight === w}
              onClick={() => setWeight(w)}
              className={cx(
                'rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors',
                weight === w ? 'border-ink bg-ink text-white' : 'border-ink/25 hover:border-ink/60',
              )}
            >
              {w === 'all' ? 'All weights' : formatWeight(w)}
            </button>
          ))}
        </div>
      )}

      <div className="mt-6">
        {yarnsQ.loading && !yarnsQ.data ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading yarns">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </div>
        ) : yarnsQ.error ? (
          <ErrorState
            title="We couldn't load the yarn list"
            message={getErrorMessage(yarnsQ.error)}
            onRetry={yarnsQ.reload}
          />
        ) : visible.length === 0 ? (
          <EmptyState icon={Package} title="No yarns to show">
            {yarns.length ? 'Try another weight.' : 'The yarn catalogue is empty.'}
          </EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((y) => (
              <YarnCard key={y.id} yarn={y} />
            ))}
          </ul>
        )}
      </div>
    </Container>
  );
}
