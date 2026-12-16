import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Polls `fetcher` on an interval.
 *  - never runs two requests at once (a refresh requested mid-flight is queued, not duplicated)
 *  - pauses while the tab is hidden and refreshes as soon as it is visible again
 *  - keeps the last good data when a refresh fails
 */
export default function usePolling(fetcher, { interval = 15000, getInterval, enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: enabled });

  const fetcherRef = useRef(fetcher);
  const intervalRef = useRef(interval);
  const getIntervalRef = useRef(getInterval);
  fetcherRef.current = fetcher;
  intervalRef.current = interval;
  getIntervalRef.current = getInterval;

  const alive = useRef(false);
  const inFlight = useRef(false);
  const queued = useRef(false);
  const waitingForVisible = useRef(false);
  const timer = useRef(null);
  const dataRef = useRef(null);
  const runRef = useRef(() => {});

  const run = useCallback(async ({ queue = false } = {}) => {
    if (inFlight.current) {
      if (queue) queued.current = true;
      return;
    }
    inFlight.current = true;
    clearTimeout(timer.current);

    try {
      const data = await fetcherRef.current();
      dataRef.current = data;
      if (alive.current) setState({ data, error: null, loading: false });
    } catch (error) {
      if (alive.current) setState((previous) => ({ ...previous, error, loading: false }));
    } finally {
      inFlight.current = false;
      if (alive.current) {
        if (queued.current) {
          queued.current = false;
          runRef.current();
        } else {
          const delay = getIntervalRef.current ? getIntervalRef.current(dataRef.current) : intervalRef.current;
          timer.current = setTimeout(() => {
            if (document.hidden) waitingForVisible.current = true;
            else runRef.current();
          }, delay);
        }
      }
    }
  }, []);
  runRef.current = run;

  useEffect(() => {
    if (!enabled) return undefined;
    alive.current = true;
    runRef.current();

    const onVisibilityChange = () => {
      if (!document.hidden && waitingForVisible.current) {
        waitingForVisible.current = false;
        runRef.current();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      alive.current = false;
      clearTimeout(timer.current);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [enabled]);

  const refresh = useCallback(() => runRef.current({ queue: true }), []);

  return { ...state, refresh };
}
