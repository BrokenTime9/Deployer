/**
 * Centralized client for the Deployer backend.
 *
 * - The base URL comes from VITE_API_BASE_URL (see .env.example).
 * - There is deliberately NO request timeout: deploy and restart are
 *   synchronous on the backend and can take ~20 minutes.
 */
const DEFAULT_BASE_URL = 'http://127.0.0.1:8000/api';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, { status = null, data = null, network = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.network = network;
  }
}

/** True when the request never got an HTTP response (backend down, connection dropped, CORS). */
export const isNetworkError = (error) => error instanceof ApiError && error.network;

function messageFromBody(data) {
  if (!data) return null;
  if (typeof data === 'string') {
    const text = data.trim();
    // Ignore HTML error pages (e.g. Django debug output).
    return text && text.length <= 300 && !text.startsWith('<') ? text : null;
  }
  if (typeof data !== 'object') return null;

  for (const key of ['error', 'message', 'detail']) {
    if (typeof data[key] === 'string' && data[key]) return data[key];
  }

  // DRF validation errors: { field: ["message", ...] }
  const parts = Object.entries(data)
    .map(([field, value]) => {
      const text = Array.isArray(value) ? value.join(' ') : typeof value === 'string' ? value : null;
      return text ? `${field}: ${text}` : null;
    })
    .filter(Boolean);
  return parts.length ? parts.join('; ') : null;
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (cause) {
    throw new ApiError(`Can't reach the Deployer backend at ${API_BASE_URL}. Check that it is running.`, {
      network: true,
    });
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(messageFromBody(data) || `Request failed with status ${response.status}.`, {
      status: response.status,
      data,
    });
  }
  return data;
}

const segment = encodeURIComponent;

export const api = {
  health: () => request('/health/'),

  async listDeployments() {
    const data = await request('/deployments/');
    return Array.isArray(data) ? data : data?.results ?? [];
  },

  getDeployment: (id) => request(`/deployments/${segment(id)}/`),

  /** Clones the repository and resolves with the created project ({ id, repo_url, deployment_status, ... }). */
  async cloneRepository(repoUrl) {
    const data = await request('/deployments/clone/', { method: 'POST', body: { repo_url: repoUrl } });
    if (!data?.project?.id) {
      throw new ApiError(messageFromBody(data) || 'The backend returned an unexpected response while cloning.', { data });
    }
    return data.project;
  },

  async deploy(id) {
    const data = await request(`/deployments/${segment(id)}/deploy/`, { method: 'POST' });
    if (data && data.success === false) {
      throw new ApiError(messageFromBody(data) || 'The deployment failed.', { data });
    }
    return data;
  },

  restart: (id) => request(`/deployments/${segment(id)}/restart/`, { method: 'POST' }),
  stop: (id) => request(`/deployments/${segment(id)}/stop/`, { method: 'POST' }),
  remove: (id) => request(`/deployments/${segment(id)}/delete/`, { method: 'DELETE' }),
};
