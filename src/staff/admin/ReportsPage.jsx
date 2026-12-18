"use client";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import AdminPage, { useAdminData } from "./AdminTable";
import { reportData } from "../data/mock/admin";
import a from "./admin.module.css";

export default function ReportsPage() {
  const { data, loading, error } = useAdminData();
  const r = data ? reportData(data.leads, data.people) : { byExec: [], byProduct: [] };
  return (
    <AdminPage title="Reports" loading={loading} error={error}>
      <div className={a.stack}>
        <section>
          <h2 className={a.sectionTitle}>By executive</h2>
          <ResponsiveTable rowKey="name" rows={r.byExec} empty="Nothing here yet." columns={[
            { key: "name", label: "Executive", primary: true },
            { key: "leads", label: "Leads", numeric: true },
            { key: "won", label: "Won", numeric: true },
            { key: "lost", label: "Lost", numeric: true },
            { key: "pct", label: "Won %", numeric: true },
            { key: "late", label: "Late", numeric: true },
          ]} />
        </section>
        <section>
          <h2 className={a.sectionTitle}>By product</h2>
          <ResponsiveTable rowKey="interest" rows={r.byProduct} empty="Nothing here yet." columns={[
            { key: "interest", label: "Interest", primary: true },
            { key: "leads", label: "Leads", numeric: true },
            { key: "won", label: "Won", numeric: true },
            { key: "value", label: "Won value", numeric: true },
          ]} />
        </section>
      </div>
    </AdminPage>
  );
}
