"use client";

// Super admin CRM settings: GET and PUT /auth/sales/settings. "true"/"false" values show as switches, other values as text.
// Only changed keys are sent. If the server refuses (400), its message is shown as it is and the draft is kept.
import { useCallback, useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { getApiErrorMessage } from "@/services/apiClient";
import { getServerMessage } from "@/staff/leads/leadsApi";
import { getCrmSettings, updateCrmSettings } from "./crmSettingsApi";
import styles from "@/staff/leads/leads.module.css";

const LABELS = {
  routing_by_product_enabled: "Route leads by product",
  default_workload: "Default workload (open leads per executive)",
  staff_lifecycle_enabled: "Staff away, block and remove with work handover",
  working_hours_timers_enabled: "Count working hours only for lead timers",
  auto_reassign_enabled: "Reassign new leads nobody has contacted",
  discount_approval_enabled: "Discounts on quotes need approval",
  call_logging_enabled: "Log calls on leads",
  demo_bookings_enabled: "Book demos for leads",
  onboarding_enabled: "Onboard paid customers",
  hold_login_until_handover: "Hold new customer logins until hand over",
  onboarding_start_after: "Onboard payments made after",
  service_issues_enabled: "Service issues for customers",
  issue_hours_urgent: "Hours to resolve an urgent issue",
  issue_hours_high: "Hours to resolve a high priority issue",
  issue_hours_normal: "Hours to resolve a normal issue",
  existing_customer_routing_enabled: "Send existing customer enquiries to service",
  renewal_reminder_enabled: "Renewal reminders",
  renewal_reminder_days: "Days before the plan ends to remind",
  team_messages_enabled: "Team messages between staff",
  team_templates_enabled: "Email templates for each team and product",
  inbound_email_enabled: "Customer email replies come into the CRM",
  manager_tasks_enabled: "Manager tasks",
};

// One line under the label, shown next to the setting key.
const HINTS = {
  staff_lifecycle_enabled: "Turns on Away, Block, Unblock and Remove on the Staff screen. Open work is moved to other staff.",
  working_hours_timers_enabled: "Manager escalation and the first-contact alert wait in working hours, not clock hours.",
  auto_reassign_enabled: "A new lead with no contact after the set working hours moves to another person.",
  discount_approval_enabled: "Quotes take a list price and discount. Larger discounts wait for a manager.",
  call_logging_enabled: "Adds Log call on a lead. The result updates attempts and follow-ups.",
  demo_bookings_enabled: "Adds demo booking on a lead and the demo screens.",
  onboarding_enabled: "Creates onboardings and opens the onboarding screens.",
  hold_login_until_handover: "Holds new customer logins until hand over. Needs onboarding on.",
  onboarding_start_after: "Set automatically the first time onboarding is switched on.",
  service_issues_enabled: "Opens the issue screens and accepts the public Raise issue form.",
  issue_hours_urgent: "Working hours, 1 to 240. Not more than the high priority hours.",
  issue_hours_high: "Working hours, 1 to 240. Between the urgent and normal hours.",
  issue_hours_normal: "Working hours, 1 to 240. Not less than the high priority hours.",
  existing_customer_routing_enabled: "An organisation admin’s enquiry goes to a service agent.",
  renewal_reminder_enabled: "Emails organisation admins and alerts service staff before a paid plan ends.",
  renewal_reminder_days: "1 to 90.",
  team_messages_enabled: "Opens the Team messages screen for staff who can use messages.",
  team_templates_enabled: "Templates belong to a team and optionally a product. Words like {name} are filled in when sending.",
  inbound_email_enabled: "Needs the AWS inbound setup. With this on, replies go to the CRM, not to the sender’s mailbox.",
  manager_tasks_enabled: "Managers can give tasks to the agents of their team.",
};

// Step 10C list prices. Shown in rupees, saved in paise. Both price and basis are set, or both are empty.
const PLANS = [
  ["starter", "Starter", "price_starter_12m_paise", "price_starter_basis"],
  ["growth", "Growth", "price_growth_12m_paise", "price_growth_basis"],
];
const PRICE_KEYS = PLANS.flatMap((p) => [p[2], p[3]]);
const toRupees = (paise) => (paise === "" || paise == null || Number.isNaN(Number(paise)) ? "" : String(Number(paise) / 100));
const PRICE_MAX_RUPEES = 10000000; // ₹1 crore
const PRICE_INPUT_MAX = 11; // digits, one dot and two decimals
// "x" = not a valid amount, "big" = above the limit. Plain digits only, so no 1e+21 style numbers.
const toPaise = (rupees) => {
  const t = String(rupees).trim();
  if (!t) return "";
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) return "x";
  const n = Number(t);
  if (!(n > 0)) return "x";
  if (n > PRICE_MAX_RUPEES) return "big";
  return String(Math.round(n * 100));
};
const TEXT_MAX = 60;

const isBool = (v) => v === "true" || v === "false";
function labelFor(key) {
  if (LABELS[key]) return LABELS[key];
  const text = key.replace(/_/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function CrmSettingsPage() {
  const [saved, setSaved] = useState(null); // last values from the server
  const [draft, setDraft] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const bannerRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getCrmSettings();
      setSaved(data);
      setDraft(data);
    } catch (err) {
      setLoadError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // After a failed (or successful) save, bring the banner at the top into view.
  useEffect(() => {
    if (!saveError && !notice) return;
    const el = bannerRef.current;
    if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [saveError, notice]);

  const keys = saved ? Object.keys(saved).sort() : [];
  const showPrices = saved ? PRICE_KEYS.some((k) => k in saved) : false;
  const changes = {};
  keys.forEach((k) => {
    if (draft[k] !== undefined && String(draft[k]) !== String(saved[k])) changes[k] = String(draft[k]);
  });
  const changedCount = Object.keys(changes).length;

  const set = (key, value) => {
    setNotice("");
    setDraft((d) => ({ ...d, [key]: value }));
  };

  // Clearing one half of a price clears the other half too (the server wants both empty or both set).
  const setPrice = (plan, kind, value) => {
    const [, , pk, bk] = plan;
    setNotice("");
    setDraft((d) => {
      const next = { ...d, [kind === "price" ? pk : bk]: value };
      if (kind === "price" && value === "") next[bk] = "";
      return next;
    });
  };
  const priceProblem = PLANS.map((plan) => {
    const [, name, pk, bk] = plan;
    const p = draft[pk] ?? "";
    const b = draft[bk] ?? "";
    if (p === "x") return `${name}: enter the price as a number above 0, with up to 2 decimals.`;
    if (p === "big") return `${name}: the price cannot be more than ₹${PRICE_MAX_RUPEES.toLocaleString("en-IN")}.`;
    if ((p === "") !== (b === "")) return `${name}: set both the price and how it is charged, or clear both.`;
    return "";
  }).find(Boolean);

  const save = async (e) => {
    e.preventDefault();
    if (busy.current || changedCount === 0) return;
    if (priceProblem) {
      // The message already shows under the price fields; do not repeat it in the banner.
      const bad = document.querySelector('[data-price-problem]');
      if (bad && typeof bad.scrollIntoView === "function") bad.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    busy.current = true;
    setSaving(true);
    setSaveError("");
    setNotice("");
    try {
      const data = await updateCrmSettings(changes);
      setSaved(data);
      setDraft(data);
      setNotice("Settings saved. Other servers can take up to a minute to pick up the change.");
    } catch (err) {
      // Show the server's own message (for example the names of staff who still need a product).
      setSaveError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>CRM settings</h1>
          <p className={styles.subtitle}>Super admin only. Changes apply to lead routing and assignment.</p>
        </div>
      </div>

      <div ref={bannerRef} />
      {notice ? (
        <div className={styles.notice} role="status">
          <Check size={16} aria-hidden="true" />
          <span className={styles.noticeText}>{notice}</span>
        </div>
      ) : null}

      {saveError ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{saveError}</p>
          <button type="button" className={styles.btnGhost} onClick={() => setSaveError("")}>
            Dismiss
          </button>
        </div>
      ) : null}

      {loadError ? (
        <div className={styles.errorBox} role="alert">
          <p className={styles.errorText}>{loadError}</p>
          <button type="button" className={styles.btnGhost} onClick={load}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className={styles.skelWrap} aria-busy="true" aria-hidden="true">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={styles.skelRow}>
              <div className={styles.skelLine} style={{ width: "50%" }} />
            </div>
          ))}
        </div>
      ) : keys.length === 0 ? (
        <div className={styles.emptyBox}>
          <p className={styles.emptyTitle}>The server returned no settings</p>
        </div>
      ) : (
        <form onSubmit={save} noValidate>
          {showPrices ? (
            <fieldset className={styles.field}>
              <legend className={styles.label}>List prices for 12 months</legend>
              <span className={styles.subtitle}>When a plan has a price, quotes use it and the typed price is ignored. Leave both empty to type the price on each quote.</span>
              {PLANS.map((plan) => {
                const [id, name, pk, bk] = plan;
                const rupees = draft[pk] === "x" || draft[pk] === "big" ? "" : toRupees(draft[pk]);
                return (
                  <div key={id} className={styles.filters}>
                    <label className={styles.label} htmlFor={`crm-${pk}`}>{name} price (₹)</label>
                    <input id={`crm-${pk}`} className={styles.input} inputMode="decimal" maxLength={PRICE_INPUT_MAX} defaultValue={rupees} key={`${pk}-${saved[pk]}`}
                      onChange={(e) => setPrice(plan, "price", toPaise(e.target.value))} disabled={saving} />
                    <label className={styles.label} htmlFor={`crm-${bk}`}>{name} charged</label>
                    <select id={`crm-${bk}`} className={styles.select} value={draft[bk] ?? ""} onChange={(e) => setPrice(plan, "basis", e.target.value)} disabled={saving}>
                      <option value="">Not set</option>
                      <option value="PER_PLAN">Per plan</option>
                      <option value="PER_SEAT">Per seat</option>
                    </select>
                    <span className={styles.subtitle}>Saved as {draft[pk] && draft[pk] !== "x" && draft[pk] !== "big" ? `${draft[pk]} paise` : "empty"}.</span>
                  </div>
                );
              })}
              {priceProblem ? <span className={styles.fieldError} data-price-problem role="alert">{priceProblem}</span> : null}
            </fieldset>
          ) : null}
          {keys.filter((k) => !PRICE_KEYS.includes(k)).map((key) => {
            const value = draft[key] ?? saved[key];
            const id = `crm-${key}`;
            return (
              <div key={key} className={styles.field}>
                {isBool(saved[key]) ? (
                  <label className={styles.toggle} htmlFor={id}>
                    <input
                      id={id}
                      type="checkbox"
                      checked={value === "true"}
                      onChange={(e) => set(key, e.target.checked ? "true" : "false")}
                      disabled={saving}
                    />
                    <span>{labelFor(key)}</span>
                  </label>
                ) : (
                  <>
                    <label className={styles.label} htmlFor={id}>{labelFor(key)}</label>
                    <input
                      id={id}
                      className={styles.input}
                      value={value}
                      maxLength={TEXT_MAX}
                      onChange={(e) => set(key, e.target.value)}
                      disabled={saving}
                    />
                  </>
                )}
                <span className={styles.subtitle}>{HINTS[key] ? `${HINTS[key]} (${key})` : key}</span>
              </div>
            );
          })}
          <div>
            <button type="submit" className={styles.btnPrimary} disabled={saving || changedCount === 0}>
              {saving ? "Saving…" : changedCount > 0 ? `Save ${changedCount} change${changedCount === 1 ? "" : "s"}` : "Save"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
