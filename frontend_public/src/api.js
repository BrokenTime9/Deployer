/** Read-only access to the remote database (Supabase REST / PostgREST) using the public anon key. */
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isConfigured = Boolean(SUPABASE_URL && ANON_KEY);

const COLUMNS = 'id,repo_name,repo_url,deployment_url,status,updated_at';

export async function fetchDeployments(signal) {
  let response;
  try {
    response = await fetch(
      `${SUPABASE_URL}/rest/v1/public_deployments?select=${COLUMNS}&order=updated_at.desc`,
      { headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, Accept: 'application/json' }, signal },
    );
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error("Can't reach the database. Check your connection and try again.");
  }

  if (!response.ok) {
    let detail = '';
    try {
      detail = (await response.json())?.message || '';
    } catch {
      /* ignore */
    }
    throw new Error(detail || `The database returned an error (${response.status}).`);
  }
  return response.json();
}
