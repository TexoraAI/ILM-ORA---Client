// Quote enums, labels, limits, money and India-date helpers for the deal panel (task F5). Plain data and
// small functions, no JSX. Values come from backend_ref (QuoteStatus, QuoteService, PaymentLinkService,
// TrialService, ProvisionStatus).
// Tone names are turned into colors by leads.module.css (classes tone_gray, tone_blue, ...).

const has = (map, key) => Object.prototype.hasOwnProperty.call(map, key);

function fallbackLabel(value) {
  if (value === null || value === undefined || value === "") return "-";
  const text = String(value).replace(/_/g, " ").toLowerCase().trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "-";
}

// ----- statuses -----
export const QUOTE_STATUSES = Object.freeze({
  DRAFT: "DRAFT",
  SENT: "SENT",
  EXPIRED: "EXPIRED",
  WITHDRAWN: "WITHDRAWN",
  SUPERSEDED: "SUPERSEDED",
  PAID: "PAID",
  PENDING_APPROVAL: "PENDING_APPROVAL",
});

export const QUOTE_STATUS_LABELS = {
  DRAFT: "Draft",
  SENT: "Sent",
  EXPIRED: "Expired",
  WITHDRAWN: "Withdrawn",
  SUPERSEDED: "Superseded",
  PAID: "Paid",
  PENDING_APPROVAL: "Waiting for approval",
};

export const QUOTE_STATUS_TONES = {
  DRAFT: "indigo",
  SENT: "blue",
  EXPIRED: "amber",
  WITHDRAWN: "gray",
  SUPERSEDED: "gray",
  PAID: "green",
  PENDING_APPROVAL: "amber",
};

export function quoteStatusLabel(value) {
  return has(QUOTE_STATUS_LABELS, value) ? QUOTE_STATUS_LABELS[value] : fallbackLabel(value);
}

export function quoteStatusTone(value) {
  return has(QUOTE_STATUS_TONES, value) ? QUOTE_STATUS_TONES[value] : "gray";
}

// ----- plans (TRIAL is rejected by the server for quotes) -----
export const PLAN_CODES = ["STARTER", "GROWTH"];

export const PLAN_LABELS = {
  STARTER: "Starter",
  GROWTH: "Growth",
};

export function planLabel(value) {
  const key = typeof value === "string" ? value.trim().toUpperCase() : "";
  return has(PLAN_LABELS, key) ? PLAN_LABELS[key] : fallbackLabel(value);
}

// "growth" -> "GROWTH" when it is a quotable plan, otherwise "".
export function matchPlanCode(value) {
  const key = typeof value === "string" ? value.trim().toUpperCase() : "";
  return PLAN_CODES.includes(key) ? key : "";
}

// ----- limits (QuoteService, TrialService) -----
export const SEATS_MIN = 1;
export const SEATS_MAX = 100000;
export const AMOUNT_MIN_PAISE = 1;
export const AMOUNT_MAX_PAISE = 10000000000; // 10,000,000,000 paise = 100,000,000 rupees
export const NOTES_MAX = 1000;
export const SEND_NOTE_MAX = 1000;
export const VALID_DAYS_MAX = 90;
export const TRIAL_DAYS_MIN = 1;
export const TRIAL_DAYS_MAX = 30;
export const TRIAL_DAYS_DEFAULT = 14;

// Lead stages that allow each action (QuoteService CREATE_STAGES / SEND_STAGES, PaymentLinkService STAGES,
// TrialService).
export const QUOTE_CREATE_STAGES = ["DEMO", "PROPOSAL", "NEGOTIATION"];
export const QUOTE_SEND_STAGES = ["PROPOSAL", "NEGOTIATION"];
export const PAYMENT_LINK_STAGES = ["PROPOSAL", "NEGOTIATION"];
export const TRIAL_STAGE = "DEMO";

// ----- provisioning status (only used to word the start-trial answer) -----
export const PROVISION_STATUS_LABELS = {
  PENDING: "queued",
  RUNNING: "running",
  DONE: "done",
  FAILED: "failed",
  NEEDS_REVIEW: "needs review",
};

export function provisionStatusLabel(value) {
  return has(PROVISION_STATUS_LABELS, value) ? PROVISION_STATUS_LABELS[value] : fallbackLabel(value).toLowerCase();
}

// ----- money: string arithmetic only, no floating point -----

// Reads what a person typed in rupees. Returns { paise, error }. Exactly one of them is set.
// "1499.5" -> 149950, "1,499" -> 149900, "0.01" -> 1. At most 2 decimals; 1 to 10,000,000,000 paise.
export function parseRupees(input) {
  let text = typeof input === "string" ? input.trim() : "";
  if (!text) return { paise: null, error: "Enter the amount in rupees" };
  if (text.charAt(0) === "\u20B9") text = text.slice(1).trim(); // a leading rupee sign is allowed
  text = text.replace(/,/g, "");
  if (!/^(\d+\.?\d*|\.\d+)$/.test(text)) {
    return { paise: null, error: "Enter the amount as a number, for example 1499.50" };
  }
  const dot = text.indexOf(".");
  const wholeRaw = dot === -1 ? text : text.slice(0, dot);
  const decimals = dot === -1 ? "" : text.slice(dot + 1);
  if (decimals.length > 2) return { paise: null, error: "Use at most 2 decimal places (paise)" };
  const whole = wholeRaw.replace(/^0+/, "") || "0";
  const fraction = (decimals + "00").slice(0, 2);
  const digits = (whole + fraction).replace(/^0+/, "") || "0";
  // 11 digits is the longest allowed value (10000000000); anything longer is too big before any Number().
  if (digits.length > 11) return { paise: null, error: "The amount is too large (maximum \u20B91,00,00,000)" };
  const paise = Number(digits);
  if (paise < AMOUNT_MIN_PAISE) return { paise: null, error: "The amount must be more than zero" };
  if (paise > AMOUNT_MAX_PAISE) return { paise: null, error: "The amount is too large (maximum \u20B91,00,00,000)" };
  return { paise, error: "" };
}

// "1499.5" -> 149950, or null when the text is not a valid amount.
export function rupeesToPaise(input) {
  return parseRupees(input).paise;
}

// 149950 -> "1499.50" (plain digits for an input field; the screen shows the server's amountDisplay).
// Not a whole number (or negative) -> "".
export function paiseToRupees(paise) {
  if (typeof paise !== "number" || !Number.isFinite(paise) || paise < 0 || Math.floor(paise) !== paise) return "";
  const digits = String(paise).padStart(3, "0");
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

// Fallback display with Indian digit grouping when the server sent no amountDisplay: 149950 -> "₹1,499.50".
export function paiseToDisplay(paise) {
  const plain = paiseToRupees(paise);
  if (!plain) return "-";
  const [whole, fraction] = plain.split(".");
  let grouped = whole;
  if (whole.length > 3) {
    const head = whole.slice(0, -3);
    const tail = whole.slice(-3);
    grouped = `${head.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${tail}`;
  }
  return `\u20B9${grouped}.${fraction}`;
}

// ----- dates: India time (Asia/Kolkata) -----
const IST_ZONE = "Asia/Kolkata";

// Today in India as "YYYY-MM-DD".
export function todayIst() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: IST_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type) => {
    const part = parts.find((p) => p.type === type);
    return part ? part.value : "";
  };
  return `${get("year")}-${get("month")}-${get("day")}`;
}

// Today in India plus n days (n may be 0 or negative) as "YYYY-MM-DD".
export function addDaysIst(n) {
  const [y, m, d] = todayIst().split("-").map(Number);
  const moved = new Date(Date.UTC(y, m - 1, d + Math.trunc(Number(n) || 0)));
  return moved.toISOString().slice(0, 10);
}

const WHEN_OPTIONS = {
  timeZone: IST_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
};

// The server sends LocalDateTime without a zone ("2026-11-20T10:30:00"). It is read here as India time
// (the server clock is assumed to run in IST). A value that carries Z or an offset is converted properly.
// Returns a Date or null.
export function parseServerDateTime(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  let text = value.trim().replace(" ", "T");
  // keep at most 3 fraction digits (Java may send nanoseconds)
  text = text.replace(/(\.\d{3})\d+/, "$1");
  if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(text)) text += "+05:30";
  const d = new Date(text);
  return Number.isNaN(d.getTime()) ? null : d;
}

// "20 Nov 2026, 04:30 pm IST", or "-" when empty or unreadable.
export function formatWhenIst(value) {
  const d = parseServerDateTime(value);
  if (!d) return "-";
  return `${d.toLocaleString("en-IN", WHEN_OPTIONS)} IST`;
}

// A plain date "2026-12-31" -> "31 Dec 2026" (no time zone shift). Empty or unreadable -> "-".
export function formatDateOnly(value) {
  if (typeof value !== "string") return "-";
  const m = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "-";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN", { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric" });
}

// True when a server date-time is in the past (unreadable -> false).
export function isPastIst(value) {
  const d = parseServerDateTime(value);
  return d ? d.getTime() <= Date.now() : false;
}

// ----- contacts (the panel passes the lead's contacts after normalizeContact from ContactsPanel) -----
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // same shape as TrialService

const contactList = (contacts) =>
  (Array.isArray(contacts) ? contacts : []).filter((c) => c && c.id !== undefined && c.id !== null && c.id !== "");

// Contacts that can receive a quote or a payment link email: an email address and not unsubscribed.
export function mailableContacts(contacts) {
  return contactList(contacts).filter((c) => typeof c.email === "string" && c.email.trim() !== "" && c.unsubscribed !== true);
}

// Contacts that can become the first admin of a trial organization: a valid email address.
export function trialContacts(contacts) {
  return contactList(contacts).filter((c) => typeof c.email === "string" && EMAIL_RE.test(c.email.trim()));
}

// The primary contact when it is in the list, else the first one, else "".
export function defaultContactId(list) {
  const items = contactList(list);
  const primary = items.find((c) => c.isPrimary === true);
  const pick = primary || items[0];
  return pick ? String(pick.id) : "";
}

// "Asha Rao (asha@example.com), primary"
export function contactLabel(c) {
  const name = (c && c.fullName ? String(c.fullName).trim() : "") || "Unnamed contact";
  const email = c && c.email ? String(c.email).trim() : "";
  const extras = [];
  if (c && c.isPrimary === true) extras.push("primary");
  if (c && c.unsubscribed === true) extras.push("unsubscribed");
  return `${name}${email ? ` (${email})` : ""}${extras.length ? `, ${extras.join(", ")}` : ""}`;
}
