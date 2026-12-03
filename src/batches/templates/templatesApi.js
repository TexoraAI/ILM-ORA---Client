// Batch templates API. apiClient already adds the "/api" base and the token, so paths start at the service
// name. Errors are NOT caught here: the screens turn them into messages (getApiErrorMessage). The full
// error object propagates.
import apiClient from "@/services/apiClient";

const TEMPLATES_PATH = "/batch/admin/templates";
const templatePath = (id) => `${TEMPLATES_PATH}/${encodeURIComponent(String(id))}`;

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

// GET /batch/admin/templates?q&page&size&active -> { content, page, size, totalElements, totalPages }
export async function listTemplates(params) {
  const res = await apiClient.get(TEMPLATES_PATH, { params: cleanParams(params) });
  return res.data;
}

// GET /batch/admin/templates/{id} -> the template
export async function getTemplate(id) {
  const res = await apiClient.get(templatePath(id));
  return res.data;
}

// POST /batch/admin/templates -> the created template
export async function createTemplate(body) {
  const res = await apiClient.post(TEMPLATES_PATH, body);
  return res.data;
}

// PUT /batch/admin/templates/{id}: only the sent fields change (also accepts active to reactivate)
export async function updateTemplate(id, body) {
  const res = await apiClient.put(templatePath(id), body);
  return res.data;
}

// DELETE /batch/admin/templates/{id}: sets active=false and answers the template
export async function deactivateTemplate(id) {
  const res = await apiClient.delete(templatePath(id));
  return res.data;
}

// POST /batch/admin/batches/from-template { templateId, startDate, batchName?, branchId?, trainerEmail? }
// -> the created batch { id, batchCode, batchName, status, startDate, endDate, capacity, mode }
export async function createBatchFromTemplate(body) {
  const res = await apiClient.post("/batch/admin/batches/from-template", body);
  return res.data;
}

// GET /auth/skills -> [{ code, name }]
export async function listSkills() {
  const res = await apiClient.get("/auth/skills");
  return res.data;
}

// GET /course/v1/featurecourse (public) -> an array, or a paged object with "content".
// Public endpoint: noAuth keeps a stale token from signing the person out on a 401.
export async function listLandingCourses() {
  const res = await apiClient.get("/course/v1/featurecourse", { noAuth: true });
  return res.data;
}
