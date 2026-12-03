"use client";

// Batch field for the Members dialogs. The value is always the batch CODE (or "" for no batch).
// - loading: a disabled "Loading batches..." select
// - loaded with batches: a native select, "No batch" first, then "Name (CODE)"
// - loaded but empty: a short text, no input
// - failed: the old text input (same label, same rules as before), so adding members never breaks
import styles from "./members.module.css";

const HINT = "Choose the batch this person joins. Leave it on 'No batch' to add no batch.";
const FALLBACK_HINT = "The batch code from your batch list. Leave empty to add no batch.";

export default function BatchSelect({ id, value, onChange, disabled, options, loading, failed }) {
  const helpId = `${id}-help`;

  if (failed) {
    return (
      <div className={styles.field}>
        <label className={styles.label} htmlFor={id}>
          Batch code (optional)
        </label>
        <input
          id={id}
          type="text"
          className={styles.input}
          value={value}
          maxLength={60}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          aria-describedby={helpId}
          onChange={(e) => onChange(e.target.value)}
        />
        <p id={helpId} className={styles.help}>
          {FALLBACK_HINT}
        </p>
      </div>
    );
  }

  if (!loading && options.length === 0) {
    return (
      <div className={styles.field}>
        <span className={styles.label} id={`${id}-label`}>
          Batch (optional)
        </span>
        <p id={helpId} className={styles.help} role="status" aria-labelledby={`${id}-label`}>
          No batches yet. Create a batch first.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        Batch (optional)
      </label>
      <select
        id={id}
        className={`${styles.select} ${styles.selectFull} ${styles.batchSelect}`}
        value={value}
        disabled={disabled || loading}
        aria-busy={loading ? "true" : undefined}
        aria-describedby={helpId}
        onChange={(e) => onChange(e.target.value)}
      >
        {loading ? (
          <option value="">Loading batches...</option>
        ) : (
          <>
            <option value="">No batch</option>
            {options.map((o) => (
              <option key={o.code} value={o.code}>
                {o.label}
              </option>
            ))}
          </>
        )}
      </select>
      <p id={helpId} className={styles.help}>
        {HINT}
      </p>
    </div>
  );
}
