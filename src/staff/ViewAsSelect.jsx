"use client";

// Mock mode only: preview the staff area as one role. Changes the screen only, never calls the backend.
import { useStaff, formatRoleCode } from "./StaffContext";
import { ALL_ROLE_CODES } from "./permissions";
import { STAFF_MOCK } from "./data/mockFlag";
import styles from "./staff.module.css";
import formStyles from "./leads/leads.module.css";

export default function ViewAsSelect() {
  const { viewAs, setViewAs } = useStaff();
  if (!STAFF_MOCK) return null;

  return (
    <label className={styles.chips}>
      <span className={styles.muted}>View as</span>
      <select className={formStyles.select} value={viewAs} onChange={(e) => setViewAs(e.target.value)}>
        <option value="">My account</option>
        {ALL_ROLE_CODES.map((code) => (
          <option key={code} value={code}>
            {formatRoleCode(code)}
          </option>
        ))}
      </select>
    </label>
  );
}
