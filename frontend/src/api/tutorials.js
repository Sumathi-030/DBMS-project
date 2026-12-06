import http from './client';
import { asList } from '../lib/normalize';

// GET /tutorials   (each item is expected to carry is_saved for the signed-in user)
export async function list() {
  const { data } = await http.get('/tutorials');
  return asList(data);
}

// GET /tutorials/{id}
export async function get(id) {
  const { data } = await http.get(`/tutorials/${id}`);
  return data;
}

// POST /tutorials/{id}/save
export async function save(id) {
  await http.post(`/tutorials/${id}/save`);
}

// DELETE /tutorials/{id}/save
export async function unsave(id) {
  await http.delete(`/tutorials/${id}/save`);
}
