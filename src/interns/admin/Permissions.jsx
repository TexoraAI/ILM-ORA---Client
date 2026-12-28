"use client";
import * as api from "../api/internApi";
import { errorText, useAction } from "../hooks";
import { Box, Loaded, Table } from "../ui/data";
import { col } from "../ui/InternSections";
import { PageHeader } from "../ui/parts";
import { useToast } from "../ui/toast";

// Contract 4. Only these keys are shown. There is no delete permission.
const LABELS = {
  ADD_INTERNS: "Add interns", DEACTIVATE_INTERNS: "Deactivate or reactivate interns", MANAGE_OBSERVERS: "Create and assign observers",
  MANAGE_ROADMAPS: "Generate and publish roadmaps", ASSIGN_MODULES: "Assign or cancel modules", MANAGE_TASKS: "Give and cancel tasks",
  REVIEW_CONTENT: "Approve or return content and requests", SAVE_WEEKLY_REVIEW: "Save weekly reviews", RECOMMEND_CERTIFICATE: "Recommend certificates",
  ADD_NOTES: "Add notes", RAISE_FLAGS: "Raise flags", SEND_REMINDERS: "Send reminders", SUGGEST_TASKS: "Suggest tasks", SEND_REPORTS: "Send reports",
  UPLOAD_CONTENT: "Upload content", SEND_CHECKIN: "Send check-ins",
};
const ORDER = Object.keys(LABELS);

function List({ items, reload }) {
  const { busy, run } = useAction();
  const toast = useToast();
  const change = (row, allowed) => run(
    async () => { await api.setPermission({ role: row.role, key: row.key, allowed }); toast(`${LABELS[row.key]}: ${allowed ? "on" : "off"}`); reload(); },
    (e) => { toast(errorText(e), "error"); reload(); },
  );
  const rows = items.filter((p) => LABELS[p.key]).sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key)).map((p) => ({ ...p, id: `${p.role}-${p.key}` }));
  return (
    <Table pageSize={50} rows={rows} emptyTitle="No permissions found" columns={[
      col("action", "Action", (p) => LABELS[p.key]),
      col("role", "Role", (p) => api.ROLE_NAMES[p.role] || p.role),
      col("allowed", "Allowed", (p) => (
        <label className="inline-flex cursor-pointer items-center p-2">
          <input type="checkbox" className="h-5 w-5" checked={p.allowed === true} disabled={busy} aria-label={`${LABELS[p.key]}, ${api.ROLE_NAMES[p.role] || p.role}`} onChange={(e) => change(p, e.target.checked)} />
        </label>
      )),
    ]} />
  );
}

export default function Permissions() {
  return (
    <>
      <PageHeader title="Permissions" subtitle="Permissions by role." />
      <Box>
        <Loaded k="permissions" load={api.getPermissions}>{(items, reload) => <List items={items} reload={reload} />}</Loaded>
        <p className="mb-0 text-sm opacity-70">There is no delete permission. Only Admin can hide content, and it can be restored.</p>
      </Box>
    </>
  );
}
