"use client";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import AdminPage, { useAdminData } from "./AdminTable";
import { activityRows } from "../data/mock/admin";

const when = (t) => { const d = new Date(t); return Number.isNaN(+d) ? String(t) : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }); };

export default function ActivityPage() {
  const { data, loading, error } = useAdminData();
  const rows = data ? activityRows(data.audit).map((x, i) => ({ id: i, ...x })) : [];
  return (
    <AdminPage title="Activity log" description="The last 60 changes: who did what, and when." loading={loading} error={error}>
      <ResponsiveTable rowKey="id" rows={rows} empty="Nothing here yet." columns={[
        { key: "time", label: "Time", render: (x) => when(x.time) },
        { key: "who", label: "Who", primary: true },
        { key: "what", label: "What" },
      ]} />
    </AdminPage>
  );
}
