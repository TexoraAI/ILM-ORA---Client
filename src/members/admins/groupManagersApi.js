import apiClient from "@/services/apiClient";
import { listBatches } from "@/batches/list/batchesApi";
import { listAdmins } from "./adminsApi";

const BASE = "/auth/org-members/group-admins";
const url = (id, tail = "") => `${BASE}/${encodeURIComponent(id)}${tail}`;

export const listGroupManagers = () =>
  apiClient.get(BASE).then((r) => (Array.isArray(r.data) ? r.data.filter(Boolean) : null));
export const inviteGroupManager = (body) => apiClient.post(BASE, body).then((r) => r.data);
export const setGroupManagerBlocked = (id, blocked) =>
  apiClient.post(url(id, blocked ? "/block" : "/unblock"));
export const deleteGroupManager = (id) => apiClient.delete(url(id));
export const putGroupManagerGroups = (id, batchIds) => apiClient.put(url(id, "/groups"), { batchIds });

// Groups the Primary Admin can pick: { id, name, code }, sorted by name.
export async function listGroupOptions() {
  const rows = await listBatches();
  return rows
    .filter((b) => b && b.id !== undefined && b.id !== null)
    .map((b) => {
      const code = typeof b.batchCode === "string" ? b.batchCode.trim() : "";
      const name = typeof b.batchName === "string" ? b.batchName.trim() : "";
      return { id: b.id, name: name || code || `Group ${b.id}`, code };
    })
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

// Same rule as the admins screen: the signed-in email is the admin marked primary.
export async function detectPrimary() {
  let email = "";
  try {
    email = String(JSON.parse(window.localStorage.getItem("lms_user"))?.email || "").trim().toLowerCase();
  } catch (_) {
    return false;
  }
  if (!email) return false;
  const admins = await listAdmins();
  return Array.isArray(admins) && admins.some((a) => a && a.primary === true && String(a.email || "").trim().toLowerCase() === email);
}

// The PUT replaces the whole list, so the manager is read again right before saving.
// change(currentIds) returns the new list of group ids.
export async function saveGroupsFresh(managerId, change) {
  const fresh = await listGroupManagers();
  const manager = (fresh || []).find((m) => String(m.id) === String(managerId));
  if (!manager) {
    const e = new Error("This Group Manager was not found. Refresh and try again.");
    e.response = { status: 404, data: { message: e.message } };
    throw e;
  }
  const current = Array.isArray(manager.batchIds) ? manager.batchIds : [];
  await putGroupManagerGroups(managerId, change(current));
}
