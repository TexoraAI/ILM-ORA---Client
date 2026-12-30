// One clear message for every server error (contract 1.2).
const BY_CODE = {
  PERMISSION_OFF: "This action is switched off. Ask your Admin.",
  ROLE_NOT_ALLOWED: "Your role cannot do this.",
  ACCOUNT_DEACTIVATED: "This account is deactivated.",
  NOT_FOUND: "This was not found. It may have changed, or you cannot see it.",
  ALREADY_DECIDED: "This was already decided. Reload the page.",
  DUPLICATE: "This already exists or was already sent.",
  IN_USE: "This is in use, so it cannot be deleted. You can archive it.",
  SIMILAR_NAME: "A similar name already exists.",
  BANK_NOT_READY: "The question bank is not ready yet. Try again in a few minutes.",
  DOMAIN_WARNING: "Check the domain before you approve.",
  TEAM_FULL: "That team is full.",
  NO_SEAT: "No invite seat is left.",
  LOCKED: "This is locked right now.",
  MODULE_ALREADY_GIVEN: "That module is already given to another intern.",
  AUTH_UNAVAILABLE: "The sign-in service is not available. Try again soon with the same email.",
  AI_UNAVAILABLE: "The AI service is not available. Try again soon.",
  FILE_UNAVAILABLE: "The file service is not available. Try again soon.",
};
const BY_STATUS = {
  401: "Please sign in again.",
  403: "You do not have access to this.",
  404: "This was not found.",
  409: "This changed. Reload and try again.",
  503: "A service is not available. Try again soon.",
};
// 400 VALIDATION_FAILED with details.field (contract 11E). null for any other error.
const FIELDS = { name: "Name", names: "Names", family: "Family", domain: "Domain", skills: "Skills", passMark: "Pass mark", competencyIds: "Competencies", capacity: "Capacity", startDate: "Start date" };
export function fieldError(e) {
  const { code, details, message } = e?.response?.data || {};
  if (code !== "VALIDATION_FAILED" || !details?.field) return null;
  const field = String(details.field).split(/[.[]/)[0]; // "skills[1].name" -> "skills"
  return { field, text: `${FIELDS[field] || details.field}: ${message || "this value is not allowed."}` };
}
export function errorText(e) {
  const invalid = fieldError(e);
  if (invalid) return invalid.text;
  const { status, data } = e?.response || {};
  return BY_CODE[data?.code] || (status !== 500 && data?.message) || BY_STATUS[status] || "That did not work. Try again.";
}
