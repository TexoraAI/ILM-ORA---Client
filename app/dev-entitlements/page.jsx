"use client";

// TEMPORARY test page for Phase 8 step A. Delete it after the test.
// Open it logged in: http://localhost:3000/dev-entitlements

import useEntitlements from "@/services/entitlements/useEntitlements";
import { getLimit, toLegacyValue } from "@/services/entitlements/entitlementService";

export default function DevEntitlementsPage() {
  const { loading, usable, ent, plans, reason, refresh } = useEntitlements({
    withPlans: true,
  });

  if (process.env.NODE_ENV === "production") return null;

  const sampleKeys = [
    "course.max_courses",
    "chat.monthly_limit",
    "live_session.whiteboard_enabled",
    "video.storage_bytes",
  ];

  return (
    <div style={{ padding: 24, fontFamily: "monospace", fontSize: 14, lineHeight: 1.7 }}>
      <h2>Phase 8 step A: entitlement test</h2>
      <p>loading: {String(loading)}</p>
      <p>usable: {String(usable)} (reason: {String(reason)})</p>
      <p>
        plan: {ent?.planName} ({ent?.planCode}) | source: {ent?.source} | org plan:{" "}
        {String(ent?.orgPlanCode)}
      </p>
      <p>
        expires: {String(ent?.planExpiresAt)} | expired: {String(ent?.planExpired)}
      </p>
      <p>limits in my answer: {ent ? Object.keys(ent.limits).length : "-"}</p>
      <p>plans in catalog: {plans ? plans.length : "-"}</p>
      <ul>
        {sampleKeys.map((k) => (
          <li key={k}>
            {k} = {String(toLegacyValue(getLimit(ent, k)))}
          </li>
        ))}
      </ul>
      <button onClick={refresh} style={{ padding: "6px 14px" }}>
        Force refresh
      </button>
    </div>
  );
}
