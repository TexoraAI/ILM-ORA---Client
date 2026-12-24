"use client";

import { useState, useEffect, useRef } from "react";
import { useLocation } from "@/lib/routerCompat";
import { Mail, Phone, MapPin, ArrowRight, ChevronDown, Check } from "lucide-react";

import { submitContactForm } from "../../services/notificationService";
import PublicLayout from "../Landing/components/PublicLayout";
import { CONTACT_FAQS as FAQS } from "@/data/contactFaqs";
import { readContactSource } from "@/lib/contactSource";
import heroImg from "@/assets/CONTACT/contact-hero.webp";

// works with Vite (string) and Next (object with .src)
const HERO_SRC = typeof heroImg === "string" ? heroImg : heroImg?.src;

/* ILM ORA · CONTACT US — banner, info + form, contact groups, FAQ. CSS scoped under `.con-page`. */

const BRAND = {
  navy: "#1a2340", orange: "#f97316", orangeD: "#ea580c", orangeL: "#fff3e8", orangeB: "#fcd4a8",
  green: "#16a34a", greenL: "#f0fdf4", greenB: "#bbf7d0", teal: "#0d9488",
};

const THEMES = {
  light: {
    bg: "#ffffff", grid: "rgba(100,116,139,0.2)", cream2: "#f6f3ee", surface: "#ffffff",
    heading: "#1a2340", text: "#334155", muted: "#5b6475", muted2: "#8a93a6",
    border: "#e9e5df", borderM: "#d9d3c9", sub: "#5b6475",
    errBg: "#fef2f2", errBorder: "#fecaca", errText: "#dc2626",
  },
  dark: {
    bg: "#0d1017", grid: "rgba(255,255,255,0.04)", cream2: "#10141c", surface: "#141821",
    heading: "#ffffff", text: "#e2e8f0", muted: "#a7b0c0", muted2: "#8b93a6",
    border: "#232936", borderM: "#2c3345", sub: "#c7d0e0",
    errBg: "#3f1d1f", errBorder: "#7f1d1d", errText: "#fca5a5",
  },
};

function buildCSS(T) {
  return `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
.con-page, .con-page *, .con-page *::before, .con-page *::after { box-sizing: border-box; }
.con-page { --wrap: 1100px; background-color: ${T.bg};
  background-image: linear-gradient(${T.grid} 1px, transparent 1px), linear-gradient(90deg, ${T.grid} 1px, transparent 1px);
  background-size: 48px 48px; -webkit-font-smoothing: antialiased; scroll-behavior: smooth; }
.con-page a { text-decoration: none; transition: color .18s; }

@keyframes fadeUp  { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0); } }
@keyframes scaleIn { from { opacity:0; transform:scale(.97); } to { opacity:1; transform:scale(1); } }
@keyframes spin    { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }

/* Banner */
.con-page .con-banner { width: 100%; text-align: left; color: #fff;
  background: linear-gradient(135deg, ${T.navy} 0%, #243063 100%);
  padding: 34px 24px; border-bottom: 3px solid ${T.orange}; overflow: hidden; }
.con-page .con-banner h1 { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 500;
  font-size: clamp(26px, 3.6vw, 36px); letter-spacing: -0.5px; margin: 0 0 10px; }
.con-page .con-banner p { font-family: 'Sora', sans-serif; font-size: 14px; line-height: 1.7;
  color: #cbd5e1; max-width: 520px; margin: 0; }
.con-page .con-banner-in { max-width: var(--wrap); margin: 0 auto; display: grid; grid-template-columns: 1.15fr 1fr; gap: 32px; align-items: center; }
.con-page .con-banner-text { padding: 0; }
.con-page .con-banner-img { align-self: center; background: #fff; border-radius: 22px; overflow: hidden; max-width: 440px; width: 100%; justify-self: end;
  border: 4px solid rgba(255,255,255,0.14); box-shadow: 0 14px 40px rgba(0,0,0,0.35); }
.con-page .con-banner-img img { display: block; width: 100%; height: auto; }

/* Main: info + form */
.con-page .con-main { display: grid; grid-template-columns: 2fr 3fr; gap: 40px; align-items: start; }
.con-page .con-left h2 { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 500; font-size: 26px; color: ${T.heading}; margin: 0 0 12px; }
.con-page .con-left .lead { font-size: 13.5px; line-height: 1.75; color: ${T.sub}; font-family: 'Sora', sans-serif; margin: 0 0 24px; }
.con-page .con-left { display: flex; flex-direction: column; gap: 16px; }
.con-page .c-box { background: ${T.surface}; border: 1px solid ${T.border}; border-radius: 18px; padding: 22px 24px;
  box-shadow: 0 2px 14px rgba(26,35,64,0.06); transition: transform .25s, box-shadow .25s, border-color .25s; }
.con-page .c-box:hover { transform: translateY(-3px); box-shadow: 0 14px 34px rgba(26,35,64,0.09); border-color: rgba(249,115,22,0.4); }
.con-page .c-box .lead { margin: 0; }
.con-page .c-box h2 { margin: 0 0 10px; }
.con-page .c-row { display: flex; gap: 14px; align-items: flex-start; }
.con-page .full-band { width: 100vw; position: relative; left: 50%; margin-left: -50vw; border-radius: 0;
  border-left: 0; border-right: 0; padding: 26px 24px; }
.con-page .full-band:hover { transform: none; border-color: ${T.border}; box-shadow: 0 2px 14px rgba(26,35,64,0.06); }
.con-page .c-ico { width: 40px; height: 40px; border-radius: 11px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
.con-page .c-lbl { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; font-family: 'DM Mono', monospace; display: block; margin-bottom: 3px; }
.con-page .c-val { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 600; font-size: 14.5px; color: ${T.heading}; overflow-wrap: anywhere; }
.con-page .c-sub { font-size: 12.5px; color: ${T.sub}; font-family: 'Sora', sans-serif; }

.con-page .form-card, .con-page .faq-card { background: ${T.surface}; border: 1px solid ${T.border}; border-radius: 20px; box-shadow: 0 2px 14px rgba(26,35,64,0.04); }
.con-page .form-card { padding: 32px 28px; }
.con-page .faq-card { width: 100vw; position: relative; left: 50%; margin-left: -50vw; border-radius: 0;
  border-left: 0; border-right: 0; box-shadow: 0 -2px 14px rgba(26,35,64,0.04);
  padding: 22px max(24px, calc((100vw - var(--wrap)) / 2 + 24px)); }

.con-page .form-group-label { display: flex; align-items: center; gap: 12px; margin: 6px 0 -2px; font-size: 11px; font-weight: 500;
  letter-spacing: .14em; text-transform: uppercase; color: ${T.orange}; font-family: 'DM Mono', monospace; white-space: nowrap; }
.con-page .form-group-label::after { content: ''; flex: 1; height: 1px; background: ${T.borderM}; }
.con-page .f-label { display: block; font-size: 12.5px; font-weight: 500; color: ${T.heading}; font-family: 'Plus Jakarta Sans', sans-serif; margin-bottom: 7px; }

.con-page .con-input { width: 100%; padding: 12px 15px; border-radius: 12px; font-size: 13.5px; font-family: 'Sora', sans-serif;
  font-weight: 400; color: ${T.heading}; background: ${T.cream2}; border: 1px solid ${T.border}; outline: none;
  transition: border-color .18s, box-shadow .18s, background .18s; }
.con-page .con-input:focus { border-color: ${T.orange}; box-shadow: 0 0 0 3px ${T.orange}18; background: ${T.surface}; }
.con-page .con-input.err { border-color: ${T.errText}; box-shadow: 0 0 0 3px ${T.errText}18; }
.con-page .con-input::placeholder { color: ${T.muted2}; }

.con-page .sel-btn { display: flex; align-items: center; justify-content: space-between; gap: 10px; text-align: left; cursor: pointer; }
.con-page .sel-btn .ph { color: ${T.muted2}; }
.con-page .sel-btn .val { color: ${T.heading}; font-weight: 500; }
.con-page .sel-btn.has { background: ${T.surface}; border-color: rgba(249,115,22,0.55); }
.con-page .sel-btn.open { border-color: ${T.orange}; box-shadow: 0 0 0 3px ${T.orange}18; background: ${T.surface}; }
.con-page .sel-menu { position: absolute; top: calc(100% + 6px); left: 0; right: 0; z-index: 40; list-style: none; margin: 0; padding: 6px;
  max-height: 260px; overflow-y: auto; background: ${T.surface}; border: 1px solid ${T.borderM}; border-radius: 14px;
  box-shadow: 0 16px 40px rgba(0,0,0,0.18); animation: scaleIn .15s ease; }
.con-page .sel-opt { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border-radius: 9px;
  cursor: pointer; font-size: 13px; color: ${T.text}; font-family: 'Sora', sans-serif; transition: background .15s, color .15s; }
.con-page .sel-opt:hover { background: rgba(249,115,22,0.1); color: ${T.orange}; }
.con-page .sel-opt.on { background: rgba(249,115,22,0.16); color: ${T.orange}; font-weight: 500; }

.con-page .chip { padding: 8px 15px; border-radius: 999px; cursor: pointer; font-size: 12.5px; font-weight: 500;
  font-family: 'Plus Jakarta Sans', sans-serif; background: ${T.surface}; color: ${T.heading}; border: 1px solid ${T.border}; transition: all .2s; }
.con-page .chip:hover { border-color: ${T.orange}; color: ${T.orange}; }
.con-page .chip.on { background: ${T.orange}; border-color: ${T.orange}; color: #fff; }

.con-page .consent { display: flex; align-items: flex-start; gap: 10px; cursor: pointer; font-size: 12.5px; line-height: 1.6; color: ${T.text}; font-family: 'Sora', sans-serif; }
.con-page .consent input { width: 16px; height: 16px; margin: 2px 0 0; flex-shrink: 0; accent-color: ${T.orange}; cursor: pointer; }

.con-page .btn-orange { display: inline-flex; align-items: center; gap: 8px; padding: 13px 30px;
  background: linear-gradient(135deg, ${T.orange}, ${T.orangeD}); color: #fff; font-weight: 600; font-size: 14px; border-radius: 12px;
  border: none; cursor: pointer; font-family: 'Plus Jakarta Sans', sans-serif; box-shadow: 0 6px 18px rgba(249,115,22,0.3); transition: transform .2s, box-shadow .2s; }
.con-page .btn-orange:hover { transform: translateY(-2px); box-shadow: 0 10px 26px rgba(249,115,22,0.45); color: #fff; }

.con-page .error-banner { border-radius: 12px; padding: 13px 16px; background: ${T.errBg}; border: 1px solid ${T.errBorder};
  color: ${T.errText}; font-size: 13px; font-family: 'Sora', sans-serif; display: flex; align-items: center; gap: 10px; }

/* Contact groups (Udemy style) */
.con-page .grp-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; }
.con-page img { max-width: 100%; }
.con-page .grp h4 { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 600; font-size: 15px; color: ${T.heading}; margin: 0 0 12px; padding-bottom: 10px; border-bottom: 1.5px solid ${T.heading}; }
.con-page .grp p, .con-page .grp a, .con-page .grp button { font-size: 13px; font-family: 'Sora', sans-serif; line-height: 1.7; color: ${T.sub}; }
.con-page .grp button { background: none; border: none; padding: 0; cursor: pointer; color: ${T.orange}; font-weight: 500; text-align: left; }
.con-page .grp button:hover { color: ${T.orangeD}; text-decoration: underline; }

/* FAQ */
.con-page .faq-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; align-items: start; }
.con-page .faq-item { border-radius: 14px; border: 1px solid ${T.border}; overflow: hidden; transition: border-color .2s, box-shadow .2s; }
.con-page .faq-item:hover { border-color: rgba(249,115,22,0.35); }
.con-page .faq-item.open { border-color: rgba(249,115,22,0.45); box-shadow: 0 6px 24px rgba(249,115,22,0.08); }
.con-page .faq-btn { width: 100%; display: flex; justify-content: space-between; align-items: center; padding: 11px 16px; text-align: left; gap: 12px; background: transparent; border: none; cursor: pointer; }
.con-page .faq-answer { padding: 0 16px 12px; font-size: 12.5px; color: ${T.muted}; font-family: 'Sora', sans-serif; line-height: 1.75; }

@media (min-width: 1600px) { .con-page { --wrap: 1280px; } }
@media (min-width: 2200px) { .con-page { --wrap: 1480px; } }
@media (min-width: 2560px) { .con-page { --wrap: 1680px; } }
@media (max-width: 1100px) { .con-page .grp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 1000px) {
  .con-page .con-main { grid-template-columns: 1fr; gap: 28px; }
  .con-page .con-left { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  .con-page .con-left > :first-child { grid-column: 1 / -1; }
  .con-page .con-banner-in { grid-template-columns: 1.3fr 1fr; gap: 24px; }
  .con-page .con-banner-img { max-width: 320px; }
}
@media (max-width: 768px) {
  .con-page .form-card { padding: 26px 20px; } .con-page .faq-card { padding: 24px 18px; }
  .con-page .con-wrap { padding-left: 20px !important; padding-right: 20px !important; }
  .con-page .con-input { font-size: 16px; min-height: 46px; }
}
@media (max-width: 700px) { .con-page .con-left { grid-template-columns: 1fr; } }
@media (max-width: 640px) { .con-page .con-banner-in { grid-template-columns: 1fr; gap: 24px; } .con-page .con-banner-img { justify-self: center; max-width: 300px; } }
@media (max-width: 600px) { .con-page .grp-grid { grid-template-columns: 1fr; } }
@media (max-width: 700px) { .con-page .faq-2col { grid-template-columns: 1fr; } .con-page .con-banner { padding: 40px 18px 44px; } }
@media (max-width: 560px) {
  .con-page .form-row { grid-template-columns: 1fr !important; }
  .con-page .form-row > * { grid-column: auto !important; }
  .con-page .con-wrap { padding-left: 16px !important; padding-right: 16px !important; }
  .con-page .form-card { padding: 22px 16px; } .con-page .faq-card { padding: 20px 14px; }
}
@media (max-width: 360px) {
  .con-page .form-card { padding: 18px 12px; } .con-page .chip { padding: 7px 12px; font-size: 12px; }
  .con-page .c-box { padding: 16px 14px; } .con-page .con-banner h1 { font-size: 24px; } .con-page .con-banner p { font-size: 13px; }
  .con-page .full-band { padding: 20px 14px; }
}
@media (hover: none) { .con-page .c-box:hover { transform: none; } }
@media (pointer: coarse) { .con-page .chip { min-height: 40px; } .con-page .faq-btn { min-height: 46px; } .con-page .sel-opt { min-height: 44px; } }
`;
}

/* ═══ FORM CONFIG ═══ */
const INTERESTS = ["LMS", "Request for Teaching", "Customize Training", "Corporate Training", "Workspace", "Calendry", "Workshop", "Custom"];

const INDUSTRIES = [
  "Education: school", "Education: college / university", "Education: coaching / training institute",
  "Corporate / IT", "Healthcare", "Banking and finance", "Manufacturing", "Retail / e-commerce",
  "Hospitality", "Consulting / professional services", "Government / public sector",
  "Non-profit / NGO", "Media / publishing", "Other",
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
  "Customize Training": [txt("Training topic"), sel("Team size", SIZE), sel("Training mode", MODE), START],
  "Corporate Training": [txt("Training topic / skill area"), sel("Employees to train", SIZE), sel("Training mode", MODE), START],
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
  "Workshop": [txt("Workshop topic"), sel("Number of participants", SIZE), sel("Workshop format", MODE), sel("Preferred date", START_OPTS)],
  "Custom": [START],
};

const TEACHING = "Request for Teaching";

// pageFields: a page's own fields (e.g. HR Hub's Message). When given, they replace the generic ones.
const fieldsFor = (interest, pageFields) =>
  pageFields ? pageFields :
  !interest ? [] :
  [...(FIELDS[interest] || FIELDS["Custom"]), ...(interest === TEACHING ? [] : [HEARD])];

const CUSTOM_OPT = "Custom";
const customKey = (label) => `${label}*`;

const EMPTY_FORM = {
  name: "", email: "", phone: "", org: "",
  industry: "", industryOther: "",
  interest: "", customInterest: "",
  consent: false,
  details: {},
};

// "Who should you talk to?" blocks. `pick` pre-selects the interest in the form.
const GROUPS = [
  { title: "Learners & Institutes",  text: "Learn about LMS, Workspace and Calendry.",              pick: "LMS",                  cta: "Ask about LMS" },
  { title: "Corporate & Teams",      text: "Corporate or customised training and workshops.",       pick: "Corporate Training",   cta: "Send a training enquiry" },
  { title: "Trainers / Instructors", text: "Want to teach on ILM ORA? Share your details.",         pick: "Request for Teaching", cta: "Request to teach" },
  { title: "Partners & Others",      text: "Partnerships or any other question — write to us.",     mail: "ilmora@texora.ai" },
];

function Select({ name, value, onChange, options, placeholder, error, clearable = false }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const pick = (o) => {
    onChange({ target: { name, value: clearable && o === value ? "" : o } });
    setOpen(false);
  };

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((v) => !v)}
        className={`con-input sel-btn${open ? " open" : ""}${value ? " has" : ""}${error ? " err" : ""}`}>
        <span className={value ? "val" : "ph"}>{value || placeholder}</span>
        <ChevronDown size={16} color={value || open ? "#f97316" : "#8a93a6"}
          style={{ flexShrink: 0, transition: "transform .2s", transform: open ? "rotate(180deg)" : "rotate(0deg)" }} />
      </button>
      {open && (
        <ul role="listbox" className="sel-menu">
          {options.map((o) => (
            <li key={o} role="option" aria-selected={o === value} className={`sel-opt${o === value ? " on" : ""}`} onClick={() => pick(o)}>
              <span>{o}</span>{o === value && <Check size={14} />}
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

  // null when Contact Us is opened directly
  const [source, setSource] = useState(null);
  useEffect(() => { setSource(readContactSource(window.location.search)); }, [pathname]);

  const interestOptions = (source && source.interests) || INTERESTS;
  const compact = !!(source && source.compact);   // short form (e.g. HR Hub): no Org / Industry, Phone required

  const INFO_CARDS = [
    { icon: Mail,   color: T.orange, label: "Email Us", value: "ilmora@texora.ai",         sub: "We reply within 24 hours" },
    { icon: Phone,  color: T.green,  label: "Call Us",  value: "+91 9205299338",           sub: "Mon – Fri, 9am to 6pm IST" },
    { icon: MapPin, color: T.teal,   label: "Office",   value: "7125 Silent Creek Ave SE", sub: "Snoqualmie, WA 98065" },
  ];

  const isTeaching = form.interest === TEACHING;

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Full name is required.";
    if (!form.email.trim()) e.email = "Email address is required.";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email.";
    if (!compact && !form.org.trim()) e.org = "Organisation name is required.";
    if (!form.interest) e.interest = "Please choose an option.";
    if (!compact && !isTeaching && !form.industry) e.industry = "Please choose your industry.";
    // Phone: required in the short form, optional otherwise - but never accepts text.
    {
      const digits = form.phone.replace(/\D/g, "");
      if (!form.phone.trim()) { if (compact) e.phone = "Phone number is required."; }
      else if (!/^\+?[0-9\s\-()]+$/.test(form.phone.trim()) || digits.length < 7 || digits.length > 15)
        e.phone = "Enter a valid phone number (7 to 15 digits).";
    }
    if (form.interest === "Custom" && !form.customInterest.trim()) e.customInterest = "Please tell us what you need.";
    if (source && source.fields && form.interest && form.interest !== "Custom") {
      source.fields.forEach((f) => {
        const val = (form.details[f.label] || "").trim();
        if (f.required && val.length < (f.min || 1)) e["d:" + f.label] = f.min ? `Please write at least ${f.min} characters.` : "This field is required.";
      });
    }
    if (!form.consent) e.consent = "Please agree so we can contact you.";
    return e;
  };

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === "phone") value = value.replace(/[^0-9+\-()\s]/g, "").slice(0, 20); // digits and + - ( ) only
    setForm((p) =>
      name === "interest" && value !== p.interest
        ? { ...p, interest: value, details: {} }
        : { ...p, [name]: value }
    );
    setErrors((p) => ({ ...p, [name]: "" }));
    if (apiError) setApiError("");
  };

  const setDetail = (label, value) => {
    setForm((p) => ({ ...p, details: { ...p.details, [label]: value } }));
    setErrors((p) => (p["d:" + label] ? { ...p, ["d:" + label]: "" } : p));
  };

  const toggleChip = (label, val) =>
    setForm((p) => {
      const cur = p.details[label] || [];
      return { ...p, details: { ...p.details, [label]: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val] } };
    });

  // Group card click → preselect interest + scroll to form
  const pickInterest = (value) => {
    if (!interestOptions.includes(value)) return;
    handleChange({ target: { name: "interest", value } });
    document.getElementById("contact-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const fields = fieldsFor(form.interest, source && source.fields);

  const layout = (() => {
    let run = 0;
    return fields.map((f, i) => {
      if (f.type === "chips" || f.type === "area") { run = 0; return true; }
      run += 1;
      const nextIsBreak = i === fields.length - 1 || fields[i + 1].type === "chips" || fields[i + 1].type === "area";
      return nextIsBreak && run % 2 === 1;
    });
  })();

  const buildMessage = () => {
    const interest = form.interest === "Custom" ? `Custom – ${form.customInterest.trim()}` : form.interest;
    const industry = form.industry === "Other" ? (form.industryOther.trim() || "Other") : form.industry;

    const extra = fieldsFor(form.interest, source && source.fields).map((f) => {
      const v = form.details[f.label];
      let val = Array.isArray(v) ? v.join(", ") : (v || "").trim();
      if (f.type === "select" && v === CUSTOM_OPT) {
        const typed = (form.details[customKey(f.label)] || "").trim();
        val = typed ? `Custom – ${typed}` : "Custom";
      }
      return val && `${f.label}: ${val}`;
    });

    return [
      source && `Source: ${source.label} (${source.path})`,
      source && source.note && `Note: ${source.note}`,
      !compact && `Organisation: ${form.org.trim()}`,
      !compact && !isTeaching && industry && `Industry: ${industry}`,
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
        topic:       INTERESTS.includes(form.interest) ? form.interest : "Custom",
        message:     buildMessage(),
      });
      if (ok) setSent(true);
      else if (status === 400) setApiError(data?.message || "Please check your inputs and try again.");
      else setApiError("Something went wrong. Please try again in a moment.");
    } catch {
      setApiError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const errStyle = { fontSize: 12, color: T.errText, marginTop: 4, fontFamily: "'Sora',sans-serif" };

  /* ── FORM BODY (success box or the form) ── */
  const formBody = sent ? (
    <div style={{ borderRadius: 16, padding: "40px 28px", textAlign: "center", background: T.greenL, border: `1px solid ${T.greenB}`, animation: "scaleIn .3s ease" }}>
      <div style={{ width: 56, height: 56, borderRadius: "50%", background: T.green + "18", border: `2px solid ${T.greenB}`,
        display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
        <svg width="24" height="24" fill="none" stroke={T.green} strokeWidth="2.5" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12" /></svg>
      </div>
      <div style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 600, fontSize: 18, color: T.green, marginBottom: 8 }}>
        Thank you for submitting!
      </div>
      <p style={{ fontSize: 13.5, color: "#475569", fontFamily: "'Sora',sans-serif", lineHeight: 1.7, margin: "0 0 20px" }}>
        {isTeaching ? "Received. Our trainer team will review your teaching request and get back to you." : "Our team will connect with you shortly."}
      </p>
      <button onClick={() => { setSent(false); setApiError(""); setErrors({}); setForm(EMPTY_FORM); }}
        style={{ padding: "10px 24px", borderRadius: 10, background: "#fff", border: `1px solid ${T.greenB}`, color: T.green,
          fontWeight: 600, fontSize: 13, fontFamily: "'Plus Jakarta Sans',sans-serif", cursor: "pointer" }}>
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

      <div className="form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div>
          <label className="f-label">Full name <span style={{ color: T.errText }}>*</span></label>
          <input name="name" type="text" maxLength={100} value={form.name} onChange={handleChange} placeholder="Ali Hassan" className={`con-input${errors.name ? " err" : ""}`} />
          {errors.name && <p style={errStyle}>{errors.name}</p>}
        </div>
        <div>
          <label className="f-label">Email <span style={{ color: T.errText }}>*</span></label>
          <input name="email" type="email" maxLength={254} value={form.email} onChange={handleChange} placeholder="ali@company.com" className={`con-input${errors.email ? " err" : ""}`} />
          {errors.email && <p style={errStyle}>{errors.email}</p>}
        </div>
      </div>

      <div className="form-row" style={{ display: "grid", gridTemplateColumns: compact ? "1fr" : "1fr 1fr", gap: 16 }}>
        <div>
          <label className="f-label">Phone{compact && <span style={{ color: T.errText }}> *</span>}</label>
          <input name="phone" type="tel" inputMode="tel" maxLength={20} value={form.phone} onChange={handleChange} placeholder="+91 9205299338" className={`con-input${errors.phone ? " err" : ""}`} />
          {errors.phone && <p style={errStyle}>{errors.phone}</p>}
        </div>
        {!compact && (
          <div>
            <label className="f-label">Organisation name <span style={{ color: T.errText }}>*</span></label>
            <input name="org" type="text" maxLength={150} value={form.org} onChange={handleChange} placeholder="Your company / institute" className={`con-input${errors.org ? " err" : ""}`} />
            {errors.org && <p style={errStyle}>{errors.org}</p>}
          </div>
        )}
      </div>

      <div className="form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {!isTeaching && !compact && (
          <div>
            <label className="f-label">Industry <span style={{ color: T.errText }}>*</span></label>
            <Select name="industry" value={form.industry} onChange={handleChange} options={INDUSTRIES} placeholder="Select..." error={errors.industry} />
            {errors.industry && <p style={errStyle}>{errors.industry}</p>}
            {form.industry === "Other" && (
              <input name="industryOther" type="text" maxLength={200} autoFocus value={form.industryOther} onChange={handleChange}
                placeholder="Your industry" className="con-input" style={{ marginTop: 8, animation: "fadeUp .25s ease both" }} />
            )}
          </div>
        )}
        <div style={isTeaching || compact ? { gridColumn: "1 / -1" } : undefined}>
          <label className="f-label">{source ? source.interestLabel : "Choose your interest"} <span style={{ color: T.errText }}>*</span></label>
          <Select name="interest" value={form.interest} onChange={handleChange} options={interestOptions} placeholder="Select..." error={errors.interest} />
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

      {form.interest || compact ? (
        <>
          {!compact && <div className="form-group-label">Optional details</div>}
          <div className="form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {fields.map((f, i) => {
              const v = form.details[f.label];
              return (
                <div key={`${form.interest}-${f.label}`} style={layout[i] ? { gridColumn: "1 / -1" } : undefined}>
                  <label className="f-label">
                    {f.label}
                    {f.required && form.interest !== "Custom" && <span style={{ color: T.errText }}> *</span>}
                    {f.type === "chips" && <span style={{ fontWeight: 400, color: T.muted2 }}> (choose all that apply)</span>}
                  </label>

                  {f.type === "select" && (
                    <>
                      <Select clearable name={f.label} value={v || ""} onChange={(e) => setDetail(f.label, e.target.value)}
                        options={[...f.options, CUSTOM_OPT]} placeholder="Select..." />
                      {v === CUSTOM_OPT && (
                        <input type="text" autoFocus maxLength={200} value={form.details[customKey(f.label)] || ""}
                          onChange={(e) => setDetail(customKey(f.label), e.target.value)} placeholder="Your answer"
                          className="con-input" style={{ marginTop: 8, animation: "fadeUp .25s ease both" }} />
                      )}
                    </>
                  )}

                  {f.type === "text" && (
                    <input type="text" value={v || ""} maxLength={200} onChange={(e) => setDetail(f.label, e.target.value)} className="con-input" />
                  )}

                  {f.type === "area" && (
                    <>
                      <textarea rows={4} value={v || ""} maxLength={1000} placeholder={f.placeholder || ""}
                        onChange={(e) => setDetail(f.label, e.target.value)}
                        className={`con-input${errors["d:" + f.label] ? " err" : ""}`} style={{ resize: "vertical", minHeight: 96 }} />
                      {errors["d:" + f.label] && <p style={errStyle}>{errors["d:" + f.label]}</p>}
                    </>
                  )}

                  {f.type === "chips" && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {f.options.map((n) => {
                        const on = (v || []).includes(n);
                        return (
                          <button key={n} type="button" className={`chip${on ? " on" : ""}`} aria-pressed={on} onClick={() => toggleChip(f.label, n)}>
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

      <div>
        <label className="consent">
          <input type="checkbox" checked={form.consent}
            onChange={(e) => { setForm((p) => ({ ...p, consent: e.target.checked })); setErrors((p) => ({ ...p, consent: "" })); }} />
          <span>I agree that ILM ORA may contact me <span style={{ color: T.errText }}>*</span></span>
        </label>
        {errors.consent && <p style={errStyle}>{errors.consent}</p>}
      </div>

      <button type="submit" disabled={loading} className="btn-orange"
        style={{ width: "100%", justifyContent: "center", marginTop: 6, opacity: loading ? 0.75 : 1, cursor: loading ? "not-allowed" : "pointer" }}>
        {loading ? (
          <>
            <svg style={{ animation: "spin 1s linear infinite", width: 16, height: 16 }} fill="none" viewBox="0 0 24 24">
              <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            Submitting...
          </>
        ) : (<>Submit <ArrowRight size={16} /></>)}
      </button>
    </form>
  );

  const wrapStyle = { maxWidth: "var(--wrap)", margin: "0 auto" };

  return (
    <PublicLayout theme={theme} toggleTheme={toggleTheme} setShowLoginModal={setShowLoginModal} scrollToSection={scrollToSection}>
      <style>{CSS}</style>

      <div className="con-page" style={{
        minHeight: "100vh", width: "100%", overflowX: "hidden",
        fontFamily: "'Sora','Plus Jakarta Sans',system-ui,sans-serif", color: T.text,
      }}>

        {/* 1. BANNER */}
        <section className="con-banner">
          <div className="con-banner-in">
            <div className="con-banner-text">
              <h1>We're here to <span style={{ color: T.orange }}>help!</span></h1>
              <p>Courses, billing, accounts or a personalised demo — send us your query and the ILM ORA team will reply within 24 hours.</p>
            </div>
            <div className="con-banner-img">
              <img src={HERO_SRC} alt="ILM ORA support team member with headset" width="460" height="357" />
            </div>
          </div>
        </section>

        {/* 2. INFO (left) + FORM (right) */}
        <section className="con-wrap" style={{ ...wrapStyle, padding: "44px 24px 20px" }}>
          <div className="con-main" id="contact-form">
            <div className="con-left" style={{ animation: "fadeUp .45s ease both" }}>
              <div className="c-box">
                <h2>Contact <span style={{ color: T.orange }}>Us</span></h2>
                <p className="lead">Leave your query and we'll reach out to you. Our team will help you pick the right plan.</p>
              </div>
              {INFO_CARDS.map((c, i) => {
                const Ic = c.icon;
                return (
                  <div className="c-row c-box" key={i}>
                    <div className="c-ico" style={{ background: c.color + "14", border: `1px solid ${c.color}30` }}>
                      <Ic size={18} color={c.color} strokeWidth={1.8} />
                    </div>
                    <div>
                      <span className="c-lbl" style={{ color: c.color }}>{c.label}</span>
                      <div className="c-val">{c.value}</div>
                      <div className="c-sub">{c.sub}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="form-card" style={{ animation: "fadeUp .5s .08s ease both" }}>
              <h3 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 500, fontSize: 18, color: T.heading, margin: "0 0 6px" }}>
                Contact us / Book a <span style={{ color: T.orange }}>demo</span>
              </h3>
              <p style={{ fontSize: 12.5, color: T.sub, margin: "0 0 22px" }}>
                Tell us about your organisation — we usually reply within one business day.
              </p>

              {source && (
                <div style={{ margin: "0 0 20px", padding: "10px 14px", borderRadius: 12, background: T.cream2, border: `1px solid ${T.borderM}`,
                  fontSize: 12.5, color: T.sub }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                    <span>Enquiry from <strong style={{ color: T.orange, fontWeight: 600 }}>{source.label}</strong></span>
                    <a href={source.href} style={{ color: T.heading, fontWeight: 500 }}>← Back to {source.label}</a>
                  </div>
                  {source.note && <div style={{ marginTop: 6 }}>{source.note}</div>}
                </div>
              )}

              {formBody}
            </div>
          </div>
        </section>

        {/* 3. WHO SHOULD YOU TALK TO */}
        <section className="con-wrap" style={{ ...wrapStyle, padding: "36px 24px 20px" }}>
          <div className="c-box full-band" style={{ textAlign: "center", marginBottom: 28 }}>
            <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 500, fontSize: 22, color: T.heading, textAlign: "center", margin: "0 0 6px" }}>
              Who should you <span style={{ color: T.orange }}>talk to?</span>
            </h2>
            <p style={{ textAlign: "center", fontSize: 13, color: T.sub, margin: 0 }}>
              The quickest way — pick the one that matches your case.
            </p>
          </div>
          <div className="grp-grid">
            {GROUPS.map((g) => (
              <div className="grp c-box" key={g.title}>
                <h4>{g.title}</h4>
                <p style={{ margin: "0 0 8px" }}>{g.text}</p>
                {g.pick
                  ? <button type="button" onClick={() => pickInterest(g.pick)}>{g.cta} →</button>
                  : <a href={`mailto:${g.mail}`} style={{ color: T.orange, fontWeight: 500 }}>{g.mail}</a>}
              </div>
            ))}
          </div>
        </section>

        {/* 4. FAQ */}
        <section className="con-wrap" style={{ ...wrapStyle, padding: "28px 0 44px" }}>
          <div className="faq-card">
            <span style={{ display: "block", fontSize: 11, color: T.orange, letterSpacing: "0.14em", textTransform: "uppercase", fontFamily: "'DM Mono',monospace", marginBottom: 8 }}>
              Quick Answers
            </span>
            <h3 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 500, fontSize: 18, color: T.heading, margin: "0 0 12px" }}>
              Frequently asked <span style={{ color: T.orange }}>questions</span>
            </h3>

            <div className="faq-2col">
              {FAQS.map((faq, i) => (
                <div key={i} className={`faq-item${openFaq === i ? " open" : ""}`}>
                  <h3 style={{ margin: 0, fontSize: "inherit", fontWeight: "inherit" }}>
                    <button type="button" aria-expanded={openFaq === i} className="faq-btn" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                      <span style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 600, fontSize: 13.5, color: T.heading, lineHeight: 1.5, flex: 1 }}>{faq.q}</span>
                      <ChevronDown size={16} color={T.orange}
                        style={{ flexShrink: 0, transform: openFaq === i ? "rotate(180deg)" : "rotate(0deg)", transition: "transform .2s" }} />
                    </button>
                  </h3>
                  <div className="faq-answer" hidden={openFaq !== i}>{faq.a}</div>
                </div>
              ))}
            </div>

            <p style={{ textAlign: "center", fontSize: 13, color: T.sub, margin: "14px 0 0" }}>
              Still have questions?{" "}
              <a href="mailto:ilmora@texora.ai" style={{ color: T.orangeD, fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}>
                ilmora@texora.ai <ArrowRight size={13} style={{ verticalAlign: "-2px" }} />
              </a>
            </p>
          </div>
        </section>

      </div>
    </PublicLayout>
  );
};

export default ContactUs;