import { useEffect, useState } from 'react';
import * as projectsApi from '../api/projects';
import { getErrorMessage } from '../lib/errors';
import { formatWeight } from '../lib/format';
import { normalizeStatus } from '../lib/normalize';
import { STATUS_OPTIONS } from './Badges';
import Button from './Button';
import { SelectField, TextField } from './Field';
import { InlineAlert } from './feedback';
import Modal from './Modal';

// Creates a project (POST /projects) or edits one (PUT /projects/{id}).
export default function ProjectFormModal({ open, onClose, project, yarns = [], onSaved }) {
  const editing = Boolean(project);
  const [title, setTitle] = useState('');
  const [yarnId, setYarnId] = useState('');
  const [status, setStatus] = useState('draft');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(project?.title ?? '');
    setYarnId(project?.yarn_type_id ? String(project.yarn_type_id) : '');
    setStatus(normalizeStatus(project?.status));
    setErrors({});
    setFormError('');
    setBusy(false);
  }, [open, project]);

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!title.trim()) found.title = 'Enter a title for the project.';
    else if (title.trim().length > 120) found.title = 'Keep the title under 120 characters.';
    if (!yarnId) found.yarn = 'Choose the yarn you plan to use.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    setFormError('');
    try {
      const payload = { title: title.trim(), yarn_type_id: Number(yarnId) };
      const saved = editing
        ? await projectsApi.update(project.id, { ...payload, status })
        : await projectsApi.create(payload);
      onSaved(saved);
    } catch (err) {
      setFormError(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit project' : 'New project'} labelId="project-form-title">
      <form onSubmit={submit} noValidate className="space-y-4">
        {formError && <InlineAlert>{formError}</InlineAlert>}
        <TextField
          label="Project title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={errors.title}
          maxLength={140}
          placeholder="Cotton turtle for Maya"
        />
        <SelectField
          label="Yarn"
          hint="Used for the yarn and cost estimate."
          value={yarnId}
          onChange={(e) => setYarnId(e.target.value)}
          error={errors.yarn}
        >
          <option value="">Choose a yarn</option>
          {yarns.map((y) => (
            <option key={y.id} value={y.id}>
              {y.name} ({formatWeight(y.weight)})
            </option>
          ))}
        </SelectField>
        {editing && (
          <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </SelectField>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {editing ? 'Save changes' : 'Create project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
