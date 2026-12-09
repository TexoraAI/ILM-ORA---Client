"use client";

// Counts card on the staff home for reviewers: GET /auth/sales/trainer-application-counts
// -> { PENDING, CHANGES_REQUESTED, APPROVED, REJECTED, oldestPendingAt }
// Shown only with trainer_applications:view. A 403 hides the card silently.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getApiErrorMessage } from "@/services/apiClient";
import { useStaff } from "@/staff/StaffContext";
import { getCounts, STATUS_ORDER, statusLabel, formatDate } from "./trainerReviewApi";
import styles from "./trainers.module.css";

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function normalize(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  return {
    PENDING: num(r.PENDING),
    CHANGES_REQUESTED: num(r.CHANGES_REQUESTED),
    APPROVED: num(r.APPROVED),
    REJECTED: num(r.REJECTED),
    oldestPendingAt: typeof r.oldestPendingAt === "string" ? r.oldestPendingAt : "",
  };
}

// Pending is the queue's default tab, so its link carries no status.
function queueHref(status) {
  return status === "PENDING"
    ? "/staff/trainer-applications"
    : `/staff/trainer-applications?status=${encodeURIComponent(status)}`;
}

export default function ReviewerSummary() {
  const { loading: staffLoading, can } = useStaff();
  const allowed = !staffLoading && can("trainer_applications:view");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hidden, setHidden] = useState(false);
  const seqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++seqRef.current; // stale-answer guard: only the latest call may write state
    setLoading(true);
    setError("");
    try {
      const raw = await getCounts();
      if (seq !== seqRef.current) return;
      setData(normalize(raw));
      setHidden(false);
    } catch (err) {
      if (seq !== seqRef.current) return;
      if (err?.response?.status === 403) setHidden(true);
      else setError(getApiErrorMessage(err));
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!allowed) return undefined;
    load();
    return () => {
      seqRef.current += 1;
    };
  }, [allowed, load]);

  if (!allowed || hidden) return null;

  return (
    <section className={styles.summaryCard} aria-label="Trainer applications">
      <h2 className={styles.summaryTitle}>Trainer applications</h2>

      {loading && !data ? (
        <div className={styles.tiles} aria-busy="true">
          {STATUS_ORDER.map((s) => (
            <div key={s} className={styles.tileSkel} />
          ))}
        </div>
      ) : error && !data ? (
        <div className={styles.inlineError} role="alert">
          <span>{error}</span>
          <button type="button" className={styles.btnGhost} onClick={load}>
            Retry
          </button>
        </div>
      ) : data ? (
        <div className={styles.tiles}>
          {STATUS_ORDER.map((status) => (
            <Link key={status} href={queueHref(status)} className={styles.tile}>
              <span className={styles.tileValue}>{data[status]}</span>
              <span className={styles.tileLabel}>{statusLabel(status)}</span>
              {status === "PENDING" && data.PENDING > 0 && data.oldestPendingAt ? (
                <span className={styles.tileSub}>oldest waiting since {formatDate(data.oldestPendingAt)}</span>
              ) : null}
            </Link>
          ))}
        </div>
      ) : null}
    </section>
  );
}