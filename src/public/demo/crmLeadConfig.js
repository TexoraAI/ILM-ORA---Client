/**
 * CRM lead fields for the public Contact (sales) and Request demo forms.
 *
 * Everything here is used only when NEXT_PUBLIC_CRM_LEAD_FORM === "true".
 * With the flag off (the default) DemoRequestForm never reads this module's
 * helpers, so the forms behave exactly as before.
 *
 * Source of the lists and wording: docs/ILM_ORA_flow_demo_FINAL_spec.html
 * (IND, INT, FIELDS). Backend interest codes: CRM Step 2 report,
 * "What the frontend needs to know".
 *
 * NEXT_PUBLIC_* values are inlined at build time: change the flag, rebuild.
 */

export const CRM_LEAD_FORM_ENABLED =
  (process.env.NEXT_PUBLIC_CRM_LEAD_FORM || "").trim() === "true";

/* ── Limits (industry/currentTool match LeadDraftFactory limits used by the form) ── */
export const CRM_LIMITS = {
  industry: 100,
  answerOther: 150,
  needSummary: 4000,
};

export const TEACHING = "REQUEST_FOR_TEACHING";
export const CUSTOM = "CUSTOM";
export const INDUSTRY_OTHER = "Other";
export const ANSWER_CUSTOM = "Custom"; // the demo's extra select option

/* ── Industry (demo IND) ── */
export const INDUSTRIES = [
  "Education: school",
  "Education: college / university",
  "Education: coaching / training institute",
  "Corporate / IT",
  "Healthcare",
  "Banking and finance",
  "Manufacturing",
  "Retail / e-commerce",
  "Hospitality",
  "Consulting / professional services",
  "Government / public sector",
  "Non-profit / NGO",
  "Media / publishing",
  "Other",
];

/* ── Interest (demo INT): label shown, backend code sent ── */
export const INTERESTS = [
  { code: "LMS", label: "LMS" },
  { code: "REQUEST_FOR_TEACHING", label: "Request for Teaching" },
  { code: "CUSTOMIZE_TRAINING", label: "Customize Training" },
  { code: "CORPORATE_TRAINING", label: "Corporate Training" },
  { code: "WORKSPACE", label: "Workspace" },
  { code: "CALENDRY", label: "Calendry" },
  { code: "WORKSHOP", label: "Workshop" },
  { code: "CUSTOM", label: "Custom" },
];

const INTEREST_BY_CODE = Object.fromEntries(INTERESTS.map((i) => [i.code, i]));

/* ── Per-interest questions (demo FIELDS) ──
   type "text"   : free text
   type "select" : options + "Custom" (shows a text box), as in the demo
   type "chips"  : several checkboxes
   The demo's "How did you hear about us?" is not repeated here: the form
   already has that question (the optional "campaign" field). */
const SIZE = ["1 – 10", "11 – 50", "51 – 200", "201 – 1,000", "1,000+"];
const MODE = ["Online (live)", "On-site", "Hybrid"];
const START = [
  "Immediately",
  "Within 1 month",
  "1 – 3 months",
  "3 – 6 months",
  "Just exploring",
];

export const INTEREST_QUESTIONS = {
  LMS: [
    { key: "learners", label: "Number of learners", type: "select", options: SIZE },
    {
      key: "currentLms",
      label: "Current LMS / tool",
      type: "select",
      options: [
        "Moodle", "Google Classroom", "Canvas", "Blackboard", "TalentLMS",
        "Microsoft Teams", "Manual (Excel / WhatsApp)", "No LMS yet",
      ],
    },
    { key: "start", label: "Preferred start date", type: "select", options: START },
    {
      key: "lmsFeatures",
      label: "LMS features you need",
      type: "chips",
      options: [
        "Course creation", "Live classes", "Quizzes & assessments",
        "Attendance tracking", "Certificates", "Reports & analytics",
      ],
    },
  ],
  REQUEST_FOR_TEACHING: [
    { key: "subject", label: "Subject / expertise", type: "text" },
    {
      key: "experience",
      label: "Teaching experience",
      type: "select",
      options: ["0 – 2 years", "3 – 5 years", "6 – 10 years", "10+ years"],
    },
    { key: "portfolio", label: "LinkedIn / portfolio link", type: "text" },
  ],
  CUSTOMIZE_TRAINING: [
    { key: "topic", label: "Training topic", type: "text" },
    { key: "teamSize", label: "Team size", type: "select", options: SIZE },
    { key: "mode", label: "Training mode", type: "select", options: MODE },
    { key: "start", label: "Preferred start date", type: "select", options: START },
  ],
  CORPORATE_TRAINING: [
    { key: "topic", label: "Training topic / skill area", type: "text" },
    { key: "employees", label: "Employees to train", type: "select", options: SIZE },
    { key: "mode", label: "Training mode", type: "select", options: MODE },
    { key: "start", label: "Preferred start date", type: "select", options: START },
  ],
  WORKSPACE: [
    { key: "teamSize", label: "Team size", type: "select", options: SIZE },
    {
      key: "meetingTool",
      label: "Current meeting tool",
      type: "select",
      options: ["Zoom", "Google Meet", "Microsoft Teams", "Webex", "None"],
    },
    {
      key: "wsFeatures",
      label: "Features you need",
      type: "chips",
      options: ["Live sessions", "Recordings", "Whiteboard", "Attendance tracking", "Meeting notes"],
    },
  ],
  CALENDRY: [
    { key: "teamSize", label: "Team size", type: "select", options: SIZE },
    {
      key: "schedTool",
      label: "Current scheduling tool",
      type: "select",
      options: ["Google Calendar", "Outlook Calendar", "Calendly", "Manual (WhatsApp / Excel)", "None"],
    },
    {
      key: "calFeatures",
      label: "Features you need",
      type: "chips",
      options: ["Class scheduling", "Booking links", "Reminders", "Calendar sync", "Team availability"],
    },
  ],
  WORKSHOP: [
    { key: "topic", label: "Workshop topic", type: "text" },
    { key: "participants", label: "Number of participants", type: "select", options: SIZE },
    { key: "format", label: "Workshop format", type: "select", options: MODE },
    { key: "date", label: "Preferred date", type: "select", options: START },
  ],
  CUSTOM: [{ key: "start", label: "Preferred start date", type: "select", options: START }],
};

/* ── State ── */
export const EMPTY_CRM = {
  industry: "",
  industryOther: "",
  interest: "",
  customNeed: "",
  answers: {}, // key -> string | string[]
  answerOther: {}, // key -> text typed after choosing "Custom"
};

export function isTeaching(crm) {
  return crm.interest === TEACHING;
}

/* ── Text carried in needSummary ──
   The demo flattens these answers into one "Question: answer; ..." string. The
   existing request has no structured field for them, so they are appended to
   needSummary, one "Question: answer" per line, after whatever the person typed. */
function answerText(crm, q) {
  const raw = crm.answers[q.key];
  if (q.type === "chips") {
    return Array.isArray(raw) ? raw.join(", ") : "";
  }
  if (q.type === "select" && raw === ANSWER_CUSTOM) {
    return (crm.answerOther[q.key] || "").trim();
  }
  return typeof raw === "string" ? raw.trim() : "";
}

export function buildNeedSummary(crm, typedNeed) {
  const typed = (typedNeed || "").trim();
  const lines = [];
  if (crm.interest === CUSTOM && crm.customNeed.trim()) {
    lines.push(`What they need: ${crm.customNeed.trim()}`);
  }
  for (const q of INTEREST_QUESTIONS[crm.interest] || []) {
    const a = answerText(crm, q);
    if (a) lines.push(`${q.label}: ${a}`);
  }
  const label = INTEREST_BY_CODE[crm.interest]?.label;
  const block = lines.length ? [`Interest: ${label}`, ...lines].join("\n") : "";
  return [typed, block].filter(Boolean).join("\n\n");
}

/* ── Industry text sent to the backend ── */
export function industryValue(crm) {
  if (isTeaching(crm) || !crm.industry) return "";
  if (crm.industry === INDUSTRY_OTHER) {
    return (crm.industryOther.trim() || INDUSTRY_OTHER).slice(0, CRM_LIMITS.industry);
  }
  return crm.industry;
}

/* ── Validation: returns { fieldKey: message } ── */
export function validateCrm(crm, typedNeed) {
  const e = {};
  if (!crm.interest) e.interest = "Choose your interest.";
  if (!isTeaching(crm) && !crm.industry) e.industry = "Industry is required.";
  if (crm.industry === INDUSTRY_OTHER && crm.industryOther.length > CRM_LIMITS.industry) {
    e.industryOther = `Max ${CRM_LIMITS.industry} characters.`;
  }
  if (crm.interest === CUSTOM && !crm.customNeed.trim()) {
    e.customNeed = "Tell us what you need.";
  }
  const total = buildNeedSummary(crm, typedNeed).length;
  if (total > CRM_LIMITS.needSummary) {
    e.needSummary = `Too long once your interest answers are added (max ${CRM_LIMITS.needSummary} characters). Shorten it.`;
  }
  return e;
}

/* ── Body fields to add to the lead request ── */
export function buildCrmPayload(crm, typedNeed) {
  const out = { interest: crm.interest };
  const industry = industryValue(crm);
  if (industry) out.industry = industry;
  const need = buildNeedSummary(crm, typedNeed);
  if (need) out.needSummary = need;
  return out;
}
