import http from './client';

// POST /projects/{id}/patterns/generate   { description }  ->  pattern
// The LLM call can be slow, so this request gets a longer timeout.
export async function generate(projectId, description, yarnTypeId) {
  const { data } = await http.post(
    `/projects/${projectId}/patterns/generate`,
    { description, ...(yarnTypeId ? { yarn_type_id: String(yarnTypeId) } : {}) },
    { timeout: 120000 },
  );
  return data?.pattern ?? data;
}

// GET /patterns/{id}
export async function get(id) {
  const { data } = await http.get(`/patterns/${id}`);
  return data?.pattern ?? data;
}

// POST /patterns/{id}/validate  (stitch-count check)
export async function validate(id) {
  const { data } = await http.post(`/patterns/${id}/validate`);
  return data;
}

// GET /patterns/{id}/estimate  (yarn and cost)
export async function estimate(id) {
  const { data } = await http.get(`/patterns/${id}/estimate`);
  return data;
}
