import http from './client';
import { asList, normalizeYarn } from '../lib/normalize';

let cached = null;

// GET /yarns  (the catalogue rarely changes, so it is fetched once per visit)
export function list() {
  if (!cached) {
    cached = http
      .get('/yarns')
      .then(({ data }) => asList(data).map(normalizeYarn))
      .catch((err) => {
        cached = null;
        throw err;
      });
  }
  return cached;
}
