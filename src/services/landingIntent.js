"use client";

// Landing "Start / Choose / Enroll" flow — the ONE place that implements it.
//
// Every Start button (homepage Featured programs, course list, course detail)
// calls startLandingProgram() (usually through the useStartLanding() hook).
// After any login / sign-up, the StudentOnboardingGate calls
// consumePendingLandingIntent() exactly once.
//
// Where a pending intent lives (see P4AAF_REPORT.md for the full flow):
//   1. localStorage "landing_intent" {landingCourseId, title, savedAt}, 24h expiry
//      (plus an in-memory copy used only when storage is unavailable)
//   2. the URL query  ?intent=landing-<id>  on the login route / current page
//   3. the OAuth `state` parameter for GitHub / LinkedIn  (landing-<id>)
//
// Backend contracts used (apiClient baseURL already contains /api):
//   A. POST /course-enrollments/landing        (student token)
//   B. GET  /courses/landing/{id}/status       (public)
//   C. GET  /courses/landing/status?ids=1,2,3  (public, max 100)

import { useCallback, useEffect, useRef, useState } from "react";
import apiClient from "./apiClient";
import {
  studentOnboardingService,
  getStoredRole,
  hasToken,
} from "./studentOnboardingService";

/* ───────────────────────── constants ───────────────────────── */

const INTENT_KEY = "landing_intent";
const LOCK_KEY = "landing_intent_lock"; // cross-tab "someone is consuming" marker
const WIZARD_SKIP_KEY = "landing_intent_wizard_skip"; // sessionStorage, per login
const URL_PARAM = "intent";
const ID_PREFIX = "landing-";
const INTENT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const LOCK_TTL_MS = 15 * 1000;
const MAX_IDS_PER_CALL = 100;

export const MSG_NOT_OPEN =
  "This program isn't open yet. We'll show it here when it is.";
export const MSG_ORG_STUDENT =
  "Your organization manages your courses. Ask your administrator.";
export const MSG_NETWORK = "Could not enroll. Please try again.";
export const MSG_NOT_STUDENT = "Please use a student account to enroll";

/* ───────────────────────── small utils ───────────────────────── */

const toId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 && n <= 999999999 ? n : null;
};

const cleanTitle = (t) =>
  typeof t === "string" ? t.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 200) : "";

// "landing-12" -> 12, anything else -> null
const parseIntentToken = (s) => {
  const m = /^landing-(\d{1,9})$/.exec(String(s || ""));
  return m ? toId(m[1]) : null;
};

/* ───────────────────────── pending-intent storage ─────────────────────────
   Every storage access is in try/catch. If localStorage is unavailable the
   intent still works for the current page session through `memoryIntent`
   (and the URL / OAuth state carry it across full-page redirects). */

let memoryIntent = null;
let storageBroken = false;

function parseStoredIntent(raw) {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw);
    const id = toId(o?.landingCourseId);
    const savedAt = Number(o?.savedAt);
    if (!id || !Number.isFinite(savedAt)) return null;
    const now = Date.now();
    if (savedAt > now + 5 * 60 * 1000) return null; // clock nonsense
    return {
      landingCourseId: id,
      title: cleanTitle(o?.title),
      savedAt,
      ...(o?.retried ? { retried: true } : {}),
    };
  } catch {
    return null;
  }
}

export function readLandingIntent() {
  let found = null;
  let storageOk = false;
  if (!storageBroken) {
    try {
      found = parseStoredIntent(window.localStorage.getItem(INTENT_KEY));
      storageOk = true;
    } catch {
      storageOk = false;
    }
  }
  if (storageOk) memoryIntent = found;
  else found = memoryIntent;
  if (!found) return null;
  if (Date.now() - found.savedAt > INTENT_TTL_MS) {
    clearLandingIntent();
    return null;
  }
  return found;
}

export function saveLandingIntent(landingCourseId, title, extra = {}) {
  const id = toId(landingCourseId);
  if (!id) return null;
  const intent = {
    landingCourseId: id,
    title: cleanTitle(title),
    savedAt: Number.isFinite(extra.savedAt) ? extra.savedAt : Date.now(),
    ...(extra.retried ? { retried: true } : {}),
  };
  memoryIntent = intent;
  try {
    window.localStorage.setItem(INTENT_KEY, JSON.stringify(intent));
    storageBroken = false;
  } catch {
    storageBroken = true; // keep working from memory
  }
  return intent;
}

export function clearLandingIntent() {
  memoryIntent = null;
  try {
    window.localStorage.removeItem(INTENT_KEY);
  } catch {
    /* ignore */
  }
  stripIntentFromUrl();
}

/* ───────────────────────── URL / OAuth carriers ───────────────────────── */

function stripIntentFromUrl() {
  try {
    const u = new URL(window.location.href);
    if (!u.searchParams.has(URL_PARAM)) return;
    u.searchParams.delete(URL_PARAM);
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  } catch {
    /* ignore */
  }
}

function putIntentInCurrentUrl(id) {
  try {
    const u = new URL(window.location.href);
    u.searchParams.set(URL_PARAM, ID_PREFIX + id);
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  } catch {
    /* ignore */
  }
}

// Re-create the intent from ?intent=landing-<id> when nothing valid is stored
// (storage unavailable, cleared, or opened in another tab). Called by the login
// page and by the consumer. Never overwrites a valid stored intent.
export function captureIntentFromUrl() {
  try {
    const id = parseIntentToken(
      new URLSearchParams(window.location.search).get(URL_PARAM),
    );
    if (id && !readLandingIntent()) saveLandingIntent(id, "");
    return id;
  } catch {
    return null;
  }
}

// Value for the GitHub `state` parameter / suffix of the LinkedIn `state`.
// Empty string when there is no pending intent (OAuth then behaves as before).
export function getOAuthIntentToken() {
  const intent = readLandingIntent();
  return intent ? ID_PREFIX + intent.landingCourseId : "";
}

// Called by the GitHub / LinkedIn callback pages with the `state` they got back.
// LinkedIn state looks like "<uuid>.landing-12" (already CSRF-checked by the
// callback), GitHub state is just "landing-12".
export function restoreIntentFromOAuthState(state) {
  try {
    const m = /(?:^|\.)(landing-\d{1,9})$/.exec(String(state || ""));
    const id = m ? parseIntentToken(m[1]) : null;
    if (id && !readLandingIntent()) saveLandingIntent(id, "");
    return id;
  } catch {
    return null;
  }
}

/* ───────────────────────── viewer helpers ───────────────────────── */

// Upper-case role, or "" when unknown. Reads the same keys the app already writes.
function getViewerRole() {
  const stored = getStoredRole();
  if (stored) return stored;
  try {
    const u = JSON.parse(window.localStorage.getItem("lms_user") || "{}");
    return String(u?.role || "").toUpperCase();
  } catch {
    return "";
  }
}

const isClearlyNonStudent = (role) => !!role && role !== "STUDENT";

/* ───────────────────────── toast (no UI library, survives route changes) ───────────────────────── */

export function showLandingToast(message, tone = "info") {
  try {
    if (typeof document === "undefined" || !message) return;
    const old = document.getElementById("landing-toast");
    if (old) old.remove();
    const el = document.createElement("div");
    el.id = "landing-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.textContent = String(message);
    const small = typeof window !== "undefined" && window.innerWidth < 1024;
    Object.assign(el.style, {
      position: "fixed",
      left: "50%",
      bottom: small ? "84px" : "24px", // clear of the mobile sticky CTA
      transform: "translateX(-50%)",
      zIndex: "10100",
      background: tone === "error" ? "#991b1b" : "#1E293B",
      color: "#fff",
      padding: "10px 16px",
      borderRadius: "8px",
      fontSize: "14px",
      lineHeight: "1.4",
      maxWidth: "90vw",
      textAlign: "center",
      boxShadow: "0 10px 25px rgba(0,0,0,0.25)",
    });
    document.body.appendChild(el);
    setTimeout(() => {
      try {
        el.remove();
      } catch {
        /* ignore */
      }
    }, 4500);
  } catch {
    /* ignore */
  }
}

/* ───────────────────────── enroll call + error mapping ───────────────────────── */

// Turns a failed contract-A call into { kind, message }.
//   kind: "auth" | "closed" | "org" | "forbidden" | "network" | "other"
export function interpretEnrollError(err) {
  const res = err?.response;
  if (!res) return { kind: "network", message: MSG_NETWORK };
  const status = res.status;
  const data = res.data && typeof res.data === "object" ? res.data : {};
  const code = data.code;
  if (status === 401) return { kind: "auth", message: "" };
  if (code === "NO_ACTIVE_COURSE" || code === "LANDING_DISPLAY_ONLY") {
    return { kind: "closed", message: MSG_NOT_OPEN };
  }
  if (code === "ORG_STUDENT") return { kind: "org", message: MSG_ORG_STUDENT };
  const m = typeof data.message === "string" ? data.message.trim() : "";
  const usable = m && m.length <= 160 && !/[<>]/.test(m) ? m : "";
  return {
    kind: status === 403 ? "forbidden" : "other",
    message: usable || MSG_NETWORK,
  };
}

function goToStudentCourse(navigate, courseId) {
  const id = toId(courseId);
  const path = id ? `/student/course/${id}` : "/student/courses";
  if (typeof navigate === "function") navigate(path);
  else if (typeof window !== "undefined") window.location.assign(path);
}

function openLoginFlow(id, { navigate, openLogin }) {
  if (typeof openLogin === "function") {
    putIntentInCurrentUrl(id); // keeps it through a refresh while the modal is open
    openLogin();
    return;
  }
  const path = `/login?${URL_PARAM}=${ID_PREFIX}${id}`;
  if (typeof navigate === "function") navigate(path);
  else if (typeof window !== "undefined") window.location.assign(path);
}

/* ───────────────────────── start button handler ───────────────────────── */

let startInFlight = false; // blocks double clicks / double taps
let consuming = false; // module-level in-flight flag of the consumer

export async function startLandingProgram(landingCourseId, title, opts = {}) {
  const { navigate, openLogin } = opts;
  const id = toId(landingCourseId);
  if (!id || startInFlight || consuming) return;
  startInFlight = true;
  try {
    // Logged out → remember the choice, open the login / sign-up flow.
    if (!hasToken()) {
      saveLandingIntent(id, title);
      openLoginFlow(id, { navigate, openLogin });
      return;
    }

    // Logged in, role clearly not a student → never call the endpoint.
    if (isClearlyNonStudent(getViewerRole())) {
      showLandingToast(MSG_NOT_STUDENT);
      return;
    }

    // Logged-in student → enroll right away.
    try {
      const { data } = await studentOnboardingService.enrollFromLanding(id);
      const pending = readLandingIntent();
      if (pending && pending.landingCourseId === id) clearLandingIntent();
      if (!data?.alreadyEnrolled) {
        showLandingToast(
          `You're enrolled in ${data?.title || cleanTitle(title) || "your program"}`,
        );
      }
      goToStudentCourse(navigate, data?.courseId);
    } catch (err) {
      const r = interpretEnrollError(err);
      if (r.kind === "auth") {
        // Token no longer valid: keep the choice and send to login.
        saveLandingIntent(id, title);
        openLoginFlow(id, { navigate, openLogin });
        return;
      }
      showLandingToast(r.message, "error");
    }
  } finally {
    startInFlight = false;
  }
}

/* ───────────────────────── post-login consumer ─────────────────────────
   Mounted ONCE, inside StudentOnboardingGate (which is mounted for students
   only). Safe to call several times: the module flag, the cross-tab lock and
   clearing the stored intent make a second run a no-op. */

function tokenTail() {
  try {
    return (window.localStorage.getItem("lms_token") || "").slice(-16);
  } catch {
    return "";
  }
}

let wizardSkipMemory = "";

function suppressWizardForThisLogin() {
  const t = tokenTail();
  wizardSkipMemory = t;
  try {
    window.sessionStorage.setItem(WIZARD_SKIP_KEY, t);
  } catch {
    /* ignore */
  }
}

// True while a landing intent is pending / being consumed, and for the rest of
// that login. A different login (different token) shows the wizard normally.
// This does NOT mark the wizard completed — the backend is never told.
export function shouldSuppressWizardForLanding() {
  if (consuming || readLandingIntent()) return true;
  const t = tokenTail();
  if (!t) return false;
  let saved = wizardSkipMemory;
  try {
    saved = window.sessionStorage.getItem(WIZARD_SKIP_KEY) || saved;
  } catch {
    /* ignore */
  }
  return saved === t;
}

function acquireLock() {
  try {
    const now = Date.now();
    const cur = Number(window.localStorage.getItem(LOCK_KEY));
    if (cur && now - cur < LOCK_TTL_MS) return false;
    window.localStorage.setItem(LOCK_KEY, String(now));
    return true;
  } catch {
    return true;
  }
}

function releaseLock() {
  try {
    window.localStorage.removeItem(LOCK_KEY);
  } catch {
    /* ignore */
  }
}

export async function consumePendingLandingIntent({ navigate } = {}) {
  if (consuming) return;
  captureIntentFromUrl();
  const intent = readLandingIntent();
  if (!intent) return;
  if (!hasToken() || isClearlyNonStudent(getViewerRole())) return; // not a student session
  if (!acquireLock()) return; // another tab is already doing it

  consuming = true;
  suppressWizardForThisLogin(); // before any await: the wizard must not open over this
  let keepForRetry = false;
  try {
    const { data } = await studentOnboardingService.enrollFromLanding(
      intent.landingCourseId,
    );
    clearLandingIntent(); // cleared BEFORE navigating
    if (!data?.alreadyEnrolled) {
      showLandingToast(
        `You're enrolled in ${data?.title || intent.title || "your program"}`,
      );
    }
    goToStudentCourse(navigate, data?.courseId);
  } catch (err) {
    const r = interpretEnrollError(err);
    if (r.kind === "auth" && !intent.retried) {
      // 401: keep the intent once so the next successful login can finish it.
      keepForRetry = true;
      saveLandingIntent(intent.landingCourseId, intent.title, {
        savedAt: intent.savedAt,
        retried: true,
      });
      try {
        if (typeof navigate === "function" && window.location.pathname !== "/login") {
          navigate(`/login?${URL_PARAM}=${ID_PREFIX}${intent.landingCourseId}`);
        }
      } catch {
        /* ignore */
      }
    } else if (r.kind !== "auth") {
      showLandingToast(r.message, "error");
    }
  } finally {
    if (!keepForRetry) clearLandingIntent(); // every outcome: it can never loop
    releaseLock();
    consuming = false;
  }
}

/* ───────────────────────── "Coming soon" status (contracts B and C) ───────────────────────── */

const inflightBatches = new Map();

async function fetchStatusBatch(ids) {
  const key = ids.join(",");
  if (inflightBatches.has(key)) return inflightBatches.get(key); // strict-mode double effect
  const p = apiClient
    .get("/courses/landing/status", { params: { ids: key }, noAuth: true })
    .then((r) => (Array.isArray(r?.data?.items) ? r.data.items : []))
    .finally(() => inflightBatches.delete(key));
  inflightBatches.set(key, p);
  return p;
}

// Contract C, split into chunks of 100. Resolves {id: {startable, courseId, title}}.
export async function fetchLandingStatuses(ids) {
  const list = [...new Set((ids || []).map(toId).filter(Boolean))];
  const map = {};
  for (let i = 0; i < list.length; i += MAX_IDS_PER_CALL) {
    const items = await fetchStatusBatch(list.slice(i, i + MAX_IDS_PER_CALL));
    items.forEach((it) => {
      const id = toId(it?.landingCourseId);
      if (id) {
        map[id] = {
          startable: it.startable === true,
          courseId: it.courseId ?? null,
          title: it.title || "",
        };
      }
    });
  }
  return map;
}

// Contract B.
export async function fetchLandingStatus(id) {
  const n = toId(id);
  if (!n) throw new Error("bad id");
  const { data } = await apiClient.get(`/courses/landing/${n}/status`, { noAuth: true });
  return {
    startable: data?.startable === true,
    courseId: data?.courseId ?? null,
    title: data?.title || "",
  };
}

/* ───────────────────────── React hooks used by the three pages ───────────────────────── */

// One batched status call per page. Returns statusOf(id) =>
//   "loading"   – call in progress (render Start disabled, same size)
//   "startable" – render Start
//   "soon"      – backend says not startable → render disabled "Coming soon"
//   "unknown"   – call failed / id not answered → render Start as usual
export function useLandingStatuses(ids) {
  const key = [...new Set((ids || []).map(toId).filter(Boolean))]
    .sort((a, b) => a - b)
    .join(",");
  const [res, setRes] = useState({ key: "", map: null });

  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    fetchLandingStatuses(key.split(",").map(Number))
      .then((map) => alive && setRes({ key, map }))
      .catch(() => alive && setRes({ key, map: null })); // never block the page
    return () => {
      alive = false;
    };
  }, [key]);

  return useCallback(
    (id) => {
      const n = toId(id);
      if (!n || !key) return "unknown";
      if (res.key !== key) return "loading";
      if (!res.map) return "unknown";
      const it = res.map[n];
      if (!it) return "unknown";
      return it.startable ? "startable" : "soon";
    },
    [key, res],
  );
}

// Detail page: contract B for one program. Same return values as above.
export function useLandingStatus(id) {
  const n = toId(id);
  const [res, setRes] = useState({ id: 0, status: "loading" });

  useEffect(() => {
    if (!n) return undefined;
    let alive = true;
    fetchLandingStatus(n)
      .then((s) => alive && setRes({ id: n, status: s.startable ? "startable" : "soon" }))
      .catch(() => alive && setRes({ id: n, status: "unknown" }));
    return () => {
      alive = false;
    };
  }, [n]);

  if (!n || res.id !== n) return "loading";
  return res.status;
}

// { start(id, title), busyId } — wraps startLandingProgram for a page.
export function useStartLanding({ navigate, openLogin } = {}) {
  const [busyId, setBusyId] = useState(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const start = useCallback(
    async (id, title) => {
      const n = toId(id);
      if (!n) return;
      setBusyId(n);
      try {
        await startLandingProgram(n, title, { navigate, openLogin });
      } finally {
        if (alive.current) setBusyId(null);
      }
    },
    [navigate, openLogin],
  );

  return { start, busyId };
}
