"use client";

// ROUTE FILE -> must live at  <your-app-dir>/superadmin/audit-monitoring/page.jsx
// (same level as your other routes, e.g. .../superadmin/analytics/page.jsx).
// The components live in src/SuperAdmin/audit-monitoring/ and are imported below.
import AuditSection from "@/SuperAdmin/audit-monitoring/AuditSection";

export default function Page() {
  return <AuditSection />;
}
