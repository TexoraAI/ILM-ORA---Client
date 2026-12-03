// API calls for the manager screens (dashboard, assignment rules, email templates, CSV import, provisioning).
// apiClient already adds the "/api" base and the token, so paths start at "/auth/sales".
// Errors are NOT caught here: the screens turn them into messages (getServerMessage / getApiErrorMessage).
// Every shape below was read from backend_ref (controllers, dtos, services); see F6_REPORT.md.
import apiClient from "@/services/apiClient";

const SALES = "/auth/sales";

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

const enc = (value) => encodeURIComponent(String(value));

// ---------------------------------------------------------------------------------------------
// a) Dashboard (managers only; 503 "Dashboard is temporarily unavailable" when the database is slow)
// ---------------------------------------------------------------------------------------------

// GET /auth/sales/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD  (UTC days, both optional; default last 30 days)
// -> { from, to, generatedAt, newLeads, unassignedOpen, responseTime, funnel, pipeline, wins, losses, overdue, ownerLoad }
export async function getDashboard(params) {
  const res = await apiClient.get(`${SALES}/dashboard`, { params: cleanParams(params) });
  return res.data;
}

// ---------------------------------------------------------------------------------------------
// b) Assignment rules (managers only)
// ---------------------------------------------------------------------------------------------

// GET /auth/sales/assignment-rules -> [{ id, name, sortOrder, matchCountry, matchCompanySize, matchSource,
//   assigneeId, assigneeName, active, createdAt, updatedAt }] (already ordered by sortOrder, then id)
export async function listRules() {
  const res = await apiClient.get(`${SALES}/assignment-rules`);
  return res.data;
}

// GET /auth/sales/owners -> [{ id, name, roleCodes, openLeadCount }]  (users a lead may be assigned to)
export async function listOwners() {
  const res = await apiClient.get(`${SALES}/owners`);
  return res.data;
}

// POST /auth/sales/assignment-rules -> 201 the rule
export async function createRule(body) {
  const res = await apiClient.post(`${SALES}/assignment-rules`, body);
  return res.data;
}

// PUT /auth/sales/assignment-rules/{id}: the body is the WHOLE rule (fields left out are cleared or reset).
export async function updateRule(id, body) {
  const res = await apiClient.put(`${SALES}/assignment-rules/${enc(id)}`, body);
  return res.data;
}

// DELETE /auth/sales/assignment-rules/{id} -> 204
export async function deleteRule(id) {
  const res = await apiClient.delete(`${SALES}/assignment-rules/${enc(id)}`);
  return res.data;
}

// ---------------------------------------------------------------------------------------------
// c) Email templates (read: leads:view, bodies only for managers; write and preview: leads:edit + manager)
// ---------------------------------------------------------------------------------------------

// GET /auth/sales/templates -> [{ code, name, subject, active, builtIn, bodyHtml, bodyText }]
export async function listTemplates() {
  const res = await apiClient.get(`${SALES}/templates`);
  return res.data;
}

// POST /auth/sales/templates { code, name, subject, bodyHtml, bodyText } -> the new template (built-in false). Manager + leads:edit.
// The server always creates it ON (there is no "active" field); 400 for bad rules, 409 "A template with this code already exists".
export async function createTemplate(body) {
  const res = await apiClient.post(`${SALES}/templates`, body);
  return res.data;
}

// PUT /auth/sales/templates/{code} { name, subject, bodyHtml, bodyText } -> the template. The code cannot change.
export async function updateTemplate(code, body) {
  const res = await apiClient.put(`${SALES}/templates/${enc(code)}`, body);
  return res.data;
}

// POST /auth/sales/templates/{code}/activate | /deactivate -> the template (built-in ones cannot be deactivated)
export async function setTemplateActive(code, active) {
  const res = await apiClient.post(`${SALES}/templates/${enc(code)}/${active ? "activate" : "deactivate"}`);
  return res.data;
}

// POST /auth/sales/templates/{code}/preview -> { subject, html, text }. Renders the SAVED template with sample values.
export async function previewTemplate(code) {
  const res = await apiClient.post(`${SALES}/templates/${enc(code)}/preview`);
  return res.data;
}

// ---------------------------------------------------------------------------------------------
// d) CSV import (managers only). The CSV is the RAW request body (no multipart): Content-Type text/csv.
// ---------------------------------------------------------------------------------------------

// POST /auth/sales/imports?dryRun=true&fileName=... : checks the file, writes nothing.
// POST /auth/sales/imports?dryRun=false&confirmLawfulBasis=true&fileName=... : really imports.
// Both -> { importId, dryRun, totalRows, wouldCreate, created, skippedDuplicates, invalid, failed,
//           ignoredColumns, problems: [{ row, status, field, message }], problemsTruncated }
// The File is sent as it is (the browser streams it). transformRequest keeps axios from touching the body.
function postCsv(file, params) {
  return apiClient.post(`${SALES}/imports`, file, {
    params: cleanParams(params),
    headers: { "Content-Type": "text/csv" },
    transformRequest: [(data) => data],
  });
}

export async function checkImport(file) {
  const res = await postCsv(file, { dryRun: true, fileName: file?.name });
  return res.data;
}

export async function runImport(file) {
  const res = await postCsv(file, { dryRun: false, confirmLawfulBasis: true, fileName: file?.name });
  return res.data;
}

// GET /auth/sales/imports?page&size -> { content: [{ id, fileName, status, totalRows, createdCount, skippedCount,
//   invalidCount, failedCount, createdAt, finishedAt, createdByName }], page, size, totalElements, totalPages }
export async function listImports(params) {
  const res = await apiClient.get(`${SALES}/imports`, { params: cleanParams(params) });
  return res.data;
}

// GET /auth/sales/imports/{id}?page&size(max 200)&status -> the summary + rows: { content: [{ rowNumber, status, field, message }], ... }
export async function getImportDetail(id, params) {
  const res = await apiClient.get(`${SALES}/imports/${enc(id)}`, { params: cleanParams(params) });
  return res.data;
}

// CSV downloads need the token, so they go through apiClient as a blob. Resolves { blob, fileName }.
// path: "/imports/template.csv" or `/imports/${id}/report.csv`
export async function downloadCsv(path, params) {
  const res = await apiClient.get(`${SALES}${path}`, { params: cleanParams(params), responseType: "blob" });
  const disposition = String(res.headers?.["content-disposition"] || "");
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  return { blob: res.data, fileName: match ? match[1] : "download.csv" };
}

// ---------------------------------------------------------------------------------------------
// e) Provisioning jobs (managers only: SUPER_ADMIN or STAFF with SALES_MANAGER)
// ---------------------------------------------------------------------------------------------

// GET /auth/sales/provisioning?status&page&size(max 100) -> { items: [{ jobId, leadId, companyName, kind, planCode,
//   seats, status, attempts, lastError, organizationId, createdAt, finishedAt }], page, size }  (NO total count)
export async function listProvisioning(params) {
  const res = await apiClient.get(`${SALES}/provisioning`, { params: cleanParams(params) });
  return res.data;
}

// GET /auth/sales/provisioning/{id} -> the job fields + steps: [{ step, status, error, updatedAt }]
export async function getProvisioningJob(id) {
  const res = await apiClient.get(`${SALES}/provisioning/${enc(id)}`);
  return res.data;
}

// POST /auth/sales/provisioning/{id}/retry { adminContactId? } -> the job detail. Only FAILED or NEEDS_REVIEW jobs
// (409 otherwise). adminContactId must be a contact of the same lead that has an email.
export async function retryProvisioning(id, body) {
  const res = await apiClient.post(`${SALES}/provisioning/${enc(id)}/retry`, body || {});
  return res.data;
}

// ---------------------------------------------------------------------------------------------
// f) Waitlist access requests (P4U). SUPER_ADMIN, or STAFF holding waitlist:view. 403 {message}.
// ---------------------------------------------------------------------------------------------

const WAITLIST = "/course/v1/waitlist";

// GET /course/v1/waitlist/demand/{landingCourseId}/requests?status=REQUESTED|GRANTED|DECLINED|ALL&page&size
// -> { content: [{ email, createdAt, status, decidedBy, decidedAt, decisionNote }], page, size, totalElements, totalPages }
export async function getWaitlistRequests(landingCourseId, params) {
  const res = await apiClient.get(`${WAITLIST}/demand/${enc(landingCourseId)}/requests`, { params: cleanParams(params) });
  return res.data;
}

// POST /course/v1/waitlist/{landingCourseId}/grant { email, catalogCourseId? }
// -> { granted: true, courseId, enrollmentId, alreadyGranted }
// 409 { code: "CHOOSE_COURSE", message, courses: [{ id, title }] } -> retry with catalogCourseId
// 409 { code: "NO_CATALOG_COURSE", message }
export async function grantWaitlistAccess(landingCourseId, email, catalogCourseId) {
  const body = { email };
  if (catalogCourseId !== undefined && catalogCourseId !== null && catalogCourseId !== "") {
    body.catalogCourseId = Number(catalogCourseId);
  }
  const res = await apiClient.post(`${WAITLIST}/${enc(landingCourseId)}/grant`, body);
  return res.data;
}

// POST /course/v1/waitlist/{landingCourseId}/decline { email, note? (max 500) } -> { declined: true }
// 409 { code: "ALREADY_GRANTED", message } when the request was granted meanwhile.
export async function declineWaitlistRequest(landingCourseId, email, note) {
  const body = { email };
  if (typeof note === "string" && note.trim()) body.note = note.trim();
  const res = await apiClient.post(`${WAITLIST}/${enc(landingCourseId)}/decline`, body);
  return res.data;
}
