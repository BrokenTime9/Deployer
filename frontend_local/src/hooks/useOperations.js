import { useSyncExternalStore } from 'react';
import { getSnapshot, subscribe } from '../services/operations';

/** { ops, settled } - `settled` increases whenever an operation finishes. */
export function useOperationsState() {
  return useSyncExternalStore(subscribe, getSnapshot);
}

export function useOperation(id) {
  const { ops } = useOperationsState();
  return (id && ops[id]) || null;
}
