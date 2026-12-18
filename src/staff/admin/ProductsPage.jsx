"use client";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import AdminPage, { useAdminData } from "./AdminTable";
import { productRows } from "../data/mock/admin";

export default function ProductsPage() {
  const { data, loading, error } = useAdminData();
  const rows = data ? productRows(data.people) : [];
  return (
    <AdminPage title="Products" loading={loading} error={error}>
      <ResponsiveTable rowKey="interest" empty="Nothing here yet." rows={rows} columns={[
        { key: "interest", label: "Interest", primary: true },
        { key: "goesTo", label: "Goes to" },
        { key: "sales", label: "Sales" },
        { key: "demo", label: "Demo" },
        { key: "onb", label: "Onboarding" },
        { key: "svc", label: "Service" },
      ]} />
    </AdminPage>
  );
}
