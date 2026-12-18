// Manager task calls (Step 12, ManagerTaskController). Every path answers 404 while manager_tasks_enabled is off.
import apiClient from "@/services/apiClient";

const PATH = "/auth/sales/manager-tasks";
const data = (p) => p.then((r) => r.data);
// Drop blank params and body fields.
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== "" && v !== null && v !== undefined));

export const listGiven = (params) => data(apiClient.get(PATH, { params: clean(params) }));
export const listMineTasks = (status, page, size) => data(apiClient.get(`${PATH}/mine`, { params: { status, page, size } }));
export const listAssignable = (product) => data(apiClient.get(`${PATH}/assignable`, { params: clean({ product }) }));
export const createManagerTask = (body) => data(apiClient.post(PATH, clean(body)));
export const createBulkTasks = (body) => data(apiClient.post(`${PATH}/bulk`, clean(body)));
export const setManagerTaskDone = (id, done) => data(apiClient.post(`${PATH}/${encodeURIComponent(String(id))}/${done ? "done" : "reopen"}`));
