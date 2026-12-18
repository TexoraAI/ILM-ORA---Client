"use client";
// Step 9B: team (and optional product) of an email template. Shown only while team templates are on.
// A manager picks from the teams they manage; the super admin from all four. The server checks again.
import { useStaff } from "@/staff/StaffContext";
import { PRODUCT_LABELS } from "@/staff/shared/apiUi";
import styles from "./manager.module.css";

const TEAM_LABELS = { SALES: "Sales", DEMO: "Demo", ONBOARDING: "Onboarding", SERVICE: "Service" };
const MANAGER_TEAM = { SALES_MANAGER: "SALES", ONBOARDING_MANAGER: "ONBOARDING", SERVICE_MANAGER: "SERVICE" };
export const teamLabel = (t) => TEAM_LABELS[t] || t || "-";

export function useTemplateTeams() {
  const { isSuperAdmin, roleCodes } = useStaff();
  if (isSuperAdmin) return Object.keys(TEAM_LABELS);
  return (roleCodes || []).map((r) => MANAGER_TEAM[r]).filter(Boolean);
}

export default function TeamProductFields({ uid, team, product, onTeam, onProduct, teams, disabled }) {
  return (
    <>
      <div className={styles.field}>
        <label htmlFor={`${uid}-team`} className={styles.label}>Team</label>
        <select id={`${uid}-team`} className={styles.input} value={team} onChange={(e) => onTeam(e.target.value)} disabled={disabled}>
          {teams.map((t) => <option key={t} value={t}>{teamLabel(t)}</option>)}
        </select>
      </div>
      <div className={styles.field}>
        <label htmlFor={`${uid}-product`} className={styles.label}>Product <span className={styles.optional}>(optional)</span></label>
        <select id={`${uid}-product`} className={styles.input} value={product} onChange={(e) => onProduct(e.target.value)} disabled={disabled}>
          <option value="">Any product</option>
          {Object.keys(PRODUCT_LABELS).filter((k) => k !== "CUSTOM").map((k) => <option key={k} value={k}>{PRODUCT_LABELS[k]}</option>)}
        </select>
        <p className={styles.muted}>A template with a product can only be sent to a lead with that interest.</p>
      </div>
    </>
  );
}
