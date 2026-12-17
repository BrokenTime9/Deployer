-- Run once in the Supabase SQL editor.
-- Only public-safe fields are stored: no container IDs, ports or local deployment IDs.

create table if not exists public.public_deployments (
  id             uuid primary key,          -- same UUID as the local deployment
  repo_name      text not null,
  repo_url       text not null,
  deployment_url text,
  status         text not null,
  updated_at     timestamptz not null default now()
);

alter table public.public_deployments enable row level security;

-- Anyone (the public frontend, using the anon key) can read.
create policy "public can read deployments"
  on public.public_deployments
  for select
  to anon
  using (true);

-- No insert/update/delete policies for anon, so those are denied.
-- The backend writes with the service_role key, which bypasses row-level security.

-- Optional sample row to test the page:
-- insert into public.public_deployments (id, repo_name, repo_url, deployment_url, status)
-- values (gen_random_uuid(), 'sample-app', 'https://github.com/owner/sample-app',
--         'https://example.trycloudflare.com', 'running');
