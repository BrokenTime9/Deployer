import { SpinnerIcon } from './icons';

export function Spinner({ size = 16 }) {
  return <SpinnerIcon size={size} className="spin" />;
}

export default function Loading({ label = 'Loading…' }) {
  return (
    <div className="loading" role="status">
      <Spinner size={18} />
      <span>{label}</span>
    </div>
  );
}

export function DeploymentListSkeleton({ rows = 3 }) {
  return (
    <div className="deployment-list" aria-busy="true" aria-label="Loading deployments">
      {Array.from({ length: rows }, (_, index) => (
        <div className="deployment deployment-skeleton" key={index}>
          <div className="skeleton-line wide" />
          <div className="skeleton-line short" />
          <div className="skeleton-line" />
        </div>
      ))}
    </div>
  );
}
