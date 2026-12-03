"use client";

// Staff Overview: welcome line, role chips, what the user can do, permissions (collapsed).
import { useStaff, formatRoleCode, getDisplayName } from "@/staff/StaffContext";
import { getVisibleMenu, getItemLabel } from "@/staff/menu";
import MySummary from "@/staff/home/MySummary";
import ReviewerSummary from "@/staff/trainers/ReviewerSummary";
import styles from "@/staff/staff.module.css";

export default function StaffOverviewPage() {
  const staff = useStaff();
  const { me, isSuperAdmin, roleCodes } = staff;
  if (!me) return null;

  const name = getDisplayName(me);
  const items = getVisibleMenu(staff)
    .flatMap((group) => group.items)
    .filter((item) => item.key !== "overview");

  return (
    <div className={styles.page}>
      <h1 className={styles.welcome}>{name ? `Welcome, ${name}` : "Welcome"}</h1>

      <div className={styles.chips}>
        {isSuperAdmin ? (
          <span className={styles.chip}>Super admin</span>
        ) : (
          roleCodes.map((code) => (
            <span key={code} className={styles.chip}>
              {formatRoleCode(code)}
            </span>
          ))
        )}
      </div>

      <ReviewerSummary />
      <MySummary />

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>What you can do</h2>
        {items.length === 0 ? (
          <p className={styles.muted}>No screens are available for your role yet.</p>
        ) : (
          <ul className={styles.todoList}>
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.key} className={styles.todoItem}>
                  <Icon size={18} aria-hidden="true" />
                  <span>
                    <span className={styles.todoLabel}>{getItemLabel(item, staff)}</span>
                    <span className={styles.muted}> — {item.description}</span>
                  </span>
                  {!item.ready ? <span className={styles.soon}>Soon</span> : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className={styles.card}>
        <details>
          <summary className={styles.summary}>Your permissions</summary>
          {me.permissions.length === 0 ? (
            <p className={styles.muted}>No permissions.</p>
          ) : (
            <div className={styles.chips} style={{ marginTop: 12 }}>
              {me.permissions.map((p) => (
                <span key={p} className={styles.chipSmall}>
                  {p}
                </span>
              ))}
            </div>
          )}
        </details>
      </section>
    </div>
  );
}
