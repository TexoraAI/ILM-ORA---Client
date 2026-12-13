/* ─────────────────────────────────────────────────────────────────────────
   Central Contact Us routing  →  src/lib/contactSource.js

   Every public page that has a "Contact" CTA links to the ONE Contact Us page:
       contactHref("/Hr-Hub")                       → /contact?from=/Hr-Hub
       contactHref("/Hr-Hub", "Interested in ATS")  → /contact?from=/Hr-Hub&note=...

   Contact Us reads it with readContactSource() and shows where the visitor came from.
   Opened directly (no ?from=), Contact Us looks exactly as before.
   ───────────────────────────────────────────────────────────────────────── */

export const CONTACT_ROUTE = "/contact";

/* Optional nicer names, keyed by lowercase path. Pages not listed still work:
   their label is made from the path ("/life-skills/ai" → "Life Skills Ai"). */
const LABELS = {
  "/hr-hub": "HR Hub",
};

/* What a page brings into Contact Us, keyed by lowercase path:
     interests  → options of the "Choose your interest" dropdown ("Custom" is always added at the end)
     interestLabel → label of that dropdown (default "Choose your interest")
     fields     → the page's own form fields, shown in place of the generic "Optional details"
                  { label, type: "area" | "text", required?, min?, placeholder? }
     compact    → true = the page's own short form: no Organisation / Industry, Phone required
   Pages not listed here get the normal Contact Us form, unchanged. */
const PAGE_CONFIG = {
  "/hr-hub": {
    compact: true,
    interestLabel: "Subject",
    interests: ["HRMS demo", "ATS (recruitment)", "Pricing", "Product information", "Partnership", "General enquiry"],
    fields: [{ label: "Message", type: "area", required: true, min: 10, placeholder: "Tell us what you need" }],
  },
};

/* Only plain same-site paths are accepted (no "//", no "http:", no query), so the
   "Back to" link can never point outside the site. */
const SAFE_PATH = /^\/[A-Za-z0-9\-_/]*$/;

const prettify = (path) =>
  path.split("/").filter(Boolean).join(" ")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase()) || "Home";

export function contactHref(fromPath, note) {
  const q = new URLSearchParams();
  if (fromPath) q.set("from", fromPath);
  if (note) q.set("note", String(note).slice(0, 300));
  const s = q.toString();
  return s ? `${CONTACT_ROUTE}?${s}` : CONTACT_ROUTE;
}

/* Used by ContactUs. Returns { path, label, href, note, interests, fields, compact, interestLabel } or null (direct visit / unsafe value). */
export function readContactSource(search) {
  try {
    const p = new URLSearchParams(search || "");
    const from = (p.get("from") || "").trim();
    if (!from || from.startsWith("//") || !SAFE_PATH.test(from)) return null;
    if (from.toLowerCase() === CONTACT_ROUTE) return null;
    const note = (p.get("note") || "").replace(/[\u0000-\u001f]+/g, " ").trim().slice(0, 300);
    const cfg = PAGE_CONFIG[from.toLowerCase()];
    return {
      path: from,
      label: LABELS[from.toLowerCase()] || prettify(from),
      href: from,
      note,
      interests: cfg ? [...cfg.interests, "Custom"] : null, /* null = normal Contact Us options */
      fields: cfg ? cfg.fields : null,                       /* null = normal Contact Us details */
      compact: !!(cfg && cfg.compact),
      interestLabel: (cfg && cfg.interestLabel) || "Choose your interest",
    };
  } catch (e) {
    return null;
  }
}