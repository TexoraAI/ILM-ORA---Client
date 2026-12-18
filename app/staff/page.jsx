"use client";

// Staff Overview: hero banner (title + sub heading), summary cards, permissions (collapsed).
import { useStaff, formatRoleCode } from "@/staff/StaffContext";
import MySummary from "@/staff/home/MySummary";
import ReviewerSummary from "@/staff/trainers/ReviewerSummary";
import { getNewPages, getItemLabel } from "@/staff/menu";
import { useCrmFlags } from "@/staff/data/crmFlags";
import { STAFF_MOCK } from "@/staff/data/mockFlag";
import Link from "next/link";
import { JOBS } from "@/staff/jobs";
import { hasOnlyNewRoles } from "@/staff/permissions";
import styles from "@/staff/staff.module.css";

export default function StaffOverviewPage() {
  const staff = useStaff();
  const flags = useCrmFlags();
  const { me, isSuperAdmin, roleCodes } = staff;
  if (!me) return null;

  const newOnly = hasOnlyNewRoles(roleCodes);
  const jobCodes = roleCodes.filter((code) => JOBS[code]);
  const newPages = jobCodes.length > 0 && flags.loaded ? getNewPages({ ...staff, flags }) : [];
  // Without sample data, a page that is connected and switched on is listed as yours, not as still to come.
  const pick = (ready) => newPages
    .map((group) => ({ ...group, items: group.items.filter((item) => (!STAFF_MOCK && item.ready) === ready) }))
    .filter((group) => group.items.length > 0);
  const live = pick(true);
  const coming = pick(false);

  return (
    <div className={styles.page}>
      <section className={styles.ovHero}>
        <div className={styles.ovHeroText}>
          <h1 className={styles.ovGreeting}>{newOnly ? "Staff Overview" : "Sales CRM Overview"}</h1>
          <p className={styles.ovSub}>
            {newOnly
              ? "Your job and the pages you will get."
              : "Your leads, follow-ups, tasks and trainer applications at a glance."}
          </p>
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

      {jobCodes.length > 0 ? (
        <>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Your job</h2>
            {jobCodes.map((code) => (
              <p key={code} className={styles.muted}>
                {JOBS[code]}
              </p>
            ))}
          </section>

          {[["Your pages", live], ["Pages you will get", coming]].map(([heading, groups]) => groups.length > 0 ? (
            <section key={heading} className={styles.card}>
              <h2 className={styles.cardTitle}>{heading}</h2>
              {groups.map((group) => (
                <div key={group.key}>
                  <h3 className={styles.foldTitle}>{group.title}</h3>
                  <ul className={styles.todoList}>
                    {group.items.map((item) => (
                      <li key={item.key}>
                        {!STAFF_MOCK && item.ready ? <Link href={item.href}>{getItemLabel(item, staff)}</Link> : getItemLabel(item, staff)}: <span className={styles.muted}>{item.description}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ) : null)}
        </>
      ) : null}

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