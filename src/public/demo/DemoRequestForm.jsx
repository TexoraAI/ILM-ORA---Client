"use client";

/**
 * DemoRequestForm
 * Public "Book a demo" form — no login required.
 * POST /api/auth/public/leads  (backend_ref: PublicLeadController, PublicLeadService, LeadDraftFactory)
 *
 * Contract:
 *   Required: companyName, contactName, email, consent (true), formType ("DEMO_REQUEST")
 *   Honeypot:  fax  (filled = silent discard on the server; same success response returned)
 *   Optional:  website, industry, companySize, country, contactRole, phone, needSummary,
 *              learnersCount, trainersCount, currentTool, timeline, budgetRange, campaign
 *   reCAPTCHA: captchaToken (Google reCAPTCHA v3). Only used when
 *              NEXT_PUBLIC_RECAPTCHA_SITE_KEY is set; with no key, no script is loaded
 *              and no token is sent.
 *   formType:  prop "DEMO_REQUEST" (default) or "CONTACT_SALES".
 *   UTM:       utm_source/medium/campaign/term/content from the page URL, kept in memory only.
 *
 * CRM lead fields (off by default): when NEXT_PUBLIC_CRM_LEAD_FORM is "true" the form also
 *   asks for Industry and "Choose your interest" and sends `interest` (backend code) and
 *   `industry`; the per-interest answers are appended to needSummary. With the flag off
 *   none of this code runs and the form is unchanged. See ./crmLeadConfig.js.
 */

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  submitDemoRequest,
  loadRecaptcha,
  getRecaptchaToken,
  readUtmFromUrl,
} from "./demoRequestApi";
import { getApiErrorMessage } from "@/services/apiClient";
import styles from "./demoRequest.module.css";
import CrmLeadFields from "./CrmLeadFields";
import {
  CRM_LEAD_FORM_ENABLED,
  EMPTY_CRM,
  validateCrm,
  buildCrmPayload,
} from "./crmLeadConfig";

/* ── Validation limits (match LeadDraftFactory exactly) ── */
const LIMITS = {
  companyName:    200,
  contactName:    150,
  email:          255,
  website:        300,
  companySize:    20,
  timeline:       30,
  budgetRange:    60,
  phone:          20,
  contactRole:    100,
  industry:       100,
  country:        60,
  needSummary:    4000,
  currentTool:    150,
  campaign:       150,
};
const COUNT_MAX = 1_000_000;

/* ── reCAPTCHA site key (public). Empty = reCAPTCHA is off for this build. ── */
const RECAPTCHA_SITE_KEY = (process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "").trim();
const GENERIC_ERROR = "Something went wrong, please try again";

/* ── Wording per form type ── */
const COPY = {
  DEMO_REQUEST: {
    ariaLabel: "Book a demo request form",
    action: "demo_request",
    thankYouPath: "/thank-you?type=demo",
    button: "Book My Demo",
    consent: "I agree that ILM ORA may contact me about this demo request and related products.",
    privacy: "Your details are used solely to contact you about a demo — we don't share them with third parties.",
    successTitle: "Thanks, we received your request.",
    successText: "Our team will contact you soon to arrange your personalised demo.",
    again: "↩ Send another request",
  },
  CONTACT_SALES: {
    ariaLabel: "Contact sales form",
    action: "contact_sales",
    thankYouPath: "/thank-you?type=contact",
    button: "Contact Sales",
    consent: "I agree that ILM ORA may contact me about this message and related products.",
    privacy: "Your details are used solely to contact you about your enquiry — we don't share them with third parties.",
    successTitle: "Thanks, we received your message.",
    successText: "Our team will contact you soon.",
    again: "↩ Send another message",
  },
};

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

function isValidCount(v) {
  if (v === "" || v === null || v === undefined) return true; // optional
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= COUNT_MAX;
}

/* ── Initial form state ── */
const EMPTY = {
  companyName: "",
  contactName: "",
  email: "",
  website: "",
  industry: "",
  companySize: "",
  country: "",
  contactRole: "",
  phone: "",
  needSummary: "",
  learnersCount: "",
  trainersCount: "",
  currentTool: "",
  timeline: "",
  budgetRange: "",
  campaign: "",
  consent: false,
};

/* ── Validate a single field, return error string or "" ── */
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
    case "companySize":
      if (value && value.length > LIMITS.companySize) return `Max ${LIMITS.companySize} characters.`;
      return "";
    case "timeline":
      if (value && value.length > LIMITS.timeline) return `Max ${LIMITS.timeline} characters.`;
      return "";
    case "budgetRange":
      if (value && value.length > LIMITS.budgetRange) return `Max ${LIMITS.budgetRange} characters.`;
      return "";
    case "phone": {
      const v = (value || "").trim();
      if (!v) return "";
      if (v.length > LIMITS.phone) return `Max ${LIMITS.phone} characters.`;
      const digits = v.replace(/\D/g, "");
      if (!/^\+?[0-9\s\-()]+$/.test(v) || digits.length < 7 || digits.length > 15)
        return "Enter a valid phone number (7 to 15 digits).";
      return "";
    }
    case "contactRole":
      if (value && value.length > LIMITS.contactRole) return `Max ${LIMITS.contactRole} characters.`;
      return "";
    case "industry":
      if (value && value.length > LIMITS.industry) return `Max ${LIMITS.industry} characters.`;
      return "";
    case "country":
      if (value && value.length > LIMITS.country) return `Max ${LIMITS.country} characters.`;
      return "";
    case "needSummary":
      if (value && value.length > LIMITS.needSummary) return `Max ${LIMITS.needSummary} characters.`;
      return "";
    case "currentTool":
      if (value && value.length > LIMITS.currentTool) return `Max ${LIMITS.currentTool} characters.`;
      return "";
    case "campaign":
      if (value && value.length > LIMITS.campaign) return `Max ${LIMITS.campaign} characters.`;
      return "";
    case "learnersCount":
    case "trainersCount":
      if (value !== "" && !isValidCount(value))
        return `Must be a whole number between 0 and ${COUNT_MAX.toLocaleString()}.`;
      return "";
    case "consent":
      if (!value) return "Please confirm your consent.";
      return "";
    default:
      return "";
  }
}

/* ── Validate all required + filled optional fields ── */
function validateAll(fields) {
  const errors = {};
  const always = ["companyName", "contactName", "email", "consent"];
  const optional = [
    "website", "companySize", "timeline", "budgetRange", "phone",
    "contactRole", "industry", "country", "needSummary", "currentTool",
    "campaign", "learnersCount", "trainersCount",
  ];
  for (const name of always) {
    const err = validateField(name, fields[name]);
    if (err) errors[name] = err;
  }
  for (const name of optional) {
    const v = fields[name];
    if (v !== "" && v !== false && v !== null && v !== undefined) {
      const err = validateField(name, v);
      if (err) errors[name] = err;
    }
  }
  return errors;
}

/* ── Industry options ── */
const INDUSTRIES = [
  "", "Technology", "Financial Services", "Healthcare", "Education",
  "Retail & E-commerce", "Manufacturing", "Consulting", "Media & Entertainment",
  "Government & Public Sector", "Non-Profit", "Other",
];

/* ── Company size options ── */
const SIZES = [
  "", "1–10", "11–50", "51–200", "201–500", "501–1000", "1001–5000", "5000+",
];

/* ── Timeline options ── */
const TIMELINES = [
  "", "Immediately", "Within 1 month", "1–3 months", "3–6 months", "6+ months",
];

/* ── Budget range options ── */
const BUDGETS = [
  "", "Under ₹1L/yr", "₹1L–5L/yr", "₹5L–20L/yr", "₹20L–50L/yr", "₹50L+/yr",
  "Under $5K/yr", "$5K–$25K/yr", "$25K–$100K/yr", "$100K+/yr",
];

/* ════════════════════════════════════════════════
   DemoRequestForm component
════════════════════════════════════════════════ */
export default function DemoRequestForm({ source = "pricing-page", formType = "DEMO_REQUEST" }) {
  const type = formType === "CONTACT_SALES" ? "CONTACT_SALES" : "DEMO_REQUEST";
  const copy = COPY[type];
  const router = useRouter();
  const [fields, setFields] = useState(EMPTY);
  const [errors, setErrors]   = useState({});
  const [submitError, setSubmitError] = useState("");
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [crm, setCrm] = useState(EMPTY_CRM); // only used when the CRM fields are on
  // Contact Sales always asks for Industry and Interest (otherwise every lead is saved as "Custom").
  const crmOn = CRM_LEAD_FORM_ENABLED || type === "CONTACT_SALES";

  /* Honeypot ref — not in state so it never causes re-renders */
  const faxRef = useRef(null);

  /* UTM values from the page URL — in memory only (never stored anywhere) */
  const utmRef = useRef({});

  /* On mount: read the UTM values; and, only when a site key exists, start
     loading the reCAPTCHA script (once per page load, only on pages with this form). */
  useEffect(() => {
    utmRef.current = readUtmFromUrl(window.location.search);
    if (RECAPTCHA_SITE_KEY) {
      loadRecaptcha(RECAPTCHA_SITE_KEY).catch(() => {
        /* a failed preload is retried on submit */
      });
    }
  }, []);

  /* ── Field change ── */
  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    let next = type === "checkbox" ? checked : value;
    if (name === "phone") next = next.replace(/[^0-9+\-()\s]/g, ""); // digits and + - ( ) only
    setFields((f) => ({ ...f, [name]: next }));
    // clear field error on edit
    if (errors[name]) {
      setErrors((er) => { const c = { ...er }; delete c[name]; return c; });
    }
  }

  /* ── Submit ── */
  async function handleSubmit(e) {
    e.preventDefault();
    if (sending || redirecting) return;

    const errs = validateAll(fields);
    if (crmOn) Object.assign(errs, validateCrm(crm, fields.needSummary));
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      // needSummary lives in the collapsed section; open it so the message can be seen
      if ((crmOn && errs.needSummary) || errs.phone) setShowDetails(true);
      // scroll to first error
      const form = e.currentTarget;
      // wait one frame so a just-opened "more details" section is visible before focusing
      setTimeout(() => {
        const first = form.querySelector('[aria-invalid="true"]');
        if (first) first.focus();
      }, 0);
      return;
    }

    setSending(true);
    setSubmitError("");

    // reCAPTCHA v3 token — only when a site key is configured. On any failure the
    // typed values stay in the form and the person can try again.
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

    // Build the payload.
    // fax is the honeypot — read from the hidden input directly (never from state).
    // formType and consent are required by the server.
    const body = {
      formType:      type,
      fax: faxRef.current ? faxRef.current.value : "",
      companyName:   fields.companyName.trim(),
      contactName:   fields.contactName.trim(),
      email:         fields.email.trim(),
      consent:       fields.consent,
      campaign:      source, // hidden source marker
    };

    // Optional strings — only include when non-empty
    const optStrings = [
      "website", "industry", "companySize", "country", "contactRole",
      "phone", "needSummary", "currentTool", "timeline", "budgetRange",
    ];
    for (const k of optStrings) {
      const v = fields[k]?.trim?.() ?? fields[k];
      if (v) body[k] = v;
    }

    // Optional counts — only include when filled and valid
    for (const k of ["learnersCount", "trainersCount"]) {
      const v = fields[k];
      if (v !== "" && isValidCount(v)) body[k] = Number(v);
    }

    // CRM lead fields: interest code, industry, and per-interest answers in needSummary
    if (crmOn) {
      delete body.industry; // the old optional select is hidden when the flag is on
      Object.assign(body, buildCrmPayload(crm, fields.needSummary));
    }

    // campaign field from the form (overrides source marker if the user typed one)
    if (fields.campaign && fields.campaign.trim()) {
      body.campaign = fields.campaign.trim();
    }

    // UTM values (only the five allowed keys, already trimmed and cut to 150 characters)
    Object.assign(body, utmRef.current);

    // Token only when reCAPTCHA is on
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

    // Success: go to the thank-you page (no personal data in the address).
    // If the navigation is not possible, fall back to the inline panel.
    try {
      router.push(copy.thankYouPath);
      setRedirecting(true); // keep the button locked while the page changes
    } catch {
      setSubmitted(true);
      setSending(false);
    }
  }

  /* ── Reset ── */
  function handleReset() {
    setFields(EMPTY);
    setCrm(EMPTY_CRM);
    setErrors({});
    setSubmitError("");
    setSubmitted(false);
    setRedirecting(false);
    setShowDetails(false);
  }

  function clearError(name) {
    setErrors((er) => {
      if (!er[name]) return er;
      const c = { ...er };
      delete c[name];
      return c;
    });
  }

  /* ── Helper: input props ── */
  function inputProps(name, extra = {}) {
    return {
      id:           `demo-${name}`,
      name,
      value:        fields[name],
      onChange:     handleChange,
      "aria-describedby": errors[name] ? `demo-${name}-err` : undefined,
      "aria-invalid":     errors[name] ? "true" : undefined,
      className:    `${styles.input}${errors[name] ? ` ${styles.inputError}` : ""}`,
      ...extra,
    };
  }

  /* ── Success panel ── */
  if (submitted) {
    return (
      <div className={styles.formWrap}>
        <div className={styles.successPanel} role="status" aria-live="polite">
          <div className={styles.successIcon} aria-hidden="true">🎉</div>
          <h2 className={styles.successTitle}>{copy.successTitle}</h2>
          <p className={styles.successText}>{copy.successText}</p>
          <button type="button" className={styles.resetBtn} onClick={handleReset}>
            {copy.again}
          </button>
        </div>
      </div>
    );
  }

  /* ── Form ── */
  return (
    <div className={styles.formWrap}>
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-label={copy.ariaLabel}
      >
        {/* ── Honeypot: hidden from screen readers and tab order ── */}
        <div className={styles.honeypot} aria-hidden="true">
          <label htmlFor="demo-fax">Leave this empty</label>
          <input
            type="text"
            id="demo-fax"
            name="fax"
            ref={faxRef}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        {/* ── Error banner ── */}
        {submitError && (
          <div className={styles.errorBanner} role="alert" aria-live="assertive">
            <span className={styles.errorBannerIcon} aria-hidden="true">⚠</span>
            {submitError}
          </div>
        )}

        {/* ── Required fields ── */}
        <p className={styles.sectionLabel} aria-hidden="true">Required information</p>

        <div className={styles.grid2}>
          {/* Company name */}
          <div className={styles.field}>
            <label htmlFor="demo-companyName" className={styles.label}>
              Company name <span className={styles.required} aria-hidden="true">*</span>
            </label>
            <input
              {...inputProps("companyName", {
                type: "text",
                placeholder: "Acme Corp",
                maxLength: LIMITS.companyName,
                autoComplete: "organization",
                required: true,
              })}
            />
            {errors.companyName && (
              <p id="demo-companyName-err" className={styles.fieldError} role="alert">
                {errors.companyName}
              </p>
            )}
          </div>

          {/* Contact name */}
          <div className={styles.field}>
            <label htmlFor="demo-contactName" className={styles.label}>
              Your name <span className={styles.required} aria-hidden="true">*</span>
            </label>
            <input
              {...inputProps("contactName", {
                type: "text",
                placeholder: "Priya Sharma",
                maxLength: LIMITS.contactName,
                autoComplete: "name",
                required: true,
              })}
            />
            {errors.contactName && (
              <p id="demo-contactName-err" className={styles.fieldError} role="alert">
                {errors.contactName}
              </p>
            )}
          </div>

          {/* Email */}
          <div className={`${styles.field} ${styles.spanFull}`}>
            <label htmlFor="demo-email" className={styles.label}>
              Work email <span className={styles.required} aria-hidden="true">*</span>
            </label>
            <input
              {...inputProps("email", {
                type: "email",
                placeholder: "priya@company.com",
                maxLength: LIMITS.email,
                autoComplete: "email",
                required: true,
              })}
            />
            {errors.email && (
              <p id="demo-email-err" className={styles.fieldError} role="alert">
                {errors.email}
              </p>
            )}
          </div>

          {/* Industry + interest + per-interest questions (CRM lead form only) */}
          {crmOn && (
            <CrmLeadFields
              styles={styles}
              crm={crm}
              setCrm={setCrm}
              errors={errors}
              clearError={clearError}
            />
          )}
        </div>

        {/* ── More details toggle ── */}
        <button
          type="button"
          className={styles.detailsToggle}
          onClick={() => setShowDetails((v) => !v)}
          aria-expanded={showDetails}
          aria-controls="demo-details-section"
        >
          <span
            className={`${styles.toggleArrow}${showDetails ? ` ${styles.toggleArrowOpen}` : ""}`}
            aria-hidden="true"
          >
            ▶
          </span>
          {showDetails ? "Hide details" : "Add more details (optional)"}
        </button>

        {/* ── Optional details ── */}
        <div
          id="demo-details-section"
          className={`${styles.detailsSection}${showDetails ? ` ${styles.detailsSectionOpen}` : ""}`}
          aria-hidden={!showDetails}
        >
          <p className={styles.sectionLabel} aria-hidden="true">More details</p>

          <div className={styles.grid2}>
            {/* Website */}
            <div className={styles.field}>
              <label htmlFor="demo-website" className={styles.label}>Website</label>
              <input
                {...inputProps("website", {
                  type: "url",
                  placeholder: "https://company.com",
                  maxLength: LIMITS.website,
                  autoComplete: "url",
                })}
              />
              {errors.website && (
                <p id="demo-website-err" className={styles.fieldError} role="alert">
                  {errors.website}
                </p>
              )}
            </div>

            {/* Contact role */}
            <div className={styles.field}>
              <label htmlFor="demo-contactRole" className={styles.label}>Your role</label>
              <input
                {...inputProps("contactRole", {
                  type: "text",
                  placeholder: "Head of L&D",
                  maxLength: LIMITS.contactRole,
                })}
              />
              {errors.contactRole && (
                <p id="demo-contactRole-err" className={styles.fieldError} role="alert">
                  {errors.contactRole}
                </p>
              )}
            </div>

            {/* Industry (replaced by the required Industry field when CRM lead form is on) */}
            {!crmOn && (
              <div className={styles.field}>
                <label htmlFor="demo-industry" className={styles.label}>Industry</label>
                <div className={styles.selectWrap}>
                  <select
                    id="demo-industry"
                    name="industry"
                    value={fields.industry}
                    onChange={handleChange}
                    aria-describedby={errors.industry ? "demo-industry-err" : undefined}
                    aria-invalid={errors.industry ? "true" : undefined}
                    className={`${styles.select}${errors.industry ? ` ${styles.inputError}` : ""}`}
                  >
                    {INDUSTRIES.map((v) => (
                      <option key={v} value={v}>{v || "Select industry…"}</option>
                    ))}
                  </select>
                </div>
                {errors.industry && (
                  <p id="demo-industry-err" className={styles.fieldError} role="alert">
                    {errors.industry}
                  </p>
                )}
              </div>
            )}

            {/* Company size */}
            <div className={styles.field}>
              <label htmlFor="demo-companySize" className={styles.label}>Company size</label>
              <div className={styles.selectWrap}>
                <select
                  id="demo-companySize"
                  name="companySize"
                  value={fields.companySize}
                  onChange={handleChange}
                  aria-describedby={errors.companySize ? "demo-companySize-err" : undefined}
                  aria-invalid={errors.companySize ? "true" : undefined}
                  className={`${styles.select}${errors.companySize ? ` ${styles.inputError}` : ""}`}
                >
                  {SIZES.map((v) => (
                    <option key={v} value={v}>{v || "Select size…"}</option>
                  ))}
                </select>
              </div>
              {errors.companySize && (
                <p id="demo-companySize-err" className={styles.fieldError} role="alert">
                  {errors.companySize}
                </p>
              )}
            </div>

            {/* Country */}
            <div className={styles.field}>
              <label htmlFor="demo-country" className={styles.label}>Country</label>
              <input
                {...inputProps("country", {
                  type: "text",
                  placeholder: "India",
                  maxLength: LIMITS.country,
                  autoComplete: "country-name",
                })}
              />
              {errors.country && (
                <p id="demo-country-err" className={styles.fieldError} role="alert">
                  {errors.country}
                </p>
              )}
            </div>

            {/* Phone */}
            <div className={styles.field}>
              <label htmlFor="demo-phone" className={styles.label}>Phone</label>
              <input
                {...inputProps("phone", {
                  type: "tel",
                  placeholder: "+91 98765 43210",
                  maxLength: LIMITS.phone,
                  inputMode: "tel",
                  autoComplete: "tel",
                })}
              />
              {errors.phone && (
                <p id="demo-phone-err" className={styles.fieldError} role="alert">
                  {errors.phone}
                </p>
              )}
            </div>

            {/* Learners count */}
            <div className={styles.field}>
              <label htmlFor="demo-learnersCount" className={styles.label}>
                Number of learners
              </label>
              <input
                {...inputProps("learnersCount", {
                  type: "number",
                  min: "0",
                  max: COUNT_MAX,
                  step: "1",
                  placeholder: "0",
                })}
              />
              {errors.learnersCount && (
                <p id="demo-learnersCount-err" className={styles.fieldError} role="alert">
                  {errors.learnersCount}
                </p>
              )}
            </div>

            {/* Trainers count */}
            <div className={styles.field}>
              <label htmlFor="demo-trainersCount" className={styles.label}>
                Number of trainers
              </label>
              <input
                {...inputProps("trainersCount", {
                  type: "number",
                  min: "0",
                  max: COUNT_MAX,
                  step: "1",
                  placeholder: "0",
                })}
              />
              {errors.trainersCount && (
                <p id="demo-trainersCount-err" className={styles.fieldError} role="alert">
                  {errors.trainersCount}
                </p>
              )}
            </div>

            {/* Current tool */}
            <div className={styles.field}>
              <label htmlFor="demo-currentTool" className={styles.label}>
                Current training tool
              </label>
              <input
                {...inputProps("currentTool", {
                  type: "text",
                  placeholder: "Moodle, Google Classroom…",
                  maxLength: LIMITS.currentTool,
                })}
              />
              {errors.currentTool && (
                <p id="demo-currentTool-err" className={styles.fieldError} role="alert">
                  {errors.currentTool}
                </p>
              )}
            </div>

            {/* Timeline */}
            <div className={styles.field}>
              <label htmlFor="demo-timeline" className={styles.label}>
                When do you want to start?
              </label>
              <div className={styles.selectWrap}>
                <select
                  id="demo-timeline"
                  name="timeline"
                  value={fields.timeline}
                  onChange={handleChange}
                  aria-describedby={errors.timeline ? "demo-timeline-err" : undefined}
                  aria-invalid={errors.timeline ? "true" : undefined}
                  className={`${styles.select}${errors.timeline ? ` ${styles.inputError}` : ""}`}
                >
                  {TIMELINES.map((v) => (
                    <option key={v} value={v}>{v || "Select timeline…"}</option>
                  ))}
                </select>
              </div>
              {errors.timeline && (
                <p id="demo-timeline-err" className={styles.fieldError} role="alert">
                  {errors.timeline}
                </p>
              )}
            </div>

            {/* Budget range */}
            <div className={styles.field}>
              <label htmlFor="demo-budgetRange" className={styles.label}>Budget range</label>
              <div className={styles.selectWrap}>
                <select
                  id="demo-budgetRange"
                  name="budgetRange"
                  value={fields.budgetRange}
                  onChange={handleChange}
                  aria-describedby={errors.budgetRange ? "demo-budgetRange-err" : undefined}
                  aria-invalid={errors.budgetRange ? "true" : undefined}
                  className={`${styles.select}${errors.budgetRange ? ` ${styles.inputError}` : ""}`}
                >
                  {BUDGETS.map((v) => (
                    <option key={v} value={v}>{v || "Select budget…"}</option>
                  ))}
                </select>
              </div>
              {errors.budgetRange && (
                <p id="demo-budgetRange-err" className={styles.fieldError} role="alert">
                  {errors.budgetRange}
                </p>
              )}
            </div>

            {/* How did you hear about us */}
            <div className={styles.field}>
              <label htmlFor="demo-campaign" className={styles.label}>
                How did you hear about us?
              </label>
              <input
                {...inputProps("campaign", {
                  type: "text",
                  placeholder: "LinkedIn, referral, Google…",
                  maxLength: LIMITS.campaign,
                })}
              />
              {errors.campaign && (
                <p id="demo-campaign-err" className={styles.fieldError} role="alert">
                  {errors.campaign}
                </p>
              )}
            </div>

            {/* Need summary */}
            <div className={`${styles.field} ${styles.spanFull}`}>
              <label htmlFor="demo-needSummary" className={styles.label}>
                Tell us about your training needs
              </label>
              <textarea
                id="demo-needSummary"
                name="needSummary"
                value={fields.needSummary}
                onChange={handleChange}
                placeholder="What outcomes are you looking for? Any specific topics or team structure we should know about?"
                maxLength={LIMITS.needSummary}
                aria-describedby={errors.needSummary ? "demo-needSummary-err" : undefined}
                aria-invalid={errors.needSummary ? "true" : undefined}
                className={`${styles.textarea}${errors.needSummary ? ` ${styles.inputError}` : ""}`}
                rows={4}
              />
              {errors.needSummary && (
                <p id="demo-needSummary-err" className={styles.fieldError} role="alert">
                  {errors.needSummary}
                </p>
              )}
            </div>
          </div>

          <hr className={styles.divider} aria-hidden="true" />
        </div>

        {/* ── Consent checkbox ── */}
        <div className={styles.consentRow}>
          <input
            type="checkbox"
            id="demo-consent"
            name="consent"
            checked={fields.consent}
            onChange={handleChange}
            aria-describedby={errors.consent ? "demo-consent-err" : undefined}
            aria-invalid={errors.consent ? "true" : undefined}
            aria-required="true"
          />
          <label htmlFor="demo-consent" className={styles.consentLabel}>
            {copy.consent}{" "}
            <span style={{ color: "#f97316" }} aria-hidden="true">*</span>
          </label>
        </div>
        {errors.consent && (
          <p id="demo-consent-err" className={styles.fieldError} role="alert" style={{ marginTop: 6 }}>
            {errors.consent}
          </p>
        )}

        {/* ── Submit ── */}
        <button
          type="submit"
          className={styles.submitBtn}
          disabled={sending || redirecting}
          aria-busy={sending || redirecting}
        >
          {sending || redirecting ? (
            <>
              <span aria-hidden="true">⏳</span> Sending…
            </>
          ) : (
            <>
              <span aria-hidden="true">🚀</span> {copy.button}
            </>
          )}
        </button>

        {/* ── Privacy note ── */}
        <p className={styles.privacyNote}>{copy.privacy}</p>

        {/* ── Google reCAPTCHA legal line — only when reCAPTCHA is on ── */}
        {RECAPTCHA_SITE_KEY && (
          <p className={styles.privacyNote}>
            This site is protected by reCAPTCHA and the Google{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
              Privacy Policy
            </a>{" "}
            and{" "}
            <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">
              Terms of Service
            </a>{" "}
            apply.
          </p>
        )}
      </form>
    </div>
  );
}
