"use client";

// Email templates (managers). List, view, edit, turn on / off. There is no delete in the backend, and built-in templates
// cannot be turned off (400). Reading needs leads:view; editing, turning on/off and preview need leads:edit, so without
// leads:edit the screen is read only. "New template" (POST /templates) is in NewTemplateDialog.jsx and shown only with leads:edit.
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Eye, Lock, Pencil, Plus, Power, X } from "lucide-react";
import { useStaff } from "@/staff/StaffContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { listTemplates, setTemplateActive } from "./managerApi";
import TemplateEditor from "./TemplateEditor";
import NewTemplateDialog from "./NewTemplateDialog";
import { useCrmFlags } from "../data/crmFlags";
import { teamLabel } from "./TeamProductFields";
import { productLabel } from "../shared/apiUi";
import styles from "./manager.module.css";

const NOTICE_MS = 6000;

export default function Templates() {
  const { can, isManager } = useStaff();
  const flags = useCrmFlags();
  // Team templates on: a manager of any team edits their own team's templates (the server decides which).
  const mayEdit = flags.templates ? isManager || can("leads:edit") : can("leads:edit");

  const [items, setItems] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  const load = useCallback(async ({ silent = false } = {}) => {
    const id = ++requestRef.current;
    if (!silent) setLoading(true);
    setError("");
    try {
      const raw = await listTemplates();
      if (id !== requestRef.current) return;
      if (!Array.isArray(raw)) throw new Error("Unexpected templates response");
      setItems(raw);
    } catch (err) {
      if (id !== requestRef.current) return;
      setItems(null);
      setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    return () => {
      requestRef.current += 1;
    };
  }, [load]);

  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyCode, setBusyCode] = useState(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const toggle = async (t) => {
    if (busyRef.current) return;
    const turnOn = !t.active;
    if (!turnOn && !window.confirm(`Turn off "${t.name}"? Staff will not be able to use it until you turn it on again.`)) return;
    busyRef.current = true;
    setBusyCode(t.code);
    setActionError("");
    try {
      await setTemplateActive(t.code, turnOn);
      if (!mountedRef.current) return;
      setNotice(turnOn ? "Template turned on." : "Template turned off.");
      load({ silent: true });
    } catch (err) {
      if (!mountedRef.current) return;
      setActionError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusyCode(null);
    }
  };

  const afterSave = () => {
    setEditing(null);
    setNotice("Template saved.");
    load({ silent: true });
  };

  const afterCreate = ({ turnedOff, turnOffError }) => {
    setCreating(false);
    if (turnOffError) {
      setNotice("Template created.");
      setActionError(`The template was created, but it could not be turned off: ${turnOffError} It is ON for now.`);
    } else {
      setNotice(turnedOff ? "Template created (off)." : "Template created.");
    }
    load({ silent: true });
  };

  const list = items || [];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Email templates</h1>
          <p className={styles.subtitle}>
            {items && !loading ? `${list.length} ${list.length === 1 ? "template" : "templates"}` : flags.templates ? "Email templates for your team." : "Email templates for the sales team."}
          </p>
        </div>
        {mayEdit ? (
          <div className={styles.headerActions}>
            <button type="button" className={styles.btnPrimary} onClick={() => setCreating(true)}>
              <Plus size={16} aria-hidden="true" />
              New template
            </button>
          </div>
        ) : null}
      </div>

      {!mayEdit ? (
        <div className={styles.infoBox}>
          <p>{flags.templates ? "You can view and preview your team’s templates. Your manager changes them." : "You can view templates, but changing them needs the “leads:edit” permission."}</p>
        </div>
      ) : null}

      {notice ? (
        <div className={styles.notice} role="status">
          <Check size={16} aria-hidden="true" />
          <span className={styles.noticeText}>{notice}</span>
          <button type="button" className={styles.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {actionError ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{actionError}</p>
          <button type="button" className={styles.btnGhost} onClick={() => setActionError("")}>
            Dismiss
          </button>
        </div>
      ) : null}

      {error ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{error}</p>
          <button type="button" className={styles.btnGhost} onClick={() => load()}>
            Retry
          </button>
        </div>
      ) : loading && !items ? (
        <div className={styles.skelWrap} aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className={styles.skelRow}>
              <div className={styles.skelLine} style={{ width: "22%" }} />
              <div className={styles.skelLine} style={{ width: "34%" }} />
              <div className={styles.skelLine} style={{ width: "12%" }} />
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className={styles.emptyTitle}>No email templates</p>
          <p className={styles.muted}>Templates are created on the server. None exist yet.</p>
        </div>
      ) : (
        <section className={`${styles.tableWrap} ${styles.stack}`} aria-busy={loading}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Template</th>
                <th scope="col">Subject</th>
                {flags.templates ? <th scope="col">Team</th> : null}
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((t) => {
                const busy = busyCode === t.code;
                return (
                  <tr key={t.code} className={t.active ? "" : styles.rowOff}>
                    <td data-label="Template" className={styles.cellMain}>
                      <span className={styles.cellName}>{t.name}</span>
                      <span className={`${styles.cellSub} ${styles.mono}`}>{t.code}</span>
                    </td>
                    <td data-label="Subject" className={styles.wrapText}>
                      {t.subject}
                    </td>
                    {flags.templates ? (
                      <td data-label="Team">
                        {t.team ? teamLabel(t.team) : "-"}
                        {t.product ? <span className={styles.cellSub}>{productLabel(t.product)}</span> : null}
                      </td>
                    ) : null}
                    <td data-label="Status">
                      <span className={styles.stepRow}>
                        <span className={`${styles.badge} ${t.active ? styles.tone_green : styles.tone_gray}`}>{t.active ? "On" : "Off"}</span>
                        {t.builtIn ? <span className={`${styles.badge} ${styles.tone_indigo}`}>Built in</span> : null}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <div className={styles.rowActions}>
                        {mayEdit ? (
                          <button type="button" className={styles.linkBtn} disabled={busyCode !== null} onClick={() => setEditing(t)}>
                            <Pencil size={14} aria-hidden="true" />
                            Edit
                          </button>
                        ) : (
                          <button type="button" className={styles.linkBtn} onClick={() => setEditing(t)}>
                            <Eye size={14} aria-hidden="true" />
                            View
                          </button>
                        )}
                        {mayEdit ? (
                          t.active && t.builtIn ? (
                            <span className={styles.lockNote}>
                              <Lock size={12} aria-hidden="true" />
                              Always on
                            </span>
                          ) : (
                            <button
                              type="button"
                              className={`${styles.linkBtn} ${t.active ? styles.linkBtnDanger : ""}`}
                              disabled={busyCode !== null}
                              onClick={() => toggle(t)}
                            >
                              <Power size={14} aria-hidden="true" />
                              {busy ? "Saving…" : t.active ? "Turn off" : "Turn on"}
                            </button>
                          )
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {creating ? <NewTemplateDialog existingCodes={list.map((t) => t.code)} onClose={() => setCreating(false)} onCreated={afterCreate} /> : null}
      {editing ? <TemplateEditor template={editing} readOnly={!mayEdit} onClose={() => setEditing(null)} onSaved={afterSave} /> : null}
    </div>
  );
}
