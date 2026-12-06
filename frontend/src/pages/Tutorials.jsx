import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, BookOpen, Search } from 'lucide-react';
import * as tutorialsApi from '../api/tutorials';
import { LevelBadge } from '../components/Badges';
import Container, { PageHeader } from '../components/Container';
import { EmptyState, ErrorState, Skeleton } from '../components/feedback';
import { useToast } from '../context/ToastContext';
import useAsync from '../hooks/useAsync';
import usePageTitle from '../hooks/usePageTitle';
import { cx } from '../lib/cx';
import { getErrorMessage } from '../lib/errors';
import { capitalize } from '../lib/format';

const LEVELS = ['beginner', 'intermediate', 'advanced'];

// First plain sentence of the tutorial, for the card preview.
function excerpt(content = '') {
  const line = String(content)
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l && !/^(#|\d+[.)]\s|[-*]\s)/.test(l));
  if (!line) return '';
  return line.length > 130 ? `${line.slice(0, 127).trimEnd()}…` : line;
}

function Pill({ active, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        'rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors',
        active ? 'border-ink bg-ink text-white' : 'border-ink/25 hover:border-ink/60',
      )}
    >
      {children}
    </button>
  );
}

export default function Tutorials() {
  usePageTitle('Tutorials');
  const toast = useToast();
  const tutorialsQ = useAsync(() => tutorialsApi.list(), []);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('all');
  const [savedOnly, setSavedOnly] = useState(false);

  const tutorials = tutorialsQ.data ?? [];
  const savedCount = tutorials.filter((t) => t.is_saved).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tutorials.filter(
      (t) =>
        (level === 'all' || String(t.level).toLowerCase() === level) &&
        (!savedOnly || t.is_saved) &&
        (!q || t.title.toLowerCase().includes(q)),
    );
  }, [tutorials, query, level, savedOnly]);

  // Updates the card straight away, then undoes it if the server says no.
  const toggleSave = async (t) => {
    const next = !t.is_saved;
    const apply = (value) =>
      tutorialsQ.setData((list) => list.map((x) => (x.id === t.id ? { ...x, is_saved: value } : x)));
    apply(next);
    try {
      await (next ? tutorialsApi.save(t.id) : tutorialsApi.unsave(t.id));
      toast.success(next ? `Saved “${t.title}”.` : `Removed “${t.title}” from saved.`);
    } catch (err) {
      apply(!next);
      toast.error(getErrorMessage(err, "We couldn't update your saved tutorials."));
    }
  };

  return (
    <Container className="py-8 sm:py-10">
      <PageHeader title="Tutorials">Short guides to the techniques your patterns use. Save the ones you want to keep close.</PageHeader>

      <div className="mt-8 space-y-4">
        <div className="relative max-w-sm">
          <label htmlFor="tutorial-search" className="sr-only">
            Search tutorials
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/60" aria-hidden="true" />
          <input
            id="tutorial-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tutorials"
            className="h-11 w-full rounded-lg border border-ink/25 bg-surface pl-10 pr-3 text-base placeholder:text-ink/50 hover:border-ink/50"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter tutorials">
          <Pill active={level === 'all'} onClick={() => setLevel('all')}>
            All levels
          </Pill>
          {LEVELS.map((l) => (
            <Pill key={l} active={level === l} onClick={() => setLevel(l)}>
              {capitalize(l)}
            </Pill>
          ))}
          <span className="mx-1 hidden w-px self-stretch bg-ink/20 sm:block" aria-hidden="true" />
          <Pill active={savedOnly} onClick={() => setSavedOnly((v) => !v)}>
            Saved{tutorialsQ.data ? ` (${savedCount})` : ''}
          </Pill>
        </div>
      </div>

      <div className="mt-6">
        {tutorialsQ.loading && !tutorialsQ.data ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading tutorials">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </div>
        ) : tutorialsQ.error ? (
          <ErrorState
            title="We couldn't load the tutorials"
            message={getErrorMessage(tutorialsQ.error)}
            onRetry={tutorialsQ.reload}
          />
        ) : visible.length === 0 ? (
          <EmptyState icon={BookOpen} title={savedOnly && !savedCount ? 'No saved tutorials yet' : 'No tutorials match'}>
            {savedOnly && !savedCount
              ? 'Use the bookmark on any tutorial to keep it here.'
              : 'Try a different search or level.'}
          </EmptyState>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((t) => (
              <li key={t.id} className="relative flex flex-col rounded-xl border border-ink/15 bg-surface p-5 transition-colors hover:border-ink/40">
                <div className="flex items-start justify-between gap-3">
                  <LevelBadge level={t.level} />
                  <button
                    type="button"
                    onClick={() => toggleSave(t)}
                    aria-pressed={Boolean(t.is_saved)}
                    aria-label={t.is_saved ? `Remove “${t.title}” from saved` : `Save “${t.title}”`}
                    className="relative z-10 -m-2 rounded-lg p-2 text-ink hover:bg-ink/5"
                  >
                    {t.is_saved ? (
                      <BookmarkCheck className="h-5 w-5 text-tide-600" aria-hidden="true" />
                    ) : (
                      <Bookmark className="h-5 w-5" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <h2 className="mt-3 text-lg font-semibold leading-snug">
                  <Link to={`/tutorials/${t.id}`} className="rounded after:absolute after:inset-0 after:rounded-xl">
                    {t.title}
                  </Link>
                </h2>
                {excerpt(t.content) && <p className="mt-2 text-sm leading-relaxed text-ink/80">{excerpt(t.content)}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Container>
  );
}
