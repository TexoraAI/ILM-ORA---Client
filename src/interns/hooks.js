"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getStoredRole } from "./roles";
import { errorText } from "./ui/errors";

const subscribe = (cb) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};

// null = still loading (server / first paint). "" = no role.
export const useStoredRole = () => useSyncExternalStore(subscribe, getStoredRole, () => null);

export function useLoad(load, key) {
  const [state, setState] = useState({ key: null, status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const quiet = useRef(false);
  useEffect(() => {
    let live = true;
    // reload() keeps the current data on screen while it asks again.
    const isQuiet = quiet.current;
    if (!isQuiet) setState({ key, status: "loading" });
    quiet.current = false;
    Promise.resolve()
      .then(load)
      .then((data) => live && setState({ key, status: "ready", data }))
      .catch((error) => live && setState((old) => (isQuiet && old.key === key && old.status === "ready"
        ? { ...old, stale: true } // keep what is on screen, and typed text with it
        : { key, status: "error", error })));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const reload = useCallback(() => { quiet.current = true; setAttempt((n) => n + 1); }, []);
  // Never show data that belongs to an older key.
  return { ...(state.key === key ? state : { status: "loading" }), retry, reload };
}

export { errorText };

// One action at a time. busy = disable the button. error = the server's message.
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const run = useCallback(async (action, onError) => {
    if (lock.current) return false;
    lock.current = true; setBusy(true); setError("");
    try { await action(); return true; }
    catch (e) { setError(errorText(e)); onError?.(e); return false; }
    finally { lock.current = false; setBusy(false); }
  }, []);
  return { busy, error, setError, run };
}
