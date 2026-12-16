import { STATUS_LABELS } from '../utils/status';
import { CheckIcon, CircleIcon, SpinnerIcon, SquareIcon, XIcon } from './icons';

/** Each status has its own colour *and* its own shape, so it never relies on colour alone. */
function StatusIcon({ status }) {
  switch (status) {
    case 'cloned':
      return <CircleIcon size={14} />;
    case 'building':
      return <SpinnerIcon size={14} className="spin" />;
    case 'built':
      return <CheckIcon size={14} />;
    case 'starting':
      return <span className="badge-dot pulse" />;
    case 'running':
      return <span className="badge-dot" />;
    case 'stopped':
      return <SquareIcon size={14} />;
    case 'failed':
      return <XIcon size={14} />;
    default:
      return <CircleIcon size={14} />;
  }
}

export default function StatusBadge({ status }) {
  const label = STATUS_LABELS[status] ?? (status ? status[0].toUpperCase() + status.slice(1) : 'Unknown');
  return (
    <span className="badge" data-status={status}>
      <span className="badge-icon">
        <StatusIcon status={status} />
      </span>
      {label}
    </span>
  );
}
