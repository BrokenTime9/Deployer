export const STATUS_LABELS = {
  cloned: "Cloned",
  building: "Building",
  built: "Built",
  starting: "Starting",
  running: "Running",
  stopped: "Stopped",
  failed: "Failed",
};

/** Statuses during which the backend is actively working on the deployment. */
const TRANSIENT_STATUSES = new Set(["building", "built", "starting"]);
export const isTransient = (status) => TRANSIENT_STATUSES.has(status);

export const OPERATION_LABELS = {
  deploy: "Deploying…",
  restart: "Restarting…",
  stop: "Stopping…",
  delete: "Deleting…",
};

const ACTIONS_BY_STATUS = {
  cloned: ["deploy", "delete"],
  building: ["delete"],
  built: ["delete"],
  starting: ["delete"],
  running: ["stop", "restart", "delete"],
  stopped: ["restart", "delete"],
  failed: ["deploy", "restart", "delete"],
};

export const availableActions = (status) =>
  ACTIONS_BY_STATUS[status] ?? ["delete"];

export function actionLabel(action, status) {
  switch (action) {
    case "deploy":
      if (status === "failed") return "Retry deploy";
      return "Deploy";
    case "stop":
      return "Stop";
    case "restart":
      return "Restart";
    case "delete":
      return "Delete";
    default:
      return action;
  }
}
