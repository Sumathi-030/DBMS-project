import { Link, useParams } from 'react-router-dom';
import { Bookmark, BookmarkCheck, ChevronRight } from 'lucide-react';
import * as tutorialsApi from '../api/tutorials';
import { LevelBadge } from '../components/Badges';
import Button, { ButtonLink } from '../components/Button';
import Container from '../components/Container';
import { ErrorState, Skeleton } from '../components/feedback';
import RichText from '../components/RichText';
import { useToast } from '../context/ToastContext';
import useAsync from '../hooks/useAsync';
import usePageTitle from '../hooks/usePageTitle';
import { getErrorMessage, isNotFound } from '../lib/errors';

export default function TutorialDetail() {
  const { id } = useParams();
  const toast = useToast();
  const tutorialQ = useAsync(() => tutorialsApi.get(id), [id]);
  const tutorial = tutorialQ.data;
  usePageTitle(tutorial?.title || 'Tutorial');

  const toggleSave = async () => {
    const next = !tutorial.is_saved;
    tutorialQ.setData((t) => ({ ...t, is_saved: next }));
    try {
      await (next ? tutorialsApi.save(id) : tutorialsApi.unsave(id));
      toast.success(next ? 'Saved to your tutorials.' : 'Removed from saved.');
    } catch (err) {
      tutorialQ.setData((t) => ({ ...t, is_saved: !next }));
      toast.error(getErrorMessage(err, "We couldn't update your saved tutorials."));
    }
  };

  if (tutorialQ.loading && !tutorial) {
    return (
      <Container className="max-w-3xl py-8" aria-busy="true">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="mt-6 h-10 w-72 max-w-full" />
        <Skeleton className="mt-8 h-64" />
      </Container>
    );
  }

  if (tutorialQ.error) {
    const missing = isNotFound(tutorialQ.error);
    return (
      <Container className="py-10">
        <ErrorState
          title={missing ? 'Tutorial not found' : "We couldn't load this tutorial"}
          message={missing ? 'It may have been removed.' : getErrorMessage(tutorialQ.error)}
          onRetry={missing ? undefined : tutorialQ.reload}
        />
        <div className="mt-6 flex justify-center">
          <ButtonLink to="/tutorials" variant="outline">
            Back to tutorials
          </ButtonLink>
        </div>
      </Container>
    );
  }

  return (
    <Container className="max-w-3xl py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink/80">
        <Link to="/tutorials" className="font-semibold text-tide-600 underline underline-offset-2 hover:text-tide-700">
          Tutorials
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="truncate" aria-current="page">
          {tutorial.title}
        </span>
      </nav>

      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold sm:text-4xl">{tutorial.title}</h1>
          <div className="mt-3">
            <LevelBadge level={tutorial.level} />
          </div>
        </div>
        <Button
          variant={tutorial.is_saved ? 'secondary' : 'outline'}
          onClick={toggleSave}
          aria-pressed={Boolean(tutorial.is_saved)}
          className="shrink-0"
        >
          {tutorial.is_saved ? (
            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Bookmark className="h-4 w-4" aria-hidden="true" />
          )}
          {tutorial.is_saved ? 'Saved' : 'Save tutorial'}
        </Button>
      </div>

      <article className="mt-8 max-w-[65ch]">
        <RichText text={tutorial.content} />
      </article>
    </Container>
  );
}
