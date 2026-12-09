import http from './client';
import { asList, normalizeProject } from '../lib/normalize';
import { USE_MOCK } from '../lib/config';

function projectPayload(payload) {
  const { project_name, title, description, difficulty, status } = payload;
  const fields = { description, difficulty, status };
  for (const key of Object.keys(fields)) {
    if (fields[key] === undefined) delete fields[key];
  }
  const name = project_name ?? title;
  if (name !== undefined) fields[USE_MOCK ? 'title' : 'project_name'] = name;
  return fields;
}

// GET /projects
export async function list() {
  const { data } = await http.get('/projects');
  return asList(data).map(normalizeProject);
}

// GET /projects/{id}  (pattern versions are shown newest first, whatever order the server uses)
export async function get(id) {
  const { data } = await http.get(`/projects/${id}`);
  const project = normalizeProject(data);
  if (Array.isArray(project?.patterns)) {
    return { ...project, patterns: [...project.patterns].sort((a, b) => b.version - a.version) };
  }
  return project;
}

// POST /projects   ProjectCreate: { project_name, description?, difficulty?, status? }
export async function create(payload) {
  const { data } = await http.post('/projects', projectPayload(payload));
  return normalizeProject(data);
}

// PUT /projects/{id}
export async function update(id, payload) {
  const { data } = await http.put(`/projects/${id}`, projectPayload(payload));
  return normalizeProject(data);
}

// DELETE /projects/{id}   (cascades to patterns and rounds)
export async function remove(id) {
  await http.delete(`/projects/${id}`);
}
