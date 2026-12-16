import { useMemo, useState } from 'react';
import Alert from '../components/Alert';
import DeploymentCard from '../components/DeploymentCard';
import { PlusIcon, RefreshIcon } from '../components/icons';
import { DeploymentListSkeleton } from '../components/Loading';
import { useDeploymentList } from '../hooks/useDeployments';
import { useOperationsState } from '../hooks/useOperations';
import { hrefs } from '../utils/routes';

const FILTERS = [
  { key: 'all', label: 'Total', predicate: () => true },
  { key: 'running', label: 'Running', tone: 'running', predicate: (item) => item.status === 'running' },
  { key: 'stopped', label: 'Stopped', tone: 'stopped', predicate: (item) => item.status === 'stopped' },
  { key: 'failed', label: 'Failed', tone: 'failed', predicate: (item) => item.status === 'failed' },
];

export default function Dashboard() {
  const { data, error, loading, refresh } = useDeploymentList();
  const { ops } = useOperationsState();
  const [filterKey, setFilterKey] = useState('all');

  const deployments = useMemo(
    () => [...(data ?? [])].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
    [data],
  );
  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((filter) => [filter.key, deployments.filter(filter.predicate).length])),
    [deployments],
  );

  const activeFilter = FILTERS.find((filter) => filter.key === filterKey);
  const visible = deployments.filter(activeFilter.predicate);

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Deployments</h1>
          <p className="muted">Public GitHub repositories deployed from this machine.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="icon-button bordered" onClick={refresh} aria-label="Refresh deployments" title="Refresh">
            <RefreshIcon size={16} />
          </button>
          <a className="button primary" href={hrefs.new}>
            <PlusIcon size={16} />
            New deployment
          </a>
        </div>
      </header>

      <div className="stats" role="group" aria-label="Filter deployments by status">
        {FILTERS.map((filter) => (
          <button
            key={filter.key}
            type="button"
            className="stat"
            style={filter.tone ? { '--tone': `var(--${filter.tone})` } : undefined}
            aria-pressed={filterKey === filter.key}
            onClick={() => setFilterKey(filter.key)}
          >
            <span className="stat-value">{loading && !data ? '–' : counts[filter.key]}</span>
            <span className="stat-label">
              {filter.tone && <span className="stat-dot" />}
              {filter.label}
            </span>
          </button>
        ))}
      </div>

      {error && data && (
        <Alert tone="warning" title="Couldn't refresh deployments">
          {error.message} Showing the last known data; retrying automatically.
        </Alert>
      )}

      {loading && !data ? (
        <DeploymentListSkeleton />
      ) : error && !data ? (
        <Alert
          tone="error"
          title="Couldn't load deployments"
          action={
            <button type="button" className="button small" onClick={refresh}>
              Try again
            </button>
          }
        >
          {error.message}
        </Alert>
      ) : deployments.length === 0 ? (
        <div className="empty">
          <h2>No deployments yet</h2>
          <p>Paste the URL of a public GitHub repository and Deployer builds it and gives you a public link.</p>
          <a className="button primary" href={hrefs.new}>
            <PlusIcon size={16} />
            New deployment
          </a>
        </div>
      ) : visible.length === 0 ? (
        <div className="empty">
          <h2>No {activeFilter.label.toLowerCase()} deployments</h2>
          <p>Nothing matches this filter right now.</p>
          <button type="button" className="button" onClick={() => setFilterKey('all')}>
            Show all deployments
          </button>
        </div>
      ) : (
        <div className="deployment-list">
          {visible.map((deployment) => (
            <DeploymentCard key={deployment.id} deployment={deployment} operation={ops[deployment.id]} />
          ))}
        </div>
      )}
    </>
  );
}
