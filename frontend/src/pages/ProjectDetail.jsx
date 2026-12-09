import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Sparkles, Trash2 } from 'lucide-react';
import * as patternsApi from '../api/patterns';
import * as projectsApi from '../api/projects';
import * as yarnsApi from '../api/yarns';
import { StatusBadge, ValidityBadge } from '../components/Badges';
import Button, { ButtonLink } from '../components/Button';
import Container from '../components/Container';
import { SelectField, TextAreaField } from '../components/Field';
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '../components/feedback';
import Modal from '../components/Modal';
import ProjectFormModal from '../components/ProjectFormModal';
import { useToast } from '../context/ToastContext';
import useAsync from '../hooks/useAsync';
import usePageTitle from '../hooks/usePageTitle';
import { getErrorMessage, isNotFound } from '../lib/errors';
import { PATTERN_EXAMPLES } from '../lib/examples';
import { formatDate, formatWeight, plural } from '../lib/format';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const projectQ = useAsync(() => projectsApi.get(id), [id]);
  const yarnsQ = useAsync(() => yarnsApi.list(), []);
  const project = projectQ.data;
  const yarns = yarnsQ.data ?? [];
  const [yarnId, setYarnId] = useState('');
  useEffect(() => {
    if (project?.yarn_type_id) setYarnId(String(project.yarn_type_id));
    else if (yarns.length) setYarnId((current) => current || String(yarns[0].id));
  }, [project?.yarn_type_id, yarns]);
  const yarn = yarns.find((y) => y.id === yarnId);
  usePageTitle(project?.title || 'Project');

  const [description, setDescription] = useState('');
  const [genError, setGenError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const generate = async (e) => {
    e.preventDefault();
    if (description.trim().length < 10) {
      setGenError('Describe what you want to make in at least 10 characters.');
      return;
    }
    if (!yarnId) {
      setGenError('Choose the yarn you plan to use.');
      return;
    }
    setGenerating(true);
    setGenError('');
    try {
      const pattern = await patternsApi.generate(id, description.trim(), yarnId);
      toast.success('Pattern drafted. Check its stitch counts next.');
      navigate(`/patterns/${pattern.id}`);
    } catch (err) {
      setGenError(getErrorMessage(err));
      setGenerating(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await projectsApi.remove(id);
      toast.success('Project deleted.');
      navigate('/projects', { replace: true });
    } catch (err) {
      setDeleteError(getErrorMessage(err));
      setDeleting(false);
    }
  };

  if (projectQ.loading && !project) {
    return (
      <Container className="py-8" aria-busy="true">
        <Skeleton className="h-9 w-48" />
        <Skeleton className="mt-6 h-10 w-80 max-w-full" />
        <Skeleton className="mt-8 h-64" />
      </Container>
    );
  }

  if (projectQ.error) {
    const missing = isNotFound(projectQ.error);
    return (
      <Container className="py-10">
        <ErrorState
          title={missing ? 'Project not found' : "We couldn't load this project"}
          message={missing ? 'It may have been deleted.' : getErrorMessage(projectQ.error)}
          onRetry={missing ? undefined : projectQ.reload}
        />
        <div className="mt-6 flex justify-center">
          <ButtonLink to="/projects" variant="outline">
            Back to your projects
          </ButtonLink>
        </div>
      </Container>
    );
  }

  const patterns = project.patterns ?? [];

  return (
    <Container className="py-6 sm:py-8">
      <nav aria-label="Breadcrumb">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-surface px-3.5 py-1.5 text-sm font-bold hover:bg-lilac-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All projects
        </Link>
      </nav>

      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-extrabold sm:text-4xl">{project.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <StatusBadge status={project.status} />
            <p className="min-h-5 text-sm text-ink/80">
              {yarn ? `${yarn.name}, ${formatWeight(yarn.weight)} selected for the next pattern` : yarnsQ.loading ? '' : 'Choose yarn for each pattern'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete
          </Button>
        </div>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="generate-heading" className="rounded-2xl bg-surface p-5 sm:p-6">
          <h2 id="generate-heading" className="text-xl font-bold">
            Generate a pattern
          </h2>
          <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-ink/80">
            Say what you want to make and how big. A new pattern version is saved each time, so earlier ones are kept.
          </p>

          <form onSubmit={generate} noValidate className="mt-5 space-y-4">
            {genError && <InlineAlert>{genError}</InlineAlert>}
            <SelectField
              label="Yarn for this pattern"
              value={yarnId}
              onChange={(e) => setYarnId(e.target.value)}
              disabled={generating || yarnsQ.loading}
            >
              <option value="">Choose a yarn</option>
              {yarns.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({formatWeight(item.weight)})
                </option>
              ))}
            </SelectField>
            <TextAreaField
              label="What do you want to crochet?"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={generating}
              maxLength={600}
              placeholder="A small amigurumi ball for a baby rattle"
            />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-ink/80">Try:</span>
              {PATTERN_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  disabled={generating}
                  onClick={() => setDescription(ex.text)}
                  className="rounded-full bg-tide-50 px-3 py-1 text-xs font-bold text-tide-700 hover:bg-tide-100 disabled:opacity-55"
                >
                  {ex.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Button type="submit" size="lg" loading={generating}>
                {!generating && <Sparkles className="h-4 w-4" aria-hidden="true" />}
                {generating ? 'Drafting your pattern' : 'Generate pattern'}
              </Button>
              {generating && (
                <p className="text-sm text-ink/80" role="status">
                  This can take a little while. You'll go to the pattern when it's ready.
                </p>
              )}
            </div>
          </form>
        </section>

        <section aria-labelledby="versions-heading" className="rounded-2xl bg-surface p-5 sm:p-6">
          <h2 id="versions-heading" className="text-xl font-bold">
            Pattern versions
          </h2>
          <div className="mt-4">
            {patterns.length === 0 ? (
              <EmptyState title="No patterns yet">Describe what you want to make and your first version will appear here.</EmptyState>
            ) : (
              <ul className="space-y-2.5">
                {patterns.map((p, index) => (
                  <li
                    key={p.id}
                    className="relative rounded-xl border border-lilac-200 bg-lilac-50 p-4 transition-colors hover:border-ink/30"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="min-w-0 font-bold">
                        <Link to={`/patterns/${p.id}`} className="rounded after:absolute after:inset-0 after:rounded-xl">
                          Version {p.version}
                        </Link>
                        {p.title && <span className="font-medium text-ink/80">, {p.title}</span>}
                      </h3>
                      <ValidityBadge state={p.is_valid ? 'valid' : 'unchecked'} />
                    </div>
                    <p className="mt-1.5 text-sm text-ink/80">
                      {p.round_count != null && `${plural(p.round_count, 'round')}. `}
                      {p.total_stitches != null && `${plural(p.total_stitches, 'stitch', 'stitches')}. `}
                      {p.created_at && `Created ${formatDate(p.created_at)}.`}
                      {index === 0 && ' Latest.'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <ProjectFormModal
        open={editing}
        onClose={() => setEditing(false)}
        project={project}
        onSaved={(saved) => {
          setEditing(false);
          projectQ.setData((p) => ({ ...p, ...saved, patterns: saved.patterns ?? p?.patterns }));
          toast.success('Project updated.');
        }}
      />

      <Modal
        open={confirmDelete}
        onClose={() => !deleting && setConfirmDelete(false)}
        title="Delete this project?"
        labelId="delete-title"
      >
        <div className="space-y-4">
          {deleteError && <InlineAlert>{deleteError}</InlineAlert>}
          <p className="leading-relaxed">
            “{project.title}” and all of its pattern versions will be deleted. This can't be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)} disabled={deleting}>
              Keep project
            </Button>
            <Button variant="danger" onClick={remove} loading={deleting}>
              Delete project
            </Button>
          </div>
        </div>
      </Modal>
    </Container>
  );
}
