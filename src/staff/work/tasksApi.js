// Sales task API calls for the staff area. apiClient adds the "/api" base and the token, so paths start at
// "/auth/sales". Errors are NOT caught here: the screens read them with getApiErrorMessage / getServerMessage.
import apiClient from "@/services/apiClient";

const SALES_PATH = "/auth/sales";

// Drop undefined, null, NaN and blank strings. 0 and false are real values and are kept.
function cleanParams(params) {
  const out = {};
  if (!params || typeof params !== "object") return out;
  Object.keys(params).forEach((key) => {
    const value = params[key];
    if (value === undefined || value === null) return;
    if (typeof value === "number" && Number.isNaN(value)) return;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed) return;
      out[key] = trimmed;
      return;
    }
    out[key] = value;
  });
  return out;
}

const leadPath = (leadId) => `${SALES_PATH}/leads/${encodeURIComponent(String(leadId))}`;
const taskPath = (taskId) => `${SALES_PATH}/tasks/${encodeURIComponent(String(taskId))}`;

// GET /auth/sales/tasks -> { content, page, size, totalElements, totalPages }
// params: status (OPEN|DONE|CANCELLED, server default OPEN), overdue, dueBefore, page, size,
//         assigneeId and all (managers only)
export async function listTasks(params) {
  const res = await apiClient.get(`${SALES_PATH}/tasks`, { params: cleanParams(params) });
  return res.data;
}

// GET /auth/sales/leads/{id}/tasks -> [task] (plain array, at most 200, due time ascending)
export async function listLeadTasks(leadId) {
  const res = await apiClient.get(`${leadPath(leadId)}/tasks`);
  return res.data;
}

// POST /auth/sales/leads/{id}/tasks { kind, title, description, dueAt, assigneeId } -> the created task
export async function createTask(leadId, body) {
  const res = await apiClient.post(`${leadPath(leadId)}/tasks`, body);
  return res.data;
}

// PATCH /auth/sales/tasks/{id}: a key that is present is changed, an absent key is kept -> the changed task
export async function updateTask(taskId, body) {
  const res = await apiClient.patch(taskPath(taskId), body);
  return res.data;
}
