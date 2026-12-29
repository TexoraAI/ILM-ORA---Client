"use client";

// BillingPanel.jsx  (Phase 8, UI-8D)
//
// ONE billing view for both profile pages:
//   - src/legacy-pages/IlmDemoProfilePage.jsx  (live: /onboarding?view=profile&tab=billing)
//   - src/legacy-pages/ProfilePage.jsx         (static: /trainer|/admin|/student/profile)
//
// Props
//   roleKey      "student" | "trainer" | "admin" | "business"
//   role         (optional) backend role text, e.g. "TENANT_ADMIN"
//   user         the page's user object (not needed for display any more)
//   accent       "violet" | "emerald" | "rose" | "amber"
//   planContext  (optional) { userId, organizationId, individualPlan } from the live page
//   planLabel    (optional) heading of the plan card. Default "My Plan".
//
// RULES
//   - Plan name, source and expiry come from GET /api/auth/entitlements/me (planName).
//   - Seats and structure limits come from the organization record (org admin only),
//     never from the plan table.
//   - If entitlements are not usable (failed, applies=false, reason set, loading) the
//     card shows the old values (planContext.individualPlan, or "Free") and NO error.
//   - If the organization call fails, only that block is hidden (no error text).
//   - Payment Method and Payment History are "Coming soon" (Phase 10). No fake data.
//   - Upgrade and payment code is not touched: UpgradeModal gets the same props as before.

import React, { useEffect, useState } from "react";
import {
  Zap,
  CreditCard,
  FileText,
  Building2,
  AlertTriangle,
  Calendar,
} from "lucide-react";
import UpgradeModal from "@/components/plan/UpgradeModal";
import authService from "@/services/authService";
import useEntitlements from "@/services/entitlements/useEntitlements";
import { invalidateEntitlements } from "@/services/entitlements/entitlementService";

/* Same values as the ACCENT map in both profile pages (only the keys used here). */
const ACCENT = {
  violet: {
    btn: "bg-violet-600 hover:bg-violet-700",
    text: "text-violet-600 dark:text-violet-400",
    badge:
      "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-500/20 dark:text-violet-300 dark:border-violet-500/30",
    bar: "bg-violet-500",
    iconBg: "bg-violet-100 dark:bg-violet-500/20",
  },
  emerald: {
    btn: "bg-emerald-600 hover:bg-emerald-700",
    text: "text-emerald-600 dark:text-emerald-400",
    badge:
      "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30",
    bar: "bg-emerald-500",
    iconBg: "bg-emerald-100 dark:bg-emerald-500/20",
  },
  rose: {
    btn: "bg-rose-600 hover:bg-rose-700",
    text: "text-rose-600 dark:text-rose-400",
    badge:
      "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30",
    bar: "bg-rose-500",
    iconBg: "bg-rose-100 dark:bg-rose-500/20",
  },
  amber: {
    btn: "bg-amber-500 hover:bg-amber-600",
    text: "text-amber-600 dark:text-amber-400",
    badge:
      "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30",
    bar: "bg-amber-500",
    iconBg: "bg-amber-100 dark:bg-amber-500/20",
  },
};

/* roleKey -> the UPPER_SNAKE role UpgradeModal expects (same map as the live page had). */
const ROLE_KEY_TO_UPGRADE_ROLE = {
  student: "STUDENT",
  trainer: "TRAINER",
  admin: "ORG_ADMIN",
  business: "ORG_ADMIN",
};

const COMING_SOON_LINE =
  "Payment methods and invoices will be available in a later update.";

/* ---------- small helpers (no network, never throw) ---------- */

function capitalise(code) {
  const s = String(code ?? "").trim();
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

/** "2027-11-20" or an ISO date-time -> "20 Nov 2027". Returns "" if it is not a date. */
function formatDate(value) {
  if (!value) return "";
  try {
    const s = String(value);
    const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00`) : new Date(s);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

/* Same idea as getAuthTokenUserId() in IlmDemoProfilePage.jsx: the JWT userId claim
   (the id the payment/upgrade calls check). The static page has no such helper. */
function getTokenUserId() {
  try {
    if (typeof window === "undefined") return null;
    const token = localStorage.getItem("lms_token");
    if (!token) return null;
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    return payload?.userId ?? null;
  } catch {
    return null;
  }
}

function getStoredOrganizationId() {
  try {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("organizationId") || null;
  } catch {
    return null;
  }
}

function isNumber(n) {
  return typeof n === "number" && Number.isFinite(n);
}

/* ---------- small pieces ---------- */

const cardClass =
  "rounded-2xl p-4 sm:p-6 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 shadow-sm";

function ComingSoonCard({ title, icon: Icon, ac }) {
  return (
    <div className={cardClass}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <h3 className="font-semibold text-gray-900 dark:text-white">{title}</h3>
        <span className={`text-xs px-2 py-1 rounded-full border ${ac.badge}`}>
          Coming soon
        </span>
      </div>
      <div className="flex items-center gap-3 p-3 sm:p-4 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10">
        <div className={`p-2.5 rounded-xl shrink-0 ${ac.iconBg}`}>
          <Icon className={`w-5 h-5 ${ac.text}`} />
        </div>
        <p className="text-sm text-gray-500 dark:text-slate-400">
          {COMING_SOON_LINE}
        </p>
      </div>
    </div>
  );
}

function SeatLine({ label, used, max, ac }) {
  if (!isNumber(max)) return null;
  const hasUsed = isNumber(used);
  const pct = hasUsed && max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  return (
    <div>
      <p className="text-sm text-gray-800 dark:text-white/90">
        {hasUsed ? `${label} ${used} of ${max}` : `${label}: up to ${max}`}
      </p>
      {hasUsed && (
        <div className="mt-1.5 h-1.5 rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden">
          <div className={`h-full rounded-full ${ac.bar}`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

function LimitLine({ label, value }) {
  if (!isNumber(value)) return null;
  return (
    <p className="text-sm text-gray-600 dark:text-slate-300">{`${label} limit: ${value}`}</p>
  );
}

/* ---------- main ---------- */

export default function BillingPanel({
  roleKey,
  role,
  user, // eslint-disable-line no-unused-vars
  accent,
  planContext,
  planLabel,
}) {
  const ac = ACCENT[accent] || ACCENT.violet;
  const { usable, ent } = useEntitlements();

  const roleText = String(role || "").toUpperCase();
  const isOrgAdmin =
    roleKey === "admin" ||
    roleKey === "business" ||
    roleText.includes("TENANT_ADMIN") ||
    roleText.includes("ORG_ADMIN");
  const isIndividualRole = !isOrgAdmin;
  const upgradeRole = ROLE_KEY_TO_UPGRADE_ROLE[roleKey] || (isOrgAdmin ? "ORG_ADMIN" : "STUDENT");

  const userId = planContext?.userId ?? getTokenUserId();
  const organizationId =
    (usable && ent?.organizationId) ||
    planContext?.organizationId ||
    getStoredOrganizationId() ||
    null;

  const [upgradeConfig, setUpgradeConfig] = useState(null);
  const [orgRecord, setOrgRecord] = useState(null);

  // Organization record: org admin only. If it fails, hide only that block.
  useEffect(() => {
    let cancelled = false;
    setOrgRecord(null);
    if (!isOrgAdmin || !organizationId) return undefined;
    Promise.resolve()
      .then(() => authService.getOrganizationById(organizationId))
      .then((data) => {
        if (!cancelled && data && typeof data === "object") setOrgRecord(data);
      })
      .catch(() => {
        if (!cancelled) setOrgRecord(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isOrgAdmin, organizationId]);

  /* ----- plan card values ----- */
  const orgBoundByCatalog = usable && ent?.source === "ORG_MEMBER_TIER";
  const isOrgBound = usable ? orgBoundByCatalog : !!planContext?.organizationId;

  let planName;
  let sourceLine;
  let expiryText = "";
  let expired = false;

  if (usable && ent) {
    planName = ent.planName || capitalise(ent.planCode) || "Free";
    if (ent.source === "ORG_MEMBER_TIER") {
      const orgName = capitalise(ent.orgPlanCode);
      sourceLine = orgName
        ? `Included with your organization (${orgName})`
        : "Included with your organization";
    } else {
      sourceLine = "Standalone plan";
    }
    const d = formatDate(ent.planExpiresAt);
    expiryText = d ? `Valid until ${d}` : "";
    expired = ent.planExpired === true;
  } else if (isOrgAdmin) {
    // old "Trial" is gone: no plan name is known here
    planName = "Organization plan";
    sourceLine = ""; // no source known, and "Standalone" would be wrong for an org admin
  } else {
    planName = capitalise(planContext?.individualPlan) || "Free";
    sourceLine = "Standalone plan";
  }

  const individualCurrentPlan =
    (usable && ent?.planCode ? String(ent.planCode).toLowerCase() : null) ||
    (planContext?.individualPlan ? String(planContext.individualPlan).toLowerCase() : null) ||
    "free";

  const orgCurrentPlan =
    (orgRecord?.plan ? String(orgRecord.plan).toLowerCase() : null) ||
    (usable && ent?.orgPlanCode ? String(ent.orgPlanCode).toLowerCase() : null);

  const onUpgradeSuccess = () => {
    try {
      invalidateEntitlements();
    } catch {
      /* never block the upgrade flow */
    }
    // same as before: refresh the page so every screen sees the new plan
    if (typeof window !== "undefined") window.location.reload();
  };

  const orgExpiry = formatDate(orgRecord?.planExpiryDate);

  return (
    <div className="space-y-6">
      {upgradeConfig && (
        <UpgradeModal
          isOpen={!!upgradeConfig}
          onClose={() => setUpgradeConfig(null)}
          planType={upgradeConfig.planType}
          userId={userId}
          orgId={upgradeConfig.planType === "org" ? organizationId : null}
          currentPlan={upgradeConfig.currentPlan}
          availableTargetPlans={upgradeConfig.availableTargetPlans}
          featureLabel={upgradeConfig.featureLabel}
          onSuccess={onUpgradeSuccess}
          role={upgradeRole}
        />
      )}

      {/* ── PLAN CARD ── */}
      <div className={`relative overflow-hidden ${cardClass}`}>
        <div className="flex items-center gap-2 mb-3">
          <Zap className={`w-4 h-4 ${ac.text}`} />
          <span className="text-xs font-semibold text-gray-400 dark:text-slate-400 uppercase tracking-widest">
            {planLabel || "My Plan"}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
              {planName}
            </h3>
            {sourceLine && (
              <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">
                {sourceLine}
              </p>
            )}
            {expiryText && (
              <div className="flex items-center gap-1.5 mt-3">
                <Calendar className={`w-4 h-4 ${ac.text}`} />
                <span className="text-xs text-gray-500 dark:text-slate-400">
                  {expiryText}
                </span>
              </div>
            )}
          </div>

          {isIndividualRole && !isOrgBound && (
            <button
              disabled={!userId}
              onClick={() =>
                setUpgradeConfig({
                  planType: "individual",
                  currentPlan: individualCurrentPlan,
                  availableTargetPlans: ["pro", "premium"],
                  featureLabel: "Upgrade your account plan",
                })
              }
              className={`px-4 py-2 rounded-xl text-sm font-medium text-white ${ac.btn} transition-colors w-full sm:w-auto shrink-0 disabled:opacity-50`}
            >
              Upgrade Plan
            </button>
          )}
        </div>

        {expired && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <p className="text-xs">This plan has expired. It will move to Free soon.</p>
          </div>
        )}

        {isIndividualRole && isOrgBound && (
          <p className="text-xs text-gray-400 dark:text-slate-500 mt-3">
            Your plan is managed by your organization admin — no upgrade available here.
          </p>
        )}
      </div>

      {/* ── ORGANIZATION (org admin only) ── */}
      {isOrgAdmin && (
        <div className={cardClass}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Building2 className={`w-4 h-4 ${ac.text}`} />
                <span className="text-xs font-semibold text-gray-400 dark:text-slate-400 uppercase tracking-widest">
                  Organization Plan
                </span>
              </div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                Manage your organization&apos;s plan and see what each tier unlocks
                for employees and trainers.
              </p>
            </div>
            <button
              disabled={!organizationId || !orgCurrentPlan}
              title={
                organizationId && !orgCurrentPlan
                  ? "Organization plan could not be loaded"
                  : undefined
              }
              onClick={() =>
                setUpgradeConfig({
                  planType: "org",
                  currentPlan: orgCurrentPlan,
                  availableTargetPlans: ["starter", "growth"],
                  featureLabel: "Upgrade your organization plan",
                })
              }
              className={`px-4 py-2 rounded-xl text-sm font-medium text-white ${ac.btn} transition-colors w-full sm:w-auto shrink-0 disabled:opacity-50`}
            >
              Upgrade Org Plan
            </button>
          </div>

          {orgRecord && (
            <div className="mt-5 pt-5 border-t border-gray-100 dark:border-white/10 space-y-4">
              <div>
                <p className="text-lg font-bold text-gray-900 dark:text-white">
                  {capitalise(orgRecord.plan) || "Organization plan"}
                </p>
                {orgExpiry && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <Calendar className={`w-4 h-4 ${ac.text}`} />
                    <span className="text-xs text-gray-500 dark:text-slate-400">
                      {`Valid until ${orgExpiry}`}
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <SeatLine
                  label="Employees"
                  used={orgRecord.currentStudents}
                  max={orgRecord.maxStudents}
                  ac={ac}
                />
                <SeatLine
                  label="Trainers"
                  used={orgRecord.currentTrainers}
                  max={orgRecord.maxTrainers}
                  ac={ac}
                />
              </div>

              <div className="space-y-1">
                <LimitLine label="Departments" value={orgRecord.maxDepartments} />
                <LimitLine
                  label="Branches per department"
                  value={orgRecord.maxBranchesPerDept}
                />
                <LimitLine
                  label="Batches per branch"
                  value={orgRecord.maxBatchesPerBranch}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── PAYMENT: not built yet (Phase 10). No fake data. ── */}
      <ComingSoonCard title="Payment Method" icon={CreditCard} ac={ac} />
      <ComingSoonCard title="Payment History" icon={FileText} ac={ac} />
    </div>
  );
}
