/**
 * Tracks long-running actions (deploy, restart, stop, delete) outside React so that:
 *  - navigating between pages does not interrupt or forget an operation,
 *  - a browser refresh can resume *tracking* it (the backend keeps working; we follow its status),
 *  - a dropped connection is never reported as a failed deployment.
 *
 * Operation phases:
 *   running  - a request is in flight from this page
 *   tracking - no live request; progress is followed through backend status polling
 *   error    - the backend answered with an error
 */
import { api, isNetworkError } from './api';

const STORAGE_KEY = 'deployer.operations.v1';
const MAX_TRACKING_AGE_MS = 30 * 60 * 1000;
const MIN_RECONCILE_AGE_MS = 10 * 1000;

const REQUESTS = {
  deploy: api.deploy,
  restart: api.restart,
  stop: api.stop,
  delete: api.remove,
};
const LONG_RUNNING = new Set(['deploy', 'restart']);
const FINISHED_STATUSES = {
  deploy: ['running', 'failed'],
  restart: ['running', 'failed'],
  stop: ['stopped', 'failed'],
};

function loadPersisted() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    const now = Date.now();
    const ops = {};
    for (const [id, op] of Object.entries(stored)) {
      if (op && REQUESTS[op.type] && now - op.startedAt < MAX_TRACKING_AGE_MS) {
        ops[id] = { ...op, phase: 'tracking', error: null };
      }
    }
    return ops;
  } catch {
    return {};
  }
}

let snapshot = { ops: loadPersisted(), settled: 0 };
const listeners = new Set();

function persist() {
  try {
    const toStore = {};
    for (const [id, op] of Object.entries(snapshot.ops)) {
      if (op.phase !== 'error') toStore[id] = { type: op.type, startedAt: op.startedAt, fromStatus: op.fromStatus };
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
  } catch {
    /* storage unavailable - tracking just won't survive a reload */
  }
}

function commit(ops, { settled = false } = {}) {
  snapshot = { ops, settled: snapshot.settled + (settled ? 1 : 0) };
  persist();
  listeners.forEach((listener) => listener());
}

function setOperation(id, operation, options) {
  commit({ ...snapshot.ops, [id]: operation }, options);
}

function clearOperation(id, options) {
  const next = { ...snapshot.ops };
  delete next[id];
  commit(next, options);
}

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getSnapshot = () => snapshot;

/**
 * Runs an operation. Resolves with { ok, result?, error?, detached? } and never throws.
 * Only one active operation per deployment is allowed.
 */
export async function runOperation(id, type, { fromStatus = null } = {}) {
  const existing = snapshot.ops[id];
  if (existing && existing.phase !== 'error') return { ok: false, skipped: true };

  const startedAt = Date.now();
  setOperation(id, { type, startedAt, fromStatus, phase: 'running', error: null });

  try {
    const result = await REQUESTS[type](id);
    clearOperation(id, { settled: true });
    return { ok: true, result };
  } catch (error) {
    if (type === 'delete' && error.status === 404) {
      clearOperation(id, { settled: true });
      return { ok: true };
    }
    if (LONG_RUNNING.has(type) && isNetworkError(error)) {
      // The connection dropped, but the backend may still be working. Keep following its status.
      setOperation(id, { type, startedAt, fromStatus, phase: 'tracking', error: null }, { settled: true });
      return { ok: false, detached: true, error };
    }
    setOperation(
      id,
      { type, startedAt, fromStatus, phase: 'error', error: error.message || 'The operation failed.' },
      { settled: true },
    );
    return { ok: false, error };
  }
}

/** Clones a repository, then starts its deployment. Resolves once the clone succeeded; the deploy continues in the background. */
export async function cloneAndDeploy(repoUrl, onCloned) {
  const project = await api.cloneRepository(repoUrl);
  onCloned?.(project);
  runOperation(project.id, 'deploy', { fromStatus: project.deployment_status || 'cloned' });
  return project;
}

export function dismissOperation(id) {
  if (snapshot.ops[id]?.phase === 'error') clearOperation(id);
}

export function forgetOperation(id) {
  if (snapshot.ops[id]) clearOperation(id);
}

/** Ends "tracking" operations once the backend status shows they are over. */
export function reconcileOperation(deployment) {
  const op = snapshot.ops[deployment.id];
  if (!op || op.phase !== 'tracking') return;

  const age = Date.now() - op.startedAt;
  if (age > MAX_TRACKING_AGE_MS) {
    clearOperation(deployment.id, { settled: true });
    return;
  }
  if (age < MIN_RECONCILE_AGE_MS) return;
  if (FINISHED_STATUSES[op.type]?.includes(deployment.status)) {
    clearOperation(deployment.id, { settled: true });
  }
}
