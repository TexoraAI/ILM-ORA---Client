"use client";

// Labelled SkillPicker with the loading and error states of the catalog.
import SkillPicker from "./SkillPicker";
import styles from "./members.module.css";

export default function SkillsField({ id, label, catalog, value, onChange, disabled }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {catalog.status === "loading" ? (
        <p className={styles.help} role="status">
          Loading skills…
        </p>
      ) : null}
      {catalog.status === "error" ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>{catalog.message}</p>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`} onClick={catalog.reload}>
            Retry
          </button>
        </div>
      ) : null}
      {catalog.status === "ready" ? (
        <SkillPicker
          id={id}
          options={catalog.skills}
          value={value}
          onChange={onChange}
          disabled={disabled}
          addFrom={catalog}
        />
      ) : null}
    </div>
  );
}
