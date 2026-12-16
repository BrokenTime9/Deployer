import { useState } from "react";
import Alert from "../components/Alert";
import ConfirmDialog from "../components/ConfirmDialog";
import CopyButton from "../components/CopyButton";
import DeploymentProgress from "../components/DeploymentProgress";
import {
  ChevronLeftIcon,
  ExternalIcon,
  PlayIcon,
  RestartIcon,
  StopIcon,
  TrashIcon,
} from "../components/icons";
import Loading, { Spinner } from "../components/Loading";
import StatusBadge from "../components/StatusBadge";
import { useDeployment } from "../hooks/useDeployments";
import { useOperation } from "../hooks/useOperations";
import useStageTracker from "../hooks/useStageTracker";
import { dismissOperation, runOperation } from "../services/operations";
import { formatDate, getRepoName, timeAgo } from "../utils/format";
import { hrefs, navigateTo } from "../utils/routes";
import {
  OPERATION_LABELS,
  actionLabel,
  availableActions,
  isTransient,
} from "../utils/status";

const ACTION_ICONS = {
  deploy: PlayIcon,
  stop: StopIcon,
  restart: RestartIcon,
  delete: TrashIcon,
};
const LONG_OPERATIONS = ["deploy", "restart"];

function Field({ label, children, copy }) {
  const empty = children === null || children === undefined || children === "";
  return (
    <div className="field">
      <dt>{label}</dt>
      <dd>
        {empty ? <span className="faint">—</span> : children}
        {!empty && copy && (
          <CopyButton value={copy} label={`Copy ${label.toLowerCase()}`} />
        )}
      </dd>
    </div>
  );
}

export default function DeploymentDetails({ id }) {
  const { data: deployment, error, loading, refresh } = useDeployment(id);
  const operation = useOperation(id);
  const { stages, failed, succeeded } = useStageTracker(deployment, operation);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (loading && !deployment) return <Loading label="Loading deployment…" />;

  if (!deployment) {
    return (
      <>
        <a className="back-link" href={hrefs.dashboard}>
          <ChevronLeftIcon size={15} />
          Deployments
        </a>
        {error?.status === 404 ? (
          <div className="empty">
            <h2>Deployment not found</h2>
            <p>
              It may have been deleted. Check the dashboard for current
              deployments.
            </p>
            <a className="button primary" href={hrefs.dashboard}>
              Go to dashboard
            </a>
          </div>
        ) : (
          <Alert
            tone="error"
            title="Couldn't load this deployment"
            action={
              <button type="button" className="button small" onClick={refresh}>
                Try again
              </button>
            }
          >
            {error?.message}
          </Alert>
        )}
      </>
    );
  }

  const status = deployment.status;
  const name = getRepoName(deployment.repo_url);
  const operationActive = Boolean(operation) && operation.phase !== "error";
  const longOperationActive =
    operationActive && LONG_OPERATIONS.includes(operation.type);
  const longOperationFailed =
    operation?.phase === "error" && LONG_OPERATIONS.includes(operation.type);
  const showProgress =
    longOperationActive || longOperationFailed || isTransient(status);
  const actions = availableActions(status);

  async function start(type) {
    const result = await runOperation(id, type, { fromStatus: status });
    if (type === "delete" && result.ok) navigateTo(hrefs.dashboard);
  }

  const publicUrl = deployment.deployment_url;

  return (
    <>
      <a className="back-link" href={hrefs.dashboard}>
        <ChevronLeftIcon size={15} />
        Deployments
      </a>

      <header className="page-header">
        <div className="title-block">
          <div className="title-row">
            <h1>{name}</h1>
            <StatusBadge status={status} />
          </div>
          <a
            className="muted link"
            href={deployment.repo_url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {deployment.repo_url}
          </a>
        </div>

        <div
          className="page-actions wrap"
          role="group"
          aria-label="Deployment actions"
        >
          {actions.map((action) => {
            const Icon = ACTION_ICONS[action];
            const running = operationActive && operation.type === action;
            const primary =
              action === "deploy" ||
              (action === "restart" && status === "stopped");
            return (
              <button
                key={action}
                type="button"
                className={`button ${action === "delete" ? "danger" : primary ? "primary" : ""}`}
                disabled={operationActive}
                onClick={() =>
                  action === "delete"
                    ? setConfirmingDelete(true)
                    : start(action)
                }
              >
                {running ? <Spinner size={15} /> : <Icon size={15} />}
                {running
                  ? OPERATION_LABELS[action]
                  : actionLabel(action, status)}
              </button>
            );
          })}
        </div>
      </header>

      {error && (
        <Alert tone="warning" title="Couldn't refresh status">
          {error.message} Showing the last known data; retrying automatically.
        </Alert>
      )}

      {operation?.phase === "error" && (
        <Alert
          tone="error"
          title={`${actionLabel(operation.type, status)} failed`}
          action={
            <button
              type="button"
              className="button small"
              onClick={() => dismissOperation(id)}
            >
              Dismiss
            </button>
          }
        >
          {operation.error}
        </Alert>
      )}

      {operation?.phase === "tracking" && (
        <Alert tone="info" title="Following progress from the server">
          This page isn't connected to the running request (the connection
          dropped or the page was reloaded). The backend may still be working,
          and the status below updates automatically.
        </Alert>
      )}

      {operationActive && !LONG_OPERATIONS.includes(operation.type) && (
        <Alert tone="info" title={OPERATION_LABELS[operation.type]}>
          Other actions are disabled until this finishes.
        </Alert>
      )}

      {status === "failed" && !showProgress && (
        <Alert tone="error" title="This deployment failed">
          The backend marked it as failed. You can retry the deploy or delete
          it.
        </Alert>
      )}

      {showProgress && (
        <DeploymentProgress
          stages={stages}
          failed={failed}
          succeeded={succeeded}
          since={longOperationActive ? operation.startedAt : null}
          note={`Last status change ${timeAgo(deployment.updated_at)}.`}
          errorMessage={longOperationFailed ? operation.error : null}
        />
      )}

      <section className="panel url-panel" aria-label="Public URL">
        <h2>Public URL</h2>
        {publicUrl && status === "running" ? (
          <div className="url-row">
            <a
              className="url-big"
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {publicUrl}
              <ExternalIcon size={16} />
            </a>
            <CopyButton value={publicUrl} label="Copy public URL" />
          </div>
        ) : publicUrl ? (
          <>
            <p className="url-pending">{publicUrl}</p>
            <p className="muted">
              A tunnel address exists, but the deployment isn't running yet.
              Deployer treats it as live only after the address passes its
              reachability check.
            </p>
          </>
        ) : (
          <p className="muted">
            No public URL yet. It appears once the Cloudflare tunnel is
            established.
          </p>
        )}
      </section>

      <section className="panel" aria-label="Deployment information">
        <h2>Details</h2>
        <dl className="fields">
          <Field label="Deployment ID" copy={deployment.id}>
            <code>{deployment.id}</code>
          </Field>
          <Field label="Repository URL">{deployment.repo_url}</Field>
          <Field label="Status">
            <StatusBadge status={status} />
          </Field>
          <Field label="Docker image" copy={deployment.image_name}>
            {deployment.image_name && <code>{deployment.image_name}</code>}
          </Field>
          <Field label="Container ID" copy={deployment.container_id}>
            {deployment.container_id && <code>{deployment.container_id}</code>}
          </Field>
          <Field label="Container name" copy={deployment.container_name}>
            {deployment.container_name && (
              <code>{deployment.container_name}</code>
            )}
          </Field>
          <Field label="Host port">{deployment.host_port}</Field>
          <Field label="Created">{formatDate(deployment.created_at)}</Field>
          <Field label="Updated">{formatDate(deployment.updated_at)}</Field>
        </dl>
      </section>

      <ConfirmDialog
        open={confirmingDelete}
        title={`Delete ${name}?`}
        confirmLabel="Delete deployment"
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() => {
          setConfirmingDelete(false);
          start("delete");
        }}
      >
        <p>
          This permanently removes the deployment
          {status === "running" ? " and takes its public URL offline" : ""}.
          This can't be undone.
        </p>
        {isTransient(status) && (
          <p>
            The backend is still working on this deployment. Deleting now
            interrupts it.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
