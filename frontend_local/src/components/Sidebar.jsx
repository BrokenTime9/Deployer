import usePolling from '../hooks/usePolling';
import { API_BASE_URL, api } from '../services/api';
import { hrefs } from '../utils/routes';
import { CloseIcon, GridIcon, PlusIcon } from './icons';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', href: hrefs.dashboard, Icon: GridIcon },
  { key: 'new', label: 'New deployment', href: hrefs.new, Icon: PlusIcon },
];

export function BrandMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <path d="M16 7l8 14H8z" fill="var(--bg)" />
    </svg>
  );
}

function BackendHealth() {
  const { data, error } = usePolling(api.health, { interval: 30000 });
  const state = error ? 'offline' : data ? 'online' : 'checking';
  const label = { online: 'Backend connected', offline: 'Backend unreachable', checking: 'Checking backend…' }[state];

  return (
    <div className="health" data-state={state} title={API_BASE_URL} role="status">
      <span className="health-dot" />
      {label}
    </div>
  );
}

export default function Sidebar({ activeRoute, open, onClose }) {
  const current = activeRoute === 'details' ? 'dashboard' : activeRoute;

  return (
    <>
      {open && <button type="button" className="sidebar-backdrop" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`sidebar${open ? ' is-open' : ''}`} aria-label="Primary">
        <div className="sidebar-head">
          <a className="brand" href={hrefs.dashboard}>
            <BrandMark />
            <span>Deployer</span>
          </a>
          <button type="button" className="icon-button sidebar-close" onClick={onClose} aria-label="Close navigation">
            <CloseIcon size={18} />
          </button>
        </div>

        <nav className="nav">
          {NAV_ITEMS.map(({ key, label, href, Icon }) => (
            <a key={key} href={href} className="nav-link" aria-current={current === key ? 'page' : undefined}>
              <Icon size={17} />
              {label}
            </a>
          ))}
        </nav>

        <BackendHealth />
      </aside>
    </>
  );
}
