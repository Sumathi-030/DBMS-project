import http from './client';
import { asList } from '../lib/normalize';

// The backend calls it `difficulty`, the screens say `level`.
const withLevel = (t) => ({
  ...t,
  level: t.level ?? t.difficulty,
  content: t.content ?? t.description ?? '',
});

// GET /tutorials   (each item is expected to carry is_saved for the signed-in user)
export async function list() {
  const { data } = await http.get('/tutorials');
  return asList(data).map(withLevel);
}

// GET /tutorials/{id}
export async function get(id) {
  const { data } = await http.get(`/tutorials/${id}`);
  return withLevel(data);
}

// POST /tutorials/{id}/save
export async function save(id) {
  await http.post(`/tutorials/${id}/save`);
}

// DELETE /tutorials/{id}/save
export async function unsave(id) {
  await http.delete(`/tutorials/${id}/save`);
}
