"use client";

// Small confirmation dialog for taking a person out of a batch. It uses BatchDialog (same look and focus rules as
// every dialog of this screen) because the Members ConfirmDialog is a portal with its own styles, its button text
// is fixed to "Working..." and its Escape handling would also reach the details dialog (see the report).
// Props:
//   title, text     what is asked and what happens (and what does not happen)
//   onConfirm       async; a failure is shown inside the dialog as text
//   onClose         closes the dialog (also called after a successful confirm)
// While removing: "Removing...", every button disabled, Escape and x do nothing. Never logs, never throws.
import { useEffect, useRef, useState } from "react";
import BatchDialog from "./BatchDialog";
import { peopleErrorText } from "./batchesApi";
import styles from "./batches.module.css";

export default function ConfirmRemove({ title, text, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const guardedClose = () => {
    if (busy) return;
    if (typeof onClose === "function") onClose();
  };

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (typeof onConfirm === "function") await onConfirm();
    } catch (err) {
      if (mountedRef.current) {
        setBusy(false);
        setError(peopleErrorText(err, "remove"));
      }
      return;
    }
    if (mountedRef.current) setBusy(false);
    if (typeof onClose === "function") onClose();
  };

  return (
    <BatchDialog title={title} onClose={guardedClose}>
      <p className={styles.confirmText}>{text}</p>
      {error ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>{error}</p>
        </div>
      ) : null}
      <div className={styles.dialogActions}>
        <button type="button" className={styles.btnGhost} onClick={guardedClose} disabled={busy}>
          Cancel
        </button>
        <button type="button" className={styles.btnDanger} onClick={confirm} disabled={busy}>
          {busy ? "Removing..." : "Remove"}
        </button>
      </div>
    </BatchDialog>
  );
}
