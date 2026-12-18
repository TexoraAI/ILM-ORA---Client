"use client";

// Assign or re-assign the lead (managers only). Owners come from GET /auth/sales/owners.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import { assignLead, listOwners, isConflictError, getServerMessage } from "./leadsApi";
import { isTeachingLead } from "./leadConstants";
import { DialogShell } from "./StageDialog";
import shared from "./leads.module.css";
import styles from "./leadDetail.module.css";

export default function AssignDialog({ lead, onClose, onDone, onReload }) {
  const uid = useId();
  const currentOwner = lead.ownerId === null || lead.ownerId === undefined ? "" : String(lead.ownerId);
  const [owners, setOwners] = useState([]);
  const [ownersState, setOwnersState] = useState("loading"); // loading | ready | failed
  const [ownersError, setOwnersError] = useState("");
  const [ownerId, setOwnerId] = useState(currentOwner);
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);
  const requestRef = useRef(0);

  const loadOwners = useCallback(async () => {
    const id = ++requestRef.current;
    setOwnersState("loading");
    setOwnersError("");
    try {
      const data = await listOwners();
      if (id !== requestRef.current) return;
      setOwners(Array.isArray(data) ? data.filter((o) => o && o.id !== null && o.id !== undefined) : []);
      setOwnersState("ready");
    } catch (err) {
      if (id !== requestRef.current) return;
      setOwnersError(getServerMessage(err) || getApiErrorMessage(err));
      setOwnersState("failed");
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadOwners();
    return () => {
      mountedRef.current = false;
      requestRef.current += 1;
    };
  }, [loadOwners]);

  // A teaching lead cannot go to a sales executive (the server answers 400); hide them here.
  const teaching = isTeachingLead(lead);
  const shownOwners = teaching
    ? owners.filter((o) => !(Array.isArray(o.roleCodes) && o.roleCodes.includes("SALES_EXECUTIVE")))
    : owners;

  const unchanged = !ownerId || ownerId === currentOwner;

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current || unchanged) return;
    sendingRef.current = true;
    setSending(true);
    setMessage("");
    setConflict(false);
    try {
      await assignLead(lead.id, Number(ownerId));
      if (!mountedRef.current) return;
      onDone();
    } catch (err) {
      if (!mountedRef.current) return;
      setConflict(isConflictError(err));
      setMessage(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  return (
    <DialogShell
      title={currentOwner ? "Change owner" : "Assign owner"}
      onClose={onClose}
      busy={sending}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button type="submit" className={shared.btnPrimary} disabled={sending || unchanged || ownersState !== "ready"}>
            {sending ? "Assigning…" : "Assign"}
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

      {teaching ? (
        <p className={styles.dialogLead}>This is a teaching request, so sales executives are not listed.</p>
      ) : null}
      <p className={styles.dialogLead}>
        Current owner: <strong>{lead.ownerName || "Unassigned"}</strong>
      </p>

      {ownersState === "failed" ? (
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>{ownersError}</p>
          <button type="button" className={shared.btnGhost} onClick={loadOwners}>
            Retry
          </button>
        </div>
      ) : (
        <div className={shared.field}>
          <label htmlFor={`${uid}-owner`} className={shared.label}>
            New owner
          </label>
          <select
            id={`${uid}-owner`}
            className={shared.input}
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            disabled={ownersState === "loading"}
          >
            <option value="">{ownersState === "loading" ? "Loading owners…" : "Choose an owner"}</option>
            {shownOwners.map((o) => {
              const open = Number(o.openLeadCount);
              return (
                <option key={String(o.id)} value={String(o.id)}>
                  {o.name || `User ${o.id}`}
                  {Number.isFinite(open) ? ` · ${open} open` : ""}
                </option>
              );
            })}
          </select>
          {ownersState === "ready" && shownOwners.length === 0 ? (
            <p className={styles.hint}>There are no sales users who can own a lead.</p>
          ) : null}
        </div>
      )}
    </DialogShell>
  );
}
