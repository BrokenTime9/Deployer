/**
 * The backend does not report which step of a deploy it is on. Stages are inferred
 * only from fields the API really returns (status, container_id, deployment_url).
 */
export const STAGES = [
  { key: 'clone', label: 'Cloning repository', hint: 'Downloading the repository from GitHub.' },
  { key: 'detect', label: 'Detecting project', hint: 'Inspecting the project files to choose a build setup.' },
  { key: 'build', label: 'Building Docker image', hint: 'Building the image. Larger projects take longer.' },
  { key: 'container', label: 'Starting container', hint: 'Creating and starting the container.' },
  { key: 'tunnel', label: 'Establishing Cloudflare Tunnel', hint: 'Requesting a public address from Cloudflare.' },
  {
    key: 'wait',
    label: 'Waiting for public URL',
    hint: 'New Quick Tunnel addresses can take up to about 15 minutes to become reachable. This is normal.',
  },
  { key: 'done', label: 'Deployment successful', hint: 'Your deployment is live.' },
];

export const LAST_STAGE = STAGES.length - 1;

/** Returns the index of the stage the deployment is currently in, or null when no stage applies. */
export function stageIndexFor(deployment) {
  switch (deployment?.status) {
    case 'cloned':
      return 1;
    case 'building':
      return 2;
    case 'built':
      return 3;
    case 'starting':
      if (!deployment.container_id) return 3;
      return deployment.deployment_url ? 5 : 4;
    case 'running':
      return LAST_STAGE;
    default:
      return null;
  }
}
