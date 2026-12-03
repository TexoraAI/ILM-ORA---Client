"use client";

// <StaffGate permission="leads:view" anyOf={["a:b","c:d"]} managerOnly>...</StaffGate>
// Every condition that is given must hold. With no condition, any staff user passes.
import { useStaff } from "./StaffContext";
import styles from "./staff.module.css";

export default function StaffGate({ permission, anyOf, managerOnly = false, children }) {
  const { me, loading, error, can, canAny, isManager } = useStaff();

  // The shell shows the full-page messages for errors; the gate shows nothing extra.
  if (error) return null;

  // Wait for the real /staff/me answer (the cached hint is not enough to deny or allow).
  if (loading || !me) {
    return (
      <div className={styles.gateWait} aria-busy="true">
        <div className={styles.skelLine} style={{ width: "40%" }} />
        <div className={styles.skelLine} style={{ width: "70%" }} />
      </div>
    );
  }

  let allowed = true;
  if (permission && !can(permission)) allowed = false;
  if (Array.isArray(anyOf) && anyOf.length > 0 && !canAny(anyOf)) allowed = false;
  if (managerOnly && !isManager) allowed = false;

  if (!allowed) {
    return (
      <div className={styles.noAccess} role="alert">
        <h2 className={styles.noAccessTitle}>You do not have access to this page</h2>
        <p className={styles.muted}>
          If you think this is a mistake, ask your manager or an administrator to check your role.
        </p>
      </div>
    );
  }

  return children;
}
