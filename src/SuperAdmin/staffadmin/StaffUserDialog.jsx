"use client";

// Create and edit form for a staff user (opens in the docked panel, not a popup).
// create: name + email + role codes (POST /auth/staff; the backend sends the set-password email)
// edit:   role codes, products and max workload (PUT /auth/staff/{id}/roles); the backend cannot change name or email.
// Products are required for DEMO_PERSON, ONBOARDING_AGENT and SERVICE_AGENT. Max workload is the open-lead limit.
import { useRef, useState, useEffect } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import { createStaff, changeStaffRoles, STAFF_PRODUCTS, PRODUCT_REQUIRED_ROLES, PRODUCT_ROLES } from "./staffAdminApi";
import styles from "./staffadmin.module.css";

const CHANGED_PREFIX = "This record was changed by someone else";

export default function StaffUserDialog({ mode, user, roles, onClose, onSaved, onReload }) {
  const isEdit = mode === "edit";
  const [name, setName] = useState(isEdit ? user?.name || "" : "");
  const [email, setEmail] = useState(isEdit ? user?.email || "" : "");
  const [codes, setCodes] = useState(isEdit ? [...(user?.roleCodes || [])] : []);
  const [products, setProducts] = useState(isEdit ? [...(user?.products || [])] : []);
  const [workload, setWorkload] = useState(isEdit && user?.maxWorkload != null ? String(user.maxWorkload) : "");
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState("");
  const [showReload, setShowReload] = useState(false);
  const busy = useRef(false); // blocks a second submit before state updates
  const errorRef = useRef(null);
  // What the form looked like when it opened (to tell whether anything changed).
  const start = useRef({
    codes: isEdit ? [...(user?.roleCodes || [])].sort().join("|") : "",
    products: isEdit ? [...(user?.products || [])].sort().join("|") : "",
    workload: isEdit && user?.maxWorkload != null ? String(user.maxWorkload) : "",
  });

  // Escape closes the dialog unless a save is running.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !busy.current) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // A failed submit puts the message at the top of the scrolling form: bring it into view.
  useEffect(() => {
    if (!error) return;
    const el = errorRef.current;
    if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [error]);

  const toggle = (code) =>
    setCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));

  const toggleProduct = (code) =>
    setProducts((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));

  // Roles that need a product (server rule). Executives may have none, but get no leads while routing is on.
  const needsProducts = codes.some((c) => PRODUCT_REQUIRED_ROLES.includes(c));
  const isExecutive = codes.includes("SALES_EXECUTIVE");
  // Other roles cannot have products or a workload limit (the server answers 400).
  const takesProducts = codes.some((c) => PRODUCT_ROLES.includes(c));
  const workloadText = workload.trim();
  const workloadNum = !takesProducts || workloadText === "" ? null : Number(workloadText);
  const workloadErr =
    workloadNum !== null && (!Number.isInteger(workloadNum) || workloadNum < 1) ? "Enter a whole number, 1 or more" : "";
  const productsErr = needsProducts && products.length === 0 ? "Choose at least one product for this role" : "";

  const nameErr = !isEdit && !name.trim() ? "Name is required" : "";
  const emailTrim = email.trim();
  const emailErr =
    !isEdit && (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim))
      ? "Enter a valid email address"
      : "";
  const rolesErr = codes.length === 0 ? "Choose at least one role" : "";
  const invalid = Boolean(nameErr || emailErr || rolesErr || workloadErr || productsErr);
  const changed =
    [...codes].sort().join("|") !== start.current.codes ||
    [...products].sort().join("|") !== start.current.products ||
    workload.trim() !== start.current.workload;

  const submit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    setTouched(true);
    setError("");
    setShowReload(false);
    if (invalid) return;
    busy.current = true;
    setSaving(true);
    const sentProducts = takesProducts ? products : [];
    try {
      const saved = isEdit
        ? await changeStaffRoles(user.id, codes, { products: sentProducts, maxWorkload: workloadNum })
        : await createStaff({ name: name.trim(), email: emailTrim, roleCodes: codes, products: sentProducts, maxWorkload: workloadNum });
      busy.current = false;
      setSaving(false);
      onSaved(saved, isEdit ? "edit" : "create");
    } catch (err) {
      busy.current = false;
      setSaving(false);
      let msg = getApiErrorMessage(err);
      // Step 10C: 409 can also mean this change would leave the last manager of a role, or the last cover of a product, without cover.
      if (err?.response?.status === 409 && !msg.startsWith(CHANGED_PREFIX)) {
        const server = err?.response?.data?.message;
        msg = typeof server === "string" && server.trim()
          ? server.trim().slice(0, 600)
          : "This change would leave a role or product with nobody to cover it. Give the role or product to another person first.";
      }
      setError(msg); // 409 and every other status: show the server message inside the dialog
      if (msg.startsWith(CHANGED_PREFIX)) setShowReload(true);
    }
  };

  // Rendered inside the docked panel (title and close button come from the panel).
  return (
    <form className={styles.dockForm} onSubmit={submit} noValidate>
        <div className={styles.dockFormBody}>
          {error && (
            <div ref={errorRef} className={`${styles.banner} ${styles.bannerBad}`} role="alert">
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

          {takesProducts && (<>
          <div className={styles.field}>
            <span className={styles.label}>Products{needsProducts ? " (required for the chosen role)" : ""}</span>
            <div className={styles.roleList}>
              {STAFF_PRODUCTS.map((p) => {
                const on = products.includes(p.code);
                return (
                  <label key={p.code} className={`${styles.roleOption} ${on ? styles.roleOptionOn : ""}`}>
                    <input type="checkbox" checked={on} onChange={() => toggleProduct(p.code)} disabled={saving} />
                    <span className={styles.name}>{p.label}</span>
                  </label>
                );
              })}
            </div>
            {touched && productsErr && <span className={styles.fieldError}>{productsErr}</span>}
            {isExecutive && products.length === 0 && (
              <span className={styles.hint}>
                A sales executive with no product gets no leads while product routing is switched on.
              </span>
            )}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="staff-workload">Max workload (open leads)</label>
            <input
              id="staff-workload"
              type="number"
              min="1"
              step="1"
              className={`${styles.input} ${touched && workloadErr ? styles.inputBad : ""}`}
              value={workload}
              onChange={(e) => setWorkload(e.target.value)}
              disabled={saving}
              placeholder="Leave empty to use the default"
            />
            {touched && workloadErr && <span className={styles.fieldError}>{workloadErr}</span>}
            {isEdit && user?.maxWorkload != null && workloadText === "" && (
              <span className={styles.hint}>An empty field keeps the current limit ({user.maxWorkload}).</span>
            )}
          </div>
          </>)}
        </div>

        <div className={styles.dockFormFoot}>
          <button type="button" className={styles.btn} onClick={onClose} disabled={saving}>Cancel</button>
          <button
            type="submit"
            className={`${styles.btn} ${styles.btnPrimary}`}
            disabled={saving || (isEdit && !changed)}
            title={isEdit && !changed ? "Change something to enable" : undefined}
          >
            {saving ? "Saving…" : isEdit ? "Save changes" : "Create user"}
          </button>
        </div>
    </form>
  );
}
