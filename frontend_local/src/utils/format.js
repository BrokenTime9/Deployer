const GITHUB_HOSTS = new Set(['github.com', 'www.github.com']);
const NAME_PATTERN = /^[A-Za-z0-9._-]+$/;

function parseGithubRepo(value) {
  let url;
  try {
    url = new URL(String(value).trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || !GITHUB_HOSTS.has(url.hostname.toLowerCase())) return null;

  const [owner, rawRepo, ...extra] = url.pathname.split('/').filter(Boolean);
  if (!owner || !rawRepo || extra.length) return null;
  const repo = rawRepo.replace(/\.git$/i, '');
  if (!repo || !NAME_PATTERN.test(owner) || !NAME_PATTERN.test(repo)) return null;
  return { owner, repo };
}

/** Returns an error message, or null when the URL is a valid GitHub repository URL. */
export function validateRepoUrl(value) {
  if (!value.trim()) return 'Enter a GitHub repository URL.';
  if (!parseGithubRepo(value)) {
    return 'Use a public repository URL such as https://github.com/owner/repository.';
  }
  return null;
}

export function normalizeRepoUrl(value) {
  const parsed = parseGithubRepo(value);
  return parsed ? `https://github.com/${parsed.owner}/${parsed.repo}` : value.trim();
}

export function getRepoName(url) {
  const parsed = url ? parseGithubRepo(url) : null;
  if (parsed) return parsed.repo;
  const last = String(url || '').split('/').filter(Boolean).pop();
  return last ? last.replace(/\.git$/i, '') : 'Unknown repository';
}

export const stripProtocol = (url) => String(url || '').replace(/^https?:\/\//, '').replace(/\/$/, '');

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const relativeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

export function formatDate(value) {
  const time = Date.parse(value);
  return Number.isNaN(time) ? '—' : dateFormatter.format(time);
}

export function timeAgo(value, now = Date.now()) {
  const time = Date.parse(value);
  if (Number.isNaN(time)) return '—';
  const seconds = (time - now) / 1000;
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relativeFormatter.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

export function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours) return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  if (minutes) return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
  return `${seconds}s`;
}
