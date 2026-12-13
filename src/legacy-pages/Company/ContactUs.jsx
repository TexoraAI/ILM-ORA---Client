"use client";

import { useState, useEffect, useRef } from "react";
import { useLocation } from "@/lib/routerCompat";
import { Mail, Phone, MapPin, ArrowRight, ChevronDown, Check } from "lucide-react";

// Real API
import { submitContactForm } from "../../services/notificationService";

// Shared shell (Navbar + Footer) used by every public page
import PublicLayout from "../Landing/components/PublicLayout";

import { CONTACT_FAQS as FAQS } from "@/data/contactFaqs";

/* ═══════════════════════════════════════════════════
   ILM ORA · CONTACT US
   Form fields now match the "ILM ORA flow demo" customer form exactly.
   UI matches homepage / Pricing: white page + faint grid,
   hero panel, unbold headings, smaller fonts.
   All CSS scoped under `.con-page`.
═══════════════════════════════════════════════════ */

const BRAND = {
  navy:    "#1a2340",
  orange:  "#f97316",
  orangeD: "#ea580c",
  orangeL: "#fff3e8",
  orangeB: "#fcd4a8",
  green:   "#16a34a",
  greenL:  "#f0fdf4",
  greenB:  "#bbf7d0",
  teal:    "#0d9488",
};

const THEMES = {
  light: {
    bg: "#ffffff", grid: "rgba(100,116,139,0.2)", cream2: "#f6f3ee",
    surface: "#ffffff", heading: "#1a2340", text: "#334155",
    muted: "#5b6475", muted2: "#8a93a6", border: "#e9e5df", borderM: "#d9d3c9",
    sub: "#5b6475",
    errBg: "#fef2f2", errBorder: "#fecaca", errText: "#dc2626",
  },
  dark: {
    bg: "#0d1017", grid: "rgba(255,255,255,0.04)", cream2: "#10141c",
    surface: "#141821", heading: "#ffffff", text: "#e2e8f0",
    muted: "#a7b0c0", muted2: "#8b93a6", border: "#232936", borderM: "#2c3345",
    sub: "#c7d0e0",
    errBg: "#3f1d1f", errBorder: "#7f1d1d", errText: "#fca5a5",
  },
};

function buildCSS(T) {
  return `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');

.con-page, .con-page *, .con-page *::before, .con-page *::after { box-sizing: border-box; }
.con-page { --wrap: 1100px; }
.con-page {
  background-color: ${T.bg};
  background-image:
    linear-gradient(${T.grid} 1px, transparent 1px),
    linear-gradient(90deg, ${T.grid} 1px, transparent 1px);
  background-size: 48px 48px;
  -webkit-font-smoothing: antialiased;
  scroll-behavior: smooth;
}
.con-page ::-webkit-scrollbar { width: 4px; }
.con-page ::-webkit-scrollbar-track { background: ${T.cream2}; }
.con-page ::-webkit-scrollbar-thumb { background: ${T.orange}80; border-radius: 4px; }
.con-page a { text-decoration: none; transition: color .18s; }

@keyframes fadeUp  { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0); } }
@keyframes scaleIn { from { opacity:0; transform:scale(.97); } to { opacity:1; transform:scale(1); } }
@keyframes spin    { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }

/* Hero panel */
.con-page .hero-panel {
  background: ${T.surface};
  border-top: 1px solid ${T.border}; border-bottom: 1px solid ${T.border};
  border-radius: 0; width: 100%;
  padding: 26px max(24px, calc((100% - var(--wrap)) / 2 + 24px));
}

/* Info card */
.con-page .info-card {
  background: ${T.surface}; border: 1px solid ${T.border};
  border-radius: 18px; padding: 26px 24px;
  display: flex; align-items: flex-start; gap: 16px;
  transition: transform .25s, box-shadow .25s, border-color .25s;
}
.con-page .info-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 16px 40px rgba(26,35,64,0.08);
  border-color: rgba(249,115,22,0.4);
}

/* Form card + FAQ card */
.con-page .form-card, .con-page .faq-card {
  background: ${T.surface}; border: 1px solid ${T.border};
  border-radius: 20px; box-shadow: 0 2px 14px rgba(26,35,64,0.04);
}
.con-page .form-card { padding: 36px 32px; }
.con-page .faq-card  { padding: 30px 26px; }

/* Form sections */
.con-page .form-group-label {
  display: flex; align-items: center; gap: 12px; margin: 6px 0 -2px;
  font-size: 11px; font-weight: 500; letter-spacing: .14em; text-transform: uppercase;
  color: ${T.orange}; font-family: 'DM Mono', monospace; white-space: nowrap;
}
.con-page .form-group-label::after { content: ''; flex: 1; height: 1px; background: ${T.borderM}; }

.con-page .f-label {
  display: block; font-size: 12.5px; font-weight: 500; color: ${T.heading};
  font-family: 'Plus Jakarta Sans', sans-serif; margin-bottom: 7px;
}

/* Inputs */
.con-page .con-input {
  width: 100%; padding: 12px 15px; border-radius: 12px; font-size: 13.5px;
  font-family: 'Sora', sans-serif; font-weight: 400; color: ${T.heading};
  background: ${T.cream2}; border: 1px solid ${T.border}; outline: none;
  transition: border-color .18s, box-shadow .18s, background .18s;
}
.con-page .con-input:focus {
  border-color: ${T.orange}; box-shadow: 0 0 0 3px ${T.orange}18; background: ${T.surface};
}
.con-page .con-input.err { border-color: ${T.errText}; box-shadow: 0 0 0 3px ${T.errText}18; }
.con-page .con-input::placeholder { color: ${T.muted2}; }

/* Custom dropdown */
.con-page .sel-btn {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  text-align: left; cursor: pointer;
}
.con-page .sel-btn .ph { color: ${T.muted2}; }
.con-page .sel-btn .val { color: ${T.heading}; font-weight: 500; }
.con-page .sel-btn.has { background: ${T.surface}; border-color: rgba(249,115,22,0.55); }
.con-page .sel-btn.open { border-color: ${T.orange}; box-shadow: 0 0 0 3px ${T.orange}18; background: ${T.surface}; }
.con-page .sel-menu {
  position: absolute; top: calc(100% + 6px); left: 0; right: 0; z-index: 40;
  list-style: none; margin: 0; padding: 6px; max-height: 260px; overflow-y: auto;
  background: ${T.surface}; border: 1px solid ${T.borderM}; border-radius: 14px;
  box-shadow: 0 16px 40px rgba(0,0,0,0.18); animation: scaleIn .15s ease;
}
.con-page .sel-opt {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 10px 12px; border-radius: 9px; cursor: pointer;
  font-size: 13px; font-weight: 400; color: ${T.text}; font-family: 'Sora', sans-serif;
  transition: background .15s, color .15s;
}
.con-page .sel-opt:hover { background: rgba(249,115,22,0.1); color: ${T.orange}; }
.con-page .sel-opt.on { background: rgba(249,115,22,0.16); color: ${T.orange}; font-weight: 500; }

/* Chips (multi-select) */
.con-page .chip {
  padding: 8px 15px; border-radius: 999px; cursor: pointer;
  font-size: 12.5px; font-weight: 500; font-family: 'Plus Jakarta Sans', sans-serif;
  background: ${T.surface}; color: ${T.heading}; border: 1px solid ${T.border};
  transition: all .2s;
}
.con-page .chip:hover { border-color: ${T.orange}; color: ${T.orange}; }
.con-page .chip.on { background: ${T.orange}; border-color: ${T.orange}; color: #fff; }

/* Consent checkbox */
.con-page .consent {
  display: flex; align-items: flex-start; gap: 10px; cursor: pointer;
  font-size: 12.5px; line-height: 1.6; color: ${T.text}; font-family: 'Sora', sans-serif;
}
.con-page .consent input {
  width: 16px; height: 16px; margin: 2px 0 0; flex-shrink: 0;
  accent-color: ${T.orange}; cursor: pointer;
}

/* Button */
.con-page .btn-orange {
  display: inline-flex; align-items: center; gap: 8px; padding: 13px 30px;
  background: linear-gradient(135deg, ${T.orange}, ${T.orangeD});
  color: #fff; font-weight: 600; font-size: 14px; border-radius: 12px; border: none; cursor: pointer;
  font-family: 'Plus Jakarta Sans', sans-serif; box-shadow: 0 6px 18px rgba(249,115,22,0.3);
  transition: transform .2s, box-shadow .2s;
}
.con-page .btn-orange:hover { transform: translateY(-2px); box-shadow: 0 10px 26px rgba(249,115,22,0.45); color: #fff; }

/* FAQ */
.con-page .faq-item {
  border-radius: 14px; border: 1px solid ${T.border}; overflow: hidden;
  transition: border-color .2s, box-shadow .2s;
}
.con-page .faq-item:hover { border-color: rgba(249,115,22,0.35); }
.con-page .faq-item.open  { border-color: rgba(249,115,22,0.45); box-shadow: 0 6px 24px rgba(249,115,22,0.08); }
.con-page .faq-btn {
  width: 100%; display: flex; justify-content: space-between; align-items: center;
  padding: 15px 18px; text-align: left; gap: 12px; background: transparent; border: none; cursor: pointer;
}
.con-page .faq-answer {
  padding: 0 18px 15px; font-size: 13px; color: ${T.muted};
  font-family: 'Sora', sans-serif; font-weight: 400; line-height: 1.75;
}

/* Error banner */
.con-page .error-banner {
  border-radius: 12px; padding: 13px 16px; background: ${T.errBg};
  border: 1px solid ${T.errBorder}; color: ${T.errText}; font-size: 13px;
  font-family: 'Sora', sans-serif; display: flex; align-items: center; gap: 10px;
}

/* Responsive: big desktop / Mac -> laptop -> iPad -> iPad mini -> phones (iPhone, Pixel, small) */
@media (min-width: 1600px) { .con-page { --wrap: 1280px; } }
@media (min-width: 2200px) { .con-page { --wrap: 1480px; } }
@media (max-width: 1000px) {
  .con-page .form-faq-grid { grid-template-columns: 1fr !important; }
}
@media (max-width: 768px) {
  .con-page .hero-panel { padding: 18px 20px; }
  .con-page .hdr-panel { margin-top: 20px !important; }
  .con-page .form-card { padding: 26px 20px; }
  .con-page .faq-card { padding: 24px 18px; }
  .con-page .con-wrap { padding-left: 20px !important; padding-right: 20px !important; }
  .con-page .con-input { font-size: 16px; min-height: 46px; }
}
@media (max-width: 560px) {
  .con-page .form-row { grid-template-columns: 1fr !important; }
  .con-page .form-row > * { grid-column: auto !important; }
  .con-page .con-wrap { padding-left: 16px !important; padding-right: 16px !important; }
  .con-page .hero-panel { padding: 16px; }
  .con-page .form-card { padding: 22px 16px; }
  .con-page .faq-card { padding: 20px 14px; }
  .con-page .info-card { padding: 20px 18px; }
  .con-page .hero-btns > * { flex: 1 1 100%; justify-content: center; }
}
@media (max-width: 360px) {
  .con-page .form-card { padding: 18px 12px; }
  .con-page .chip { padding: 7px 12px; font-size: 12px; }
}
`;
}

/* ═══════════════════════════════════════════════════
   FORM CONFIG — copied 1:1 from ILM ORA flow demo (customer form)
═══════════════════════════════════════════════════ */

const INTERESTS = [
  "LMS",
  "Request for Teaching",
  "Customize Training",
  "Corporate Training",
  "Workspace",
  "Calendry",
  "Workshop",
  "Custom",
];

const INDUSTRIES = [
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

const SIZE       = ["1 – 10", "11 – 50", "51 – 200", "201 – 1,000", "1,000+"];
const MODE       = ["Online (live)", "On-site", "Hybrid"];
const START_OPTS = ["Immediately", "Within 1 month", "1 – 3 months", "3 – 6 months", "Just exploring"];
const HEARD_OPTS = ["Google search", "LinkedIn", "Instagram / YouTube", "WhatsApp", "Friend / colleague", "Event / workshop", "Other"];

const sel   = (label, options) => ({ label, type: "select", options });
const txt   = (label)          => ({ label, type: "text" });
const chips = (label, options) => ({ label, type: "chips", options });

const START = sel("Preferred start date", START_OPTS);
const HEARD = sel("How did you hear about us?", HEARD_OPTS);

const FIELDS = {
  "LMS": [
    sel("Number of learners", SIZE),
    sel("Current LMS / tool", ["Moodle", "Google Classroom", "Canvas", "Blackboard", "TalentLMS", "Microsoft Teams", "Manual (Excel / WhatsApp)", "No LMS yet"]),
    START,
    chips("LMS features you need", ["Course creation", "Live classes", "Quizzes & assessments", "Attendance tracking", "Certificates", "Reports & analytics"]),
  ],
  "Request for Teaching": [
    txt("Subject / expertise"),
    sel("Teaching experience", ["0 – 2 years", "3 – 5 years", "6 – 10 years", "10+ years"]),
    txt("LinkedIn / portfolio link"),
  ],
  "Customize Training": [
    txt("Training topic"),
    sel("Team size", SIZE),
    sel("Training mode", MODE),
    START,
  ],
  "Corporate Training": [
    txt("Training topic / skill area"),
    sel("Employees to train", SIZE),
    sel("Training mode", MODE),
    START,
  ],
  "Workspace": [
    sel("Team size", SIZE),
    sel("Current meeting tool", ["Zoom", "Google Meet", "Microsoft Teams", "Webex", "None"]),
    chips("Features you need", ["Live sessions", "Recordings", "Whiteboard", "Attendance tracking", "Meeting notes"]),
  ],
  "Calendry": [
    sel("Team size", SIZE),
    sel("Current scheduling tool", ["Google Calendar", "Outlook Calendar", "Calendly", "Manual (WhatsApp / Excel)", "None"]),
    chips("Features you need", ["Class scheduling", "Booking links", "Reminders", "Calendar sync", "Team availability"]),
  ],
  "Workshop": [
    txt("Workshop topic"),
    sel("Number of participants", SIZE),
    sel("Workshop format", MODE),
    sel("Preferred date", START_OPTS),
  ],
  "Custom": [START],
};

const TEACHING = "Request for Teaching";

// Same as demo: interest fields, then "How did you hear about us?" (not for Request for Teaching)
const fieldsFor = (interest) =>
  interest ? [...FIELDS[interest], ...(interest === TEACHING ? [] : [HEARD])] : [];

// Every optional dropdown also gets a "Custom" option → shows a text box
const CUSTOM_OPT = "Custom";
const customKey = (label) => `${label}*`;

const EMPTY_FORM = {
  name: "", email: "", phone: "", org: "",
  industry: "", industryOther: "",
  interest: "", customInterest: "",
  consent: false,
  details: {},          // keyed by field label (same as demo)
};

/* Custom dropdown — shows the chosen value, highlights it in the list */
function Select({ name, value, onChange, options, placeholder, error, clearable = false }) {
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
    onChange({ target: { name, value: clearable && o === value ? "" : o } });
    setOpen(false);
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`con-input sel-btn${open ? " open" : ""}${value ? " has" : ""}${error ? " err" : ""}`}
      >
        <span className={value ? "val" : "ph"}>{value || placeholder}</span>
        <ChevronDown
          size={16}
          color={value || open ? "#f97316" : "#8a93a6"}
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

const ContactUs = ({ theme, toggleTheme, setShowLoginModal, scrollToSection }) => {
  const { pathname } = useLocation();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [apiError, setApiError] = useState("");
  const [openFaq, setOpenFaq] = useState(null);

  const T = { ...BRAND, ...THEMES[theme === "dark" ? "dark" : "light"] };
  const CSS = buildCSS(T);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);

  const INFO_CARDS = [
    { icon: Mail,   color: T.orange, label: "Email Us",  value: "ilmora@texora.ai",         sub: "We reply within 24 hours" },
    { icon: Phone,  color: T.green,  label: "Call Us",   value: "+91 9205299338",           sub: "Mon – Fri, 9am to 6pm IST" },
    { icon: MapPin, color: T.teal,   label: "Office",    value: "7125 Silent Creek Ave SE", sub: "Snoqualmie, WA 98065" },
  ];

  const isTeaching = form.interest === TEACHING;

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Full name is required.";
    if (!form.email.trim()) e.email = "Email address is required.";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email.";
    if (!form.org.trim()) e.org = "Organisation name is required.";
    if (!form.interest) e.interest = "Please choose an option.";
    if (!isTeaching && !form.industry) e.industry = "Please choose your industry.";
    if (form.interest === "Custom" && !form.customInterest.trim()) e.customInterest = "Please tell us what you need.";
    if (!form.consent) e.consent = "Please agree so we can contact you.";
    return e;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) =>
      name === "interest" && value !== p.interest
        ? { ...p, interest: value, details: {} }   // interest changed → optional answers reset
        : { ...p, [name]: value }
    );
    setErrors((p) => ({ ...p, [name]: "" }));
    if (apiError) setApiError("");
  };

  const setDetail = (label, value) =>
    setForm((p) => ({ ...p, details: { ...p.details, [label]: value } }));

  const toggleChip = (label, val) =>
    setForm((p) => {
      const cur = p.details[label] || [];
      return {
        ...p,
        details: { ...p.details, [label]: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val] },
      };
    });

  const fields = fieldsFor(form.interest);

  // Layout: selects/text sit two per row, chips take a full row,
  // and a lone half-width field at the end of a run is stretched full width.
  const layout = (() => {
    let run = 0;
    return fields.map((f, i) => {
      if (f.type === "chips") { run = 0; return true; }
      run += 1;
      const nextIsBreak = i === fields.length - 1 || fields[i + 1].type === "chips";
      const full = nextIsBreak && run % 2 === 1;
      return full;
    });
  })();

  // Builds the message text sent to the same existing contact API
  const buildMessage = () => {
    const interest = form.interest === "Custom" ? `Custom – ${form.customInterest.trim()}` : form.interest;
    const industry = form.industry === "Other"
      ? (form.industryOther.trim() || "Other")
      : form.industry;

    const extra = fieldsFor(form.interest).map((f) => {
      const v = form.details[f.label];
      let val = Array.isArray(v) ? v.join(", ") : (v || "").trim();
      if (f.type === "select" && v === CUSTOM_OPT) {
        const typed = (form.details[customKey(f.label)] || "").trim();
        val = typed ? `Custom – ${typed}` : "Custom";
      }
      return val && `${f.label}: ${val}`;
    });

    return [
      `Organisation: ${form.org.trim()}`,
      !isTeaching && industry && `Industry: ${industry}`,
      `Interest: ${interest}`,
      ...extra,
      "Consent: agreed to be contacted by ILM ORA",
    ].filter(Boolean).join("\n");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");

    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      const { ok, status, data } = await submitContactForm({
        fullName:    form.name.trim(),
        email:       form.email.trim().toLowerCase(),
        phoneNumber: form.phone.trim() || undefined,
        topic:       form.interest === "Custom" ? "Custom" : form.interest,
        message:     buildMessage(),
      });

      if (ok) {
        setSent(true);
      } else if (status === 400) {
        setApiError(data?.message || "Please check your inputs and try again.");
      } else {
        setApiError("Something went wrong. Please try again in a moment.");
      }
    } catch {
      setApiError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const errStyle = { fontSize: 12, color: T.errText, marginTop: 4, fontFamily: "'Sora',sans-serif" };

  return (
    <PublicLayout
      theme={theme}
      toggleTheme={toggleTheme}
      setShowLoginModal={setShowLoginModal}
      scrollToSection={scrollToSection}
    >
      <style>{CSS}</style>

      <div
        className="con-page"
        style={{
          minHeight: "100vh", width: "100%", overflowX: "hidden",
          fontFamily: "'Sora','Plus Jakarta Sans',system-ui,sans-serif",
          color: T.text,
        }}
      >

        {/* ══ HERO ══ */}
        <section className="con-hero" style={{ padding: 0 }}>
          <div className="hero-panel" style={{ textAlign: "left" }}>

            <div style={{ marginBottom: 14, animation: "fadeUp .5s .05s ease both" }}>
              <span style={{
                padding: "8px 18px", borderRadius: 999,
                background: T.surface, border: `1px solid ${T.border}`,
                fontSize: 11, fontWeight: 500, letterSpacing: "0.12em",
                color: T.muted, fontFamily: "'DM Mono',monospace", textTransform: "uppercase",
              }}>
                We're here to help · ILM ORA Support
              </span>
            </div>

            <h1 style={{
              fontFamily: "'Plus Jakarta Sans',sans-serif",
              fontSize: "clamp(24px,3vw,30px)", fontWeight: 400,
              color: T.heading, lineHeight: 1.15, letterSpacing: "-0.4px",
              margin: "0 0 8px", animation: "fadeUp .52s .1s ease both",
            }}>
              Get in touch with <span style={{ color: T.green }}>ILM</span>{" "}
              <span style={{ color: T.orange }}>ORA</span>
            </h1>

            <p style={{
              fontSize: 13, color: T.sub, lineHeight: 1.7, fontWeight: 400,
              maxWidth: "none", margin: "0 0 18px",
              fontFamily: "'Sora',sans-serif", animation: "fadeUp .52s .16s ease both",
            }}>
              Courses, billing, accounts or a personalised demo — tell us what you need and the ILM ORA team will reply within 24 hours.
            </p>

            <div className="hero-btns" style={{ display: "flex", gap: 12, flexWrap: "wrap", animation: "fadeUp .52s .22s ease both" }}>
              <button
                className="btn-orange"
                onClick={() => document.getElementById("contact-form")?.scrollIntoView({ behavior: "smooth" })}
              >
                Send a Message <ArrowRight size={16} />
              </button>
              <a
                href="mailto:ilmora@texora.ai"
                style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  padding: "12px 24px", borderRadius: 12,
                  background: "transparent", border: `1px solid ${T.borderM}`,
                  color: T.heading, fontSize: 14, fontWeight: 600,
                  fontFamily: "'Plus Jakarta Sans',sans-serif",
                }}
              >
                <Mail size={15} /> ilmora@texora.ai
              </a>
            </div>
          </div>
        </section>

        {/* ══ INFO CARDS ══ */}
        <div className="con-wrap" style={{ maxWidth: "var(--wrap)", margin: "0 auto", padding: "24px 24px 0" }}>
          <div className="info-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20 }}>
            {INFO_CARDS.map((card, i) => {
              const Ic = card.icon;
              return (
                <div key={i} className="info-card" style={{ animation: `fadeUp .4s ${i * 80 + 100}ms ease both` }}>
                  <div style={{
                    width: 46, height: 46, borderRadius: 13, flexShrink: 0,
                    background: card.color + "14", border: `1px solid ${card.color}30`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>
                    <Ic size={20} color={card.color} strokeWidth={1.8} />
                  </div>
                  <div>
                    <span style={{
                      fontSize: 11, fontWeight: 500, letterSpacing: "0.14em",
                      textTransform: "uppercase", fontFamily: "'DM Mono',monospace",
                      color: card.color, display: "block", marginBottom: 4,
                    }}>{card.label}</span>
                    <div style={{
                      fontFamily: "'Plus Jakarta Sans',sans-serif",
                      fontWeight: 600, fontSize: 15, color: T.heading, marginBottom: 3, overflowWrap: "anywhere",
                    }}>{card.value}</div>
                    <div style={{ fontSize: 12.5, fontWeight: 400, color: T.sub, fontFamily: "'Sora',sans-serif" }}>
                      {card.sub}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ══ FORM + FAQ ══ */}
        <div id="contact-form" className="hero-panel hdr-panel" style={{ marginTop: 28, textAlign: "left" }}>

          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 10 }}>
            <span style={{ fontSize: 12, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase", color: T.muted, fontFamily: "'DM Mono',monospace", whiteSpace: "nowrap" }}>Contact Us</span>
            <div style={{ flex: 1, height: 1, background: T.borderM }} />
          </div>
          <h2 style={{
            fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 400,
            fontSize: "clamp(20px,2.4vw,24px)", color: T.heading, letterSpacing: "-0.5px", margin: "0 0 8px",
          }}>
            We'd love to <span style={{ color: T.orange }}>hear from you.</span>
          </h2>
          <p style={{ fontSize: 12.5, fontWeight: 400, color: T.sub, fontFamily: "'Sora',sans-serif", lineHeight: 1.75, maxWidth: "none", margin: 0 }}>
            Fill in the form below or find quick answers in our FAQ section.
          </p>
        </div>

        <section className="con-wrap" style={{ maxWidth: "var(--wrap)", margin: "0 auto", padding: "24px 24px 36px" }}>

          <div className="form-faq-grid" style={{ display: "grid", gridTemplateColumns: "3fr 2fr", gap: 24, alignItems: "start" }}>

            {/* ── FORM ── */}
            <div className="form-card">
              <h3 style={{
                fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 400, fontSize: 18,
                color: T.heading, letterSpacing: "-0.3px", margin: "0 0 6px",
              }}>Contact us / Book a <span style={{ color: T.orange }}>demo</span></h3>
              <p style={{ fontSize: 12.5, fontWeight: 400, color: T.sub, fontFamily: "'Sora',sans-serif", margin: "0 0 26px" }}>
                Tell us about your organisation and we'll arrange a personalised walkthrough — usually within one business day.
              </p>

              {sent ? (
                <div style={{
                  borderRadius: 16, padding: "40px 28px", textAlign: "center",
                  background: T.greenL, border: `1px solid ${T.greenB}`,
                  animation: "scaleIn .3s ease",
                }}>
                  <div style={{
                    width: 56, height: 56, borderRadius: "50%",
                    background: T.green + "18", border: `2px solid ${T.greenB}`,
                    display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px",
                  }}>
                    <svg width="24" height="24" fill="none" stroke={T.green} strokeWidth="2.5" viewBox="0 0 24 24">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <div style={{
                    fontFamily: "'Plus Jakarta Sans',sans-serif",
                    fontWeight: 600, fontSize: 18, color: T.green, marginBottom: 8,
                  }}>Thank you for submitting!</div>
                  <p style={{ fontSize: 13.5, fontWeight: 400, color: "#475569", fontFamily: "'Sora',sans-serif", lineHeight: 1.7, margin: "0 0 20px" }}>
                    {isTeaching
                      ? "Received. Our trainer team will review your teaching request and get back to you."
                      : "Our team will connect with you shortly."}
                  </p>
                  <button
                    onClick={() => { setSent(false); setApiError(""); setErrors({}); setForm(EMPTY_FORM); }}
                    style={{
                      padding: "10px 24px", borderRadius: 10, background: "#fff",
                      border: `1px solid ${T.greenB}`, color: T.green, fontWeight: 600, fontSize: 13,
                      fontFamily: "'Plus Jakarta Sans',sans-serif", cursor: "pointer",
                    }}
                  >
                    Submit another response
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 18 }}>

                  {apiError && (
                    <div className="error-banner">
                      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" style={{ flexShrink: 0 }}>
                        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                      </svg>
                      {apiError}
                    </div>
                  )}

                  <div className="form-group-label">Required information</div>

                  {/* Name + Email */}
                  <div className="form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <div>
                      <label className="f-label">Full name <span style={{ color: T.errText }}>*</span></label>
                      <input name="name" type="text" value={form.name} onChange={handleChange}
                        placeholder="Ali Hassan" className={`con-input${errors.name ? " err" : ""}`} />
                      {errors.name && <p style={errStyle}>{errors.name}</p>}
                    </div>
                    <div>
                      <label className="f-label">Email <span style={{ color: T.errText }}>*</span></label>
                      <input name="email" type="email" value={form.email} onChange={handleChange}
                        placeholder="ali@company.com" className={`con-input${errors.email ? " err" : ""}`} />
                      {errors.email && <p style={errStyle}>{errors.email}</p>}
                    </div>
                  </div>

                  {/* Phone + Org */}
                  <div className="form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <div>
                      <label className="f-label">Phone</label>
                      <input name="phone" type="tel" value={form.phone} onChange={handleChange}
                        placeholder="+91 9205299338" className="con-input" />
                    </div>
                    <div>
                      <label className="f-label">Organisation name <span style={{ color: T.errText }}>*</span></label>
                      <input name="org" type="text" value={form.org} onChange={handleChange}
                        placeholder="Your company / institute" className={`con-input${errors.org ? " err" : ""}`} />
                      {errors.org && <p style={errStyle}>{errors.org}</p>}
                    </div>
                  </div>

                  {/* Industry + Interest (Industry is hidden for "Request for Teaching") */}
                  <div className="form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    {!isTeaching && (
                      <div>
                        <label className="f-label">Industry <span style={{ color: T.errText }}>*</span></label>
                        <Select
                          name="industry" value={form.industry} onChange={handleChange}
                          options={INDUSTRIES} placeholder="Select..." error={errors.industry}
                        />
                        {errors.industry && <p style={errStyle}>{errors.industry}</p>}
                        {form.industry === "Other" && (
                          <input name="industryOther" type="text" maxLength={200} autoFocus
                            value={form.industryOther} onChange={handleChange}
                            placeholder="Your industry"
                            className="con-input" style={{ marginTop: 8, animation: "fadeUp .25s ease both" }} />
                        )}
                      </div>
                    )}
                    <div style={isTeaching ? { gridColumn: "1 / -1" } : undefined}>
                      <label className="f-label">Choose your interest <span style={{ color: T.errText }}>*</span></label>
                      <Select
                        name="interest" value={form.interest} onChange={handleChange}
                        options={INTERESTS} placeholder="Select..." error={errors.interest}
                      />
                      {errors.interest && <p style={errStyle}>{errors.interest}</p>}
                    </div>
                  </div>

                  {form.interest === "Custom" && (
                    <div style={{ animation: "fadeUp .25s ease both" }}>
                      <label className="f-label">Tell us what you need <span style={{ color: T.errText }}>*</span></label>
                      <input name="customInterest" type="text" value={form.customInterest} onChange={handleChange}
                        placeholder="Describe your requirement" className={`con-input${errors.customInterest ? " err" : ""}`} />
                      {errors.customInterest && <p style={errStyle}>{errors.customInterest}</p>}
                    </div>
                  )}

                  {/* Optional details — fields change with the chosen interest */}
                  {form.interest ? (
                    <>
                      <div className="form-group-label">Optional details</div>
                      <div className="form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                        {fields.map((f, i) => {
                          const v = form.details[f.label];
                          return (
                            <div key={`${form.interest}-${f.label}`} style={layout[i] ? { gridColumn: "1 / -1" } : undefined}>
                              <label className="f-label">
                                {f.label}
                                {f.type === "chips" && (
                                  <span style={{ fontWeight: 400, color: T.muted2 }}> (choose all that apply)</span>
                                )}
                              </label>

                              {f.type === "select" && (
                                <>
                                  <Select clearable name={f.label} value={v || ""}
                                    onChange={(e) => setDetail(f.label, e.target.value)}
                                    options={[...f.options, CUSTOM_OPT]} placeholder="Select..." />
                                  {v === CUSTOM_OPT && (
                                    <input type="text" autoFocus maxLength={200}
                                      value={form.details[customKey(f.label)] || ""}
                                      onChange={(e) => setDetail(customKey(f.label), e.target.value)}
                                      placeholder="Your answer"
                                      className="con-input" style={{ marginTop: 8, animation: "fadeUp .25s ease both" }} />
                                  )}
                                </>
                              )}

                              {f.type === "text" && (
                                <input type="text" value={v || ""} maxLength={200}
                                  onChange={(e) => setDetail(f.label, e.target.value)}
                                  className="con-input" />
                              )}

                              {f.type === "chips" && (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                  {f.options.map((n) => {
                                    const on = (v || []).includes(n);
                                    return (
                                      <button key={n} type="button" className={`chip${on ? " on" : ""}`}
                                        aria-pressed={on} onClick={() => toggleChip(f.label, n)}>
                                        {n}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <p style={{ fontSize: 12.5, color: T.muted2, fontFamily: "'Sora',sans-serif", margin: 0 }}>
                      Choose your interest above to see related questions.
                    </p>
                  )}

                  {/* Consent */}
                  <div>
                    <label className="consent">
                      <input
                        type="checkbox" checked={form.consent}
                        onChange={(e) => {
                          setForm((p) => ({ ...p, consent: e.target.checked }));
                          setErrors((p) => ({ ...p, consent: "" }));
                        }}
                      />
                      <span>I agree that ILM ORA may contact me <span style={{ color: T.errText }}>*</span></span>
                    </label>
                    {errors.consent && <p style={errStyle}>{errors.consent}</p>}
                  </div>

                  <button
                    type="submit" disabled={loading} className="btn-orange"
                    style={{
                      width: "100%", justifyContent: "center", marginTop: 6,
                      opacity: loading ? 0.75 : 1, cursor: loading ? "not-allowed" : "pointer",
                    }}
                  >
                    {loading ? (
                      <>
                        <svg style={{ animation: "spin 1s linear infinite", width: 16, height: 16 }} fill="none" viewBox="0 0 24 24">
                          <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                        Submitting...
                      </>
                    ) : (
                      <>Submit <ArrowRight size={16} /></>
                    )}
                  </button>
                </form>
              )}
            </div>

            {/* ── FAQ ── */}
            <div className="faq-card">
              <span style={{
                display: "block", fontSize: 11, fontWeight: 500, color: T.orange, letterSpacing: "0.14em",
                textTransform: "uppercase", fontFamily: "'DM Mono',monospace", marginBottom: 8,
              }}>Quick Answers</span>
              <h3 style={{
                fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 400, fontSize: 18,
                color: T.heading, letterSpacing: "-0.3px", margin: "0 0 6px",
              }}><span style={{ color: T.orange }}>FAQs</span></h3>
              <p style={{ fontSize: 12, fontWeight: 400, color: T.sub, fontFamily: "'Sora',sans-serif", margin: "0 0 20px", lineHeight: 1.7 }}>
                Quick answers to common questions.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {FAQS.map((faq, i) => (
                  <div key={i} className={`faq-item${openFaq === i ? " open" : ""}`}>
                    <h3 style={{ margin: 0, fontSize: "inherit", fontWeight: "inherit" }}>
                      <button
                        type="button" aria-expanded={openFaq === i} className="faq-btn"
                        onClick={() => setOpenFaq(openFaq === i ? null : i)}
                      >
                        <span style={{
                          fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 600,
                          fontSize: 13.5, color: T.heading, lineHeight: 1.5, flex: 1,
                        }}>{faq.q}</span>
                        <ChevronDown
                          size={16} color={T.orange}
                          style={{
                            flexShrink: 0,
                            transform: openFaq === i ? "rotate(180deg)" : "rotate(0deg)",
                            transition: "transform .2s",
                          }}
                        />
                      </button>
                    </h3>
                    <div className="faq-answer" hidden={openFaq !== i}>{faq.a}</div>
                  </div>
                ))}
              </div>

              <div style={{
                marginTop: 22, borderRadius: 14, padding: "16px 18px", textAlign: "center",
                background: T.orangeL, border: `1px solid ${T.orangeB}`,
              }}>
                <p style={{ fontSize: 12, fontWeight: 400, color: "#5b6475", fontFamily: "'Sora',sans-serif", margin: "0 0 6px" }}>
                  Still have questions?
                </p>
                <a
                  href="mailto:ilmora@texora.ai"
                  style={{ fontSize: 13.5, fontWeight: 600, color: T.orangeD, fontFamily: "'Plus Jakarta Sans',sans-serif" }}
                >
                  ilmora@texora.ai <ArrowRight size={13} style={{ verticalAlign: "-2px" }} />
                </a>
              </div>
            </div>

          </div>
        </section>

      </div>
    </PublicLayout>
  );
};

export default ContactUs;