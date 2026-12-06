import { useCallback, useEffect, useState } from 'react';

// Which rounds the crocheter has finished, remembered per pattern in this browser.
const read = (key) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export default function useProgress(patternId) {
  const key = `stitchcraft.progress.${patternId}`;
  const [done, setDone] = useState(() => read(key));

  useEffect(() => {
    setDone(read(key));
  }, [key]);

  const write = useCallback(
    (next) => {
      setDone(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* storage unavailable: progress lasts for this visit only */
      }
    },
    [key],
  );

  return {
    done,
    toggle: (no) => write(done.includes(no) ? done.filter((n) => n !== no) : [...done, no]),
    markDone: (no) => (done.includes(no) ? undefined : write([...done, no])),
    undoLast: () => write(done.slice(0, -1)),
    reset: () => write([]),
  };
}
