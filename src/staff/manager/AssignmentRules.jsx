"use client";

// Assignment rules (managers only). The backend has: list, create, replace (PUT), delete, plus GET /owners.
// There is no separate enable/disable or reorder endpoint: turning a rule off is a PUT with active:false, and the
// order is the "sortOrder" number. When no rule matches, the backend falls back to round robin among eligible owners.
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { sourceLabel } from "@/staff/leads/leadConstants";
import { formatWhen } from "@/staff/work/workConstants";
import { deleteRule, listOwners, listRules, updateRule } from "./managerApi";
import RuleDialog from "./RuleDialog";
import styles from "./manager.module.css";

const NOTICE_MS = 6000;
const SKELETON_ROWS = 5;

function conditionsOf(rule) {
  const parts = [];
  if (rule.matchCountry) parts.push(`Country: ${rule.matchCountry}`);
  if (rule.matchCompanySize) parts.push(`Size: ${rule.matchCompanySize}`);
  if (rule.matchSource) parts.push(`Source: ${sourceLabel(rule.matchSource)}`);
  return parts;
}

export default function AssignmentRules() {
  const [rules, setRules] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  const load = useCallback(async ({ silent = false } = {}) => {
    const id = ++requestRef.current;
    if (!silent) setLoading(true);
    setError("");
    try {
      const raw = await listRules();
      if (id !== requestRef.current) return;
      if (!Array.isArray(raw)) throw new Error("Unexpected rules response");
      setRules(raw);
    } catch (err) {
      if (id !== requestRef.current) return;
      setRules(null);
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

  // ----- owners (the people a rule can assign to) -----
  const [owners, setOwners] = useState([]);
  const [ownersState, setOwnersState] = useState("loading"); // loading | ready | failed
  const ownersReqRef = useRef(0);
  const loadOwners = useCallback(async () => {
    const id = ++ownersReqRef.current;
    setOwnersState("loading");
    try {
      const raw = await listOwners();
      if (id !== ownersReqRef.current) return;
      setOwners(Array.isArray(raw) ? raw.filter((o) => o && o.id !== null && o.id !== undefined) : []);
      setOwnersState("ready");
    } catch (_) {
      if (id === ownersReqRef.current) setOwnersState("failed");
    }
  }, []);
  useEffect(() => {
    loadOwners();
    return () => {
      ownersReqRef.current += 1;
    };
  }, [loadOwners]);

  // ----- actions -----
  const [dialog, setDialog] = useState(null); // null | { rule } (rule null = new)
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState(null);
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

  // PUT replaces the whole rule, so the switch sends every field with only "active" changed.
  const toggleActive = async (rule) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(rule.id);
    setActionError("");
    try {
      await updateRule(rule.id, {
        name: rule.name,
        sortOrder: rule.sortOrder,
        matchCountry: rule.matchCountry || null,
        matchCompanySize: rule.matchCompanySize || null,
        matchSource: rule.matchSource || null,
        assigneeId: rule.assigneeId,
        active: !rule.active,
      });
      if (!mountedRef.current) return;
      setNotice(rule.active ? "Rule turned off." : "Rule turned on.");
      load({ silent: true });
    } catch (err) {
      if (!mountedRef.current) return;
      setActionError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusyId(null);
    }
  };

  const remove = async (rule) => {
    if (busyRef.current) return;
    if (!window.confirm(`Delete the rule "${rule.name}"? This cannot be undone. Leads already assigned keep their owner.`)) return;
    busyRef.current = true;
    setBusyId(rule.id);
    setActionError("");
    try {
      await deleteRule(rule.id);
      if (!mountedRef.current) return;
      setNotice("Rule deleted.");
      load({ silent: true });
    } catch (err) {
      if (!mountedRef.current) return;
      setActionError(getServerMessage(err) || getApiErrorMessage(err));
      load({ silent: true }); // a 404 means someone else deleted it: show the real list
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusyId(null);
    }
  };

  const afterSave = (_saved, isNew) => {
    setDialog(null);
    setNotice(isNew ? "Rule created." : "Rule saved.");
    load({ silent: true });
  };

  const list = rules || [];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Assignment rules</h1>
          <p className={styles.subtitle}>{rules && !loading ? `${list.length} ${list.length === 1 ? "rule" : "rules"}` : "How new leads are assigned."}</p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.btnPrimary} onClick={() => setDialog({ rule: null })}>
            <Plus size={16} aria-hidden="true" />
            New rule
          </button>
        </div>
      </div>

      <div className={styles.infoBox}>
        <p>
          A new lead is checked against the rules that are on, starting with the lowest order number. The first rule that
          matches, and whose person can still receive leads, assigns the lead.
        </p>
        <p>If no rule matches, the lead goes to the next sales executive or manager in round robin.</p>
      </div>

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
      ) : loading && !rules ? (
        <div className={styles.skelWrap} aria-hidden="true">
          {Array.from({ length: SKELETON_ROWS }, (_, i) => (
            <div key={i} className={styles.skelRow}>
              <div className={styles.skelLine} style={{ width: "26%" }} />
              <div className={styles.skelLine} style={{ width: "30%" }} />
              <div className={styles.skelLine} style={{ width: "16%" }} />
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className={styles.emptyTitle}>No rules yet</p>
          <p className={styles.muted}>New leads are shared in round robin until you add a rule.</p>
          <button type="button" className={styles.btnPrimary} onClick={() => setDialog({ rule: null })}>
            <Plus size={16} aria-hidden="true" />
            New rule
          </button>
        </div>
      ) : (
        <section className={`${styles.tableWrap} ${styles.stack}`} aria-busy={loading}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col" className={styles.numHead}>
                  Order
                </th>
                <th scope="col">Rule</th>
                <th scope="col">Matches</th>
                <th scope="col">Assign to</th>
                <th scope="col">On</th>
                <th scope="col">Updated</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((rule) => {
                const conditions = conditionsOf(rule);
                const busy = busyId === rule.id;
                return (
                  <tr key={rule.id} className={rule.active ? "" : styles.rowOff}>
                    <td data-label="Order" className={styles.numCell}>
                      {rule.sortOrder}
                    </td>
                    <td data-label="Rule" className={styles.cellMain}>
                      <span className={styles.cellName}>{rule.name}</span>
                    </td>
                    <td data-label="Matches">
                      {conditions.length === 0 ? <span className={styles.unassigned}>Every lead</span> : conditions.join(", ")}
                    </td>
                    <td data-label="Assign to">{rule.assigneeName || `User ${rule.assigneeId}`}</td>
                    <td data-label="On">
                      <span className={styles.switchCell}>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={rule.active}
                          aria-label={`${rule.active ? "Turn off" : "Turn on"} ${rule.name}`}
                          className={`${styles.switch} ${rule.active ? styles.switchOn : ""}`}
                          disabled={busyId !== null}
                          onClick={() => toggleActive(rule)}
                        />
                        {busy ? <span className={styles.muted}>Saving…</span> : null}
                      </span>
                    </td>
                    <td data-label="Updated" className={styles.cellDate}>
                      {formatWhen(rule.updatedAt)}
                    </td>
                    <td data-label="Actions">
                      <div className={styles.rowActions}>
                        <button type="button" className={styles.linkBtn} disabled={busyId !== null} onClick={() => setDialog({ rule })}>
                          <Pencil size={14} aria-hidden="true" />
                          Edit
                        </button>
                        <button type="button" className={`${styles.linkBtn} ${styles.linkBtnDanger}`} disabled={busyId !== null} onClick={() => remove(rule)}>
                          <Trash2 size={14} aria-hidden="true" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {dialog ? (
        <RuleDialog
          rule={dialog.rule}
          owners={owners}
          ownersState={ownersState}
          onRetryOwners={loadOwners}
          onClose={() => setDialog(null)}
          onSaved={afterSave}
        />
      ) : null}
    </div>
  );
}
