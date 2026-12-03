"use client";

// Create or edit one assignment rule. PUT replaces the whole rule on the server, so the body always holds every field.
// Limits come from AssignmentRuleService.fill: name 1-100, sortOrder 0-1,000,000 (default 100), country max 60,
// company size max 20, source one of LeadSource, assignee required (must exist).
import { useId, useRef, useState, useEffect } from "react";
import { DialogShell } from "@/staff/leads/StageDialog";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { SOURCE_ORDER, sourceLabel } from "@/staff/leads/leadConstants";
import { createRule, updateRule } from "./managerApi";
import shared from "@/staff/leads/leads.module.css";
import styles from "./manager.module.css";

export const RULE_LIMITS = Object.freeze({ name: 100, country: 60, size: 20, sortMin: 0, sortMax: 1000000, sortDefault: 100 });

export default function RuleDialog({ rule, owners, ownersState, onRetryOwners, onClose, onSaved }) {
  const uid = useId();
  const isNew = !rule;
  const [name, setName] = useState(rule?.name || "");
  const [sortOrder, setSortOrder] = useState(String(rule ? rule.sortOrder : RULE_LIMITS.sortDefault));
  const [country, setCountry] = useState(rule?.matchCountry || "");
  const [size, setSize] = useState(rule?.matchCompanySize || "");
  const [source, setSource] = useState(rule?.matchSource || "");
  const [assigneeId, setAssigneeId] = useState(rule?.assigneeId != null ? String(rule.assigneeId) : "");
  const [active, setActive] = useState(rule ? rule.active !== false : true);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const dirty = isNew
    ? Boolean(name.trim() || country.trim() || size.trim() || source || assigneeId)
    : name !== (rule.name || "") ||
      sortOrder !== String(rule.sortOrder) ||
      country !== (rule.matchCountry || "") ||
      size !== (rule.matchCompanySize || "") ||
      source !== (rule.matchSource || "") ||
      assigneeId !== (rule.assigneeId != null ? String(rule.assigneeId) : "") ||
      active !== (rule.active !== false);

  // The current assignee may no longer be eligible (blocked, role removed): keep showing it, flagged.
  const options = owners.map((o) => ({ value: String(o.id), label: o.name || `User ${o.id}` }));
  if (assigneeId && !options.some((o) => o.value === assigneeId)) {
    options.unshift({
      value: assigneeId,
      label: `${rule?.assigneeName || `User ${assigneeId}`} (not eligible now)`,
    });
  }
  // A source value the screen does not know (the server may add one) stays selectable.
  const sourceOptions = source && !SOURCE_ORDER.includes(source) ? [...SOURCE_ORDER, source] : SOURCE_ORDER;

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const next = {};
    const cleanName = name.trim();
    const cleanCountry = country.trim();
    const cleanSize = size.trim();
    if (!cleanName) next.name = "Enter a name";
    else if (cleanName.length > RULE_LIMITS.name) next.name = `Name is too long (max ${RULE_LIMITS.name} characters)`;
    const sortText = sortOrder.trim();
    const sortNumber = Number(sortText);
    if (!sortText || !/^\d+$/.test(sortText) || sortNumber < RULE_LIMITS.sortMin || sortNumber > RULE_LIMITS.sortMax) {
      next.sortOrder = `Enter a whole number from ${RULE_LIMITS.sortMin} to ${RULE_LIMITS.sortMax.toLocaleString("en-IN")}`;
    }
    if (cleanCountry.length > RULE_LIMITS.country) next.country = `Too long (max ${RULE_LIMITS.country} characters)`;
    if (cleanSize.length > RULE_LIMITS.size) next.size = `Too long (max ${RULE_LIMITS.size} characters)`;
    if (!assigneeId) next.assignee = "Choose who gets the leads";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const body = {
      name: cleanName,
      sortOrder: sortNumber,
      matchCountry: cleanCountry || null,
      matchCompanySize: cleanSize || null,
      matchSource: source || null,
      assigneeId: Number(assigneeId),
      active,
    };
    sendingRef.current = true;
    setSending(true);
    setMessage("");
    try {
      const saved = isNew ? await createRule(body) : await updateRule(rule.id, body);
      if (!mountedRef.current) return;
      onSaved(saved, isNew);
    } catch (err) {
      if (!mountedRef.current) return;
      setMessage(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const noConditions = !country.trim() && !size.trim() && !source;

  return (
    <DialogShell
      title={isNew ? "New assignment rule" : "Edit assignment rule"}
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button type="submit" className={shared.btnPrimary} disabled={sending || ownersState === "loading"}>
            {sending ? "Saving…" : isNew ? "Create rule" : "Save changes"}
          </button>
        </>
      }
    >
      {message ? (
        <div className={styles.dialogErr} role="alert">
          {message}
        </div>
      ) : null}

      <div className={styles.formGrid}>
        <div className={`${styles.field} ${styles.fieldFull}`}>
          <label htmlFor={`${uid}-name`} className={styles.label}>
            Rule name <span className={styles.req}>*</span>
          </label>
          <input
            id={`${uid}-name`}
            className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
            value={name}
            maxLength={RULE_LIMITS.name + 20}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={errors.name ? "true" : undefined}
            placeholder="For example: Enterprise leads from India"
          />
          {errors.name ? <p className={styles.fieldError}>{errors.name}</p> : null}
        </div>

        <div className={`${styles.field} ${styles.fieldFull}`}>
          <label htmlFor={`${uid}-assignee`} className={styles.label}>
            Assign to <span className={styles.req}>*</span>
          </label>
          <select
            id={`${uid}-assignee`}
            className={`${styles.select} ${styles.fieldSelect} ${errors.assignee ? styles.inputError : ""}`}
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value)}
            disabled={ownersState === "loading"}
            aria-invalid={errors.assignee ? "true" : undefined}
          >
            <option value="">{ownersState === "loading" ? "Loading staff…" : "Choose a person"}</option>
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {ownersState === "failed" ? (
            <p className={styles.fieldError}>
              The staff list could not be loaded.{" "}
              <button type="button" className={styles.linkBtn} onClick={onRetryOwners}>
                Retry
              </button>
            </p>
          ) : null}
          {errors.assignee ? <p className={styles.fieldError}>{errors.assignee}</p> : null}
          <p className={styles.hint}>Only active sales executives and sales managers can receive leads.</p>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${uid}-country`} className={styles.label}>
            Country is
          </label>
          <input
            id={`${uid}-country`}
            className={`${styles.input} ${errors.country ? styles.inputError : ""}`}
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="Any country"
          />
          {errors.country ? <p className={styles.fieldError}>{errors.country}</p> : null}
        </div>

        <div className={styles.field}>
          <label htmlFor={`${uid}-size`} className={styles.label}>
            Company size is
          </label>
          <input
            id={`${uid}-size`}
            className={`${styles.input} ${errors.size ? styles.inputError : ""}`}
            value={size}
            onChange={(e) => setSize(e.target.value)}
            placeholder="Any size"
          />
          {errors.size ? <p className={styles.fieldError}>{errors.size}</p> : null}
        </div>

        <div className={styles.field}>
          <label htmlFor={`${uid}-source`} className={styles.label}>
            Lead source is
          </label>
          <select
            id={`${uid}-source`}
            className={`${styles.select} ${styles.fieldSelect}`}
            value={source}
            onChange={(e) => setSource(e.target.value)}
          >
            <option value="">Any source</option>
            {sourceOptions.map((s) => (
              <option key={s} value={s}>
                {sourceLabel(s)}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor={`${uid}-sort`} className={styles.label}>
            Order <span className={styles.req}>*</span>
          </label>
          <input
            id={`${uid}-sort`}
            className={`${styles.input} ${errors.sortOrder ? styles.inputError : ""}`}
            inputMode="numeric"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            aria-invalid={errors.sortOrder ? "true" : undefined}
          />
          {errors.sortOrder ? <p className={styles.fieldError}>{errors.sortOrder}</p> : <p className={styles.hint}>Lower numbers are checked first.</p>}
        </div>

        <div className={`${styles.field} ${styles.fieldFull}`}>
          <label className={styles.checkRow}>
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            <span>Rule is on</span>
          </label>
        </div>

        <div className={`${styles.fieldFull}`}>
          <p className={styles.hint}>
            {noConditions
              ? "With no conditions this rule matches every new lead."
              : "A lead must match every condition you fill in (capital letters and extra spaces are ignored)."}
          </p>
        </div>
      </div>
    </DialogShell>
  );
}
