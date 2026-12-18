"use client";
// Shared frame for the Phase F pages: title, description, loading and error states, super admin only.
import { listAudit, listLeads, listPeople, PI } from "../data/staffApi";
import { useData } from "../shared/actor";
import { useStaff } from "../StaffContext";
import s from "../leads/leads.module.css";
import styles from "../staff.module.css";

// Super admin only. The menu already hides these pages from others; this stops a typed URL.
export function SuperOnly({ children }) {
  const { isSuperAdmin } = useStaff();
  if (isSuperAdmin) return children;
  return (
    <div className={styles.noAccess} role="alert">
      <h2 className={styles.noAccessTitle}>You do not have access to this page</h2>
      <p className={styles.muted}>Only the Super admin can open this page.</p>
    </div>
  );
}

// Everything the admin pages read, reloaded when the sample data changes.
export function useAdminData() {
  return useData(async () => {
    const [leads, people, audit] = await Promise.all([listLeads(), listPeople(), listAudit()]);
    return { leads, people, audit };
  }, []);
}

export default function AdminPage({ title, description = PI[title], loading, error, children }) {
  return (
    <div className={s.page}>
      <header className={s.header}>
        <div className={s.headerText}>
          <h1 className={s.title}>{title}</h1>
          {description ? <p className={s.subtitle}>{description}</p> : null}
        </div>
      </header>
      {error ? <p className={s.errorBox} role="alert">{error}</p>
        : loading ? <div className={s.skelWrap} aria-busy="true"><div className={s.skelLine} /><div className={s.skelLine} /></div>
          : children}
    </div>
  );
}
