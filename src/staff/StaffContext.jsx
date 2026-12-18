"use client";

// Staff context: loads GET /auth/staff/me and exposes the permission helpers.
// The server is the source of truth. localStorage "lms_user" / "lms_staff" are
// read ONLY for a first-paint hint and are never written here.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import apiClient, { getApiErrorMessage } from "@/services/apiClient";
import { ROLE_PERMISSIONS } from "./permissions";
import { STAFF_MOCK } from "./data/mockFlag";

const ME_PATH = "/auth/staff/me"; // apiClient already adds the "/api" base
const FOCUS_MIN_GAP_MS = 60 * 1000; // refresh on tab focus at most once a minute
const NOT_STAFF_MESSAGE = "This account is not a staff account";
const VIEW_AS_KEY = "staff_view_as"; // mock mode only, remembered for this tab

const StaffContext = createContext(null);

function toStringList(value) {
  return Array.isArray(value)
    ? value.filter((v) => typeof v === "string" && v.trim()).map((v) => v.trim())
    : [];
}

function normalizeMe(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  return {
    id: r.id ?? null,
    name: typeof r.name === "string" ? r.name : "",
    email: typeof r.email === "string" ? r.email : "",
    role: typeof r.role === "string" ? r.role.trim().toUpperCase() : "",
    roleCodes: toStringList(r.roleCodes),
    permissions: toStringList(r.permissions),
    products: toStringList(r.products),
    maxWorkload: Number.isInteger(r.maxWorkload) ? r.maxWorkload : null,
    away: r.away === true,
  };
}

// First-paint hint only. Returns null when nothing usable is stored.
function readCachedHint() {
  try {
    const u = JSON.parse(localStorage.getItem("lms_user") || "null");
    const s = JSON.parse(localStorage.getItem("lms_staff") || "null");
    if (!u && !s) return null;
    return normalizeMe({
      name: u?.name,
      email: u?.email,
      role: u?.role,
      roleCodes: s?.roleCodes,
      permissions: s?.permissions,
    });
  } catch (_) {
    return null;
  }
}

// "SALES_MANAGER" -> "Sales manager"
export function formatRoleCode(code) {
  const text = String(code || "").replace(/_/g, " ").toLowerCase().trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

// Login.jsx can leave lms_user without a name, so fall back to the email prefix.
export function getDisplayName(me) {
  if (!me) return "";
  if (me.name) return me.name;
  return me.email ? me.email.split("@")[0] : "";
}

export function StaffProvider({ children }) {
  const [me, setMe] = useState(null);
  // loading stays true until the REAL /staff/me answer arrives (a cached hint
  // may already be in `me`). Gates wait while loading is true.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // null | "not_staff" | "failed"
  const [errorMessage, setErrorMessage] = useState("");
  const [viewAs, setViewAsState] = useState(""); // role code, "" = own account

  useEffect(() => {
    if (!STAFF_MOCK) return;
    try {
      const saved = sessionStorage.getItem(VIEW_AS_KEY);
      if (saved && ROLE_PERMISSIONS[saved]) setViewAsState(saved);
    } catch (_) {
      // storage can be blocked; the choice then lasts until reload
    }
  }, []);

  const setViewAs = useCallback((code) => {
    if (!STAFF_MOCK) return;
    const next = ROLE_PERMISSIONS[code] ? code : "";
    setViewAsState(next);
    try {
      sessionStorage.setItem(VIEW_AS_KEY, next);
    } catch (_) {
      // storage can be blocked; the choice then lasts until reload
    }
  }, []);

  // "View as" replaces the role, role codes and permissions on screen only.
  const shownMe = useMemo(() => {
    if (!STAFF_MOCK || !viewAs || !me) return me;
    return { ...me, role: "STAFF", roleCodes: [viewAs], permissions: [...ROLE_PERMISSIONS[viewAs]] };
  }, [me, viewAs]);

  const mountedRef = useRef(false);
  const inFlightRef = useRef(null);
  const lastFetchRef = useRef(0);
  const loadedRef = useRef(false); // true once a real answer has been received

  const load = useCallback(() => {
    if (inFlightRef.current) return inFlightRef.current;
    lastFetchRef.current = Date.now();

    const promise = (async () => {
      // Local sample mode only: let the super admin in without the backend.
      const local = STAFF_MOCK ? readCachedHint() : null;
      if (local?.role === "SUPER_ADMIN") {
        setMe({ ...local, permissions: ["*:*"] });
        setLoading(false);
        return;
      }
      try {
        const res = await apiClient.get(ME_PATH);
        if (!mountedRef.current) return;
        const data = res?.data;
        if (!data || typeof data !== "object") {
          throw new Error("Unexpected /auth/staff/me response");
        }
        loadedRef.current = true;
        setMe(normalizeMe(data));
        setError(null);
        setErrorMessage("");
        setLoading(false);
      } catch (err) {
        if (!mountedRef.current) return;
        const status = err?.response?.status;
        // 401: apiClient already sends the user to /login. Stay as we are.
        if (status === 401) return;
        if (status === 403) {
          loadedRef.current = false;
          setMe(null); // never keep showing a menu for a non-staff account
          setError("not_staff");
          setErrorMessage(NOT_STAFF_MESSAGE);
          setLoading(false);
          return;
        }
        // Background refresh failed but we already hold real data: keep it quietly.
        if (loadedRef.current) return;
        setError("failed");
        setErrorMessage(getApiErrorMessage(err));
        setLoading(false);
      } finally {
        inFlightRef.current = null;
      }
    })();

    inFlightRef.current = promise;
    return promise;
  }, []);

  // Manual refresh (Retry button, or a page asking for fresh permissions).
  const refresh = useCallback(() => {
    setError(null);
    setErrorMessage("");
    if (!loadedRef.current) setLoading(true);
    return load();
  }, [load]);

  // Mount: show the cached hint right away, then load the real value.
  useEffect(() => {
    mountedRef.current = true;
    const hint = readCachedHint();
    if (hint) setMe((current) => current || hint);
    load();
    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  // Refresh when the tab comes back, at most once per 60 seconds.
  useEffect(() => {
    const onWake = () => {
      if (document.visibilityState && document.visibilityState !== "visible") return;
      if (Date.now() - lastFetchRef.current < FOCUS_MIN_GAP_MS) return;
      load();
    };
    window.addEventListener("focus", onWake);
    document.addEventListener("visibilitychange", onWake);
    return () => {
      window.removeEventListener("focus", onWake);
      document.removeEventListener("visibilitychange", onWake);
    };
  }, [load]);

  const value = useMemo(() => {
    const permissions = shownMe?.permissions || [];
    const roleCodes = shownMe?.roleCodes || [];
    const isSuperAdmin = shownMe?.role === "SUPER_ADMIN";
    const isManager = isSuperAdmin || roleCodes.includes("SALES_MANAGER");

    // Exact match or the "*:*" wildcard. No prefix or partial matching.
    const can = (permission) =>
      typeof permission === "string" &&
      (permissions.includes("*:*") || permissions.includes(permission));
    const canAny = (list) => Array.isArray(list) && list.some((p) => can(p));

    return {
      me: shownMe,
      viewAs,
      setViewAs,
      showUnfinished: isSuperAdmin || (STAFF_MOCK && !!viewAs),
      loading,
      error,
      errorMessage,
      refresh,
      can,
      canAny,
      isManager,
      isSuperAdmin,
      roleCodes,
    };
  }, [shownMe, viewAs, setViewAs, loading, error, errorMessage, refresh]);

  return <StaffContext.Provider value={value}>{children}</StaffContext.Provider>;
}

export function useStaff() {
  const ctx = useContext(StaffContext);
  if (!ctx) {
    throw new Error("useStaff must be used inside <StaffProvider>");
  }
  return ctx;
}
