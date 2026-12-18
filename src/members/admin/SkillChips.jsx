// Read-only skill chips. skills: [{ key, name, parentName, active }]. max: show only the first ones, then "+N".
import styles from "./members.module.css";

const textOf = (s) => `${s.parentName ? `${s.parentName} > ` : ""}${s.name}${s.active === false ? " (inactive)" : ""}`;

export default function SkillChips({ skills, max }) {
  const list = Array.isArray(skills) ? skills : [];
  if (list.length === 0) return <span className={styles.cellMuted}>—</span>;
  const shown = max ? list.slice(0, max) : list;
  const rest = list.slice(shown.length);
  return (
    <span className={styles.chips}>
      {shown.map((s) => (
        <span key={s.key} className={`${styles.chip} ${styles.chipWrap}`}>
          {textOf(s)}
        </span>
      ))}
      {rest.length > 0 ? (
        <span className={styles.chip} title={rest.map(textOf).join(", ")}>
          +{rest.length}
        </span>
      ) : null}
    </span>
  );
}
