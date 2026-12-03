// catalogFeatures.js  (Phase 8, step UI-8C)
//
// Pure helpers (no React, no network, never throw) that build the plan
// comparison from the plan catalog:
//   plansData = answer of GET /api/auth/plans          (array of plans)
//   entData   = answer of GET /api/auth/entitlements/me (this user, overrides applied)
//
// The result has the SAME shape as getComparisonMatrix() in planFeatures.js,
// so the UI code that reads it does not change.
//
// RULES
// - Limit numbers come from the catalog (getPlanLimit / getLimit + toLegacyValue).
// - Labels, icons, audience, type, unit and formatting stay in planFeatures.js.
// - If an entry has no key, or the catalog has no value for it, the OLD
//   planFeatures.js value is used for that entry (that tier cell) only.
// - If anything goes wrong, buildCatalogMatrix returns null and the caller
//   uses the old getComparisonMatrix().
// - Key names come ONLY from limitKeyMap.md (copied below, matched by label).
// - "Current plan" column: uses entData (overrides show) when entData.planCode
//   is that tier. All other columns use plansData.

import {
  getLimit,
  getPlanLimit,
  findPlan,
  toLegacyValue,
  samePlanCode,
} from "./entitlementService";

// Ref (I-, R-, O-) is only the row number used in limitKeyMap.md.
export const CATALOG_KEY_MAP = {
  individual: {
    "Courses you can create": { ref: "I-01", key: "course.max_courses" },
    "Modules per course": { ref: "I-02", key: "course.max_modules_per_course" },
    "Courses visible to you": { ref: "I-03", key: "course.student_visible_count" },
    "Video library storage": { ref: "I-04", key: "video.storage_bytes" },
    "Max video file size": { ref: "I-05", key: "video.max_video_size_bytes" },
    "Videos you can upload": { ref: "I-06", key: "video.max_video_count" },
    "Videos visible to you": { ref: "I-07", key: "video.student_visible_count" },
    "Course video storage": { ref: "I-08", key: "video.course_content_storage_bytes" },
    "Max course video size": { ref: "I-09", key: "video.course_content_max_size_bytes" },
    "File storage": { ref: "I-10", key: "file.storage_bytes" },
    "Max file size": { ref: "I-11", key: "file.max_file_size_bytes" },
    "Files you can upload": { ref: "I-12", key: "file.max_file_count" },
    "Files visible to you": { ref: "I-13", key: "file.student_visible_count" },
    "Course material storage": { ref: "I-14", key: "file.course_content_storage_bytes" },
    "Max course material size": { ref: "I-15", key: "file.course_content_max_size_bytes" },
    "Live classes per month": { ref: "I-16", key: "live_session.max_classes" },
    "AI Companion": { ref: "I-17", key: "live_session.ai_companion_enabled" },
    "AI Companion sessions per month": { ref: "I-18", key: "live_session.ai_companion_max_sessions" },
    "Recording storage": { ref: "I-19", key: "live_session.storage_bytes" },
    "Max recording length": { ref: "I-20", key: "live_session.max_recording_minutes" },
    "Whiteboard": { ref: "I-21", key: "live_session.whiteboard_enabled" },
    "Meetings per month": { ref: "I-22", key: "live_session.max_meetings" },
    "Google Calendar sync": { ref: "I-23", key: "live_session.calendar_sync_enabled" },
    "Calendar resyncs per month": { ref: "I-24", key: "live_session.calendar_resync_max" },
    "Dashboard emails per month": { ref: "I-25", key: "live_session.max_emails" },
    "AI Notebook generations": { ref: "I-26", key: "chat.monthly_limit" },
    "AI Roadmap generations": { ref: "I-27", key: "progress.monthly_limit" },
    "AI resume generations": { ref: "I-28", key: "user.monthly_limit" },
    "Resume templates": { ref: "I-29", key: "user.template_count" },
    "Quizzes you can create": { ref: "I-30", key: "assessment.quiz_create" },
    "Quiz attempts": { ref: "I-31", key: "assessment.quiz_attempt" },
    "Assignments you can create": { ref: "I-32", key: "assessment.assignment_create" },
    "Assignment submissions": { ref: "I-33", key: "assessment.assignment_submit" },
    "Coding challenges you can create": { ref: "I-34", key: "assessment.coding_create" },
    "Coding challenges you can solve": { ref: "I-35", key: "assessment.coding_solve" },
    "Study plans you can create": { ref: "I-36", key: "assessment.study_plan_create" },
  },
  resume: {
    "AI resume generations": { ref: "R-01", key: "user.monthly_limit" },
    "Resume templates": { ref: "R-02", key: "user.template_count" },
  },
  org: {
    "Students": { ref: "O-01", key: "auth.max_students" },
    "Trainers": { ref: "O-02", key: "auth.max_trainers" },
    "Departments": { ref: "O-03", key: "auth.max_departments" },
    "Branches per department": { ref: "O-04", key: "auth.max_branches_per_dept" },
    "Batches per branch": { ref: "O-05", key: "auth.max_batches_per_branch" },
  },
};

// ---------- small helpers ----------

function lookupEntry(keyMap, planType, label) {
  const map = keyMap && keyMap[planType];
  return (map && map[label]) || null;
}

function entIsUsable(entData) {
  return (
    !!entData &&
    entData.applies === true &&
    !entData.reason &&
    !!entData.limits &&
    typeof entData.limits === "object"
  );
}

/**
 * One value in the OLD convention (-1 = unlimited, true/false for on/off),
 * or undefined when the catalog has nothing usable for (key, tier).
 */
export function getCatalogValue(plansData, entData, key, tierKey) {
  try {
    if (!key || !tierKey) return undefined;
    let limit = null;
    if (entIsUsable(entData) && samePlanCode(entData.planCode, tierKey)) {
      limit = getLimit(entData, key);
    }
    if (!limit) limit = getPlanLimit(plansData, tierKey, key);
    if (!limit) return undefined;
    const v = toLegacyValue(limit);
    if (typeof v === "boolean") return v;
    if (typeof v === "number" && Number.isFinite(v)) return v;
    return undefined;
  } catch {
    return undefined;
  }
}

/** Value of one old planFeatures item for one tier: catalog first, old value as fallback. */
function tierValue(item, entry, tierKey, plansData, entData) {
  const fromCatalog = entry
    ? getCatalogValue(plansData, entData, entry.key, tierKey)
    : undefined;
  return fromCatalog !== undefined ? fromCatalog : item[tierKey];
}

function isImproved(type, currentRaw, targetRaw) {
  return type === "boolean"
    ? targetRaw === true && currentRaw !== true
    : (targetRaw === -1 && currentRaw !== -1) ||
        (targetRaw !== -1 && currentRaw !== -1 && targetRaw > currentRaw);
}

/**
 * Same result shape as getComparisonMatrix(planType, current, target, role):
 * { tiers, currentTier, targetTier, categories: [{ category, icon,
 *   items: [{ label, type, values: { tier: formattedValue }, improved }] }] }
 *
 * planFeatures = { getFeatureCategories, PLAN_TIERS, formatFeatureValue }
 * (all three are exported by planFeatures.js).
 * Returns null on any problem: the caller then uses the old function.
 */
export function buildCatalogMatrix({
  planType,
  currentPlan,
  targetPlan,
  role,
  plansData,
  entData,
  planFeatures,
  keyMap = CATALOG_KEY_MAP,
}) {
  try {
    if (!Array.isArray(plansData) || plansData.length === 0) return null;
    const { getFeatureCategories, PLAN_TIERS, formatFeatureValue } =
      planFeatures || {};
    if (!getFeatureCategories || !PLAN_TIERS || !formatFeatureValue) return null;

    const tiers = PLAN_TIERS[planType] || PLAN_TIERS.individual;
    const categories = getFeatureCategories(planType, role);
    const currentKey = (currentPlan || tiers[0]).toLowerCase();
    const targetKey = (
      targetPlan ||
      tiers[tiers.length - 1] ||
      ""
    ).toLowerCase();

    return {
      tiers,
      currentTier: currentKey,
      targetTier: targetKey,
      categories: categories.map((cat) => ({
        category: cat.category,
        icon: cat.icon,
        items: cat.items.map((item) => {
          const entry = lookupEntry(keyMap, planType, item.label);
          // clone of the old item, with catalog numbers where the catalog has them
          const merged = { ...item };
          const wanted = new Set([...tiers, currentKey, targetKey]);
          wanted.forEach((t) => {
            if (!t) return;
            merged[t] = tierValue(item, entry, t, plansData, entData);
          });
          const values = {};
          tiers.forEach((t) => {
            values[t] = formatFeatureValue(merged, t);
          });
          return {
            label: item.label,
            type: item.type,
            values,
            improved: isImproved(item.type, merged[currentKey], merged[targetKey]),
          };
        }),
      })),
    };
  } catch {
    return null;
  }
}

/**
 * Development check: one short line per (entry, tier) where the PLAN catalog
 * (/plans, no overrides) differs from planFeatures.js.
 * Example: "[plan-check] I-05 pro: catalog 10, old 12".
 * Returns an array of strings. Logs nothing itself.
 */
export function findCatalogDifferences({
  planType,
  plansData,
  planFeatures,
  keyMap = CATALOG_KEY_MAP,
}) {
  const lines = [];
  try {
    if (!Array.isArray(plansData) || plansData.length === 0) return lines;
    const { getFeatureCategories, PLAN_TIERS } = planFeatures || {};
    if (!getFeatureCategories || !PLAN_TIERS) return lines;
    const tiers = PLAN_TIERS[planType] || PLAN_TIERS.individual;
    getFeatureCategories(planType).forEach((cat) => {
      cat.items.forEach((item) => {
        const entry = lookupEntry(keyMap, planType, item.label);
        if (!entry) return;
        tiers.forEach((t) => {
          const c = getCatalogValue(plansData, null, entry.key, t);
          if (c !== undefined && c !== item[t]) {
            lines.push(
              `[plan-check] ${entry.ref} ${t}: catalog ${c}, old ${item[t]}`,
            );
          }
        });
      });
    });
  } catch {
    /* never throw */
  }
  return lines;
}

function capitalise(s) {
  const t = String(s ?? "");
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "";
}

/**
 * "Included with your organization (Starter)" when the user's plan comes from
 * the organization tier (source ORG_MEMBER_TIER). Otherwise null.
 * The name is the plan's name from /plans, else the capitalised orgPlanCode.
 */
export function getOrgIncludedLine(entData, plansData) {
  try {
    if (!entIsUsable(entData) || entData.source !== "ORG_MEMBER_TIER") return null;
    if (!entData.orgPlanCode) return null;
    const plan = findPlan(plansData, entData.orgPlanCode);
    const name = (plan && plan.name) || capitalise(entData.orgPlanCode);
    return `Included with your organization (${name})`;
  } catch {
    return null;
  }
}

/** "Your plan has expired." when entData.planExpired is true, else null. Display only. */
export function getExpiredLine(entData) {
  try {
    return entIsUsable(entData) && entData.planExpired === true
      ? "Your plan has expired."
      : null;
  } catch {
    return null;
  }
}
