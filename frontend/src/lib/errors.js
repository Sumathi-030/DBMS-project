// Turns an Axios/FastAPI error into one readable sentence for the UI.
export function getErrorMessage(err, fallback = 'Something went wrong. Try again.') {
  if (!err) return fallback;
  const res = err.response;

  if (!res) {
    if (err.code === 'ERR_NETWORK' || err.message === 'Network Error') {
      return "Can't reach the server. Check your connection and that the backend is running.";
    }
    if (err.code === 'ECONNABORTED') return 'The server took too long to answer. Try again.';
    return err.message || fallback;
  }

  const detail = res.data?.detail ?? res.data?.message;
  if (typeof detail === 'string') return detail;

  // FastAPI validation errors: [{ loc: ['body', 'email'], msg: '...' }]
  if (Array.isArray(detail)) {
    return detail
      .map((d) => {
        const field = Array.isArray(d.loc) ? d.loc.filter((p) => p !== 'body').join('.') : '';
        return field ? `${field}: ${d.msg}` : d.msg;
      })
      .join('. ');
  }

  if (res.status === 401) return 'Your session has expired. Sign in again.';
  if (res.status === 403) return "You don't have access to that.";
  if (res.status === 404) return "We couldn't find that.";
  if (res.status >= 500) return 'The server had a problem. Try again in a moment.';
  return fallback;
}

export const isNotFound = (err) => err?.response?.status === 404;
