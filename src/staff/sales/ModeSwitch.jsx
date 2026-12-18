"use client";
// Sample mode: the listed roles see the sample screen. Everyone else, and everything with the
// mock flag off, sees `otherwise` (the existing page). With no `otherwise`, a no-access message.
import { STAFF_MOCK } from "../data/mockFlag";
import { useActor } from "../shared/actor";
import styles from "../staff.module.css";

function ByRole({ teams, children, otherwise }) {
  const { team } = useActor();
  if (teams.includes(team)) return children;
  return otherwise ?? (
    <div className={styles.noAccess} role="alert">
      <h2 className={styles.noAccessTitle}>You do not have access to this page</h2>
      <p className={styles.muted}>This page belongs to another role.</p>
    </div>
  );
}

export default function ModeSwitch(props) {
  return STAFF_MOCK ? <ByRole {...props} /> : props.otherwise ?? null;
}
