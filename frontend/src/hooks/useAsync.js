import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Runs an async function on mount and whenever `deps` change.
 * Returns { data, error, loading, reload, setData }.
 * Out-of-date responses are ignored, so quick navigation never shows stale data.
 */
export default function useAsync(fn, deps = [], { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: enabled });
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const ticket = useRef(0);

  const run = useCallback(() => {
    const mine = ++ticket.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    return Promise.resolve()
      .then(() => fnRef.current())
      .then(
        (data) => {
          if (mine === ticket.current) setState({ data, error: null, loading: false });
          return data;
        },
        (error) => {
          if (mine === ticket.current) setState((s) => ({ ...s, error, loading: false }));
          return undefined;
        },
      );
  }, []);

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, error: null, loading: false });
      return undefined;
    }
    setState({ data: null, error: null, loading: true });
    run();
    return () => {
      ticket.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled]);

  const setData = useCallback(
    (updater) =>
      setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })),
    [],
  );

  return { ...state, reload: run, setData };
}
