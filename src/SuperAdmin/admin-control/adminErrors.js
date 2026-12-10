// Error texts for delete/block/primary calls on admins (super admin screens).
// Pure helpers, no React.
import { getApiErrorMessage } from "@/services/apiClient";

export const PRIMARY_DELETE_SERVER_MSG = "Change the Primary Admin first";
export const PRIMARY_DELETE_FRIENDLY_MSG =
  "Make another admin the Primary first, then delete this one.";

const serverMessage = (err) => {
  const d = err?.response?.data;
  return typeof d === "string" ? d : d?.message || d?.error || "";
};

// Message for a failed DELETE /auth/users/{id}. Maps the Primary rule to a friendly text;
// anything else shows the server message (or the generic text from getApiErrorMessage).
export const deleteUserErrorMessage = (err) => {
  const msg = String(serverMessage(err)).trim();
  if (msg.toLowerCase().includes(PRIMARY_DELETE_SERVER_MSG.toLowerCase())) {
    return PRIMARY_DELETE_FRIENDLY_MSG;
  }
  return msg || getApiErrorMessage(err);
};

// Message for any other admin action (block, unblock, make primary, list).
export const adminActionErrorMessage = (err) => {
  const msg = String(serverMessage(err)).trim();
  return msg || getApiErrorMessage(err);
};
