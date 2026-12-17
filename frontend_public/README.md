# Deployer public page

Static, view-only React page. It reads `public_deployments` from Supabase with the public anon key and links each
running deployment to its public URL. It never writes anything.

## Setup
1. In Supabase, open the SQL editor and run `supabase/schema.sql` (creates the table and a read-only policy for `anon`).
2. `cp .env.example .env` and fill in the project URL and **anon** key (Project settings > API).
3. `npm install && npm run dev`, or `npm run build` and host `dist/` on any static host
   (Cloudflare Pages, Vercel, GitHub Pages, Netlify). Set the two env vars in the host's build settings.

## Security
- The anon key is public by design. Safety comes from row-level security: `anon` can only `select`.
- Never put the `service_role` key in this project. It belongs only in the backend that writes the rows.
- The table holds only: id, repo_name, repo_url, deployment_url, status, updated_at.

## Behaviour
- Cards are clickable (open in a new tab) only when `status = running` and a URL exists; others are shown greyed out.
- Refreshes every 30s while the tab is visible, and when the tab regains focus.
