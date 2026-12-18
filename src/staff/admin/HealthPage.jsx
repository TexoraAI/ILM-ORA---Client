"use client";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Badge } from "@/design-system";
import AdminPage, { useAdminData } from "./AdminTable";
import { slaLate } from "../data/staffApi";
import { healthChecks } from "../data/mock/admin";

export default function HealthPage() {
  const { data, loading, error } = useAdminData();
  const rows = data ? healthChecks(data.leads, data.people, slaLate) : [];
  return (
    <AdminPage title="Health checks" loading={loading} error={error}>
      <ResponsiveTable rowKey="check" rows={rows} empty="Nothing here yet." columns={[
        { key: "check", label: "Check", primary: true },
        { key: "result", label: "Result", numeric: true },
        { key: "detail", label: "Detail" },
        { key: "status", label: "Status", render: (x) => <Badge tone={x.status === "OK" ? "success" : "danger"}>{x.status}</Badge> },
        { key: "todo", label: "What to do" },
      ]} />
    </AdminPage>
  );
}
