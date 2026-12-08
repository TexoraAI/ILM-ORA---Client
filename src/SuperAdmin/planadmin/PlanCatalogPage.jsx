"use client";

// Super admin: plan catalog editor.
//   GET /auth/admin/plan-catalog, PUT /auth/admin/plan-catalog/{planCode}/limits/{limitKey}
// One tab per plan. Edit one limit at a time: number + "Unlimited" (LONG) or an On/Off switch (BOOLEAN).
// The value is checked here first (the server still decides), then a confirm step, then the save.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Layers, ListChecks, Infinity as InfinityIcon, ToggleRight } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import {
  adminErrorMessage,
  getPlanCatalog,
  updatePlanLimit,
} from "@/services/entitlements/adminPlanService";
import {
  WARNING_TEXT,
  describeChange,
  formatBytes,
  formatLimitValue,
  isBoolean,
  labelFor,
  periodText,
  unitText,
  validateLimitValue,
} from "./planAdminLogic";
import SuperAdminGate from "./SuperAdminGate";
import base from "../staffadmin/staffadmin.module.css";
import ex from "./planadmin.module.css";

// initialPlans is only for tests and previews: when given, nothing is fetched on mount.
export function PlanCatalogEditor({ initialPlans = null }) {
  const { dark } = useTheme();
  const [plans, setPlans] = useState(initialPlans);
  const [loading, setLoading] = useState(!initialPlans);
  const [loadError, setLoadError] = useState("");
  const [activeCode, setActiveCode] = useState(initialPlans?.[0]?.planCode || "");
  const [draft, setDraft] = useState(null); // { key, text, unlimited, on, error }
  const [confirm, setConfirm] = useState(null); // { planCode, key, from, to, body }
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { kind: "ok" | "bad", text }

  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    setDraft(null); // a reload drops any half-typed edit: it may no longer match the catalog
    try {
      const raw = await getPlanCatalog();
      if (!alive.current) return;
      // tolerate an odd answer: no crash when the list or a plan's limits are missing
      const list = Array.isArray(raw)
        ? raw.filter(Boolean).map((p) => ({ ...p, limits: Array.isArray(p.limits) ? p.limits : [] }))
        : [];
      setPlans(list);
      setActiveCode((cur) => (list.some((p) => p.planCode === cur) ? cur : list[0]?.planCode || ""));
    } catch (err) {
      if (alive.current) setLoadError(adminErrorMessage(err));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialPlans) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const plan = useMemo(() => (plans || []).find((p) => p.planCode === activeCode) || null, [plans, activeCode]);

  // true when the open editor row holds something different from the stored limit
  const draftDirty = () => {
    if (!draft || !plan) return false;
    const l = (plan.limits || []).find((x) => x.key === draft.key);
    if (!l) return false;
    if (isBoolean(l)) return draft.on !== (l.value === 1);
    const stored = l.value === null || l.value === undefined || l.value < 0 ? "" : String(l.value);
    return draft.unlimited !== (l.unlimited === true) || (!draft.unlimited && draft.text !== stored);
  };

  // Escape closes the confirm step
  useEffect(() => {
    if (!confirm || saving) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setConfirm(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirm, saving]);

  const selectPlan = (code) => {
    if (code === activeCode) return;
    if (draftDirty() && !window.confirm("You have an unsaved change. Discard it?")) return;
    setActiveCode(code);
    setDraft(null);
    setMessage(null);
  };

  const startEdit = (limit) => {
    setMessage(null);
    setDraft({
      key: limit.key,
      // a stored -1 on an unlimited row is not a valid number: start empty so the person types one
      text: limit.value === null || limit.value === undefined || limit.value < 0 ? "" : String(limit.value),
      unlimited: limit.unlimited === true,
      on: limit.value === 1,
      error: "",
    });
  };

  const askConfirm = (limit) => {
    if (!draft || !plan) return;
    let body;
    let to;
    if (isBoolean(limit)) {
      const value = draft.on ? 1 : 0;
      if (value === limit.value && limit.unlimited !== true) {
        setDraft({ ...draft, error: "Nothing to change" });
        return;
      }
      body = { value, unlimited: false };
      to = { ...limit, value, unlimited: false };
    } else if (draft.unlimited) {
      if (limit.unlimited === true) {
        setDraft({ ...draft, error: "Nothing to change" });
        return;
      }
      body = { unlimited: true }; // the stored number stays as it is
      to = { ...limit, unlimited: true };
    } else {
      const check = validateLimitValue(draft.text, "LONG");
      if (!check.ok) {
        setDraft({ ...draft, error: check.message });
        return;
      }
      if (check.value === limit.value && limit.unlimited !== true) {
        setDraft({ ...draft, error: "Nothing to change" });
        return;
      }
      body = { value: check.value, unlimited: false };
      to = { ...limit, value: check.value, unlimited: false };
    }
    setConfirm({ planCode: plan.planCode, key: limit.key, from: limit, to, body });
  };

  const doSave = async () => {
    if (!confirm || saving) return;
    const { planCode, key, body } = confirm;
    setSaving(true);
    setMessage(null);
    try {
      const updated = await updatePlanLimit(planCode, key, body);
      if (updated && updated.key === key) {
        setPlans((cur) =>
          cur.map((p) =>
            p.planCode === planCode ? { ...p, limits: (p.limits || []).map((l) => (l.key === key ? { ...l, ...updated } : l)) } : p,
          ),
        );
      } else {
        await load(); // answer had another shape: read the catalog again
      }
      setMessage({ kind: "ok", text: `Saved ${key} on ${planCode}.` });
      setDraft(null);
    } catch (err) {
      setMessage({ kind: "bad", text: adminErrorMessage(err) });
    } finally {
      setConfirm(null);
      setSaving(false);
    }
  };

  const renderEditor = (limit) => {
    if (isBoolean(limit)) {
      return (
        <div className={ex.valueBox}>
          <span className={ex.switchRow}>
            <button
              type="button"
              role="switch"
              aria-checked={draft.on}
              aria-label={`${labelFor(limit.key)} on or off`}
              className={`${ex.switch} ${draft.on ? ex.switchOn : ""}`}
              onClick={() => setDraft({ ...draft, on: !draft.on, error: "" })}
              disabled={saving}
            />
            <span>{draft.on ? "On" : "Off"}</span>
          </span>
          {draft.error && <span className={base.fieldError}>{draft.error}</span>}
        </div>
      );
    }
    const check = validateLimitValue(draft.text, "LONG");
    return (
      <div className={ex.valueBox}>
        <input
          className={`${base.input} ${ex.numInput} ${draft.error ? base.inputBad : ""}`}
          inputMode="numeric"
          autoComplete="off"
          maxLength={16}
          aria-label={`${labelFor(limit.key)} value`}
          value={draft.text}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); if (!saving) askConfirm(limit); }
            if (e.key === "Escape") setDraft(null);
          }}
          disabled={saving || draft.unlimited}
          onChange={(e) => setDraft({ ...draft, text: e.target.value, error: "" })}
        />
        {limit.unit === "BYTES" && check.ok && <span className={ex.raw}>= {formatBytes(check.value)}</span>}
        <label className={ex.checkRow}>
          <input
            type="checkbox"
            checked={draft.unlimited}
            disabled={saving}
            onChange={(e) => setDraft({ ...draft, unlimited: e.target.checked, error: "" })}
          />
          Unlimited
        </label>
        {draft.error && <span className={base.fieldError}>{draft.error}</span>}
        <span className={base.hint}>Whole number, 0 to 1,000,000,000,000.</span>
      </div>
    );
  };

  return (
    <div className={`${base.root} ${dark ? base.dark : ""}`}>
      <div className={base.hero}>
        <div>
          <h1 className={base.title}>Plan catalog</h1>
          <p className={base.subtitle}>
            {plans ? `${plans.length} plan${plans.length === 1 ? "" : "s"} · ` : ""}Limits of every plan, one tab per plan.
          </p>
        </div>
      </div>

      <div className={base.stats}>
        {[
          [Layers, "Plans", plans ? plans.length : null, "toneIndigo"],
          [ListChecks, "Limits in this plan", plan ? (plan.limits || []).length : null, "toneGreen"],
          [InfinityIcon, "Unlimited", plan ? (plan.limits || []).filter((l) => l.unlimited === true).length : null, "toneAmber"],
          [ToggleRight, "On / Off features", plan ? (plan.limits || []).filter(isBoolean).length : null, "toneRed"],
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
          {message.kind === "bad" && <button type="button" className={base.linkBtn} onClick={load}>Reload catalog</button>}
        </div>
      )}

      {loading && <div className={base.loading}>Loading…</div>}

      {!loading && loadError && (
        <div className={`${base.banner} ${base.bannerBad}`} role="alert">
          <span>{loadError}</span>
          <button type="button" className={base.linkBtn} onClick={load}>Retry</button>
        </div>
      )}

      {!loading && plans && plans.length === 0 && <div className={base.empty}>The catalog has no plans.</div>}

      {!loading && plans && plans.length > 0 && (
        <>
          <div className={ex.tabs} role="tablist" aria-label="Plans">
            {plans.map((p) => (
              <button
                key={p.planCode}
                type="button"
                role="tab"
                aria-selected={p.planCode === activeCode}
                className={`${ex.tab} ${p.planCode === activeCode ? ex.tabOn : ""}`}
                onClick={() => selectPlan(p.planCode)}
              >
                {p.name || p.planCode}
              </button>
            ))}
          </div>

          {plan && (
            <div className={base.card}>
              <div className={ex.planMeta}>
                <strong>{plan.name || plan.planCode}</strong>
                <span className={`${base.chip} ${base.chipMuted}`}>code: {plan.planCode}</span>
                <span className={`${base.chip} ${base.chipMuted}`}>{plan.audience}</span>
                {plan.memberTier && <span className={`${base.chip} ${base.chipMuted}`}>member tier: {plan.memberTier}</span>}
                <span className={`${base.chip} ${base.chipMuted}`}>
                  {typeof plan.active === "boolean" ? (plan.active ? "active" : "not active") : "active status: not sent by the API"}
                </span>
                <span>{(plan.limits || []).length} limits</span>
              </div>
              <div className={base.tableWrap}>
                <table className={base.table}>
                  <thead>
                    <tr>
                      <th>Limit</th>
                      <th>Unit</th>
                      <th>Period</th>
                      <th>Value</th>
                      <th>Unlimited</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(plan.limits || []).map((l) => {
                      const editing = draft && draft.key === l.key;
                      return (
                        <tr key={l.key}>
                          <td>
                            <div className={base.name}>{labelFor(l.key)}</div>
                            <div className={ex.keyText}>{l.key}</div>
                            {l.sourceRef && <div className={ex.help}>{l.sourceRef}</div>}
                          </td>
                          <td>{unitText(l.unit) || "—"}</td>
                          <td>{periodText(l.period) || "—"}</td>
                          <td>
                            {editing ? (
                              renderEditor(l)
                            ) : (
                              <>
                                <div>{formatLimitValue(l)}</div>
                                {l.unit === "BYTES" && l.unlimited !== true && <div className={ex.raw}>{l.value} bytes</div>}
                                {l.unlimited === true && typeof l.value === "number" && l.value >= 0 && <div className={ex.raw}>stored number: {l.value}</div>}
                              </>
                            )}
                          </td>
                          <td>
                            {isBoolean(l) ? (
                              "—"
                            ) : (
                              <span className={`${base.badge} ${l.unlimited ? base.badgeWarn : base.badgeOk}`}>{l.unlimited ? "Yes" : "No"}</span>
                            )}
                          </td>
                          <td>
                            {editing ? (
                              <div className={ex.rowActions}>
                                <button type="button" className={`${base.btn} ${base.btnSmall} ${base.btnGradient}`} onClick={() => askConfirm(l)} disabled={saving}>Save</button>
                                <button type="button" className={`${base.btn} ${base.btnSmall}`} onClick={() => setDraft(null)} disabled={saving}>Cancel</button>
                              </div>
                            ) : (
                              <button type="button" className={`${base.btn} ${base.btnSmall}`} onClick={() => startEdit(l)} disabled={saving || Boolean(draft)}>Edit</button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {confirm && (
        <div className={base.overlay} role="presentation">
          <div className={base.dialog} role="dialog" aria-modal="true" aria-label="Confirm change">
            <div className={base.dialogHead}>
              <h2 className={base.dialogTitle}>Confirm change</h2>
            </div>
            <div className={base.dialogBody}>
              <p style={{ margin: 0 }}>{describeChange(confirm.key, confirm.planCode, confirm.from, confirm.to)}</p>
              <p className={base.hint} style={{ margin: 0 }}>{WARNING_TEXT}</p>
            </div>
            <div className={base.dialogFoot}>
              <button type="button" className={base.btn} onClick={() => setConfirm(null)} disabled={saving}>Cancel</button>
              <button type="button" className={`${base.btn} ${base.btnGradient}`} onClick={doSave} disabled={saving}>{saving ? "Saving…" : "Save change"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PlanCatalogPage() {
  return (
    <SuperAdminGate>
      <PlanCatalogEditor />
    </SuperAdminGate>
  );
}