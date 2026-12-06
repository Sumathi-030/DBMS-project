import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FolderOpen, Plus, Sparkles } from 'lucide-react';
import * as patternsApi from '../api/patterns';
import * as projectsApi from '../api/projects';
import * as yarnsApi from '../api/yarns';
import { StatusBadge, STATUS_OPTIONS } from '../components/Badges';
import Button, { buttonClasses } from '../components/Button';
import Container from '../components/Container';
import { SelectField, TextAreaField, TextField } from '../components/Field';
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '../components/feedback';
import ProjectFormModal from '../components/ProjectFormModal';
import { useToast } from '../context/ToastContext';
import useAsync from '../hooks/useAsync';
import usePageTitle from '../hooks/usePageTitle';
import { cx } from '../lib/cx';
import { getErrorMessage } from '../lib/errors';
import { PATTERN_EXAMPLES, titleFromDescription } from '../lib/examples';
import { formatDate, formatMoney, formatWeight, plural } from '../lib/format';
import { normalizeStatus } from '../lib/normalize';

function ProjectCard({ project, yarn, yarnsLoading }) {
  return (
    <li className="relative flex flex-col rounded-2xl bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 break-words text-lg font-bold leading-snug">{project.title}</h3>
        <StatusBadge status={project.status} />
      </div>

      <p className="mt-1 text-sm text-ink/80">
        {yarn ? (
          `${yarn.name}, ${formatWeight(yarn.weight)}`
        ) : yarnsLoading ? (
          <span className="inline-block h-4 w-32 animate-pulse rounded bg-ink/10 align-middle" aria-label="Loading yarn" />
        ) : (
          'No yarn chosen'
        )}
      </p>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
        <div className="flex flex-wrap gap-2">
          {project.pattern_count != null && (
            <span className="rounded-full bg-tide-50 px-2.5 py-0.5 text-xs font-bold text-tide-700">
              {project.pattern_count ? plural(project.pattern_count, 'pattern') : 'No patterns yet'}
            </span>
          )}
          {project.created_at && (
            <span className="rounded-full bg-lilac-50 px-2.5 py-0.5 text-xs font-bold text-ink/80">
              {formatDate(project.created_at)}
            </span>
          )}
        </div>
        {/* The whole card is clickable through this one link. */}
        <Link
          to={`/projects/${project.id}`}
          aria-label={`Open ${project.title}`}
          className={cx(buttonClasses({ variant: 'secondary', size: 'sm' }), 'after:absolute after:inset-0 after:rounded-2xl')}
        >
          Open project
        </Link>
      </div>
    </li>
  );
}

export default function Projects() {
  usePageTitle('Projects');
  const navigate = useNavigate();
  const toast = useToast();
  const projectsQ = useAsync(() => projectsApi.list(), []);
  const yarnsQ = useAsync(() => yarnsApi.list(), []);
  const [filter, setFilter] = useState('all');
  const [creating, setCreating] = useState(false);

  // Quick start: one form that creates the project and drafts its first pattern.
  const [form, setForm] = useState({ description: '', title: '', yarnId: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [drafting, setDrafting] = useState(false);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const projects = projectsQ.data ?? [];
  const yarns = yarnsQ.data ?? [];
  const yarnById = useMemo(() => Object.fromEntries(yarns.map((y) => [y.id, y])), [yarns]);

  const counts = useMemo(() => {
    const c = { all: projects.length };
    for (const p of projects) {
      const k = normalizeStatus(p.status);
      c[k] = (c[k] || 0) + 1;
    }
    return c;
  }, [projects]);

  const visible = filter === 'all' ? projects : projects.filter((p) => normalizeStatus(p.status) === filter);
  const tabs = [{ value: 'all', label: 'All' }, ...STATUS_OPTIONS];

  const draft = async (e) => {
    e.preventDefault();
    const found = {};
    if (form.description.trim().length < 10) found.description = 'Describe what you want to make in at least 10 characters.';
    if (form.title.trim().length > 120) found.title = 'Keep the title under 120 characters.';
    if (!form.yarnId) found.yarn = 'Choose the yarn you plan to use.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setDrafting(true);
    setFormError('');

    let project;
    try {
      project = await projectsApi.create({
        title: form.title.trim() || titleFromDescription(form.description),
        yarn_type_id: Number(form.yarnId),
      });
    } catch (err) {
      setFormError(getErrorMessage(err));
      setDrafting(false);
      return;
    }

    try {
      const pattern = await patternsApi.generate(project.id, form.description.trim());
      toast.success('Pattern drafted. Check its stitch counts next.');
      navigate(`/patterns/${pattern.id}`);
    } catch (err) {
      // The project exists, so send the user there to try again.
      toast.error(`Project created, but the pattern couldn't be drafted. ${getErrorMessage(err)}`);
      navigate(`/projects/${project.id}`);
    }
  };

  const onCreated = (project) => {
    setCreating(false);
    toast.success('Project created. Describe your pattern to get started.');
    navigate(`/projects/${project.id}`);
  };

  return (
    <Container className="py-6 sm:py-8">
      <section aria-labelledby="draft-heading" className="rounded-3xl bg-lilac-50 p-6 sm:p-8">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-10">
          <div>
            <h1 id="draft-heading" className="text-3xl font-extrabold leading-tight sm:text-4xl">
              Turn a pattern idea into verified stitch rounds
            </h1>
            <p className="mt-4 max-w-md leading-relaxed text-ink/80">
              Describe what you want to make. StitchCraft AI drafts the rounds, checks every stitch count and estimates
              your yarn cost.
            </p>
          </div>

          <form onSubmit={draft} noValidate className="space-y-4 rounded-2xl bg-surface p-5">
            {formError && <InlineAlert>{formError}</InlineAlert>}
            <TextAreaField
              label="Pattern description"
              rows={3}
              value={form.description}
              onChange={set('description')}
              error={errors.description}
              disabled={drafting}
              maxLength={600}
              placeholder="A round coaster with 6 rounds and a scalloped edge"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Project title"
                value={form.title}
                onChange={set('title')}
                error={errors.title}
                disabled={drafting}
                maxLength={140}
                placeholder="Optional"
              />
              <SelectField
                label="Yarn choice"
                value={form.yarnId}
                onChange={set('yarnId')}
                error={errors.yarn}
                disabled={drafting || yarnsQ.loading}
              >
                <option value="">{yarnsQ.loading ? 'Loading yarns' : 'Choose a yarn'}</option>
                {yarns.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name} ({formatMoney(y.price)}/skein)
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-ink/80">Try:</span>
              {PATTERN_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  disabled={drafting}
                  onClick={() => setForm((f) => ({ ...f, description: ex.text }))}
                  className="rounded-full bg-tide-50 px-3 py-1 text-xs font-bold text-tide-700 hover:bg-tide-100 disabled:opacity-55"
                >
                  {ex.label}
                </button>
              ))}
            </div>

            <Button type="submit" size="lg" className="w-full" loading={drafting} disabled={Boolean(yarnsQ.error)}>
              {!drafting && <Sparkles className="h-4 w-4" aria-hidden="true" />}
              {drafting ? 'Drafting your pattern' : 'Generate pattern draft'}
            </Button>
            {drafting && (
              <p className="text-center text-sm text-ink/80" role="status">
                This can take a little while. You'll go to the pattern when it's ready.
              </p>
            )}
            {yarnsQ.error && (
              <p className="text-sm font-bold text-clay-700" role="alert">
                {getErrorMessage(yarnsQ.error, "We couldn't load the yarn list.")}
              </p>
            )}
          </form>
        </div>
      </section>

      <section aria-labelledby="projects-heading" className="mt-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="projects-heading" className="text-2xl font-extrabold sm:text-3xl">
              Your crochet projects
            </h2>
            <p className="mt-1 text-ink/80">Open a saved pattern to check its stitch counts and see its yarn estimate.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:max-w-[34rem] lg:justify-end">
            {projects.length > 0 && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
                {tabs.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    aria-pressed={filter === t.value}
                    onClick={() => setFilter(t.value)}
                    className={cx(
                      'rounded-full border px-4 py-1.5 text-sm font-bold transition-colors',
                      filter === t.value
                        ? 'border-ink bg-ink text-white'
                        : 'border-ink/15 bg-surface text-ink hover:bg-lilac-50',
                    )}
                  >
                    {t.label} ({counts[t.value] || 0})
                  </button>
                ))}
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreating(true)}
              disabled={yarnsQ.loading || Boolean(yarnsQ.error)}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New project
            </Button>
          </div>
        </div>

        <div className="mt-5">
          {projectsQ.loading && !projectsQ.data ? (
            <div className="grid gap-4 sm:grid-cols-2" aria-busy="true" aria-label="Loading projects">
              {[0, 1].map((i) => (
                <Skeleton key={i} className="h-36" />
              ))}
            </div>
          ) : projectsQ.error ? (
            <ErrorState
              title="We couldn't load your projects"
              message={getErrorMessage(projectsQ.error)}
              onRetry={projectsQ.reload}
            />
          ) : projects.length === 0 ? (
            <EmptyState icon={FolderOpen} title="No projects yet">
              Use the form above to draft your first pattern. It creates the project for you.
            </EmptyState>
          ) : visible.length === 0 ? (
            <EmptyState icon={FolderOpen} title="Nothing with that status">
              Pick another status above to see your other projects.
            </EmptyState>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {visible.map((p) => (
                <ProjectCard key={p.id} project={p} yarn={yarnById[p.yarn_type_id]} yarnsLoading={yarnsQ.loading} />
              ))}
            </ul>
          )}
        </div>
      </section>

      <ProjectFormModal open={creating} onClose={() => setCreating(false)} yarns={yarns} onSaved={onCreated} />
    </Container>
  );
}
