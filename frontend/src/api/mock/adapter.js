// An Axios adapter that answers requests from the in-browser backend instead of
// the network. Because it plugs in at the adapter level, the real interceptors,
// token handling and API modules run exactly as they would against FastAPI.
import { AxiosError } from 'axios';
import { dispatch } from './routes';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseBody(data) {
  if (data == null || data === '') return {};
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return Object.fromEntries(new URLSearchParams(data));
    }
  }
  if (data instanceof URLSearchParams) return Object.fromEntries(data);
  return data;
}

export async function mockAdapter(config) {
  const method = String(config.method || 'get').toUpperCase();
  const url = String(config.url || '').split('?')[0];

  // Generation is the slow call in the real app, so it is slow here too.
  await sleep(url.endsWith('/generate') ? 1600 : 200 + Math.random() * 250);

  const { status, data } = dispatch({ method, url, body: parseBody(config.data), headers: config.headers });
  const response = { data, status, statusText: String(status), headers: {}, config, request: {} };

  if (status >= 200 && status < 300) return response;

  throw new AxiosError(
    data?.detail || `Request failed with status code ${status}`,
    status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
    config,
    {},
    response,
  );
}
