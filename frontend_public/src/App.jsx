import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchDeployments, isConfigured } from './api';

const REFRESH_MS = 30000;
const STATUS_LABELS = {
  cloned: 'Cloned', building: 'Building', built: 'Built', starting: 'Starting',
  running: 'Live', stopped: 'Stopped', failed: 'Failed',
};

const host = (url) => String(url || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
const rank = (item) => (item.status === 'running' && item.deployment_url ? 0 : 1);

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
function timeAgo(value) {
  const seconds = (Date.parse(value) - Date.now()) / 1000;
  if (Number.isNaN(seconds)) return '';
  for (const [unit, size] of [['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

function Card({ item }) {
  const live = item.status === 'running' && Boolean(item.deployment_url);
  const content = (
    <>
      <div className="card-top">
        <h2>{item.repo_name}</h2>
        <span className="badge" data-status={item.status}>
          <span className="badge-dot" />
          {STATUS_LABELS[item.status] ?? item.status}
        </span>
      </div>
      <p className="card-url">{live ? host(item.deployment_url) : 'Not available right now'}</p>
      <p className="card-meta">Updated {timeAgo(item.updated_at)}</p>
    </>
  );

  return live ? (
    <a className="card live" href={item.deployment_url} target="_blank" rel="noopener noreferrer">
      {content}
      <span className="sr-only">Opens in a new tab</span>
    </a>
  ) : (
    <div className="card" aria-disabled="true">{content}</div>
  );
}

export default function App() {
  const [state, setState] = useState({ items: null, error: null });
  const [query, setQuery] = useState('');
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (!isConfigured || inFlight.current) return;
    inFlight.current = true;
    try {
      const items = await fetchDeployments();
      setState({ items, error: null });
    } catch (error) {
      setState((previous) => ({ ...previous, error: error.message }));
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => !document.hidden && load(), REFRESH_MS);
    const onVisible = () => !document.hidden && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (state.items ?? [])
      .filter((item) => !needle || `${item.repo_name} ${item.repo_url}`.toLowerCase().includes(needle))
      .sort((a, b) => rank(a) - rank(b) || Date.parse(b.updated_at) - Date.parse(a.updated_at));
  }, [state.items, query]);

  const liveCount = (state.items ?? []).filter((item) => rank(item) === 0).length;

  return (
    <main className="page">
      <header className="header">
        <h1>Live projects</h1>
        <p className="muted">
          Projects deployed from a personal server. Select a live project to open it.
          {state.items && ` ${liveCount} of ${state.items.length} live.`}
        </p>
      </header>

      {!isConfigured ? (
        <div className="notice error" role="alert">
          <strong>Database not configured</strong>
          <p>Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example) and rebuild.</p>
        </div>
      ) : (
        <>
          {state.items && state.items.length > 0 && (
            <div className="search">
              <label className="sr-only" htmlFor="search">Search projects</label>
              <input
                id="search"
                type="search"
                placeholder="Search projects"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoComplete="off"
              />
            </div>
          )}

          {state.error && (
            <div className="notice warning" role="status">
              <strong>Couldn't refresh</strong>
              <p>{state.error}{state.items ? ' Showing the last loaded data.' : ''}</p>
              <button type="button" onClick={load}>Try again</button>
            </div>
          )}

          {!state.items && !state.error ? (
            <div className="grid" aria-busy="true" aria-label="Loading projects">
              {[0, 1, 2].map((i) => <div className="card skeleton" key={i} />)}
            </div>
          ) : state.items && state.items.length === 0 ? (
            <div className="empty">
              <h2>Nothing deployed yet</h2>
              <p>Projects appear here once they are deployed and published.</p>
            </div>
          ) : state.items && visible.length === 0 ? (
            <div className="empty">
              <h2>No matches</h2>
              <p>No project matches "{query}".</p>
            </div>
          ) : (
            state.items && <div className="grid">{visible.map((item) => <Card key={item.id} item={item} />)}</div>
          )}
        </>
      )}
    </main>
  );
}
