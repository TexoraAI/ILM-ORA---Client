// Turns server error text into plain words for staff: field names, validation phrases and status codes.
// Text inside {{...}} (template placeholders) is left alone.
const FIELDS = {
  contactEmail: "email", email: "email", adminEmail: "admin email", contactName: "contact name",
  contactPhone: "phone number", phone: "phone number", contactRole: "contact role", companyName: "company name",
  needSummary: "need summary", budgetRange: "budget range", companySize: "company size", currentTool: "current tool",
  learnersCount: "number of learners", trainersCount: "number of trainers", referrerName: "referrer name",
  lossReason: "loss reason", plannedPlan: "planned plan", plannedSeats: "planned seats",
  nextFollowUpAt: "next follow-up date", validUntil: "valid until date", amountPaise: "amount",
  discountPercent: "discount", planCode: "plan", contactId: "contact", ownerId: "owner", agentId: "agent",
  assigneeId: "assignee", demoUserId: "demo person", startsAt: "start time", meetingLink: "meeting link",
  trialDays: "trial days", dueAt: "due date", toStage: "stage",
};
const STATUSES = {
  PENDING_APPROVAL: "waiting for approval", DRAFT: "draft", SENT: "sent", PAID: "paid", WITHDRAWN: "withdrawn",
  SUPERSEDED: "replaced", EXPIRED: "expired", CONTACTED: "Contacted", QUALIFIED: "Qualified", PROPOSAL: "Proposal",
  NEGOTIATION: "Negotiation", WON: "Won", LOST: "Lost", DISQUALIFIED: "Disqualified", NO_SHOW: "no show",
  SCHEDULED: "scheduled", CANCELLED: "cancelled", NEW: "New", DEMO: "Demo",
};
const names = Object.keys(FIELDS).join("|");
const NAME_RE = new RegExp(`(^|[^\\w{.@-])(?:[a-zA-Z]+\\.)*(${names})(?![\\w}@])`, "g");
const STATUS_RE = new RegExp(`(^|[^\\w{])(${Object.keys(STATUSES).join("|")})(?![\\w}])`, "g");
const cap = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : text);

// One "field: validation phrase" part, for example "contactEmail: must be a well-formed email address".
function sentence(field, phrase) {
  const name = FIELDS[field];
  if (/well-formed email|valid email|invalid email/i.test(phrase)) return "Please enter a valid email";
  if (/must not be (blank|null|empty)|is required/i.test(phrase)) return `Please enter the ${name}`;
  const size = phrase.match(/size must be between (\d+) and (\d+)/i);
  if (size) return `${cap(name)} must be ${size[1]} to ${size[2]} characters long`;
  return `${cap(name)}: ${phrase}`;
}

export function plainWords(message) {
  if (typeof message !== "string" || !message) return message;
  const one = message.match(new RegExp(`^\\s*(?:[a-zA-Z]+\\.)*(${names})\\s*:?\\s+((?:must|is|size|invalid)\\b[^;,]*)$`, "i"));
  if (one && FIELDS[one[1]]) return sentence(one[1], one[2].trim());
  if (/must be a well-formed email address/i.test(message) && !message.includes(";")) return "Please enter a valid email";
  const out = message
    .replace(NAME_RE, (all, before, field) => `${before}${FIELDS[field]}`)
    .replace(STATUS_RE, (all, before, status) => `${before}${STATUSES[status]}`);
  return out === message ? message : cap(out);
}
