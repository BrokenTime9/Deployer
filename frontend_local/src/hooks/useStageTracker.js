import { useRef } from 'react';
import { LAST_STAGE, STAGES, stageIndexFor } from '../utils/stages';

const ACTIVE_PHASES = ['running', 'tracking'];
const LONG_OPERATIONS = ['deploy', 'restart'];

/**
 * Turns a deployment (+ the operation this browser started on it) into the list of
 * stages shown by <DeploymentProgress>.
 *
 * Right after an action starts, the backend may still report the status from before it
 * (e.g. "failed" while retrying). Until the status changes we treat it as stale rather
 * than as a result.
 */
export default function useStageTracker(deployment, operation, { cloning = false } = {}) {
  const furthestStage = useRef(0);
  const sawStatusChange = useRef(false);

  const operationActive = Boolean(operation) && ACTIVE_PHASES.includes(operation.phase);
  const status = deployment?.status ?? null;

  if (!operationActive) sawStatusChange.current = false;
  else if (status && status !== operation.fromStatus) sawStatusChange.current = true;

  const statusIsStale = operationActive && !sawStatusChange.current;

  let index = deployment ? stageIndexFor(deployment) : null;
  if (cloning) index = 0;
  else if (operationActive && LONG_OPERATIONS.includes(operation.type) && (statusIsStale || !deployment)) {
    index = operation.type === 'restart' ? 3 : 1;
  }

  const failedByStatus = status === 'failed' && !statusIsStale;
  const failedByRequest = operation?.phase === 'error' && LONG_OPERATIONS.includes(operation.type);
  const failed = !cloning && (failedByStatus || failedByRequest);
  const succeeded = !failed && !cloning && index === LAST_STAGE && status === 'running';

  if (index !== null && !failed && index > furthestStage.current) furthestStage.current = index;
  const failedAt = Math.min(furthestStage.current, LAST_STAGE - 1);

  const stages = STAGES.map((stage, position) => {
    let state = 'pending';
    if (failed) state = position < failedAt ? 'done' : position === failedAt ? 'failed' : 'pending';
    else if (succeeded) state = 'done';
    else if (index !== null) state = position < index ? 'done' : position === index ? 'active' : 'pending';
    return { ...stage, state };
  });

  return { stages, failed, succeeded };
}
