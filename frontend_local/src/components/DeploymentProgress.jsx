import useNow from '../hooks/useNow';
import { formatDuration } from '../utils/format';
import { CheckIcon, XIcon } from './icons';
import { Spinner } from './Loading';

const LONG_WAIT_MS = 20 * 60 * 1000;
const STATE_TEXT = { done: 'Completed', active: 'In progress', failed: 'Failed', pending: 'Not started' };

function StageMarker({ state }) {
  if (state === 'done') return <CheckIcon size={15} strokeWidth={2.6} />;
  if (state === 'failed') return <XIcon size={15} strokeWidth={2.6} />;
  if (state === 'active') return <Spinner size={15} />;
  return null;
}

/**
 * Stage list for a deploy or restart.
 * `since`: timestamp when this browser started the operation (null if unknown).
 * `note`: extra line shown while in progress when `since` is unknown.
 */
export default function DeploymentProgress({ stages, failed, succeeded, since = null, note = null, errorMessage = null }) {
  const inProgress = !failed && !succeeded;
  const now = useNow(1000, inProgress && Boolean(since));
  const elapsed = since ? now - since : null;

  const headline = succeeded ? 'Deployment is live' : failed ? 'Deployment failed' : 'Deployment in progress';

  return (
    <section className="panel progress" aria-label="Deployment progress">
      <div className="progress-head">
        <h2 aria-live="polite">{headline}</h2>
        {inProgress && elapsed !== null && <span className="elapsed">Elapsed {formatDuration(elapsed)}</span>}
      </div>

      {inProgress && (
        <p className="muted progress-intro">
          Deploying can take several minutes. You can leave this page; the backend keeps working and the dashboard
          shows its current status.
        </p>
      )}
      {inProgress && elapsed === null && note && <p className="muted progress-intro">{note}</p>}
      {inProgress && elapsed !== null && elapsed > LONG_WAIT_MS && (
        <p className="progress-warning">
          This is taking longer than usual. The deployment is only marked as failed if the backend reports a failure.
        </p>
      )}

      <ol className="stages">
        {stages.map((stage) => (
          <li key={stage.key} className="stage" data-state={stage.state} aria-current={stage.state === 'active' ? 'step' : undefined}>
            <span className="stage-marker">
              <StageMarker state={stage.state} />
            </span>
            <div className="stage-body">
              <span className="stage-label">
                {stage.label}
                <span className="sr-only"> ({STATE_TEXT[stage.state]})</span>
              </span>
              {stage.state === 'active' && <p className="stage-hint">{stage.hint}</p>}
              {stage.state === 'failed' && (
                <p className="stage-error">{errorMessage || 'The backend reported a failure at this step.'}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
