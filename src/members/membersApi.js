// API calls for organization members (Phase 7). Paths have NO "/api" prefix
// (apiClient adds the base URL). Errors propagate; use mapMemberError in the UI.
// Nothing here logs its arguments.
import apiClient from "@/services/apiClient";

const BASE = "/auth/org-members";

// Drops undefined, null and "" (keeps false and 0, which are real values).
function clean(params) {
  const out = {};
  if (!params || typeof params !== "object") return out;
  Object.keys(params).forEach((k) => {
    const v = params[k];
    if (v === undefined || v === null || v === "") return;
    out[k] = v;
  });
  return out;
}

function seg(id) {
  if (id === undefined || id === null || String(id).trim() === "") {
    throw new Error("Missing id");
  }
  return encodeURIComponent(String(id));
}

// Reads a safe file name from a Content-Disposition header, or returns fallback.
function filenameFrom(headers, fallback) {
  try {
    const h = headers && (headers["content-disposition"] || headers["Content-Disposition"]);
    if (typeof h !== "string") return fallback;
    let name = "";
    const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(h);
    if (star) {
      try {
        name = decodeURIComponent(star[1].trim().replace(/^"|"$/g, ""));
      } catch (_) {
        name = "";
      }
    }
    if (!name) {
      const plain = /filename\s*=\s*("([^"]*)"|[^;]+)/i.exec(h);
      if (plain) name = (plain[2] !== undefined ? plain[2] : plain[1]).trim();
    }
    name = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").slice(0, 120).trim();
    return name || fallback;
  } catch (_) {
    return fallback;
  }
}

/* ───────── Org admin (TENANT_ADMIN) ───────── */

export async function getSeats() {
  const res = await apiClient.get(`${BASE}/seats`);
  return res.data;
}

export async function listOrgUsers() {
  const res = await apiClient.get("/auth/admin/org-users");
  return res.data;
}

export async function createInviteLink(body) {
  const res = await apiClient.post(`${BASE}/invite-links`, body);
  return res.data;
}

export async function listInviteLinks({ page, size } = {}) {
  const res = await apiClient.get(`${BASE}/invite-links`, {
    params: clean({ page, size }),
  });
  return res.data;
}

export async function revokeInviteLink(id) {
  const res = await apiClient.post(`${BASE}/invite-links/${seg(id)}/revoke`);
  return res.data;
}

export async function addMember(body) {
  const res = await apiClient.post(BASE, body);
  return res.data;
}

export async function listInvitations({ status, page, size } = {}) {
  const res = await apiClient.get(`${BASE}/invitations`, {
    params: clean({ status, page, size }),
  });
  return res.data;
}

export async function cancelInvitation(id) {
  const res = await apiClient.post(`${BASE}/invitations/${seg(id)}/cancel`);
  return res.data;
}

export async function removeMember(userId) {
  const res = await apiClient.post(`${BASE}/${seg(userId)}/remove`);
  return res.data;
}

// Block or unblock one STUDENT or TRAINER of the same organization (org admin only).
// PATCH /auth/users/{userId}/block?blocked=true|false
export async function setUserBlocked(userId, blocked) {
  const res = await apiClient.patch(`/auth/users/${seg(userId)}/block`, null, {
    params: { blocked: blocked === true },
  });
  return res.data;
}

// The CSV text goes as the raw request body (NOT FormData).
export async function importCsv(csvText, { dryRun, fileName, defaultRole } = {}) {
  if (typeof csvText !== "string") throw new Error("CSV text is required");
  const res = await apiClient.post(`${BASE}/imports`, csvText, {
    params: clean({ dryRun, fileName, defaultRole }),
    headers: { "Content-Type": "text/csv" },
    // identity: stop axios from re-encoding the string
    transformRequest: [(data) => data],
  });
  return res.data;
}

export async function listImports({ page, size } = {}) {
  const res = await apiClient.get(`${BASE}/imports`, {
    params: clean({ page, size }),
  });
  return res.data;
}

export async function getImportDetail(id, { status, page, size } = {}) {
  const res = await apiClient.get(`${BASE}/imports/${seg(id)}`, {
    params: clean({ status, page, size }),
  });
  return res.data;
}

// Returns { blob, filename }.
export async function downloadImportReport(id, { all } = {}) {
  const res = await apiClient.get(`${BASE}/imports/${seg(id)}/report.csv`, {
    params: all ? { all: true } : {},
    responseType: "blob",
  });
  return {
    blob: res.data,
    filename: filenameFrom(res.headers, `import-${String(id).slice(0, 40)}-report.csv`),
  };
}

// Returns { blob, filename }.
export async function downloadImportTemplate() {
  const res = await apiClient.get(`${BASE}/imports/template.csv`, {
    responseType: "blob",
  });
  return {
    blob: res.data,
    filename: filenameFrom(res.headers, "members-template.csv"),
  };
}

// Batch assignments: what happened to the batch of each member onboarding request.
export async function listBatchAssignments({ status, page, size } = {}) {
  const res = await apiClient.get(`${BASE}/batch-assignments`, {
    params: clean({ status, page, size }),
  });
  return res.data;
}

// Only TIMED_OUT, FAILED or REJECTED rows can be retried. Returns the new row.
export async function retryBatchAssignment(id) {
  const res = await apiClient.post(`${BASE}/batch-assignments/${seg(id)}/retry`);
  return res.data;
}

/* ───────── Public (no login) ───────── */

export async function lookupInvite(token) {
  const res = await apiClient.post(
    "/auth/public/invites/lookup",
    { token },
    { noAuth: true },
  );
  return res.data;
}

export async function signupWithInvite(body) {
  const res = await apiClient.post("/auth/public/invites/signup", body, {
    noAuth: true,
  });
  return res.data;
}

/* ───────── Person (STUDENT or TRAINER without organization) ───────── */

export async function listMyInvitations() {
  const res = await apiClient.get("/auth/me/invitations");
  return res.data;
}

export async function acceptInvitation(id) {
  const res = await apiClient.post(`/auth/me/invitations/${seg(id)}/accept`);
  return res.data;
}

export async function declineInvitation(id) {
  const res = await apiClient.post(`/auth/me/invitations/${seg(id)}/decline`);
  return res.data;
}

export async function redeemInviteLink(token) {
  const res = await apiClient.post("/auth/me/invitations/redeem-link", { token });
  return res.data;
}
