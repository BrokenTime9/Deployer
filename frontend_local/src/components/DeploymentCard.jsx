import { formatDate, getRepoName, stripProtocol, timeAgo } from '../utils/format';
import { hrefs } from '../utils/routes';
import { OPERATION_LABELS } from '../utils/status';
import { ExternalIcon } from './icons';
import { Spinner } from './Loading';
import StatusBadge from './StatusBadge';

export default function DeploymentCard({ deployment, operation }) {
  const { id, repo_url: repoUrl, status, deployment_url: publicUrl, created_at: createdAt, updated_at: updatedAt } = deployment;
  const pendingLabel = operation && operation.phase !== 'error' ? OPERATION_LABELS[operation.type] : null;

  return (
    <article className="deployment">
      <div className="deployment-main">
        <h3 className="deployment-name">
          <a className="stretched" href={hrefs.details(id)}>
            {getRepoName(repoUrl)}
          </a>
        </h3>
        <a className="deployment-repo" href={repoUrl} target="_blank" rel="noopener noreferrer">
          {repoUrl}
        </a>
      </div>

      <div className="deployment-status">
        <StatusBadge status={status} />
        {pendingLabel && (
          <span className="op-note">
            <Spinner size={12} />
            {pendingLabel}
          </span>
        )}
      </div>

      <div className="deployment-url">
        {publicUrl && status === 'running' ? (
          <a className="url-link" href={publicUrl} target="_blank" rel="noopener noreferrer">
            <span>{stripProtocol(publicUrl)}</span>
            <ExternalIcon size={13} />
          </a>
        ) : publicUrl ? (
          <span className="muted" title="This address is only treated as live once the deployment is running.">
            {stripProtocol(publicUrl)} <span className="faint">(not confirmed reachable)</span>
          </span>
        ) : (
          <span className="faint">No public URL yet</span>
        )}
      </div>

      <dl className="deployment-dates">
        <div>
          <dt>Created</dt>
          <dd>
            <time dateTime={createdAt}>{formatDate(createdAt)}</time>
          </dd>
        </div>
        <div>
          <dt>Updated</dt>
          <dd>
            <time dateTime={updatedAt} title={formatDate(updatedAt)}>
              {timeAgo(updatedAt)}
            </time>
          </dd>
        </div>
      </dl>
    </article>
  );
}
