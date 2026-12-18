// API calls for group tasks (a group is a batch). Errors are NOT caught here: the section turns them into text.
import apiClient from "@/services/apiClient";

const enc = (v) => encodeURIComponent(String(v));

export const ASSIGNEE_TYPES = { trainers: "TRAINER", employees: "EMPLOYEE", managers: "GROUP_MANAGER" };

function asList(data) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && Array.isArray(data.content)) return data.content;
  throw new Error("Unexpected task list answer");
}

// GET /batch/tasks/groups/{batchId}
export async function listGroupTasks(batchId) {
  const res = await apiClient.get(`/batch/tasks/groups/${enc(batchId)}`);
  return asList(res.data).filter((t) => t && typeof t === "object" && t.id !== undefined && t.id !== null);
}

// One person from the assignees answer. A plain email string or an object with an email is accepted.
function toPerson(p) {
  if (typeof p === "string") return p.trim() ? { email: p.trim(), name: "" } : null;
  if (!p || typeof p !== "object" || typeof p.email !== "string" || !p.email.trim()) return null;
  const name = [p.displayName, p.name].find((n) => typeof n === "string" && n.trim());
  return { email: p.email.trim(), name: name ? name.trim() : "" };
}

// GET /batch/tasks/groups/{batchId}/assignees -> { trainers, employees, managers }, each a list of { email, name }.
export async function getGroupAssignees(batchId) {
  const res = await apiClient.get(`/batch/tasks/groups/${enc(batchId)}/assignees`);
  const d = res.data;
  if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("Unexpected assignees answer");
  const read = (list) => (Array.isArray(list) ? list.map(toPerson).filter(Boolean) : []);
  return { trainers: read(d.trainers), employees: read(d.employees), managers: read(d.managers) };
}

// POST /batch/tasks/groups/{batchId}
export async function createGroupTask(batchId, body) {
  const res = await apiClient.post(`/batch/tasks/groups/${enc(batchId)}`, body);
  return res.data;
}

// PUT /batch/tasks/{taskId}: only the fields in body change; assigneeEmail + assigneeType go together to reassign.
export async function updateTask(taskId, body) {
  const res = await apiClient.put(`/batch/tasks/${enc(taskId)}`, body);
  return res.data;
}

// POST /batch/tasks/{taskId}/cancel
export async function cancelTask(taskId) {
  const res = await apiClient.post(`/batch/tasks/${enc(taskId)}/cancel`);
  return res.data;
}

// GET /batch/tasks/my: the caller's own tasks. A plain array or { content: [...] } is accepted.
// No trailing slash and no query string: the gateway (and the Group Manager allow-list) match the raw path.
export async function listMyTasks() {
  const res = await apiClient.get("/batch/tasks/my");
  return asList(res.data).filter((t) => t && typeof t === "object" && t.id !== undefined && t.id !== null);
}

// PATCH /batch/tasks/my/{taskId}: body holds only what changed, { status } and/or { note }.
export async function updateMyTask(taskId, body) {
  const res = await apiClient.patch(`/batch/tasks/my/${enc(taskId)}`, body);
  return res.data;
}
