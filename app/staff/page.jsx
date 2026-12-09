"use client";

// Staff Overview: hero banner (title + sub heading), summary cards, permissions (collapsed).
import { useStaff, formatRoleCode } from "@/staff/StaffContext";
import MySummary from "@/staff/home/MySummary";
import ReviewerSummary from "@/staff/trainers/ReviewerSummary";
import styles from "@/staff/staff.module.css";

export default function StaffOverviewPage() {
  const staff = useStaff();
  const { me, isSuperAdmin, roleCodes } = staff;
  if (!me) return null;

  return (
    <div className={styles.page}>
      <section className={styles.ovHero}>
        <div className={styles.ovHeroText}>
          <h1 className={styles.ovGreeting}>Sales CRM Overview</h1>
          <p className={styles.ovSub}>Your leads, follow-ups, tasks and trainer applications at a glance.</p>
          <div className={styles.ovChips}>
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
        </div>
      </section>

      <ReviewerSummary />
      <MySummary />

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