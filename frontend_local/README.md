# Deployer frontend

React + Vite dashboard for the Deployer backend (Django REST Framework). No UI framework, router or state library.

## Run

```bash
npm install
cp .env.example .env     # optional; defaults to http://127.0.0.1:8000/api
npm run dev              # http://localhost:5173
npm run build            # production build in dist/
```

The backend must allow requests from the frontend origin (CORS), e.g. with `django-cors-headers`
and `CORS_ALLOWED_ORIGINS = ["http://localhost:5173"]`.

## Structure

```
src/
├── components/   Sidebar, DeploymentCard, StatusBadge, Loading, ConfirmDialog,
│                 DeploymentProgress, Alert, CopyButton, icons
├── pages/        Dashboard, NewDeployment, DeploymentDetails
├── services/     api.js (all HTTP), operations.js (long-running actions)
├── hooks/        usePolling, useDeployments, useOperations, useStageTracker, ...
├── utils/        status, stages, format, routes
├── App.jsx  App.css  index.css
```

Routing is hash-based (`#/`, `#/new`, `#/deployments/<id>`), so refreshes and shared links work on any static host.

## How long deployments are handled

- `deploy` and `restart` are plain `fetch` calls with **no timeout**.
- Running actions live in `services/operations.js`, outside React, so navigating between pages never cancels or forgets them.
- If the connection drops mid-request (or the page is reloaded), the operation is **not** reported as failed. It switches to
  "tracking" and the UI follows the backend status through polling until it reports `running`, `failed` or `stopped`.
- A deployment only shows as failed when the backend returns an error or reports `failed`.
- The list polls every 4s while anything is building/starting (15s otherwise); polling pauses in hidden tabs, and
  requests never overlap.

## Stage display

The API doesn't expose the current build step, so the seven stages are inferred only from real fields:

| Backend state | Stage shown |
|---|---|
| `cloned` (deploy requested) | Detecting project |
| `building` | Building Docker image |
| `built`, or `starting` without `container_id` | Starting container |
| `starting` with `container_id`, no `deployment_url` | Establishing Cloudflare Tunnel |
| `starting` with `deployment_url` | Waiting for public URL |
| `running` | Deployment successful |

A tunnel URL is never presented as live until the status is `running`.

## Actions by status

| Status | Actions |
|---|---|
| cloned | Deploy, Delete |
| building / built / starting | Delete (with a warning) |
| running | Stop, Restart, Delete |
| stopped | Restart, Rebuild and deploy, Delete |
| failed | Retry deploy, Delete |
