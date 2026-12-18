"use client";
// Staff page in sample mode: Name, Role, Products, Open work, Max, Status, and Set away / Block / Remove.
import { useState } from "react";
import Link from "next/link";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Badge } from "@/design-system";
import AdminPage, { useAdminData } from "./AdminTable";
import { removeStaff, setAway, setBlocked } from "../data/staffApi";
import { staffRows } from "../data/mock/admin";
import s from "../leads/leads.module.css";
import a from "./admin.module.css";

const TONE = { Available: "success", Away: "warning", Blocked: "danger" };

export default function StaffMockPage() {
  const { data, loading, error } = useAdminData();
  const [msg, setMsg] = useState(null); // { ok, text }
  const [busy, setBusy] = useState(false);
  const rows = data ? staffRows(data.people) : [];

  const run = async (fn, okText) => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fn();
      setMsg({ ok: r?.ok !== false, text: r?.message || okText || "Done." });
    } catch (e) { setMsg({ ok: false, text: e.message }); } finally { setBusy(false); }
  };
  const remove = (x) => { if (window.confirm(`Remove ${x.name}? Their open work moves to others and history is kept.`)) run(() => removeStaff({ team: "super", name: "" }, x.name)); };

  return (
    <AdminPage title="Staff" loading={loading} error={error}>
      <div className={a.stack}>
        <div><Link href="/staff/admin/add-staff" className={s.btnPrimary}>Add staff</Link></div>
        {msg ? <p className={`${a.msg} ${msg.ok ? "" : a.msgBad}`} role="status">{msg.text}</p> : null}
        <ResponsiveTable rowKey="name" rows={rows} empty="Nothing here yet." columns={[
          { key: "name", label: "Name", primary: true },
          { key: "role", label: "Role" },
          { key: "products", label: "Products" },
          { key: "open", label: "Open work", numeric: true },
          { key: "max", label: "Max", numeric: true },
          { key: "status", label: "Status", render: (x) => <Badge tone={TONE[x.status]}>{x.status}</Badge> },
          { key: "control", label: "Control", render: (x) => (
            <div className={a.actions}>
              <button type="button" className={`${s.btnGhost} ${a.small}`} disabled={busy || x.blocked} onClick={() => run(() => setAway({ team: "super", name: "" }, x.name, !x.away), `${x.name} set ${x.away ? "available" : "away"}. New work skips them while away.`)}>{x.away ? "Set available" : "Set away"}</button>
              <button type="button" className={`${s.btnGhost} ${a.small}`} disabled={busy} onClick={() => run(() => setBlocked({ team: "super", name: "" }, x.name, !x.blocked))}>{x.blocked ? "Unblock" : "Block"}</button>
              <button type="button" className={`${s.btnGhost} ${a.small} ${a.danger}`} disabled={busy} onClick={() => remove(x)}>Remove</button>
            </div>
          ) },
        ]} />
        <p className={a.hint}>People listed: {rows.length}. The last person in a manager role, and the last cover for a product, cannot be removed or blocked.</p>
      </div>
    </AdminPage>
  );
}
