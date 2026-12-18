"use client";
// Roles and control on the real API (Step 11b): GET /auth/staff/roles/summary. Read only.
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import Pill from "../shared/Pill";
import { Head, LoadError, Skel, useLoad } from "../shared/apiUi";
import { getRolesSummary } from "./adminViewApi";
import s from "../leads/leads.module.css";

export default function RealRoles() {
  const { data, loading, error, status, reload } = useLoad(getRolesSummary, []);
  return (
    <div className={s.page}>
      <Head title="Roles and control" text="What each role can do and how many staff hold it. Read only." />
      {error ? <LoadError error={error} status={status} onRetry={reload} />
        : loading && !data ? <Skel /> : (
          <ResponsiveTable rowKey="code" rows={data || []} empty="No roles yet." columns={[
            { key: "role", label: "Role", primary: true, render: (r) => (
              <span>{r.name || r.code}{r.builtIn ? " " : ""}{r.builtIn ? <Pill tone="gray">Built in</Pill> : null}<br /><small>{r.code}</small></span>
            ) },
            { key: "description", label: "Description", render: (r) => r.description || "-" },
            { key: "permissions", label: "Permissions", render: (r) => {
              const list = r.permissions || [];
              if (!list.length) return "None";
              return (
                <details>
                  <summary>{list.length} permission{list.length === 1 ? "" : "s"}</summary>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                    {list.map((p) => <Pill key={p} tone="blue">{p}</Pill>)}
                  </div>
                </details>
              );
            } },
            { key: "staffCount", label: "Staff", numeric: true, render: (r) => r.staffCount },
            { key: "activeStaffCount", label: "Active staff", numeric: true, render: (r) => r.activeStaffCount },
          ]} />
        )}
    </div>
  );
}
