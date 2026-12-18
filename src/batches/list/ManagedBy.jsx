"use client";

// "Managed by" on the Group details: its Group Managers. Everyone sees them; only the Primary Admin can add or remove.
import { useCallback, useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import { detectPrimary, listGroupManagers, saveGroupsFresh } from "@/members/admins/groupManagersApi";
import styles from "./batches.module.css";

const who = (m) => m.name || m.email;

export default function ManagedBy({ groupId }) {
  const [state, setState] = useState({ loading: true, failed: false, message: "", managers: [] });
  const [isPrimary, setIsPrimary] = useState(false);
  const [pick, setPick] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const reqRef = useRef(0);
  const busyRef = useRef(false);

  const has = (m) => (m.batchIds || []).some((id) => String(id) === String(groupId));

  const load = useCallback(() => {
    const id = ++reqRef.current;
    setState((s) => ({ ...s, loading: true, failed: false, message: "" }));
    listGroupManagers()
      .then((managers) => {
        if (id !== reqRef.current) return;
        if (!managers) throw new Error("The Group Manager list could not be read.");
        setState({ loading: false, failed: false, message: "", managers });
      })
      .catch((err) => {
        if (id === reqRef.current) setState({ loading: false, failed: true, message: getApiErrorMessage(err), managers: [] });
      });
  }, []);

  useEffect(() => {
    load();
    let alive = true;
    detectPrimary().then((p) => alive && setIsPrimary(p)).catch(() => {});
    return () => { alive = false; reqRef.current += 1; };
  }, [load]);

  async function change(manager, adding) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await saveGroupsFresh(manager.id, (current) =>
        adding
          ? (current.some((id) => String(id) === String(groupId)) ? current : [...current, groupId])
          : current.filter((id) => String(id) !== String(groupId)));
      setNotice(adding ? `${who(manager)} was added.` : `${who(manager)} was removed.`);
      setPick("");
      load();
    } catch (err) {
      setError(getApiErrorMessage(err));
      if ([403, 404, 409].includes(err?.response?.status)) load();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const current = state.managers.filter(has);
  const available = state.managers.filter((m) => !has(m));
  const disabled = busy || state.loading;

  return (
    <section className={styles.peopleSection} aria-labelledby="group-managed-by-title">
      <h3 id="group-managed-by-title" className={styles.peopleTitle}>Managed by</h3>

      {notice ? <p className={styles.okBox} role="status">{notice}</p> : null}
      {error ? <p className={styles.errText} role="alert">{error}</p> : null}

      {state.loading && state.managers.length === 0 && !state.failed ? (
        <p className={styles.mutedLine} role="status" aria-busy="true">Loading Group Managers...</p>
      ) : null}

      {state.failed ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>Group Managers could not be loaded. {state.message}</p>
          <button type="button" className={styles.btnLink} onClick={load}>Retry</button>
        </div>
      ) : null}

      {!state.failed && !(state.loading && state.managers.length === 0) ? (
        <div className={styles.peopleCard}>
          {current.length === 0 ? (
            <p className={styles.mutedLine}>No manager assigned</p>
          ) : (
            <ul className={styles.personList}>
              {current.map((m) => (
                <li key={m.id} className={styles.personRow}>
                  <span className={styles.personText}>
                    <span className={styles.personEmail}>{who(m)}</span>
                    {m.name ? <span className={styles.muted}> {m.email}</span> : null}
                    {m.blocked ? <span className={styles.muted}> (blocked)</span> : null}
                  </span>
                  {isPrimary ? (
                    <button type="button" className={styles.btnText} disabled={disabled}
                      aria-label={`Remove Group Manager ${who(m)}`} onClick={() => change(m, false)}>
                      Remove
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}

          {isPrimary ? (
            available.length === 0 ? (
              <p className={styles.hint}>
                {state.managers.length === 0 ? "No Group Managers yet. Invite one on the Admins page." : "Every Group Manager already manages this Group."}
              </p>
            ) : (
              <>
                <select className={styles.input} value={pick} disabled={disabled}
                  aria-label="Choose a Group Manager to add" onChange={(e) => setPick(e.target.value)}>
                  <option value="">Choose a Group Manager</option>
                  {available.map((m) => (
                    <option key={m.id} value={String(m.id)}>{m.name ? `${m.name} (${m.email})` : m.email}</option>
                  ))}
                </select>
                <button type="button" className={styles.btnPrimary} disabled={disabled || !pick}
                  onClick={() => { const m = available.find((x) => String(x.id) === pick); if (m) change(m, true); }}>
                  {busy ? "Saving..." : "Add Group Manager"}
                </button>
              </>
            )
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
