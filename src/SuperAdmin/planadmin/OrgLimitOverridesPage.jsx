"use client";

// Super admin: limit overrides of one organization (route /superadmin/tenants/[orgId]/limits).
//   GET/PUT/DELETE /auth/admin/organizations/{orgId}/limit-overrides[/{limitKey}]
// An override wins over the plan for this organization only. The key list comes from GET plan-catalog.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, SlidersHorizontal, Infinity as InfinityIcon, CreditCard, ListChecks } from "lucide-react";
import { useNavigate, useParams } from "@/lib/routerCompat";
import { useTheme } from "../context/ThemeContext";
import {
  adminErrorMessage,
  deleteOrgOverride,
  getOrgOverrides,
  getOrganizationRecord,
  getPlanCatalog,
  setOrgOverride,
} from "@/services/entitlements/adminPlanService";
import { samePlanCode } from "@/services/entitlements/entitlementService";
import {
  MAX_REASON,
  WARNING_TEXT,
  formatBytes,
  formatLimitValue,
  isBoolean,
  labelFor,
  orgName,
  seatText,
  unitText,
  validateLimitValue,
  validateReason,
} from "./planAdminLogic";
import SuperAdminGate from "./SuperAdminGate";
import base from "../staffadmin/staffadmin.module.css";
import ex from "./planadmin.module.css";

const ORG_NOT_FOUND = "That organization no longer exists";
const EMPTY_FORM = { key: "", text: "", unlimited: false, on: false, reason: "", error: "", editing: false };
const byKey = (a, b) => String(a.limitKey).localeCompare(String(b.limitKey));

// Plain list of { key, valueType, unit, period, plans: [{ planCode, limit }] } built from the catalog.
function buildDefinitions(plans) {
  const map = new Map();
  (plans || []).forEach((p) => {
    (p.limits || []).forEach((l) => {
      if (!map.has(l.key)) map.set(l.key, { key: l.key, valueType: l.valueType, unit: l.unit, period: l.period, plans: [] });
      map.get(l.key).plans.push({ planCode: p.planCode, limit: l });
    });
  });
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}

// initial* props are only for tests and previews: when initialOverrides is given, nothing is fetched on mount.
export function OrgLimitOverridesEditor({ orgId, initialOverrides = null, initialCatalog = null, initialOrg = null }) {
  const { dark } = useTheme();
  const navigate = useNavigate();
  const [overrides, setOverrides] = useState(initialOverrides);
  const [catalog, setCatalog] = useState(initialCatalog);
  const [org, setOrg] = useState(initialOrg);
  const [loading, setLoading] = useState(!initialOverrides);
  const [loadError, setLoadError] = useState("");
  const [catalogError, setCatalogError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [removeKey, setRemoveKey] = useState(null);
  const [message, setMessage] = useState(null); // { kind: "ok" | "bad", text }

  const loadSeq = useRef(0);
  const formRef = useRef(null);
  // a late answer of an older call (or after leaving the page) must not overwrite newer state
  useEffect(() => () => { loadSeq.current += 1; }, []);

  const load = useCallback(async () => {
    if (!orgId) return;
    const seq = ++loadSeq.current;
    setLoading(true);
    setLoadError("");
    setCatalogError("");
    try {
      const [o, c, r] = await Promise.allSettled([getOrgOverrides(orgId), getPlanCatalog(), getOrganizationRecord(orgId)]);
      if (seq !== loadSeq.current) return;
      if (o.status === "fulfilled") setOverrides(Array.isArray(o.value) ? [...o.value].sort(byKey) : []);
      else {
        setOverrides(null);
        setLoadError(adminErrorMessage(o.reason, { notFoundText: ORG_NOT_FOUND }));
      }
      if (c.status === "fulfilled") setCatalog(Array.isArray(c.value) ? c.value : []);
      else setCatalogError(adminErrorMessage(c.reason));
      if (r.status === "fulfilled") setOrg(r.value); // the name is only a nice-to-have
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    if (!initialOverrides) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  const definitions = useMemo(() => buildDefinitions(catalog), [catalog]);
  const defOf = useCallback((key) => definitions.find((d) => d.key === key) || null, [definitions]);
  const orgPlan = org?.plan || "";

  // Read-only help under a key: the plan default, or the seat number on the organization record.
  const helpFor = (key) => {
    const def = defOf(key);
    const lines = [];
    if (def) {
      const own = def.plans.find((p) => samePlanCode(p.planCode, orgPlan));
      if (own) lines.push(`Plan default (${own.planCode}): ${formatLimitValue(own.limit)}`);
      else lines.push(`Not part of plan ${orgPlan || "—"}; exists on: ${def.plans.map((p) => p.planCode).join(", ")}`);
    }
    const seats = seatText(org, key);
    if (seats) lines.push(`Seats on the organization record: ${seats}`);
    return lines;
  };

  const chosen = defOf(form.key);
  const boolKey = isBoolean(chosen);

  const pickKey = (key) => setForm({ ...EMPTY_FORM, key });

  const startEdit = (row) => {
    setMessage(null);
    const def = defOf(row.limitKey);
    setForm({
      key: row.limitKey,
      text: typeof row.value === "number" && row.value >= 0 ? String(row.value) : "",
      unlimited: row.unlimited === true,
      on: row.value === 1,
      reason: row.reason || "",
      error: "",
      editing: true,
    });
    if (!def) setMessage({ kind: "bad", text: "This key is not in the catalog list, so its type is unknown. Reload the page." });
    formRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };

  // Escape closes the remove dialog
  useEffect(() => {
    if (!removeKey || saving) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setRemoveKey(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [removeKey, saving]);

  const onEnterSave = (e) => {
    if (e.key === "Enter") { e.preventDefault(); save(); }
  };

  const save = async () => {
    if (saving) return;
    if (!form.key || !chosen) {
      setForm({ ...form, error: "Choose a limit key" });
      return;
    }
    const reasonCheck = validateReason(form.reason);
    if (!reasonCheck.ok) {
      setForm({ ...form, error: reasonCheck.message });
      return;
    }
    let args;
    if (boolKey) {
      args = { value: form.on ? 1 : 0, unlimited: false, reason: form.reason };
    } else if (form.unlimited) {
      args = { unlimited: true, reason: form.reason };
    } else {
      const check = validateLimitValue(form.text, "LONG");
      if (!check.ok) {
        setForm({ ...form, error: check.message });
        return;
      }
      args = { value: check.value, unlimited: false, reason: form.reason };
    }
    setSaving(true);
    setMessage(null);
    try {
      const saved = await setOrgOverride(orgId, form.key, args);
      if (saved && saved.limitKey === form.key) {
        setOverrides((cur) => [...(cur || []).filter((r) => r.limitKey !== form.key), saved].sort(byKey));
      } else {
        setOverrides(await getOrgOverrides(orgId)); // answer had another shape: read the list again
      }
      setMessage({ kind: "ok", text: `Saved the override for ${form.key}.` });
      setForm(EMPTY_FORM);
    } catch (err) {
      setMessage({ kind: "bad", text: adminErrorMessage(err, { notFoundText: ORG_NOT_FOUND }) });
    } finally {
      setSaving(false);
    }
  };

  const doRemove = async () => {
    if (!removeKey || saving) return;
    const key = removeKey;
    setSaving(true);
    setMessage(null);
    try {
      await deleteOrgOverride(orgId, key);
      setOverrides((cur) => (cur || []).filter((r) => r.limitKey !== key));
      setMessage({ kind: "ok", text: `Removed the override for ${key}.` });
      if (form.key === key) setForm(EMPTY_FORM);
    } catch (err) {
      setMessage({ kind: "bad", text: adminErrorMessage(err, { notFoundText: ORG_NOT_FOUND }) });
    } finally {
      setRemoveKey(null);
      setSaving(false);
    }
  };

  // a row as formatBytes / formatLimitValue expect it (the override itself has no unit or type)
  const asLimit = (row) => {
    const def = defOf(row.limitKey);
    return { ...row, valueType: def?.valueType, unit: def?.unit };
  };

  const name = orgName(org);
  const formCheck = !boolKey && chosen && !form.unlimited ? validateLimitValue(form.text, "LONG") : null;

  return (
    <div className={`${base.root} ${dark ? base.dark : ""}`}>
      <button type="button" className={`${base.btn} ${base.btnSmall} ${base.back}`} onClick={() => navigate("/superadmin/tenants")}>
        <ArrowLeft size={14} /> Tenants
      </button>

      <div className={base.hero}>
        <div>
          <h1 className={base.title}>Limit overrides</h1>
          <p className={base.subtitle}>{name ? `Organization: ${name}` : `Organization id: ${orgId || "—"}`}</p>
        </div>
      </div>

      <div className={base.stats}>
        {[
          [SlidersHorizontal, "Overrides", overrides ? overrides.length : null, "toneIndigo"],
          [InfinityIcon, "Unlimited overrides", overrides ? overrides.filter((r) => r.unlimited === true).length : null, "toneAmber"],
          [CreditCard, "Plan", orgPlan || null, "toneGreen"],
          [ListChecks, "Limit keys", catalog ? definitions.length : null, "toneRed"],
        ].map(([Icon, label, value, tone]) => (
          <div key={label} className={base.stat}>
            <span className={`${base.statIcon} ${base[tone]}`}><Icon size={18} /></span>
            <div>
              <div className={base.statValue}>{loading || value === null ? "–" : value}</div>
              <div className={base.statLabel}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className={`${base.banner} ${ex.warn}`} role="note">
        <span>{WARNING_TEXT}</span>
      </div>

      {message && (
        <div className={`${base.banner} ${message.kind === "ok" ? base.bannerOk : base.bannerBad}`} role={message.kind === "ok" ? "status" : "alert"}>
          <span>{message.text}</span>
        </div>
      )}

      {loading && <div className={base.loading}>Loading…</div>}

      {!loading && loadError && (
        <div className={`${base.banner} ${base.bannerBad}`} role="alert">
          <span>{loadError}</span>
          <button type="button" className={base.linkBtn} onClick={load}>Retry</button>
        </div>
      )}

      {!loading && catalogError && (
        <div className={`${base.banner} ${base.bannerBad}`} role="alert">
          <span>The list of limit keys could not be loaded: {catalogError}</span>
          <button type="button" className={base.linkBtn} onClick={load}>Retry</button>
        </div>
      )}

      {!loading && overrides && (
        <>
          <div className={`${base.card} ${ex.sectionGap}`}>
            <div className={ex.formCard} ref={formRef}>
              <h2 className={ex.formTitle}>{form.editing ? "Edit override" : "Add override"}</h2>
              <div className={base.field}>
                <label className={base.label} htmlFor="ov-key">Limit key</label>
                <select
                  id="ov-key"
                  className={base.input}
                  value={form.key}
                  disabled={saving || form.editing || definitions.length === 0}
                  onChange={(e) => pickKey(e.target.value)}
                >
                  <option value="">Choose a limit…</option>
                  {definitions.map((d) => (
                    <option key={d.key} value={d.key}>{labelFor(d.key)} ({d.key})</option>
                  ))}
                </select>
                {chosen && helpFor(form.key).map((t) => <span key={t} className={base.hint}>{t}</span>)}
                {chosen && !form.editing && (overrides || []).some((r) => r.limitKey === form.key) && (
                  <span className={base.hint}>An override already exists for this limit. Saving replaces it.</span>
                )}
              </div>

              {chosen && (
                <>
                  {boolKey ? (
                    <div className={base.field}>
                      <span className={base.label}>Value</span>
                      <span className={ex.switchRow}>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={form.on}
                          aria-label="Override on or off"
                          className={`${ex.switch} ${form.on ? ex.switchOn : ""}`}
                          onClick={() => setForm({ ...form, on: !form.on, error: "" })}
                          disabled={saving}
                        />
                        <span>{form.on ? "On" : "Off"}</span>
                      </span>
                    </div>
                  ) : (
                    <div className={base.field}>
                      <label className={base.label} htmlFor="ov-value">Value</label>
                      <input
                        id="ov-value"
                        className={`${base.input} ${ex.numInput} ${form.error ? base.inputBad : ""}`}
                        inputMode="numeric"
                        autoComplete="off"
                        maxLength={16}
                        onKeyDown={onEnterSave}
                        value={form.text}
                        disabled={saving || form.unlimited}
                        onChange={(e) => setForm({ ...form, text: e.target.value, error: "" })}
                      />
                      {chosen.unit === "BYTES" && formCheck?.ok && <span className={ex.raw}>= {formatBytes(formCheck.value)}</span>}
                      <label className={ex.checkRow}>
                        <input type="checkbox" checked={form.unlimited} disabled={saving} onChange={(e) => setForm({ ...form, unlimited: e.target.checked, error: "" })} />
                        Unlimited
                      </label>
                      <span className={base.hint}>Whole number, 0 to 1,000,000,000,000.</span>
                    </div>
                  )}

                  <div className={base.field}>
                    <label className={base.label} htmlFor="ov-reason">Reason (optional)</label>
                    <input
                      id="ov-reason"
                      className={base.input}
                      value={form.reason}
                      maxLength={MAX_REASON}
                      onKeyDown={onEnterSave}
                      disabled={saving}
                      onChange={(e) => setForm({ ...form, reason: e.target.value, error: "" })}
                    />
                    <span className={ex.counter}>{form.reason.length} / {MAX_REASON}</span>
                  </div>
                </>
              )}

              {form.error && <span className={base.fieldError} role="alert">{form.error}</span>}

              <div className={ex.rowActions}>
                <button type="button" className={`${base.btn} ${base.btnGradient}`} onClick={save} disabled={saving || !form.key}>
                  {saving ? "Saving…" : "Save override"}
                </button>
                {(form.key || form.editing) && (
                  <button type="button" className={base.btn} onClick={() => setForm(EMPTY_FORM)} disabled={saving}>Clear</button>
                )}
              </div>
            </div>
          </div>

          <div className={base.card}>
            <div className={base.tableWrap}>
              <table className={base.table}>
                <thead>
                  <tr>
                    <th>Limit</th>
                    <th>Value</th>
                    <th>Unlimited</th>
                    <th>Reason</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {overrides.length === 0 && (
                    <tr><td colSpan={5} className={base.empty}>No overrides. This organization uses its plan values.</td></tr>
                  )}
                  {overrides.map((r) => {
                    const lim = asLimit(r);
                    return (
                      <tr key={r.limitKey}>
                        <td>
                          <div className={base.name}>{labelFor(r.limitKey)}</div>
                          <div className={ex.keyText}>{r.limitKey}</div>
                          {helpFor(r.limitKey).map((t) => <div key={t} className={ex.help}>{t}</div>)}
                        </td>
                        <td>
                          <div>{formatLimitValue(lim)}</div>
                          {lim.unit && !r.unlimited && <div className={ex.raw}>{r.value} {unitText(lim.unit)}</div>}
                        </td>
                        <td>
                          {isBoolean(lim) ? "—" : <span className={`${base.badge} ${r.unlimited ? base.badgeWarn : base.badgeOk}`}>{r.unlimited ? "Yes" : "No"}</span>}
                        </td>
                        <td className={ex.reasonCell}>{r.reason || "—"}</td>
                        <td>
                          <div className={ex.rowActions}>
                            <button type="button" className={`${base.btn} ${base.btnSmall}`} onClick={() => startEdit(r)} disabled={saving}>Edit</button>
                            <button type="button" className={`${base.btn} ${base.btnSmall} ${ex.dangerBtn}`} onClick={() => setRemoveKey(r.limitKey)} disabled={saving}>Remove</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {removeKey && (
        <div className={base.overlay} role="presentation">
          <div className={base.dialog} role="dialog" aria-modal="true" aria-label="Confirm removal">
            <div className={base.dialogHead}>
              <h2 className={base.dialogTitle}>Remove override</h2>
            </div>
            <div className={base.dialogBody}>
              <p style={{ margin: 0 }}>Remove the override for {removeKey}? This organization uses the plan value again.</p>
            </div>
            <div className={base.dialogFoot}>
              <button type="button" className={base.btn} onClick={() => setRemoveKey(null)} disabled={saving}>Cancel</button>
              <button type="button" className={`${base.btn} ${base.btnGradient}`} onClick={doRemove} disabled={saving}>{saving ? "Removing…" : "Remove override"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrgLimitOverridesPage() {
  const params = useParams();
  const orgId = params?.orgId;
  return (
    <SuperAdminGate>
      <OrgLimitOverridesEditor orgId={orgId} />
    </SuperAdminGate>
  );
}