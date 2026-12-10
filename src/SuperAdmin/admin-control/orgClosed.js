// Shared rules for "closed" organizations (backend status "deleted").
// DELETE /api/organizations/{id} now CLOSES an organization; it does not delete it.
// Pure helpers (no React) so the badge and button rules are easy to test.

export const CLOSED_STATUS = "deleted";

export const isClosedOrg = (org) =>
  String(org?.status ?? "").toLowerCase() === CLOSED_STATUS;

// Badge config: same shape as STATUS_CONFIG in the two screens.
export const CLOSED_BADGE = {
  label: "Closed",
  bg: "#e5e7eb",
  color: "#374151",
  dot: "#6b7280",
};

// Label for a status value (used by the status filter dropdown).
export const statusLabel = (s) =>
  s === CLOSED_STATUS
    ? "Closed"
    : String(s).charAt(0).toUpperCase() + String(s).slice(1);

// Purged = closed organization whose data was permanently deleted.
// Backend keeps status "deleted" and sets purgedAt (ISO) on OrganizationResponse.
export const isPurgedOrg = (org) => isClosedOrg(org) && !!org?.purgedAt;

// Grey badge for a purged organization (same colors as the Closed badge).
export const PURGED_BADGE = {
  label: "Permanently deleted",
  bg: "#e5e7eb",
  color: "#374151",
  dot: "#6b7280",
};

// Badge for any closed organization: purged shows its own label.
export const closedBadgeFor = (org) => (isPurgedOrg(org) ? PURGED_BADGE : CLOSED_BADGE);

// Which buttons a screen may show for an organization.
//  - closed, not purged: Restore + Delete permanently (no Activate/Deactivate, no Close)
//  - purged: no buttons at all
//  - not closed: Activate/Deactivate and Close, no Restore
export const orgActionRules = (org) => {
  const closed = isClosedOrg(org);
  const purged = isPurgedOrg(org);
  return {
    showClose: !closed,
    showRestore: closed && !purged,
    showPurge: closed && !purged,
    showStatusToggle: !closed,
  };
};

export const CLOSE_TITLE = "Close organization?";
export const CLOSE_BUTTON = "Close organization";
export const RESTORE_TITLE = "Restore organization?";
export const RESTORE_BUTTON = "Restore organization";

export const closeConfirmText = (name) =>
  `Closing ${name} moves it to Trash for 45 days. Its admins and members are blocked and cannot log in. Nothing is deleted. A super admin can restore it within 45 days; after that it is deleted permanently.`;

// Success message after a Close (the organization is now in Trash).
export const closeSuccessText = (name) =>
  `${name || "The organization"} is now in Trash. A super admin can restore it within 45 days; after that it is deleted permanently.`;

export const restoreConfirmText = () =>
  "Restore this organization from Trash? Its admins and members that were blocked by the close can log in again.";

// "Purges in N days (date)" line for a closed org. Uses daysLeft + purgeAfter
// from the backend. Returns "" when the org is not closed or has neither value.
const formatPurgeDate = (d) => {
  if (!d) return "";
  const t = new Date(d);
  return Number.isNaN(t.getTime())
    ? ""
    : t.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
export const WAITING_AUTO_DELETE = "Waiting for the automatic delete";
const purgeAfterIsPast = (d) => {
  if (!d) return false;
  const t = new Date(d).getTime();
  return !Number.isNaN(t) && t < Date.now();
};
export const purgeCountdownText = (org) => {
  if (!isClosedOrg(org) || isPurgedOrg(org)) return "";
  const date = formatPurgeDate(org?.purgeAfter);
  const n = org?.daysLeft;
  const hasDays = typeof n === "number" && Number.isFinite(n);
  if (!hasDays && !date) return "";
  const when = !hasDays
    ? `Purges on ${date}`
    : n <= 0
      ? "Purges today"
      : `Purges in ${n} ${n === 1 ? "day" : "days"}`;
  const line = hasDays && date ? `${when} (${date})` : when;
  return purgeAfterIsPast(org?.purgeAfter) ? `${line}. ${WAITING_AUTO_DELETE}` : line;
};

// Small text for a purged organization: "Permanently deleted on 08 Dec 2026".
export const purgedText = (org) => {
  if (!isPurgedOrg(org)) return "";
  const date = formatPurgeDate(org?.purgedAt);
  return date ? `Permanently deleted on ${date}` : "Permanently deleted";
};

// ---- Delete permanently (purge) texts and error message ----
export const PURGE_BUTTON = "Delete permanently";
export const purgeTitle = (name) => `Delete ${name} permanently?`;
export const purgeSuccessText = (name) => `${name || "The organization"} was permanently deleted`;

// Clear message for a failed purge-preview / purge call.
// Server text is read from data.message, data.error or a plain string body.
export const purgeErrorMessage = (err, action) => {
  const status = err?.response?.status;
  const d = err?.response?.data;
  const serverMsg = typeof d === "string" ? d : d?.message || d?.error;
  if (serverMsg && String(serverMsg).trim()) return String(serverMsg);
  const what = action === "preview" ? "load the delete preview" : "delete the organization";
  if (status === 403) return `You do not have permission to ${what}. Only a super admin can do this.`;
  if (status === 404) return "Organization not found. Refresh the page and try again.";
  if (status === 429) return "Too many wrong passwords. Please wait and try again later.";
  if (!err?.response) return `Could not reach the server, so it could not ${what}. Check your connection and try again.`;
  return `Could not ${what}. Please try again.`;
};

// Clear message for a failed close/restore call.
export const closeRestoreErrorMessage = (err, action) => {
  const verb = action === "restore" ? "restore" : "close";
  const status = err?.response?.status;
  if (status === 403)
    return `You do not have permission to ${verb} this organization. Only a super admin can do this.`;
  if (status === 404)
    return `Organization not found, so it could not be ${verb === "restore" ? "restored" : "closed"}. Refresh the list and try again.`;
  const d = err?.response?.data;
  const serverMsg = typeof d === "string" ? d : d?.message || d?.error;
  return serverMsg
    ? `Could not ${verb} the organization: ${serverMsg}`
    : `Could not ${verb} the organization. Please try again.`;
};
