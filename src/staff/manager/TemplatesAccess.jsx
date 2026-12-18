"use client";
// Who may open the live templates page. Team templates off: managers with leads:view, as before.
// Team templates on: anyone who can use messages (the server shows only their own teams' templates).
import { useStaff } from "@/staff/StaffContext";
import { useCrmFlags } from "../data/crmFlags";
import { Skel } from "../shared/apiUi";
import staff from "../staff.module.css";

export default function TemplatesAccess({ children }) {
  const { can, isManager } = useStaff();
  const flags = useCrmFlags();
  if (!flags.loaded) return <Skel />;
  const ok = flags.templates ? can("messages:view") || isManager : isManager && can("leads:view");
  if (ok) return children;
  return (
    <div className={staff.noAccess} role="alert">
      <h2 className={staff.noAccessTitle}>You do not have access to this page</h2>
      <p className={staff.muted}>If you think this is a mistake, ask your manager or an administrator to check your role.</p>
    </div>
  );
}
