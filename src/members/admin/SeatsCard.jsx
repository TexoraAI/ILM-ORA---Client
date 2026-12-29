"use client";

// Seats summary (students / trainers, pending invitations). Exposes refresh() through its ref.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { getSeats } from "@/members/membersApi";
import { describeError } from "./ConfirmDialog";
import styles from "./members.module.css";

function num(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function readSeat(o) {
  const src = o && typeof o === "object" ? o : {};
  const used = num(src.used) ?? 0;
  const pending = num(src.pending) ?? 0;
  const max = num(src.max);
  const remaining = num(src.remaining) ?? (max !== null ? Math.max(0, max - used - pending) : null);
  return { used, pending, max, remaining };
}

function SeatColumn({ label, seat }) {
  const { used, pending, max, remaining } = seat;
  const full = remaining !== null && remaining <= 0;
  const usedPct = max && max > 0 ? Math.min(100, (used / max) * 100) : 0;
  const pendingPct = max && max > 0 ? Math.min(100 - usedPct, (pending / max) * 100) : 0;
  return (
    <div className={`${styles.seatCol} ${full ? styles.seatColWarn : ""}`}>
      <p className={styles.seatRole}>{label}</p>
      <p className={styles.seatNums}>
        {used}
        <span className={styles.seatNumsMax}> / {max === null ? "—" : max} used</span>
      </p>
      <div
        className={`${styles.bar} ${full ? styles.barFull : ""}`}
        role="progressbar"
        aria-label={`${label} seats used`}
        aria-valuemin={0}
        aria-valuemax={max === null ? undefined : max}
        aria-valuenow={used}
      >
        <div className={styles.barUsed} style={{ width: `${usedPct}%` }} />
        <div className={styles.barPending} style={{ width: `${pendingPct}%` }} />
      </div>
      <div className={styles.seatMeta}>
        <span>Remaining: {remaining === null ? "—" : remaining}</span>
        <span>Pending: {pending}</span>
      </div>
      {full ? (
        <p className={styles.seatWarn} role="status">
          No seats left for {label.toLowerCase()}. New invitations cannot be sent until a seat is free.
        </p>
      ) : null}
    </div>
  );
}

const SeatsCard = forwardRef(function SeatsCard(_props, ref) {
  const [state, setState] = useState({ status: "loading", data: null, message: "" });
  const reqId = useRef(0);

  const load = useCallback(() => {
    const id = ++reqId.current;
    setState((s) => ({ status: s.data ? "ready" : "loading", data: s.data, message: "" }));
    getSeats()
      .then((data) => {
        if (id !== reqId.current) return; // stale answer
        setState({ status: "ready", data: data && typeof data === "object" ? data : {}, message: "" });
      })
      .catch((err) => {
        if (id !== reqId.current) return;
        setState({ status: "error", data: null, message: describeError(err, "list").message });
      });
  }, []);

  useEffect(() => {
    load();
    return () => {
      reqId.current += 1; // ignore answers after unmount
    };
  }, [load]);

  useImperativeHandle(ref, () => ({ refresh: load }), [load]);

  const data = state.data;
  return (
    <section className={styles.card} aria-labelledby="members-seats-title" aria-busy={state.status === "loading"}>
      <div className={styles.seatsHead}>
        <h2 id="members-seats-title" className={styles.seatsTitle}>
          Seats
        </h2>
      </div>
      {state.status === "loading" ? (
        <div aria-hidden="true">
          <div className={styles.skel} />
          <div className={`${styles.skel} ${styles.skelShort}`} />
          <div className={styles.skel} />
        </div>
      ) : null}
      {state.status === "error" ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>{state.message}</p>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`} onClick={load}>
            Retry
          </button>
        </div>
      ) : null}
      {state.status === "ready" && data ? (
        <>
          <div className={styles.seatsGrid}>
            <SeatColumn label="Employees" seat={readSeat(data.students)} />
            <SeatColumn label="Trainers" seat={readSeat(data.trainers)} />
          </div>
          <p className={styles.pendingTotal}>
            Pending invitations in total: <strong>{num(data.pendingInvitations) ?? 0}</strong>. Each pending
            invitation reserves a seat.
          </p>
        </>
      ) : null}
    </section>
  );
});

export default SeatsCard;
