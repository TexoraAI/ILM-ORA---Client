"use client";

// Wraps the trainer area. Until the trainer is approved it replaces the dashboard with the guided
// "Getting started" pages. FAIL OPEN: any failure of GET /auth/trainer/application (except an expired
// login, which apiClient handles) and any 403 or 404 show the normal dashboard (children).
import { useCallback, useEffect, useRef, useState } from "react";
import auth from "@/auth";
import { useNavigate } from "@/lib/routerCompat";
import { getApplication, getStatus } from "./trainerApplicationApi";
import ApplicationForm from "./ApplicationForm";
import ApplicationStatus from "./ApplicationStatus";
import ApprovedBanner from "./ApprovedBanner";
import styles from "./trainerApplication.module.css";

const FOCUS_MIN_GAP_MS = 60 * 1000; // refresh on tab focus at most once a minute
const PRODUCT_NAME = "ILM ORA";

function GateSkeleton() {
  return (
    <div className={styles.gateWait} aria-busy="true" aria-label="Loading">
      <div className={styles.skelLine} style={{ width: "40%" }} />
      <div className={styles.skelLine} style={{ width: "70%" }} />
      <div className={styles.skelLine} style={{ width: "55%" }} />
    </div>
  );
}

function GatedPage({ userName, onLogout, children }) {
  return (
    <div className={styles.gatedShell}>
      <header className={styles.topBar}>
        <span className={styles.brand}>{PRODUCT_NAME}</span>
        <div className={styles.topRight}>
          {userName ? <span className={styles.userName}>{userName}</span> : null}
          <button type="button" className={styles.btnGhost} onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>
      <main className={styles.gatedMain}>{children}</main>
    </div>
  );
}

export default function TrainerApplicationGate({ children }) {
  const navigate = useNavigate();
  const [app, setApp] = useState(null); // last good answer (null = none, or a 403/404/failed first call)
  const [resolved, setResolved] = useState(false); // true after the first answer or failure
  const [userName, setUserName] = useState("");

  const mountedRef = useRef(true);
  const seqRef = useRef(0); // stale-answer guard: only the latest call may write state
  const lastFetchRef = useRef(0);
  const dirtyRef = useRef(false);

  const load = useCallback(async () => {
    const seq = ++seqRef.current;
    lastFetchRef.current = Date.now();
    try {
      const data = await getApplication();
      if (!mountedRef.current || seq !== seqRef.current) return null;
      const good = data && typeof data === "object" ? data : null;
      setApp(good);
      setResolved(true);
      return good; // the form uses this after its "Reload" button
    } catch (err) {
      if (!mountedRef.current || seq !== seqRef.current) return null;
      const status = getStatus(err);
      if (status === 401) return null; // apiClient already sends the user to /login
      if (status === 403 || status === 404) setApp(null);
      // Any other failure: keep the last good answer; with none, the dashboard shows (fail open).
      setResolved(true);
      return null;
    }
  }, []);

  // After an action: use the answer the action returned, then ask again.
  const handleChanged = useCallback(
    (view) => {
      if (view && typeof view === "object") {
        seqRef.current += 1; // an older GET still on its way must not overwrite this answer
        setApp(view);
        setResolved(true);
      }
      load();
    },
    [load],
  );

  useEffect(() => {
    mountedRef.current = true;
    load();
    try {
      const user = auth.getCurrentUser();
      setUserName((user && (user.name || user.email)) || "");
    } catch (_) {
      setUserName("");
    }
    return () => {
      mountedRef.current = false;
      seqRef.current += 1;
    };
  }, [load]);

  // Tab comes back: ask again, at most once per 60 seconds.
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

  const setDirty = useCallback((value) => {
    dirtyRef.current = Boolean(value);
  }, []);

  const logout = () => {
    if (dirtyRef.current && !window.confirm("You have unsaved changes. Log out anyway?")) return;
    auth.logout();
    navigate("/login", { replace: true });
  };

  if (!resolved) return <GateSkeleton />;

  // Fail open: nothing usable, or this trainer does not need an application.
  if (!app || app.required === false || app.status === "NOT_REQUIRED") return children;

  if (app.status === "APPROVED") {
    // Once the trainer is in a batch the banner is no longer needed. A missing field (older server) counts as 0.
    const hasBatch = typeof app.assignedBatchCount === "number" && app.assignedBatchCount > 0;
    if (!app.grandfathered && !app.approvalAcknowledged && !hasBatch) {
      return (
        <>
          <ApprovedBanner onChanged={handleChanged} />
          {children}
        </>
      );
    }
    return children;
  }

  if (app.status === "DRAFT" || app.status === "CHANGES_REQUESTED") {
    return (
      <GatedPage userName={userName} onLogout={logout}>
        <ApplicationForm
          key={app.status}
          application={app}
          onChanged={handleChanged}
          onReload={load}
          onDirtyChange={setDirty}
        />
      </GatedPage>
    );
  }

  if (app.status === "PENDING" || app.status === "REJECTED") {
    return (
      <GatedPage userName={userName} onLogout={logout}>
        <ApplicationStatus application={app} />
      </GatedPage>
    );
  }

  return children; // a status we do not know: never lock the trainer out
}
