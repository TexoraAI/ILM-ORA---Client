// Sales lead API calls for the staff area. apiClient already adds the "/api" base and the token,
// so paths here start at "/auth/sales". Errors are NOT caught here: the screens turn them into
// messages with getApiErrorMessage(error). createLead keeps the axios error intact so the caller
// can read the 409 "matches" (see getDuplicateMatches).
import apiClient from "@/services/apiClient";
import { plainWords } from "../shared/plainWords";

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

// GET /auth/sales/leads -> { content, page, size, totalElements, totalPages }
// params: stage, ownerId, source, priority, unassigned, q, page, size
export async function listLeads(params) {
  const res = await apiClient.get(`${SALES_PATH}/leads`, { params: cleanParams(params) });
  return res.data;
}

// GET /auth/sales/owners (managers only) -> [{ id, name, roleCodes, openLeadCount }]
export async function listOwners() {
  const res = await apiClient.get(`${SALES_PATH}/owners`);
  return res.data;
}

// POST /auth/sales/leads, with ?keepBoth=true to create even when a duplicate exists.
// Resolves with the created lead. On a duplicate the server answers 409 { matches: [...] }
// and the axios error is thrown as it is.
export async function createLead(body, { keepBoth = false } = {}) {
  const res = await apiClient.post(`${SALES_PATH}/leads`, body, {
    params: keepBoth ? { keepBoth: "true" } : undefined,
  });
  return res.data;
}

// Returns the duplicate list ([{ id, companyName, stage, ownerName }]) when the error is the
// duplicate 409, otherwise null. Other 409s (a lost lock, a constraint) carry no "matches".
export function getDuplicateMatches(error) {
  const res = error?.response;
  if (!res || res.status !== 409) return null;
  const matches = res.data?.matches;
  return Array.isArray(matches) && matches.length > 0 ? matches : null;
}

// ---------------------------------------------------------------------------------------------
// F3b additions: one lead (details, contacts, activities, stage, assign, merge).
// Errors are not caught here; the screens read them with the helpers at the bottom.
// ---------------------------------------------------------------------------------------------

const leadPath = (id) => `${SALES_PATH}/leads/${encodeURIComponent(String(id))}`;

// GET /auth/sales/leads/{id} -> lead fields + contacts + latest 200 activities (404 = not found or no access)
export async function getLead(id) {
  const res = await apiClient.get(leadPath(id));
  return res.data;
}

// PATCH /auth/sales/leads/{id}: a key that is present is changed (null clears it), an absent key is kept. No version field.
export async function updateLead(id, partialBody) {
  const res = await apiClient.patch(leadPath(id), partialBody);
  return res.data;
}

// POST /auth/sales/leads/{id}/contacts -> the created contact
export async function addContact(id, body) {
  const res = await apiClient.post(`${leadPath(id)}/contacts`, body);
  return res.data;
}

// PATCH /auth/sales/leads/{id}/contacts/{contactId} -> the changed contact
export async function updateContact(id, contactId, body) {
  const res = await apiClient.patch(`${leadPath(id)}/contacts/${encodeURIComponent(String(contactId))}`, body);
  return res.data;
}

// DELETE /auth/sales/leads/{id}/contacts/{contactId} -> 204
export async function deleteContact(id, contactId) {
  const res = await apiClient.delete(`${leadPath(id)}/contacts/${encodeURIComponent(String(contactId))}`);
  return res.data;
}

// POST /auth/sales/leads/{id}/activities { kind, body, twoWay } -> the created activity
export async function addActivity(id, body) {
  const res = await apiClient.post(`${leadPath(id)}/activities`, body);
  return res.data;
}

// POST /auth/sales/leads/{id}/stage { toStage, lossReason, note } -> the lead detail
export async function moveStage(id, body) {
  const res = await apiClient.post(`${leadPath(id)}/stage`, body);
  return res.data;
}

// POST /auth/sales/leads/{id}/assign { ownerId } (managers only) -> the lead detail
export async function assignLead(id, ownerId) {
  const res = await apiClient.post(`${leadPath(id)}/assign`, { ownerId });
  return res.data;
}

// POST /auth/sales/leads/{id}/merge { intoLeadId } (managers only): this lead is merged INTO the other one.
export async function mergeLead(id, intoLeadId) {
  const res = await apiClient.post(`${leadPath(id)}/merge`, { intoLeadId });
  return res.data;
}

// ----- error helpers (the server answers { message } for every error) -----

export function getErrorStatus(error) {
  const status = error?.response?.status;
  return typeof status === "number" ? status : 0;
}

// Any 409 (a stale record, a duplicate email, a constraint).
export function isConflictError(error) {
  return getErrorStatus(error) === 409;
}

// Only this 409 means "reload the record": the message starts with the text below. Every other 409
// (for example "A contact with this email already exists on this lead") shows its message only.
export const STALE_CONFLICT_PREFIX = "This record was changed by someone else";
export function isStaleConflict(error) {
  return isConflictError(error) && getServerMessage(error).startsWith(STALE_CONFLICT_PREFIX);
}

// The server message as it is (up to 600 characters). getApiErrorMessage hides messages over 160
// characters, but the stage answer can list many missing items, so the screens use this one first.
export function getServerMessage(error) {
  const message = error?.response?.data?.message;
  if (typeof message === "string" && message.trim()) return plainWords(message.trim().slice(0, 600));
  return "";
}

// A 400 from POST /stage is { message: "Cannot move from A to B. Missing: x; y; z" }.
// Returns { items: ["x","y","z"], text } where items is empty when the message has no "Missing:" part.
export function parseMissingRequirements(error) {
  if (getErrorStatus(error) !== 400) return { items: [], text: "" };
  const text = getServerMessage(error);
  const marker = "Missing:";
  const at = text.indexOf(marker);
  if (at === -1) return { items: [], text };
  const items = text
    .slice(at + marker.length)
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);
  return { items, text };
}
