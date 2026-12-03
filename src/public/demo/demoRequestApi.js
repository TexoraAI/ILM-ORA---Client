/**
 * Public lead API (demo request + contact sales) — no Bearer token.
 * POST /api/auth/public/leads (B1)
 * backend_ref: PublicLeadController, PublicLeadService, LeadDraftFactory, RecaptchaService
 *
 * Also holds two small browser helpers used by DemoRequestForm:
 *   - reCAPTCHA v3: load the Google script once, ask for a token
 *   - UTM: read the five allowed utm_* values from the page URL
 * Nothing here writes to localStorage, cookies or the console.
 */
import apiClient from "@/services/apiClient";

/**
 * @param {object} body — validated form values including formType, honeypot fax, and all lead fields
 * @returns {Promise<object>} resolves with { status: "received" } on success; errors propagate to caller
 */
export async function submitDemoRequest(body) {
  const response = await apiClient.post("/auth/public/leads", body, {
    noAuth: true,
  });
  return response.data;
}

/* ── reCAPTCHA v3 ─────────────────────────────────────────────── */

const RECAPTCHA_SRC = "https://www.google.com/recaptcha/api.js?render=";
const RECAPTCHA_SCRIPT_ATTR = "data-ilmora-recaptcha";
const RECAPTCHA_TIMEOUT_MS = 10000;

let recaptchaPromise = null;
let recaptchaKey = null;

/**
 * Loads the reCAPTCHA script once per page load (re-tries only after a failure).
 * Rejects when there is no site key, no browser, or the script cannot be loaded.
 * @param {string} siteKey
 * @returns {Promise<void>}
 */
export function loadRecaptcha(siteKey) {
  if (typeof window === "undefined" || typeof document === "undefined" || !siteKey) {
    return Promise.reject(new Error("recaptcha unavailable"));
  }
  if (recaptchaPromise && recaptchaKey === siteKey) return recaptchaPromise;

  recaptchaKey = siteKey;
  const p = new Promise((resolve, reject) => {
    if (window.grecaptcha && typeof window.grecaptcha.execute === "function") {
      resolve();
      return;
    }
    let el = document.querySelector(`script[${RECAPTCHA_SCRIPT_ATTR}]`);
    let timer = null;
    const cleanup = () => {
      if (timer) clearTimeout(timer);
    };
    const fail = () => {
      cleanup();
      // remove the broken tag so a later attempt can start clean
      if (el && el.parentNode) el.parentNode.removeChild(el);
      reject(new Error("recaptcha script failed"));
    };
    timer = setTimeout(fail, RECAPTCHA_TIMEOUT_MS);

    if (!el) {
      el = document.createElement("script");
      el.src = RECAPTCHA_SRC + encodeURIComponent(siteKey);
      el.async = true;
      el.defer = true;
      el.setAttribute(RECAPTCHA_SCRIPT_ATTR, "1");
      document.head.appendChild(el);
    }
    el.addEventListener("load", () => {
      cleanup();
      resolve();
    });
    el.addEventListener("error", fail);
  });

  recaptchaPromise = p;
  p.catch(() => {
    if (recaptchaPromise === p) recaptchaPromise = null;
  });
  return p;
}

/**
 * Asks Google for a v3 token. Throws if the script or the call fails.
 * @param {string} siteKey
 * @param {string} action  "demo_request" or "contact_sales"
 * @returns {Promise<string>}
 */
export async function getRecaptchaToken(siteKey, action) {
  await loadRecaptcha(siteKey);
  const g = typeof window !== "undefined" ? window.grecaptcha : null;
  if (!g || typeof g.ready !== "function" || typeof g.execute !== "function") {
    throw new Error("recaptcha unavailable");
  }
  const token = await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("recaptcha timeout")),
      RECAPTCHA_TIMEOUT_MS,
    );
    g.ready(() => {
      try {
        Promise.resolve(g.execute(siteKey, { action })).then(
          (t) => {
            clearTimeout(timer);
            resolve(t);
          },
          (e) => {
            clearTimeout(timer);
            reject(e);
          },
        );
      } catch (e) {
        clearTimeout(timer);
        reject(e);
      }
    });
  });
  if (typeof token !== "string" || !token) {
    throw new Error("recaptcha empty token");
  }
  return token;
}

/* ── UTM values ───────────────────────────────────────────────── */

// Server limit: LeadDraftFactory reads each utm field with max 150 characters.
const UTM_MAX = 150;

// URL query key -> request body field. Only these five are ever read.
const UTM_KEYS = {
  utm_source: "utmSource",
  utm_medium: "utmMedium",
  utm_campaign: "utmCampaign",
  utm_term: "utmTerm",
  utm_content: "utmContent",
};

function cleanUtm(raw) {
  if (typeof raw !== "string") return "";
  let s = raw.trim();
  if (s.length > UTM_MAX) {
    s = s.slice(0, UTM_MAX);
    // do not leave half of a surrogate pair at the cut
    const last = s.charCodeAt(s.length - 1);
    if (last >= 0xd800 && last <= 0xdbff) s = s.slice(0, -1);
    s = s.trim();
  }
  return s;
}

/**
 * Reads the five utm_* values from a query string.
 * @param {string} search  e.g. window.location.search
 * @returns {object} only the non-empty values, keyed utmSource ... utmContent
 */
export function readUtmFromUrl(search) {
  const out = {};
  if (!search) return out;
  let params;
  try {
    params = new URLSearchParams(search);
  } catch {
    return out;
  }
  for (const [queryKey, bodyKey] of Object.entries(UTM_KEYS)) {
    const v = cleanUtm(params.get(queryKey));
    if (v) out[bodyKey] = v;
  }
  return out;
}
