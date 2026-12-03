"use client";

// Contacts card: list, add, edit, delete (confirm) and "Make primary".
// Contact JSON (read and write) uses exactly: id, fullName, roleTitle, email, phone, isPrimary,
// isDecisionMaker, unsubscribed, createdAt. The first contact of a lead becomes primary on the server.
// The current primary can never be un-set from here (the server refuses it); another contact is made primary
// instead. All actions are hidden when canEdit is false.
import { useEffect, useId, useRef, useState } from "react";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { getApiErrorMessage } from "@/services/apiClient";
import { addContact, updateContact, deleteContact, isStaleConflict, getServerMessage } from "./leadsApi";
import { DialogShell } from "./StageDialog";
import shared from "./leads.module.css";
import styles from "./leadDetail.module.css";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LIMITS = { fullName: 150, roleTitle: 100, email: 255, phone: 40 };

const clean = (v) => (typeof v === "string" ? v : "");

export function normalizeContact(raw) {
  const c = raw && typeof raw === "object" ? raw : {};
  return {
    id: c.id,
    fullName: clean(c.fullName),
    roleTitle: clean(c.roleTitle),
    email: clean(c.email),
    phone: clean(c.phone),
    isPrimary: c.isPrimary === true,
    isDecisionMaker: c.isDecisionMaker === true,
    unsubscribed: c.unsubscribed === true,
  };
}

// hasContacts: the lead already has contacts (only then the add form offers "Make primary").
function ContactDialog({ leadId, contact, hasContacts, onClose, onDone, onReload }) {
  const uid = useId();
  const editing = Boolean(contact);
  const original = useRef({
    fullName: contact ? contact.fullName : "",
    roleTitle: contact ? contact.roleTitle : "",
    email: contact ? contact.email : "",
    phone: contact ? contact.phone : "",
    isPrimary: false,
    isDecisionMaker: contact ? contact.isDecisionMaker : false,
  });
  const [values, setValues] = useState(original.current);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const dirty = Object.keys(original.current).some((k) => values[k] !== original.current[k]);
  const setValue = (key, value) => {
    setValues((c) => ({ ...c, [key]: value }));
    setErrors((c) => ({ ...c, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const found = {};
    const name = values.fullName.trim();
    if (!name) found.fullName = "Name is required";
    ["fullName", "roleTitle", "email", "phone"].forEach((k) => {
      if (values[k].trim().length > LIMITS[k] && !found[k]) {
        found[k] = `Too long (max ${LIMITS[k]} characters)`;
      }
    });
    const email = values.email.trim();
    if (email && !found.email && !EMAIL_RE.test(email)) found.email = "Enter a valid email address";
    setErrors(found);
    setMessage("");
    setConflict(false);
    const firstKey = Object.keys(found).find((k) => found[k]);
    if (firstKey) {
      const el = document.getElementById(`${uid}-${firstKey}`);
      if (el) el.focus();
      return;
    }

    let body;
    if (editing) {
      body = {};
      ["fullName", "roleTitle", "email", "phone"].forEach((k) => {
        const now = values[k].trim();
        if (now !== original.current[k].trim()) body[k] = now === "" ? null : now;
      });
      if (values.isDecisionMaker !== original.current.isDecisionMaker) body.isDecisionMaker = values.isDecisionMaker;
      if (Object.keys(body).length === 0) {
        setMessage("Nothing was changed");
        return;
      }
    } else {
      body = { fullName: name };
      ["roleTitle", "email", "phone"].forEach((k) => {
        const now = values[k].trim();
        if (now) body[k] = now;
      });
      if (values.isDecisionMaker) body.isDecisionMaker = true;
      if (hasContacts && values.isPrimary) body.isPrimary = true;
    }

    sendingRef.current = true;
    setSending(true);
    try {
      if (editing) await updateContact(leadId, contact.id, body);
      else await addContact(leadId, body);
      if (!mountedRef.current) return;
      onDone();
    } catch (err) {
      if (!mountedRef.current) return;
      setConflict(isStaleConflict(err));
      setMessage(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const textField = (key, label, extra = {}) => (
    <div className={shared.field}>
      <label htmlFor={`${uid}-${key}`} className={shared.label}>
        {label}
        {key === "fullName" ? <span className={shared.req}> *</span> : null}
      </label>
      <input
        id={`${uid}-${key}`}
        type={extra.type || "text"}
        className={`${shared.input} ${errors[key] ? shared.inputError : ""}`}
        value={values[key]}
        onChange={(e) => setValue(key, e.target.value)}
        maxLength={LIMITS[key]}
        autoComplete="off"
        aria-invalid={errors[key] ? "true" : undefined}
      />
      {errors[key] ? (
        <p className={shared.fieldError} role="alert">
          {errors[key]}
        </p>
      ) : null}
    </div>
  );

  return (
    <DialogShell
      title={editing ? "Edit contact" : "Add contact"}
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button type="submit" className={shared.btnPrimary} disabled={sending}>
            {sending ? "Saving…" : editing ? "Save contact" : "Add contact"}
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

      <div className={styles.formStack}>
        {textField("fullName", "Full name")}
        {textField("roleTitle", "Role")}
        {textField("email", "Email", { type: "email" })}
        {textField("phone", "Phone", { type: "tel" })}
        <label className={styles.checkRow}>
          <input
            type="checkbox"
            checked={values.isDecisionMaker}
            onChange={(e) => setValue("isDecisionMaker", e.target.checked)}
          />
          <span>Decision maker</span>
        </label>
        {!editing && hasContacts ? (
          <label className={styles.checkRow}>
            <input
              type="checkbox"
              checked={values.isPrimary}
              onChange={(e) => setValue("isPrimary", e.target.checked)}
            />
            <span>Make primary</span>
          </label>
        ) : null}
      </div>
    </DialogShell>
  );
}

// leadId: the lead. contacts: array from the detail answer. canEdit: may add / change / delete.
// onChanged(): the screen reloads the lead. onReload(): the 409 "Reload" button.
export default function ContactsPanel({ leadId, contacts, canEdit, onChanged, onReload }) {
  const [dialog, setDialog] = useState(null); // null | { contact: null | contact }
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const mountedRef = useRef(true);
  const busyRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const list = (Array.isArray(contacts) ? contacts : [])
    .map(normalizeContact)
    .filter((c) => c.id !== undefined && c.id !== null)
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));

  const run = async (contactId, action) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(String(contactId));
    setError("");
    setConflict(false);
    try {
      await action();
      if (!mountedRef.current) return;
      onChanged();
    } catch (err) {
      if (!mountedRef.current) return;
      setConflict(isStaleConflict(err));
      setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusyId("");
    }
  };

  const makePrimary = (c) => run(c.id, () => updateContact(leadId, c.id, { isPrimary: true }));

  const remove = (c) => {
    const who = c.fullName || "this contact";
    const extra = c.isPrimary && list.length > 1 ? "\n\nThe oldest remaining contact will become the primary contact." : "";
    if (!window.confirm(`Delete ${who}?${extra}`)) return;
    run(c.id, () => deleteContact(leadId, c.id));
  };

  return (
    <section className={styles.card} aria-labelledby="lead-contacts-title">
      <div className={styles.cardHead}>
        <h2 id="lead-contacts-title" className={styles.cardTitle}>
          Contacts
        </h2>
        {canEdit ? (
          <button type="button" className={shared.btnGhost} onClick={() => setDialog({ contact: null })}>
            <Plus size={16} aria-hidden="true" />
            Add contact
          </button>
        ) : null}
      </div>

      {error ? (
        <div className={styles.inlineError} role="alert">
          <span>{error}</span>
          {conflict ? (
            <button type="button" className={shared.btnGhost} onClick={onReload}>
              Reload
            </button>
          ) : null}
        </div>
      ) : null}

      {list.length === 0 ? (
        <p className={styles.emptyText}>No contacts yet</p>
      ) : (
        <ul className={styles.contactList}>
          {list.map((c) => (
            <li key={String(c.id)} className={styles.contactItem}>
              <div className={styles.contactTop}>
                <span className={styles.contactName}>{c.fullName || "-"}</span>
                {c.isPrimary ? <span className={`${shared.badge} ${shared.tone_blue}`}>Primary</span> : null}
                {c.isDecisionMaker ? <span className={`${shared.badge} ${shared.tone_violet}`}>Decision maker</span> : null}
                {c.unsubscribed ? <span className={`${shared.badge} ${shared.tone_gray}`}>Unsubscribed</span> : null}
              </div>
              <dl className={styles.contactMeta}>
                <div>
                  <dt>Role</dt>
                  <dd>{c.roleTitle || "-"}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : "-"}</dd>
                </div>
                <div>
                  <dt>Phone</dt>
                  <dd>{c.phone || "-"}</dd>
                </div>
              </dl>
              {canEdit ? (
                <div className={styles.contactActions}>
                  {!c.isPrimary ? (
                    <button
                      type="button"
                      className={styles.linkBtn}
                      onClick={() => makePrimary(c)}
                      disabled={busyId !== ""}
                    >
                      <Star size={14} aria-hidden="true" />
                      Make primary
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={styles.linkBtn}
                    onClick={() => setDialog({ contact: c })}
                    disabled={busyId !== ""}
                  >
                    <Pencil size={14} aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    className={`${styles.linkBtn} ${styles.linkBtnDanger}`}
                    onClick={() => remove(c)}
                    disabled={busyId !== ""}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    {busyId === String(c.id) ? "Working…" : "Delete"}
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {dialog ? (
        <ContactDialog
          leadId={leadId}
          contact={dialog.contact}
          hasContacts={list.length > 0}
          onClose={() => setDialog(null)}
          onDone={() => {
            setDialog(null);
            onChanged();
          }}
          onReload={() => {
            setDialog(null);
            onReload();
          }}
        />
      ) : null}
    </section>
  );
}
