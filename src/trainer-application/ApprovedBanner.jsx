"use client";

// Shown above the normal dashboard once, for a newly approved (not grandfathered) trainer.
// The button tells the server (acknowledgeApproval) and then the banner hides.
import { useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { getApiErrorMessage } from "@/services/apiClient";
import { acknowledgeApproval } from "./trainerApplicationApi";
import styles from "./trainerApplication.module.css";

export default function ApprovedBanner({ onChanged }) {
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [error, setError] = useState("");
  const busyRef = useRef(false);

  const dismiss = async () => {
    if (busyRef.current) return; // no double click
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const view = await acknowledgeApproval();
      setHidden(true);
      if (typeof onChanged === "function") onChanged(view);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  if (hidden) return null;

  return (
    <div className={styles.approvedBanner} role="status">
      <CheckCircle2 size={22} aria-hidden="true" className={styles.approvedIcon} />
      <div className={styles.approvedText}>
        <strong>You are approved.</strong> Our team will assign you to a batch and we will email you.
        {error ? <div className={styles.approvedError}>{error}</div> : null}
      </div>
      <button type="button" className={styles.btnGhost} onClick={dismiss} disabled={busy}>
        {busy ? "Saving…" : "Got it"}
      </button>
    </div>
  );
}
