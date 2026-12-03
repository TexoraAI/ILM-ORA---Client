"use client";

// Create and edit dialog for a staff user.
// create: name + email + role codes (POST /auth/staff; the backend sends the set-password email)
// edit:   role codes only (PUT /auth/staff/{id}/roles); the backend cannot change name or email.
import { useRef, useState, useEffect } from "react";
import { X } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { createStaff, changeStaffRoles } from "./staffAdminApi";
import styles from "./staffadmin.module.css";

const CHANGED_PREFIX = "This record was changed by someone else";

export default function StaffUserDialog({ mode, user, roles, onClose, onSaved, onReload }) {
  const { dark } = useTheme();
  const isEdit = mode === "edit";
  const [name, setName] = useState(isEdit ? user?.name || "" : "");
  const [email, setEmail] = useState(isEdit ? user?.email || "" : "");
  const [codes, setCodes] = useState(isEdit ? [...(user?.roleCodes || [])] : []);
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState("");
  const [showReload, setShowReload] = useState(false);
  const busy = useRef(false); // blocks a second submit before state updates

  // Escape closes the dialog unless a save is running.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !busy.current) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggle = (code) =>
    setCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));

  const nameErr = !isEdit && !name.trim() ? "Name is required" : "";
  const emailTrim = email.trim();
  const emailErr =
    !isEdit && (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim))
      ? "Enter a valid email address"
      : "";
  const rolesErr = codes.length === 0 ? "Choose at least one role" : "";
  const invalid = Boolean(nameErr || emailErr || rolesErr);

  const submit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    setTouched(true);
    setError("");
    setShowReload(false);
    if (invalid) return;
    busy.current = true;
    setSaving(true);
    try {
      const saved = isEdit
        ? await changeStaffRoles(user.id, codes)
        : await createStaff({ name: name.trim(), email: emailTrim, roleCodes: codes });
      busy.current = false;
      setSaving(false);
      onSaved(saved, isEdit ? "edit" : "create");
    } catch (err) {
      busy.current = false;
      setSaving(false);
      const msg = getApiErrorMessage(err);
      setError(msg); // 409 and every other status: show the server message inside the dialog
      if (msg.startsWith(CHANGED_PREFIX)) setShowReload(true);
    }
  };

  return (
    <div className={`${styles.root} ${dark ? styles.dark : ""} ${styles.overlay}`} style={{ padding: 16 }}>
      <form className={styles.dialog} onSubmit={submit} noValidate role="dialog" aria-modal="true">
        <div className={styles.dialogHead}>
          <h2 className={styles.dialogTitle}>{isEdit ? "Change roles" : "New staff user"}</h2>
          <button type="button" className={styles.iconBtn} onClick={onClose} disabled={saving} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className={styles.dialogBody}>
          {error && (
            <div className={`${styles.banner} ${styles.bannerBad}`} role="alert">
              <span>{error}</span>
              {showReload && (
                <button type="button" className={styles.linkBtn} onClick={onReload}>
                  Reload
                </button>
              )}
            </div>
          )}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="staff-name">Name</label>
            <input
              id="staff-name"
              className={`${styles.input} ${touched && nameErr ? styles.inputBad : ""}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isEdit || saving}
              autoComplete="off"
            />
            {touched && nameErr && <span className={styles.fieldError}>{nameErr}</span>}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="staff-email">Email</label>
            <input
              id="staff-email"
              type="email"
              className={`${styles.input} ${touched && emailErr ? styles.inputBad : ""}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isEdit || saving}
              autoComplete="off"
            />
            {touched && emailErr && <span className={styles.fieldError}>{emailErr}</span>}
            {!isEdit && (
              <span className={styles.hint}>
                A link to set a password is emailed to this address (valid 72 hours).
              </span>
            )}
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Roles</span>
            <div className={styles.roleList}>
              {roles.length === 0 && <span className={styles.hint}>No roles were returned by the server.</span>}
              {roles.map((r) => {
                const on = codes.includes(r.code);
                return (
                  <label key={r.code} className={`${styles.roleOption} ${on ? styles.roleOptionOn : ""}`}>
                    <input type="checkbox" checked={on} onChange={() => toggle(r.code)} disabled={saving} />
                    <span>
                      <span className={styles.name}>{r.name || r.code}</span>{" "}
                      <span className={styles.sub}>({r.code})</span>
                      {r.description && <div className={styles.sub}>{r.description}</div>}
                      {Array.isArray(r.permissions) && r.permissions.length > 0 && (
                        <div className={styles.perms}>
                          {r.permissions.map((p) => (
                            <span key={p} className={styles.perm}>{p}</span>
                          ))}
                        </div>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
            {touched && rolesErr && <span className={styles.fieldError}>{rolesErr}</span>}
            {isEdit && <span className={styles.hint}>Saving replaces all of this user's roles with the ones ticked.</span>}
          </div>
        </div>

        <div className={styles.dialogFoot}>
          <button type="button" className={styles.btn} onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`} disabled={saving}>
            {saving ? "Saving…" : isEdit ? "Save roles" : "Create user"}
          </button>
        </div>
      </form>
    </div>
  );
}
