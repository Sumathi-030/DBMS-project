import http from './client';
import { asList } from '../lib/normalize';

// GET /projects
export async function list() {
  const { data } = await http.get('/projects');
  return asList(data);
}

// GET /projects/{id}  (pattern versions are shown newest first, whatever order the server uses)
export async function get(id) {
  const { data } = await http.get(`/projects/${id}`);
  if (Array.isArray(data?.patterns)) {
    return { ...data, patterns: [...data.patterns].sort((a, b) => b.version - a.version) };
  }
  return data;
}

// POST /projects   { title, yarn_type_id, status? }
export async function create(payload) {
  const { data } = await http.post('/projects', payload);
  return data;
}

// PUT /projects/{id}
export async function update(id, payload) {
  const { data } = await http.put(`/projects/${id}`, payload);
  return data;
}

// DELETE /projects/{id}   (cascades to patterns and rounds)
export async function remove(id) {
  await http.delete(`/projects/${id}`);
}
