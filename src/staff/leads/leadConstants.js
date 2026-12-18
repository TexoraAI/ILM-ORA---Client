// Lead enums, display labels and tone names for the staff leads screens. Plain data, no JSX.
// The values below come from the F3a task notes. backend_ref only carries the DTO records (the
// enum classes themselves were not in it), so nothing here is contradicted but it is not
// confirmed by the Java source either.
// Tone names are turned into colors by leads.module.css (classes tone_blue, tone_green, ...).

export const LEAD_STAGES = Object.freeze({
  NEW: "NEW",
  CONTACTED: "CONTACTED",
  QUALIFIED: "QUALIFIED",
  DEMO: "DEMO",
  PROPOSAL: "PROPOSAL",
  NEGOTIATION: "NEGOTIATION",
  WON: "WON",
  LOST: "LOST",
  DISQUALIFIED: "DISQUALIFIED",
});

// Pipeline order, used for the stage tabs.
export const STAGE_ORDER = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "DEMO",
  "PROPOSAL",
  "NEGOTIATION",
  "WON",
  "LOST",
  "DISQUALIFIED",
];

export const STAGE_LABELS = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  DEMO: "Demo",
  PROPOSAL: "Proposal",
  NEGOTIATION: "Negotiation",
  WON: "Won",
  LOST: "Lost",
  DISQUALIFIED: "Disqualified",
};

export const STAGE_TONES = {
  NEW: "blue",
  CONTACTED: "indigo",
  QUALIFIED: "teal",
  DEMO: "violet",
  PROPOSAL: "amber",
  NEGOTIATION: "orange",
  WON: "green",
  LOST: "red",
  DISQUALIFIED: "gray",
};

export const LEAD_PRIORITIES = Object.freeze({
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
});

export const PRIORITY_ORDER = ["LOW", "MEDIUM", "HIGH"];

export const PRIORITY_LABELS = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export const PRIORITY_TONES = {
  LOW: "gray",
  MEDIUM: "amber",
  HIGH: "red",
};

export const LEAD_SOURCES = Object.freeze({
  WEBSITE_DEMO: "WEBSITE_DEMO",
  WEBSITE_CONTACT: "WEBSITE_CONTACT",
  MANUAL: "MANUAL",
  REFERRAL: "REFERRAL",
  CSV_IMPORT: "CSV_IMPORT",
});

export const SOURCE_ORDER = [
  "WEBSITE_DEMO",
  "WEBSITE_CONTACT",
  "MANUAL",
  "REFERRAL",
  "CSV_IMPORT",
];

export const SOURCE_LABELS = {
  WEBSITE_DEMO: "Website demo",
  WEBSITE_CONTACT: "Website contact",
  MANUAL: "Manual",
  REFERRAL: "Referral",
  CSV_IMPORT: "CSV import",
};

// The only sources a staff member may choose when creating a lead by hand.
export const MANUAL_SOURCES = ["MANUAL", "REFERRAL"];

const has = (map, key) => Object.prototype.hasOwnProperty.call(map, key);

// Unknown value from the server: "SOME_VALUE" -> "Some value". Empty -> an em dash.
function fallbackLabel(value) {
  if (value === null || value === undefined || value === "") return "—";
  const text = String(value).replace(/_/g, " ").toLowerCase().trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "—";
}

export function isStage(value) {
  return typeof value === "string" && has(LEAD_STAGES, value);
}

export function isSource(value) {
  return typeof value === "string" && has(LEAD_SOURCES, value);
}

export function isPriority(value) {
  return typeof value === "string" && has(LEAD_PRIORITIES, value);
}

export function stageLabel(value) {
  return has(STAGE_LABELS, value) ? STAGE_LABELS[value] : fallbackLabel(value);
}

export function sourceLabel(value) {
  return has(SOURCE_LABELS, value) ? SOURCE_LABELS[value] : fallbackLabel(value);
}

export function priorityLabel(value) {
  return has(PRIORITY_LABELS, value) ? PRIORITY_LABELS[value] : fallbackLabel(value);
}

export function stageTone(value) {
  return has(STAGE_TONES, value) ? STAGE_TONES[value] : "gray";
}

export function priorityTone(value) {
  return has(PRIORITY_TONES, value) ? PRIORITY_TONES[value] : "gray";
}

// ---------------------------------------------------------------------------------------------
// F3b additions: activity kinds, loss reasons and the stage moves the lead screen may offer.
// Values come from backend_ref (ActivityKind, LossReason, LeadStage, LeadStageService).
// ---------------------------------------------------------------------------------------------

// Every kind the server can send in a timeline.
export const ACTIVITY_LABELS = {
  CALL: "Call",
  EMAIL: "Email",
  MEETING: "Meeting",
  NOTE: "Note",
  STAGE_CHANGE: "Stage change",
  ASSIGNMENT: "Assignment",
  SYSTEM: "System",
  FORM_SUBMISSION: "Form submission",
};

// The kinds a person may add by hand (POST /leads/{id}/activities). The others are written by the server.
export const MANUAL_ACTIVITY_KINDS = ["CALL", "EMAIL", "MEETING", "NOTE"];

// Kinds that can be a two-way conversation (the "Two-way conversation" checkbox).
export const TWO_WAY_ACTIVITY_KINDS = ["CALL", "EMAIL", "MEETING"];

export function activityLabel(value) {
  return has(ACTIVITY_LABELS, value) ? ACTIVITY_LABELS[value] : fallbackLabel(value);
}

export const LOSS_REASON_ORDER = [
  "PRICE",
  "COMPETITOR",
  "NO_BUDGET",
  "NO_RESPONSE",
  "TIMING",
  "NOT_A_FIT",
  "SPAM",
  "DUPLICATE",
  "OTHER",
];

export const LOSS_REASON_LABELS = {
  PRICE: "Price",
  COMPETITOR: "Went with a competitor",
  NO_BUDGET: "No budget",
  NO_RESPONSE: "No response",
  TIMING: "Bad timing",
  NOT_A_FIT: "Not a fit",
  SPAM: "Spam",
  DUPLICATE: "Duplicate",
  OTHER: "Other",
  // set by call logging only; not in LOSS_REASON_ORDER, so not pickable by hand
  UNREACHABLE: "Could not be reached",
  NOT_INTERESTED: "Not interested",
};

export function lossReasonLabel(value) {
  return has(LOSS_REASON_LABELS, value) ? LOSS_REASON_LABELS[value] : fallbackLabel(value);
}

// The pipeline stages a lead moves through, in order (WON, LOST and DISQUALIFIED are closed).
export const OPEN_STAGES = ["NEW", "CONTACTED", "QUALIFIED", "DEMO", "PROPOSAL", "NEGOTIATION"];

export const CLOSING_STAGES = ["LOST", "DISQUALIFIED"];

export function isOpenStage(stage) {
  return OPEN_STAGES.includes(stage);
}

// WON, LOST and DISQUALIFIED.
export function isClosedStage(stage) {
  return stage === "WON" || stage === "LOST" || stage === "DISQUALIFIED";
}

// The stage choices the screen may OFFER. The server still decides (exit rules, ownership).
// - open stage: one step forward (never WON), LOST, DISQUALIFIED, and one step back (managers only)
// - LOST / DISQUALIFIED: back to NEW (managers only)
// - WON, or an unknown stage: nothing
// WON is never a target.
export function allowedStageTargets(stage, { isManager = false } = {}) {
  const targets = [];
  const index = OPEN_STAGES.indexOf(stage);
  if (index !== -1) {
    if (index + 1 < OPEN_STAGES.length) targets.push(OPEN_STAGES[index + 1]);
    if (isManager && index > 0) targets.push(OPEN_STAGES[index - 1]);
    targets.push("LOST", "DISQUALIFIED");
    return targets;
  }
  if (CLOSING_STAGES.includes(stage) && isManager) return ["NEW"];
  return targets;
}

// ----- Interest (the product a lead asked about). Same codes as the staff products. -----
export const INTEREST_ORDER = [
  "LMS", "REQUEST_FOR_TEACHING", "CUSTOMIZE_TRAINING", "CORPORATE_TRAINING",
  "WORKSPACE", "CALENDRY", "WORKSHOP", "CUSTOM",
];

export const INTEREST_LABELS = {
  LMS: "LMS",
  REQUEST_FOR_TEACHING: "Request for teaching",
  CUSTOMIZE_TRAINING: "Customize training",
  CORPORATE_TRAINING: "Corporate training",
  WORKSPACE: "Workspace",
  CALENDRY: "Calendry",
  WORKSHOP: "Workshop",
  CUSTOM: "Custom",
};

export const TEACHING_INTEREST = "REQUEST_FOR_TEACHING";

// An empty interest is shown as "-" by the screens.
export function interestLabel(value) {
  if (!value) return "";
  return INTEREST_LABELS[value] || String(value);
}

export function isTeachingLead(lead) {
  return Boolean(lead) && lead.interest === TEACHING_INTEREST;
}
