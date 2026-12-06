import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Info, ListChecks } from 'lucide-react';
import * as patternsApi from '../api/patterns';
import * as projectsApi from '../api/projects';
import * as yarnsApi from '../api/yarns';
import Button, { ButtonLink } from '../components/Button';
import Container from '../components/Container';
import { ErrorState, Skeleton } from '../components/feedback';
import { EstimatePanel, MaterialsCard, RoundsCard, ValidationPanel } from '../components/PatternPanels';
import useAsync from '../hooks/useAsync';
import usePageTitle from '../hooks/usePageTitle';
import useProgress from '../hooks/useProgress';
import { getErrorMessage, isNotFound } from '../lib/errors';
import { plural } from '../lib/format';
import { normalizeEstimate, normalizePattern, normalizeValidation } from '../lib/normalize';

export default function PatternView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const patternQ = useAsync(async () => normalizePattern(await patternsApi.get(id)), [id]);
  const pattern = patternQ.data;
  const projectQ = useAsync(() => projectsApi.get(pattern.projectId), [pattern?.projectId], {
    enabled: Boolean(pattern?.projectId),
  });
  const estimateQ = useAsync(async () => normalizeEstimate(await patternsApi.estimate(id)), [id]);
  const yarnsQ = useAsync(() => yarnsApi.list(), []);
  const progress = useProgress(id);

  const [validation, setValidation] = useState(null);
  const [validating, setValidating] = useState(false);
  const [validateError, setValidateError] = useState('');
  const checkerRef = useRef(null);

  useEffect(() => {
    setValidation(null);
    setValidateError('');
  }, [id]);

  const project = projectQ.data;
  // The estimate follows the project's yarn, so show that one (falling back to the yarn the pattern was made with).
  const yarnId = project?.yarn_type_id ?? pattern?.yarnTypeId;
  const yarn = (yarnsQ.data ?? []).find((y) => y.id === yarnId);
  const heading = pattern?.title || project?.title || (pattern ? `Pattern version ${pattern.version}` : 'Pattern');
  usePageTitle(heading);

  const runValidate = async () => {
    setValidating(true);
    setValidateError('');
    try {
      const result = normalizeValidation(await patternsApi.validate(id));
      setValidation(result);
      patternQ.setData((p) => (p ? { ...p, isValid: result.isValid } : p));
      // On a phone the checker sits below the rounds, so bring the result into view.
      requestAnimationFrame(() => {
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        checkerRef.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      });
    } catch (err) {
      setValidateError(getErrorMessage(err, "We couldn't check this pattern."));
    } finally {
      setValidating(false);
    }
  };

  if (patternQ.loading && !pattern) {
    return (
      <Container className="py-8" aria-busy="true">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="mt-6 h-10 w-80 max-w-full" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <Skeleton className="h-96" />
          <Skeleton className="h-64" />
        </div>
      </Container>
    );
  }

  if (patternQ.error) {
    const missing = isNotFound(patternQ.error);
    return (
      <Container className="py-10">
        <ErrorState
          title={missing ? 'Pattern not found' : "We couldn't load this pattern"}
          message={missing ? 'It may have been deleted along with its project.' : getErrorMessage(patternQ.error)}
          onRetry={missing ? undefined : patternQ.reload}
        />
        <div className="mt-6 flex justify-center">
          <ButtonLink to="/projects" variant="outline">
            Back to your projects
          </ButtonLink>
        </div>
      </Container>
    );
  }

  const { rounds, unit, materials } = pattern;
  const versions = project?.patterns ?? [];
  const meta = [
    pattern.summary?.replace(/[.\s]+$/, ''),
    pattern.difficulty,
    materials.hook && `${materials.hook} hook`,
    plural(rounds.length, unit.toLowerCase()),
  ].filter(Boolean);
  const checked = Boolean(validation) || pattern.isValid;

  return (
    <Container className="py-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2">
        <Link
          to={project ? `/projects/${project.id}` : '/projects'}
          className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-surface px-3.5 py-1.5 text-sm font-bold hover:bg-lilac-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to project
        </Link>
        <span className="rounded-full bg-honey-100 px-3.5 py-1.5 text-sm font-bold text-honey-700" aria-current="page">
          Pattern v{pattern.version}
        </span>
        {versions.length > 1 && (
          <label className="flex items-center gap-2 text-sm font-bold">
            Switch version
            <select
              value={pattern.id}
              onChange={(e) => navigate(`/patterns/${e.target.value}`)}
              className="h-9 rounded-lg border border-ink/20 bg-surface px-2 text-sm font-semibold"
            >
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.version}
                </option>
              ))}
            </select>
          </label>
        )}
      </nav>

      <header className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-extrabold sm:text-4xl">{heading}</h1>
          <p className="mt-2 max-w-2xl leading-relaxed text-ink/80">{meta.join(' • ')}</p>
        </div>
        <Button className="shrink-0" onClick={runValidate} loading={validating}>
          {!validating && <ListChecks className="h-4 w-4" aria-hidden="true" />}
          {checked ? 'Check again' : 'Check stitch counts'}
        </Button>
      </header>

      <p className="mt-5 flex items-start gap-2 rounded-xl border border-honey-200 bg-honey-100 px-4 py-2.5 text-sm text-honey-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>AI-generated patterns can contain mistakes. Test a small swatch before you trust it.</span>
      </p>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr_auto]">
        <div className="lg:col-start-1 lg:row-span-3 lg:row-start-1">
          <RoundsCard pattern={pattern} validation={validation} progress={progress} />
        </div>

        <div ref={checkerRef} className="scroll-mt-24 lg:col-start-2 lg:row-start-1">
          <ValidationPanel
            pattern={pattern}
            validation={validation}
            validating={validating}
            error={validateError}
            onValidate={runValidate}
          />
        </div>

        <div className="lg:col-start-2 lg:row-start-2">
          <EstimatePanel query={estimateQ} pattern={pattern} yarn={yarn} />
        </div>

        <div className="lg:col-start-1 lg:row-start-4">
          <MaterialsCard pattern={pattern} />
        </div>
      </div>
    </Container>
  );
}
