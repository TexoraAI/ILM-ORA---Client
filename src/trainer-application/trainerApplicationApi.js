// Trainer application API calls. apiClient already adds the "/api" base and the token, so the
// paths here have NO "/api" prefix. Errors are NOT caught here: the callers decide what to do.
// This file also holds the few small pure helpers that the trainer screens share.
import apiClient from "@/services/apiClient";

const APPLICATION_PATH = "/auth/trainer/application";

// GET /auth/trainer/application -> ApplicationView
export async function getApplication() {
  const res = await apiClient.get(APPLICATION_PATH);
  return res.data;
}

// PUT /auth/trainer/application { skills, experience, resumeUrl, linkedinUrl, demoUrl, version? } -> ApplicationView
export async function saveApplication(body) {
  const res = await apiClient.put(APPLICATION_PATH, body);
  return res.data;
}

// POST /auth/trainer/application/submit { version } -> ApplicationView (status PENDING)
export async function submitApplication(version) {
  const res = await apiClient.post(`${APPLICATION_PATH}/submit`, { version });
  return res.data;
}

// POST /auth/trainer/application/acknowledge-approval -> ApplicationView
export async function acknowledgeApproval() {
  const res = await apiClient.post(`${APPLICATION_PATH}/acknowledge-approval`);
  return res.data;
}

// GET /auth/skills -> [{ code, name }]
export async function listSkills() {
  const res = await apiClient.get("/auth/skills");
  return res.data;
}

// ---------------------------------------------------------------------------------------------
// Small shared helpers
// ---------------------------------------------------------------------------------------------

export const STALE_PREFIX = "This record was changed by someone else";

export function getStatus(error) {
  const status = error?.response?.status;
  return typeof status === "number" ? status : 0;
}

// The server message as it is (up to 600 characters), or "".
export function getServerMessage(error) {
  const message = error?.response?.data?.message;
  return typeof message === "string" && message.trim() ? message.trim().slice(0, 600) : "";
}

// "Cannot submit. Missing: a; b" -> ["a", "b"]. Empty list when the message has no "Missing:" part.
export function parseMissing(message) {
  const text = String(message || "");
  const marker = "Missing:";
  const at = text.indexOf(marker);
  if (at === -1) return [];
  return text
    .slice(at + marker.length)
    .split("; ")
    .map((part) => part.trim().replace(/[.;]+$/, ""))
    .filter(Boolean);
}

// Links the trainer typed are user supplied: only http:// and https:// may become a real link.
export function isHttpUrl(value) {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim());
}

// Plain English text for every journey step and state. Labels and wording are ours (the server
// sends only key and state).
const LABELS = {
  APPLY: "Apply",
  REVIEW: "Review",
  APPROVAL: "Approval",
  BATCH: "Batch assignment",
  CONTENT: "Create content",
};
const ORDER = ["APPLY", "REVIEW", "APPROVAL", "BATCH", "CONTENT"];

const DESCRIPTIONS = {
  APPLY: {
    DONE: "Your application has been sent.",
    CURRENT: "Tell us about your skills and experience.",
    LOCKED: "Fill in your trainer profile.",
    BLOCKED: "Not available.",
  },
  REVIEW: {
    DONE: "A reviewer has looked at your application.",
    CURRENT: "A reviewer is looking at your application.",
    LOCKED: "Starts after you submit your application.",
    BLOCKED: "Not available.",
  },
  APPROVAL: {
    DONE: "You are approved.",
    CURRENT: "Waiting for the reviewer's decision.",
    LOCKED: "Comes after the review.",
    BLOCKED: "Your application was not approved, so this step is closed.",
  },
  BATCH: {
    DONE: "You have been assigned to a batch.",
    CURRENT: "Our team will assign you to a batch and we will email you.",
    LOCKED: "Opens after you are approved.",
    BLOCKED: "Not available because your application was not approved.",
  },
  CONTENT: {
    DONE: "You can create content.",
    CURRENT: "You can create content for your batch.",
    LOCKED: "Opens after you are assigned to a batch.",
    BLOCKED: "Not available because your application was not approved.",
  },
};

// When the server sends no usable journey, build the same table from the status.
function fallbackJourney(status) {
  const states =
    status === "PENDING"
      ? ["DONE", "CURRENT", "LOCKED", "LOCKED", "LOCKED"]
      : status === "REJECTED"
        ? ["DONE", "DONE", "BLOCKED", "BLOCKED", "BLOCKED"]
        : status === "APPROVED"
          ? ["DONE", "DONE", "DONE", "CURRENT", "LOCKED"]
          : ["CURRENT", "LOCKED", "LOCKED", "LOCKED", "LOCKED"];
  return ORDER.map((key, i) => ({ key, state: states[i] }));
}

// application (ApplicationView) -> steps for <GettingStarted>
export function journeyToSteps(application) {
  const raw = Array.isArray(application?.journey) ? application.journey : [];
  const valid = raw.filter((j) => j && typeof j.key === "string");
  const journey = valid.length > 0 ? valid : fallbackJourney(application?.status);
  return journey.map((j) => {
    const state = ["DONE", "CURRENT", "LOCKED", "BLOCKED"].includes(j.state) ? j.state : "LOCKED";
    const text = DESCRIPTIONS[j.key] ? DESCRIPTIONS[j.key][state] : "";
    let description = text;
    if (j.key === "APPLY" && state === "CURRENT" && application?.status === "CHANGES_REQUESTED") {
      description = "Update your application as the reviewer asked, then submit it again.";
    }
    return { key: j.key, label: LABELS[j.key] || j.key, description, state };
  });
}
