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

// Which buttons a screen may show for an organization.
//  - closed: only Restore (no Activate/Deactivate, no Close)
//  - not closed: Activate/Deactivate and Close, no Restore
export const orgActionRules = (org) => {
  const closed = isClosedOrg(org);
  return {
    showClose: !closed,
    showRestore: closed,
    showStatusToggle: !closed,
  };
};

export const CLOSE_TITLE = "Close organization?";
export const CLOSE_BUTTON = "Close organization";
export const RESTORE_TITLE = "Restore organization?";
export const RESTORE_BUTTON = "Restore organization";

export const closeConfirmText = (name) =>
  `Closing ${name} blocks its admins. Members keep their accounts and are released from the organization. Nothing is deleted, and a super admin can restore the organization later.`;

export const restoreConfirmText = (name) =>
  `Restoring ${name} reopens the organization. Members who were released are not added back automatically.`;

// Clear message for a failed close/restore call.
export const closeRestoreErrorMessage = (err, action) => {
  const verb = action === "restore" ? "restore" : "close";
  const status = err?.response?.status;
  if (status === 403)
    return `You do not have permission to ${verb} this organization. Only a super admin can do this.`;
  if (status === 404)
    return `Organization not found, so it could not be ${verb === "restore" ? "restored" : "closed"}. Refresh the list and try again.`;
  const serverMsg = err?.response?.data?.message;
  return serverMsg
    ? `Could not ${verb} the organization: ${serverMsg}`
    : `Could not ${verb} the organization. Please try again.`;
};
