import { useId, useState } from 'react';
import Alert from '../components/Alert';
import DeploymentProgress from '../components/DeploymentProgress';
import { ExternalIcon, PlayIcon } from '../components/icons';
import { Spinner } from '../components/Loading';
import { useDeployment } from '../hooks/useDeployments';
import { useOperation } from '../hooks/useOperations';
import useStageTracker from '../hooks/useStageTracker';
import { cloneAndDeploy } from '../services/operations';
import { getRepoName, normalizeRepoUrl, validateRepoUrl } from '../utils/format';
import { hrefs } from '../utils/routes';

export default function NewDeployment() {
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;

  const [repoUrl, setRepoUrl] = useState('');
  const [touched, setTouched] = useState(false);
  const [phase, setPhase] = useState('form'); // form | cloning | tracking
  const [cloneError, setCloneError] = useState(null);
  const [deploymentId, setDeploymentId] = useState(null);
  const [startedAt, setStartedAt] = useState(null);

  const { data: deployment } = useDeployment(deploymentId);
  const operation = useOperation(deploymentId);
  const { stages, failed, succeeded } = useStageTracker(deployment, operation, { cloning: phase === 'cloning' });

  const validationError = touched ? validateRepoUrl(repoUrl) : null;
  const submitting = phase === 'cloning';

  async function handleSubmit(event) {
    event.preventDefault();
    setTouched(true);
    if (validateRepoUrl(repoUrl)) return;

    setCloneError(null);
    setStartedAt(Date.now());
    setPhase('cloning');
    try {
      await cloneAndDeploy(normalizeRepoUrl(repoUrl), (project) => {
        setDeploymentId(project.id);
        setPhase('tracking');
      });
    } catch (error) {
      setCloneError(error.message);
      setPhase('form');
    }
  }

  function reset() {
    setRepoUrl('');
    setTouched(false);
    setCloneError(null);
    setDeploymentId(null);
    setStartedAt(null);
    setPhase('form');
  }

  if (phase !== 'form') {
    const name = getRepoName(deployment?.repo_url || repoUrl);
    const publicUrl = deployment?.deployment_url;

    return (
      <>
        <header className="page-header">
          <div>
            <h1>Deploying {name}</h1>
            <p className="muted">{deployment?.repo_url || normalizeRepoUrl(repoUrl)}</p>
          </div>
        </header>

        <DeploymentProgress
          stages={stages}
          failed={failed}
          succeeded={succeeded}
          since={startedAt}
          errorMessage={operation?.phase === 'error' ? operation.error : null}
        />

        {operation?.phase === 'tracking' && (
          <Alert tone="info" title="Following progress from the server">
            This page lost its live connection to the deploy request. The backend may still be working, and the status
            above updates automatically.
          </Alert>
        )}

        <div className="form-actions">
          {succeeded && publicUrl && (
            <a className="button primary" href={publicUrl} target="_blank" rel="noopener noreferrer">
              <ExternalIcon size={15} />
              Open deployment
            </a>
          )}
          {deploymentId && (
            <a className="button" href={hrefs.details(deploymentId)}>
              View details
            </a>
          )}
          {(succeeded || failed) && (
            <button type="button" className="button" onClick={reset}>
              Deploy another repository
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1>New deployment</h1>
          <p className="muted">Deployer clones the repository, builds a Docker image and publishes it through a Cloudflare tunnel.</p>
        </div>
      </header>

      <form className="panel form" onSubmit={handleSubmit} noValidate>
        <label className="field-label" htmlFor={fieldId}>
          GitHub repository URL
        </label>
        <input
          id={fieldId}
          className="input"
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://github.com/owner/repository"
          value={repoUrl}
          onChange={(event) => setRepoUrl(event.target.value)}
          onBlur={() => repoUrl && setTouched(true)}
          aria-invalid={validationError ? 'true' : undefined}
          aria-describedby={validationError ? errorId : hintId}
          disabled={submitting}
        />
        {validationError ? (
          <p className="field-error" id={errorId}>
            {validationError}
          </p>
        ) : (
          <p className="field-hint" id={hintId}>
            The repository must be public. A first deployment can take around 15 minutes while the public address becomes reachable.
          </p>
        )}

        {cloneError && (
          <Alert tone="error" title="Couldn't clone the repository">
            {cloneError}
          </Alert>
        )}

        <div className="form-actions">
          <button type="submit" className="button primary" disabled={submitting}>
            {submitting ? <Spinner size={15} /> : <PlayIcon size={15} />}
            {submitting ? 'Cloning repository…' : 'Deploy'}
          </button>
        </div>
      </form>
    </>
  );
}
