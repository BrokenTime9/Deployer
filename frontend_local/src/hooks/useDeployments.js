import { useCallback, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { forgetOperation, getSnapshot, reconcileOperation } from '../services/operations';
import { isTransient } from '../utils/status';
import { useOperationsState } from './useOperations';
import usePolling from './usePolling';

const FAST_INTERVAL_MS = 4000;
const SLOW_INTERVAL_MS = 15000;

const hasActiveOperation = (id) => (id ? Boolean(getSnapshot().ops[id]) : Object.keys(getSnapshot().ops).length > 0);

/** Refetches right after any operation finishes, instead of waiting for the next poll. */
function useRefreshWhenOperationsSettle(refresh) {
  const { settled } = useOperationsState();
  const previous = useRef(settled);
  useEffect(() => {
    if (previous.current !== settled) {
      previous.current = settled;
      refresh();
    }
  }, [settled, refresh]);
}

export function useDeploymentList() {
  const poll = usePolling(api.listDeployments, {
    getInterval: (list) =>
      (Array.isArray(list) && list.some((item) => isTransient(item.status))) || hasActiveOperation()
        ? FAST_INTERVAL_MS
        : SLOW_INTERVAL_MS,
  });

  useRefreshWhenOperationsSettle(poll.refresh);
  useEffect(() => {
    poll.data?.forEach(reconcileOperation);
  }, [poll.data]);

  return poll;
}

/** Pass a null id to keep the hook idle. */
export function useDeployment(id) {
  const fetcher = useCallback(() => api.getDeployment(id), [id]);
  const poll = usePolling(fetcher, {
    enabled: Boolean(id),
    getInterval: (deployment) =>
      (deployment && isTransient(deployment.status)) || hasActiveOperation(id) ? FAST_INTERVAL_MS : SLOW_INTERVAL_MS,
  });

  useRefreshWhenOperationsSettle(poll.refresh);
  useEffect(() => {
    if (poll.data) reconcileOperation(poll.data);
  }, [poll.data]);
  useEffect(() => {
    if (id && poll.error?.status === 404) forgetOperation(id);
  }, [id, poll.error]);

  return poll;
}
