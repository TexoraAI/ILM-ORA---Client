"use client";

/**
 * DemoRequestForm  (used on the Contact Us page — "Talk to an Advisor")
 * Public demo-request form — no login required.
 * POST /api/auth/public/leads  (backend_ref: PublicLeadController, PublicLeadService, LeadDraftFactory)
 *
 * Contract (unchanged):
 *   Required: companyName, contactName, email, consent (true), formType ("DEMO_REQUEST")
 *   Honeypot:  fax  (filled = silent discard on the server; same success response returned)
 *   Optional:  website, industry, companySize, country, contactRole, phone, needSummary,
 *              currentTool, timeline, budgetRange, campaign
 *   reCAPTCHA: captchaToken (Google reCAPTCHA v3), only when NEXT_PUBLIC_RECAPTCHA_SITE_KEY is set.
 *   formType:  prop "DEMO_REQUEST" (default) or "CONTACT_SALES".
 *   UTM:       utm_* values from the page URL, kept in memory only.
 *
 * UI changes only:
 *   - "Number of learners" / "Number of trainers" removed
 *   - current tool, start date, budget, how-did-you-hear are dropdowns
 *   - "Choose your interest" dropdown (LMS, Workspace, Calendar, Customize Training Workshops,
 *     Request for Teaching, Custom) — sent inside needSummary (the lead API has no separate field)
 *   - training needs are choose-chips, also sent inside needSummary
 *   - success message shows inline (set REDIRECT_TO_THANK_YOU = true to use the /thank-you page again)
 */

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, Check, AlertCircle, CheckCircle2 } from "lucide-react";
import {
  submitDemoRequest,
  loadRecaptcha,
  getRecaptchaToken,
  readUtmFromUrl,
} from "./demoRequestApi";
import { getApiErrorMessage } from "@/services/apiClient";

/* Set to true to go to /thank-you?type=demo after submit instead of the inline message */
const REDIRECT_TO_THANK_YOU = false;

/* ── Validation limits (match LeadDraftFactory exactly) ── */
const LIMITS = {
  companyName: 200,
  contactName: 150,
  email:       255,
  website:     300,
  companySize: 20,
  timeline:    30,
  budgetRange: 60,
  phone:       40,
  contactRole: 100,
  industry:    100,
  country:     60,
  needSummary: 4000,
  currentTool: 150,
  campaign:    150,
};

const RECAPTCHA_SITE_KEY = (process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "").trim();
const GENERIC_ERROR = "Something went wrong, please try again";

const COPY = {
  DEMO_REQUEST: {
    ariaLabel: "Book a demo request form",
    action: "demo_request",
    thankYouPath: "/thank-you?type=demo",
    button: "Submit",
    consent: "I agree that ILM ORA may contact me about this demo request and related products.",
    privacy: "Your details are used solely to contact you about a demo — we don't share them with third parties.",
    successTitle: "Thank you for submitting!",
    successText: "Our team will connect with you shortly.",
    again: "Submit another response",
  },
  CONTACT_SALES: {
    ariaLabel: "Contact sales form",
    action: "contact_sales",
    thankYouPath: "/thank-you?type=contact",
    button: "Submit",
    consent: "I agree that ILM ORA may contact me about this message and related products.",
    privacy: "Your details are used solely to contact you about your enquiry — we don't share them with third parties.",
    successTitle: "Thank you for submitting!",
    successText: "Our team will connect with you shortly.",
    again: "Submit another response",
  },
};

/* ── Dropdown options ── */
const INTERESTS = [
  "LMS",
  "Workspace",
  "Calendar",
  "Customize Training Workshops",
  "Request for Teaching",
  "Custom",
];
const CURRENT_TOOLS = [
  "No tool / manual (Excel, WhatsApp)",
  "Moodle",
  "Google Classroom",
  "Microsoft Teams",
  "Zoom + Drive",
  "Another LMS",
  "Other",
];
const TIMELINES = ["Immediately", "Within 1 month", "1–3 months", "3–6 months", "6+ months"];
const BUDGETS = [
  "Under ₹1L/yr", "₹1L–5L/yr", "₹5L–20L/yr", "₹20L–50L/yr", "₹50L+/yr",
  "Under $5K/yr", "$5K–$25K/yr", "$25K–$100K/yr", "$100K+/yr",
];
const HEARD_FROM = [
  "Google search",
  "LinkedIn",
  "Instagram / YouTube",
  "WhatsApp",
  "Friend / colleague",
  "Event / workshop",
  "Other",
];
const INDUSTRIES = [
  "Technology", "Financial Services", "Healthcare", "Education",
  "Retail & E-commerce", "Manufacturing", "Consulting", "Media & Entertainment",
  "Government & Public Sector", "Non-Profit", "Other",
];
const SIZES = ["1–10", "11–50", "51–200", "201–500", "501–1000", "1001–5000", "5000+"];
const TRAINING_NEEDS = [
  "Course catalog access",
  "Custom content creation",
  "Live cohort training",
  "Skill assessments",
  "Certification programs",
  "Analytics & reporting",
];

/* ── Helpers ── */
function isValidEmail(v) {
  // mirrors the server-side regex (lowercase after EmailNormalizer)
  return /^[a-z0-9._%+'\\-]{1,64}@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(
    v.toLowerCase().trim()
  );
}
function isValidWebsite(v) {
  return /^https?:\/\/.+/.test(v.trim());
}

const EMPTY = {
  companyName: "", contactName: "", email: "", phone: "",
  interest: "", customInterest: "",
  contactRole: "", industry: "", companySize: "", country: "", website: "",
  currentTool: "", timeline: "", budgetRange: "", campaign: "",
  needs: [],
  consent: false,
};

function validateField(name, value) {
  switch (name) {
    case "companyName":
      if (!value.trim()) return "Company name is required.";
      if (value.length > LIMITS.companyName) return `Max ${LIMITS.companyName} characters.`;
      return "";
    case "contactName":
      if (!value.trim()) return "Your name is required.";
      if (value.length > LIMITS.contactName) return `Max ${LIMITS.contactName} characters.`;
      return "";
    case "email":
      if (!value.trim()) return "Work email is required.";
      if (value.length > LIMITS.email) return `Max ${LIMITS.email} characters.`;
      if (!isValidEmail(value)) return "Enter a valid email address.";
      return "";
    case "website":
      if (!value.trim()) return "";
      if (value.length > LIMITS.website) return `Max ${LIMITS.website} characters.`;
      if (!isValidWebsite(value)) return "Website must start with http:// or https://.";
      return "";
    case "interest":
      return value ? "" : "Please choose an option.";
    case "consent":
      return value ? "" : "Please confirm your consent.";
    default:
      if (LIMITS[name] && value && value.length > LIMITS[name]) return `Max ${LIMITS[name]} characters.`;
      return "";
  }
}

function validateAll(f) {
  const errors = {};
  for (const name of ["companyName", "contactName", "email", "interest", "consent"]) {
    const err = validateField(name, f[name]);
    if (err) errors[name] = err;
  }
  if (f.interest === "Custom" && !f.customInterest.trim()) {
    errors.customInterest = "Please tell us what you need.";
  }
  for (const name of ["website", "companySize", "timeline", "budgetRange", "phone", "contactRole", "industry", "country", "currentTool", "campaign"]) {
    const v = f[name];
    if (v) {
      const err = validateField(name, v);
      if (err) errors[name] = err;
    }
  }
  return errors;
}

/* ── Theme tokens (same palette as Contact / Pricing) ── */
const PALETTE = {
  light: {
    surface: "#ffffff", cream2: "#f6f3ee", heading: "#1a2340", text: "#334155",
    muted: "#5b6475", muted2: "#8a93a6", border: "#e9e5df", borderM: "#d9d3c9",
    errBg: "#fef2f2", errBorder: "#fecaca", errText: "#dc2626",
  },
  dark: {
    surface: "#141821", cream2: "#10141c", heading: "#ffffff", text: "#e2e8f0",
    muted: "#a7b0c0", muted2: "#8b93a6", border: "#232936", borderM: "#2c3345",
    errBg: "#3f1d1f", errBorder: "#7f1d1d", errText: "#fca5a5",
  },
};
const O = "#f97316";
const OD = "#ea580c";
const G = "#16a34a";

function buildCSS(P) {
  return `
.dm-form, .dm-form *, .dm-form *::before, .dm-form *::after { box-sizing: border-box; }
.dm-form { display: flex; flex-direction: column; gap: 18px; font-family: 'Sora','Plus Jakarta Sans',system-ui,sans-serif; }

@keyframes dmFade  { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
@keyframes dmScale { from { opacity:0; transform:scale(.97); } to { opacity:1; transform:scale(1); } }
@keyframes dmSpin  { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }

.dm-form .dm-honeypot { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; opacity: 0; }

.dm-form .dm-group {
  display: flex; align-items: center; gap: 12px; margin: 6px 0 -2px;
  font-size: 11px; font-weight: 500; letter-spacing: .14em; text-transform: uppercase;
  color: ${O}; font-family: 'DM Mono', monospace; white-space: nowrap;
}
.dm-form .dm-group::after { content: ''; flex: 1; height: 1px; background: ${P.borderM}; }

.dm-form .dm-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; }

.dm-form .dm-label {
  display: block; font-size: 12.5px; font-weight: 500; color: ${P.heading};
  font-family: 'Plus Jakarta Sans', sans-serif; margin-bottom: 7px;
}
.dm-form .dm-label .opt { font-weight: 400; color: ${P.muted2}; }
.dm-form .dm-req { color: ${P.errText}; }

.dm-form .dm-input {
  width: 100%; padding: 12px 15px; border-radius: 12px; font-size: 13.5px;
  font-family: 'Sora', sans-serif; font-weight: 400; color: ${P.heading};
  background: ${P.cream2}; border: 1px solid ${P.border}; outline: none;
  transition: border-color .18s, box-shadow .18s, background .18s;
}
.dm-form .dm-input:focus { border-color: ${O}; box-shadow: 0 0 0 3px ${O}18; background: ${P.surface}; }
.dm-form .dm-input.err { border-color: ${P.errText}; box-shadow: 0 0 0 3px ${P.errText}18; }
.dm-form .dm-input::placeholder { color: ${P.muted2}; }
.dm-form textarea.dm-input { resize: vertical; }

.dm-form .dm-err { font-size: 12px; color: ${P.errText}; margin: 4px 0 0; }

/* Custom dropdown */
.dm-form .sel-btn { display: flex; align-items: center; justify-content: space-between; gap: 10px; text-align: left; cursor: pointer; }
.dm-form .sel-btn .ph  { color: ${P.muted2}; }
.dm-form .sel-btn .val { color: ${P.heading}; font-weight: 500; }
.dm-form .sel-btn.has  { background: ${P.surface}; border-color: rgba(249,115,22,0.55); }
.dm-form .sel-btn.open { border-color: ${O}; box-shadow: 0 0 0 3px ${O}18; background: ${P.surface}; }
.dm-form .sel-menu {
  position: absolute; top: calc(100% + 6px); left: 0; right: 0; z-index: 40;
  list-style: none; margin: 0; padding: 6px; max-height: 260px; overflow-y: auto;
  background: ${P.surface}; border: 1px solid ${P.borderM}; border-radius: 14px;
  box-shadow: 0 16px 40px rgba(0,0,0,0.18); animation: dmScale .15s ease;
}
.dm-form .sel-opt {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 10px 12px; border-radius: 9px; cursor: pointer;
  font-size: 13px; font-weight: 400; color: ${P.text}; font-family: 'Sora', sans-serif;
  transition: background .15s, color .15s;
}
.dm-form .sel-opt:hover { background: rgba(249,115,22,0.1); color: ${O}; }
.dm-form .sel-opt.on { background: rgba(249,115,22,0.16); color: ${O}; font-weight: 500; }

/* Chips */
.dm-form .dm-chip {
  padding: 8px 15px; border-radius: 999px; cursor: pointer;
  font-size: 12.5px; font-weight: 500; font-family: 'Plus Jakarta Sans', sans-serif;
  background: ${P.surface}; color: ${P.heading}; border: 1px solid ${P.border}; transition: all .2s;
}
.dm-form .dm-chip:hover { border-color: ${O}; color: ${O}; }
.dm-form .dm-chip.on { background: ${O}; border-color: ${O}; color: #fff; }

/* Details toggle */
.dm-form .dm-toggle {
  display: inline-flex; align-items: center; gap: 8px; align-self: flex-start;
  background: transparent; border: none; cursor: pointer; padding: 0;
  font-size: 12.5px; font-weight: 500; color: ${O}; font-family: 'Plus Jakarta Sans', sans-serif;
}

/* Consent */
.dm-form .dm-consent { display: flex; align-items: flex-start; gap: 10px; }
.dm-form .dm-consent input { width: 16px; height: 16px; margin-top: 2px; accent-color: ${O}; flex-shrink: 0; cursor: pointer; }
.dm-form .dm-consent label { font-size: 12.5px; line-height: 1.6; color: ${P.muted}; cursor: pointer; }

/* Submit */
.dm-form .dm-submit {
  width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 13px 30px; border: none; border-radius: 12px; cursor: pointer;
  background: linear-gradient(135deg, ${O}, ${OD}); color: #fff;
  font-weight: 600; font-size: 14px; font-family: 'Plus Jakarta Sans', sans-serif;
  box-shadow: 0 6px 18px rgba(249,115,22,0.3); transition: transform .2s, box-shadow .2s;
}
.dm-form .dm-submit:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 10px 26px rgba(249,115,22,0.45); }
.dm-form .dm-submit:disabled { opacity: .75; cursor: not-allowed; }

.dm-form .dm-privacy { font-size: 11.5px; line-height: 1.6; color: ${P.muted2}; margin: 0; text-align: center; }
.dm-form .dm-privacy a { color: ${O}; }

.dm-form .dm-banner {
  display: flex; align-items: center; gap: 10px; border-radius: 12px; padding: 13px 16px;
  background: ${P.errBg}; border: 1px solid ${P.errBorder}; color: ${P.errText}; font-size: 13px;
}

/* Success */
.dm-success {
  border-radius: 16px; padding: 40px 28px; text-align: center;
  background: #f0fdf4; border: 1px solid #bbf7d0; animation: dmScale .3s ease;
  font-family: 'Sora','Plus Jakarta Sans',system-ui,sans-serif;
}

@media (max-width: 768px) { .dm-form .dm-input { font-size: 16px; min-height: 46px; } }
@media (max-width: 360px) { .dm-form .dm-chip { padding: 7px 12px; font-size: 12px; } }
`;
}

/* Custom dropdown — shows the chosen value, highlights it in the list */
function Select({ id, name, value, onChange, options, placeholder, error, clearable = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (o) => {
    onChange({ target: { name, value: clearable && o === value ? "" : o, type: "select" } });
    setOpen(false);
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={error ? "true" : undefined}
        onClick={() => setOpen((v) => !v)}
        className={`dm-input sel-btn${open ? " open" : ""}${value ? " has" : ""}${error ? " err" : ""}`}
      >
        <span className={value ? "val" : "ph"}>{value || placeholder}</span>
        <ChevronDown
          size={16}
          color={value || open ? O : "#8a93a6"}
          style={{ flexShrink: 0, transition: "transform .2s", transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
        />
      </button>

      {open && (
        <ul role="listbox" className="sel-menu">
          {options.map((o) => (
            <li
              key={o} role="option" aria-selected={o === value}
              className={`sel-opt${o === value ? " on" : ""}`}
              onClick={() => pick(o)}
            >
              <span>{o}</span>
              {o === value && <Check size={14} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════
   DemoRequestForm component
════════════════════════════════════════════════ */
export default function DemoRequestForm({ source = "contact-page", formType = "DEMO_REQUEST", theme = "light" }) {
  const type = formType === "CONTACT_SALES" ? "CONTACT_SALES" : "DEMO_REQUEST";
  const copy = COPY[type];
  const router = useRouter();
  const P = PALETTE[theme === "dark" ? "dark" : "light"];

  const [fields, setFields] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showDetails, setShowDetails] = useState(true);
  const [redirecting, setRedirecting] = useState(false);

  /* Honeypot ref — not in state so it never causes re-renders */
  const faxRef = useRef(null);
  /* UTM values from the page URL — in memory only */
  const utmRef = useRef({});

  useEffect(() => {
    utmRef.current = readUtmFromUrl(window.location.search);
    if (RECAPTCHA_SITE_KEY) {
      loadRecaptcha(RECAPTCHA_SITE_KEY).catch(() => { /* retried on submit */ });
    }
  }, []);

  function handleChange(e) {
    const { name, value, type: t, checked } = e.target;
    const next = t === "checkbox" ? checked : value;
    setFields((f) => ({ ...f, [name]: next }));
    if (errors[name]) {
      setErrors((er) => { const c = { ...er }; delete c[name]; return c; });
    }
    if (submitError) setSubmitError("");
  }

  function toggleNeed(n) {
    setFields((f) => ({
      ...f,
      needs: f.needs.includes(n) ? f.needs.filter((x) => x !== n) : [...f.needs, n],
    }));
  }

  /* interest + training needs travel inside needSummary (lead API has no separate fields) */
  function buildNeedSummary() {
    const interest = fields.interest === "Custom"
      ? `Custom – ${fields.customInterest.trim()}`
      : fields.interest;
    const lines = [
      `Interest: ${interest}`,
      fields.needs.length > 0 && `Training needs: ${fields.needs.join(", ")}`,
    ].filter(Boolean);
    return lines.join("\n").slice(0, LIMITS.needSummary);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (sending || redirecting) return;

    const errs = validateAll(fields);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      const first = e.currentTarget.querySelector('[aria-invalid="true"]');
      if (first) first.focus();
      return;
    }

    setSending(true);
    setSubmitError("");

    let captchaToken = "";
    if (RECAPTCHA_SITE_KEY) {
      try {
        captchaToken = await getRecaptchaToken(RECAPTCHA_SITE_KEY, copy.action);
      } catch {
        setSubmitError(GENERIC_ERROR);
        setSending(false);
        return;
      }
    }

    const body = {
      formType:    type,
      fax:         faxRef.current ? faxRef.current.value : "",
      companyName: fields.companyName.trim(),
      contactName: fields.contactName.trim(),
      email:       fields.email.trim(),
      consent:     fields.consent,
      campaign:    source, // hidden source marker
      needSummary: buildNeedSummary(),
    };

    for (const k of ["website", "industry", "companySize", "country", "contactRole", "phone", "currentTool", "timeline", "budgetRange"]) {
      const v = fields[k]?.trim?.() ?? fields[k];
      if (v) body[k] = v;
    }

    // "How did you hear about us?" overrides the source marker (same as before)
    if (fields.campaign && fields.campaign.trim()) body.campaign = fields.campaign.trim();

    Object.assign(body, utmRef.current);
    if (captchaToken) body.captchaToken = captchaToken;

    let sent = false;
    try {
      await submitDemoRequest(body);
      sent = true;
    } catch (err) {
      setSubmitError(getApiErrorMessage(err));
    }

    if (!sent) {
      setSending(false);
      return;
    }

    if (REDIRECT_TO_THANK_YOU) {
      try {
        router.push(copy.thankYouPath);
        setRedirecting(true);
        return;
      } catch { /* fall through to inline message */ }
    }
    setSubmitted(true);
    setSending(false);
  }

  function handleReset() {
    setFields(EMPTY);
    setErrors({});
    setSubmitError("");
    setSubmitted(false);
    setRedirecting(false);
  }

  const css = <style>{buildCSS(P)}</style>;

  /* ── Success panel ── */
  if (submitted) {
    return (
      <>
        {css}
        <div className="dm-success" role="status" aria-live="polite">
          <div style={{
            width: 56, height: 56, borderRadius: "50%", margin: "0 auto 16px",
            background: `${G}18`, border: "2px solid #bbf7d0",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <CheckCircle2 size={26} color={G} strokeWidth={2.2} />
          </div>
          <div style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 600, fontSize: 18, color: G, marginBottom: 8 }}>
            {copy.successTitle}
          </div>
          <p style={{ fontSize: 13.5, color: "#475569", lineHeight: 1.7, margin: "0 0 20px" }}>
            {copy.successText}
          </p>
          <button
            type="button" onClick={handleReset}
            style={{
              padding: "10px 24px", borderRadius: 10, background: "#fff", border: "1px solid #bbf7d0",
              color: G, fontWeight: 600, fontSize: 13, fontFamily: "'Plus Jakarta Sans',sans-serif", cursor: "pointer",
            }}
          >
            {copy.again}
          </button>
        </div>
      </>
    );
  }

  /* helper: text input */
  const field = (name, label, props = {}, optional = false) => (
    <div>
      <label htmlFor={`demo-${name}`} className="dm-label">
        {label} {optional ? <span className="opt">(optional)</span> : null}
      </label>
      <input
        id={`demo-${name}`} name={name} value={fields[name]} onChange={handleChange}
        aria-invalid={errors[name] ? "true" : undefined}
        aria-describedby={errors[name] ? `demo-${name}-err` : undefined}
        className={`dm-input${errors[name] ? " err" : ""}`}
        {...props}
      />
      {errors[name] && <p id={`demo-${name}-err`} className="dm-err" role="alert">{errors[name]}</p>}
    </div>
  );

  /* helper: dropdown */
  const dropdown = (name, label, options, placeholder = "Select...") => (
    <div>
      <label htmlFor={`demo-${name}`} className="dm-label">{label}</label>
      <Select
        id={`demo-${name}`} name={name} value={fields[name]} onChange={handleChange}
        options={options} placeholder={placeholder} error={errors[name]} clearable
      />
      {errors[name] && <p className="dm-err" role="alert">{errors[name]}</p>}
    </div>
  );

  return (
    <>
      {css}
      <form className="dm-form" onSubmit={handleSubmit} noValidate aria-label={copy.ariaLabel}>

        {/* Honeypot: hidden from screen readers and tab order */}
        <div className="dm-honeypot" aria-hidden="true">
          <label htmlFor="demo-fax">Leave this empty</label>
          <input type="text" id="demo-fax" name="fax" ref={faxRef} tabIndex={-1} autoComplete="off" />
        </div>

        {submitError && (
          <div className="dm-banner" role="alert" aria-live="assertive">
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            {submitError}
          </div>
        )}

        <div className="dm-group" aria-hidden="true">Required information</div>

        <div className="dm-row">
          {field("companyName", <>Company name <span className="dm-req">*</span></>, {
            type: "text", placeholder: "Acme Corp", maxLength: LIMITS.companyName, autoComplete: "organization",
          })}
          {field("contactName", <>Your name <span className="dm-req">*</span></>, {
            type: "text", placeholder: "Priya Sharma", maxLength: LIMITS.contactName, autoComplete: "name",
          })}
        </div>

        <div className="dm-row">
          {field("email", <>Work email <span className="dm-req">*</span></>, {
            type: "email", placeholder: "priya@company.com", maxLength: LIMITS.email, autoComplete: "email",
          })}
          {field("phone", "Phone number", {
            type: "tel", placeholder: "+91 98765 43210", maxLength: LIMITS.phone, autoComplete: "tel",
          }, true)}
        </div>

        {/* Choose your interest */}
        <div>
          <label htmlFor="demo-interest" className="dm-label">
            Choose your interest <span className="dm-req">*</span>
          </label>
          <Select
            id="demo-interest" name="interest" value={fields.interest} onChange={handleChange}
            options={INTERESTS} placeholder="Select an option..." error={errors.interest}
          />
          {errors.interest && <p className="dm-err" role="alert">{errors.interest}</p>}
        </div>

        {fields.interest === "Custom" && (
          <div style={{ animation: "dmFade .25s ease both" }}>
            {field("customInterest", <>Tell us what you need <span className="dm-req">*</span></>, {
              type: "text", placeholder: "Describe your requirement", maxLength: 300,
            })}
          </div>
        )}

        <button
          type="button" className="dm-toggle"
          onClick={() => setShowDetails((v) => !v)}
          aria-expanded={showDetails} aria-controls="demo-details-section"
        >
          <ChevronDown
            size={15}
            style={{ transition: "transform .2s", transform: showDetails ? "rotate(180deg)" : "rotate(0deg)" }}
          />
          {showDetails ? "Hide optional details" : "Add more details (optional)"}
        </button>

        {showDetails && (
          <div id="demo-details-section" style={{ display: "flex", flexDirection: "column", gap: 18, animation: "dmFade .25s ease both" }}>
            <div className="dm-group" aria-hidden="true">Optional details</div>

            <div className="dm-row">
              {field("contactRole", "Your role", { type: "text", placeholder: "Head of L&D", maxLength: LIMITS.contactRole })}
              {dropdown("industry", "Industry", INDUSTRIES)}
            </div>

            <div className="dm-row">
              {dropdown("companySize", "Company size", SIZES)}
              {field("country", "Country", { type: "text", placeholder: "India", maxLength: LIMITS.country, autoComplete: "country-name" })}
            </div>

            <div className="dm-row">
              {field("website", "Website", { type: "url", placeholder: "https://company.com", maxLength: LIMITS.website, autoComplete: "url" })}
              {dropdown("currentTool", "Current training tool", CURRENT_TOOLS)}
            </div>

            <div className="dm-row">
              {dropdown("timeline", "Preferred start date", TIMELINES)}
              {dropdown("budgetRange", "Budget range", BUDGETS)}
            </div>

            {dropdown("campaign", "How did you hear about us?", HEARD_FROM)}

            <div>
              <span className="dm-label">
                Training needs <span className="opt">(choose all that apply)</span>
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {TRAINING_NEEDS.map((n) => (
                  <button
                    key={n} type="button"
                    className={`dm-chip${fields.needs.includes(n) ? " on" : ""}`}
                    aria-pressed={fields.needs.includes(n)}
                    onClick={() => toggleNeed(n)}
                  >{n}</button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Consent */}
        <div>
          <div className="dm-consent">
            <input
              type="checkbox" id="demo-consent" name="consent"
              checked={fields.consent} onChange={handleChange}
              aria-describedby={errors.consent ? "demo-consent-err" : undefined}
              aria-invalid={errors.consent ? "true" : undefined}
              aria-required="true"
            />
            <label htmlFor="demo-consent">
              {copy.consent} <span className="dm-req" aria-hidden="true">*</span>
            </label>
          </div>
          {errors.consent && <p id="demo-consent-err" className="dm-err" role="alert">{errors.consent}</p>}
        </div>

        <button
          type="submit" className="dm-submit"
          disabled={sending || redirecting} aria-busy={sending || redirecting}
        >
          {sending || redirecting ? (
            <>
              <svg style={{ animation: "dmSpin 1s linear infinite", width: 16, height: 16 }} fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Submitting...
            </>
          ) : (
            <>{copy.button} <ArrowRight size={16} /></>
          )}
        </button>

        <p className="dm-privacy">{copy.privacy}</p>

        {RECAPTCHA_SITE_KEY && (
          <p className="dm-privacy">
            This site is protected by reCAPTCHA and the Google{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>{" "}
            and{" "}
            <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">Terms of Service</a>{" "}
            apply.
          </p>
        )}
      </form>
    </>
  );
}