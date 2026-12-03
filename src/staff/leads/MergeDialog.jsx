"use client";

// Merge this lead INTO another lead (managers only). Search with listLeads({ q }) (debounced), pick one,
// confirm the warning, then POST /merge and go to the chosen lead's page. Cannot be undone.
import { useEffect, useId, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import { useNavigate } from "@/lib/routerCompat";
import { listLeads, mergeLead, isConflictError, getServerMessage } from "./leadsApi";
import { stageLabel, stageTone } from "./leadConstants";
import { DialogShell } from "./StageDialog";
import shared from "./leads.module.css";
import styles from "./leadDetail.module.css";

const SEARCH_DEBOUNCE_MS = 400;
const MIN_QUERY = 2;
const RESULT_SIZE = 8;

export default function MergeDialog({ lead, onClose, onReload }) {
  const uid = useId();
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searched, setSearched] = useState(false);
  const [picked, setPicked] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);
  const requestRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestRef.current += 1;
    };
  }, []);

  // Debounced search. A slow old answer never replaces a newer one.
  useEffect(() => {
    const q = query.trim();
    if (q.length < MIN_QUERY) {
      requestRef.current += 1;
      setResults([]);
      setSearching(false);
      setSearched(false);
      setSearchError("");
      return undefined;
    }
    const timer = setTimeout(async () => {
      const id = ++requestRef.current;
      setSearching(true);
      setSearchError("");
      try {
        const page = await listLeads({ q, size: RESULT_SIZE });
        if (id !== requestRef.current) return;
        const rows = Array.isArray(page?.content) ? page.content : [];
        setResults(rows.filter((r) => r && r.id && String(r.id) !== String(lead.id)));
        setSearched(true);
      } catch (err) {
        if (id !== requestRef.current) return;
        setResults([]);
        setSearchError(getServerMessage(err) || getApiErrorMessage(err));
      } finally {
        if (id === requestRef.current) setSearching(false);
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, lead.id]);

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current || !picked || !confirmed) return;
    sendingRef.current = true;
    setSending(true);
    setMessage("");
    setConflict(false);
    try {
      await mergeLead(lead.id, picked.id);
      // Success: this lead is gone, so the dialog is left by navigating to the chosen lead.
      navigateRef.current(`/staff/leads/${encodeURIComponent(String(picked.id))}`);
    } catch (err) {
      if (!mountedRef.current) return;
      setConflict(isConflictError(err));
      setMessage(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const chosenName = picked ? picked.companyName || "the chosen lead" : "";

  return (
    <DialogShell
      title="Merge lead"
      onClose={onClose}
      busy={sending}
      dirty={Boolean(picked)}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button type="submit" className={shared.btnPrimary} disabled={sending || !picked || !confirmed}>
            {sending ? "Merging…" : "Merge lead"}
          </button>
        </>
      }
    >
      {message ? (
        <div className={shared.dialogError} role="alert">
          <p className={styles.alertText}>{message}</p>
          {conflict ? (
            <button type="button" className={shared.btnGhost} onClick={onReload}>
              Reload
            </button>
          ) : null}
        </div>
      ) : null}

      <p className={styles.dialogLead}>
        Merge <strong>{lead.companyName || "this lead"}</strong> into another lead. Search for the lead to keep.
      </p>

      <div className={shared.field}>
        <label htmlFor={`${uid}-q`} className={shared.label}>
          Search leads
        </label>
        <input
          id={`${uid}-q`}
          type="search"
          className={shared.input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Company, contact or email"
          autoComplete="off"
        />
      </div>

      <div className={styles.mergeResults} aria-live="polite">
        {searching ? <p className={styles.hint}>Searching…</p> : null}
        {searchError ? (
          <p className={shared.fieldError} role="alert">
            {searchError}
          </p>
        ) : null}
        {!searching && !searchError && query.trim().length > 0 && query.trim().length < MIN_QUERY ? (
          <p className={styles.hint}>Type at least {MIN_QUERY} characters</p>
        ) : null}
        {!searching && !searchError && searched && results.length === 0 ? (
          <p className={styles.hint}>No other leads found</p>
        ) : null}
        {results.length > 0 ? (
          <ul className={styles.pickList} role="radiogroup" aria-label="Lead to merge into">
            {results.map((r) => {
              const selected = picked && String(picked.id) === String(r.id);
              return (
                <li key={r.id}>
                  <label className={`${styles.pickItem} ${selected ? styles.pickItemOn : ""}`}>
                    <input
                      type="radio"
                      name={`${uid}-pick`}
                      checked={Boolean(selected)}
                      onChange={() => {
                        setPicked(r);
                        setConfirmed(false);
                      }}
                    />
                    <span className={styles.pickMain}>
                      <span className={styles.pickName}>{r.companyName || "Untitled lead"}</span>
                      <span className={styles.pickMeta}>
                        {r.primaryContactName ? `${r.primaryContactName} · ` : ""}
                        {r.ownerName ? r.ownerName : "Unassigned"}
                      </span>
                    </span>
                    <span className={`${shared.badge} ${shared[`tone_${stageTone(r.stage)}`] || ""}`}>
                      {stageLabel(r.stage)}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>

      {picked ? (
        <div className={styles.warnBox} role="note">
          <p className={styles.warnTitle}>This cannot be undone</p>
          <p className={styles.warnText}>
            <strong>{lead.companyName || "This lead"}</strong> will be merged into <strong>{chosenName}</strong>.
            The two leads become one.
          </p>
          <label className={styles.confirmRow}>
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            <span>I understand and want to merge these leads</span>
          </label>
        </div>
      ) : null}
    </DialogShell>
  );
}
