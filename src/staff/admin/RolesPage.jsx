"use client";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import AdminPage from "./AdminTable";
import { ROLES_TABLE } from "../data/mock/admin";

const HEAD = ["Role", "Created by", "Sees", "Controls", "Cannot"];

export default function RolesPage() {
  const columns = HEAD.map((label, i) => ({ key: String(i), label, primary: i === 0, render: (r) => r[i] }));
  const rows = ROLES_TABLE.map((r, i) => ({ id: i, ...r }));
  return (
    <AdminPage title="Roles and control" description="Who creates each role, what it sees, what it controls and what it cannot do.">
      <ResponsiveTable rowKey="id" columns={columns} rows={rows} empty="Nothing here yet." />
    </AdminPage>
  );
}
