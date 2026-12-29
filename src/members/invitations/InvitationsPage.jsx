"use client";

// /invitations: pending organization invitations for a logged-in STUDENT or TRAINER without an organization.
import { useCallback, useEffect, useRef, useState } from "react";
import auth from "@/auth";
import { getRoleHomeRoute } from "@/utils/roleHomeRedirect";
import { acceptInvitation, declineInvitation, listMyInvitations } from "@/members/membersApi";
import { mapMemberError } from "@/members/messages";
import { getJoinedTarget, storeLoginResponse } from "@/members/session";
import JoinedPanel from "@/members/join/JoinedPanel";
import WrongAddressNotice from "@/members/WrongAddressNotice";
import styles from "./invitations.module.css";

function roleLabel(role) {
  const r = String(role || "").toUpperCase();
  if (r === "STUDENT") return "Employee";
  if (r === "TRAINER") return "Trainer";
  return "";
}

function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function pauseText(pp) {
  if (!pp || pp.willPause !== true) return "";
  const plan = typeof pp.planName === "string" && pp.planName.trim() ? pp.planName.trim() : "current";
  const n = Number(pp.remainingDays);
  const left = Number.isFinite(n) ? ` (${n} ${n === 1 ? "day" : "days"} left)` : "";
  return `Your ${plan} plan${left} will be paused while you are in this organization. It comes back with the same days if you leave. No refund.`;
}

export default function InvitationsPage() {
  const [home, setHome] = useState("/");
  const [load, setLoad] = useState({ status: "loading", items: [], message: "" }); // loading | ready | error | forbidden
  const reqId = useRef(0);
  const busyRef = useRef(false);
  const [busyId, setBusyId] = useState(null);
  const [confirming, setConfirming] = useState(null); // { id, kind: "accept" | "decline" }
  const [cardErrors, setCardErrors] = useState({});
  const [joined, setJoined] = useState(null);

  useEffect(() => {
    try {
      setHome(getRoleHomeRoute(auth.getCurrentRole()));
    } catch (_) {
      setHome("/");
    }
  }, []);

  const fetchList = useCallback(() => {
    const id = ++reqId.current;
    setLoad((s) => ({ ...s, status: "loading", message: "" }));
    listMyInvitations()
      .then((data) => {
        if (id !== reqId.current) return; // stale answer
        const items = (Array.isArray(data) ? data : []).filter((x) => x && x.id !== undefined && x.id !== null);
        setLoad({ status: "ready", items, message: "" });
      })
      .catch((err) => {
        if (id !== reqId.current) return;
        if (err && err.response && err.response.status === 403) {
          setLoad({ status: "forbidden", items: [], message: "Invitations are not available for this account" });
          return;
        }
        const m = mapMemberError(err, "invitations");
        setLoad({ status: "error", items: [], message: m.message, wrong: m.kind === "wrong_address" });
      });
  }, []);

  useEffect(() => {
    fetchList();
    return () => {
      reqId.current += 1; // ignore answers after unmount
    };
  }, [fetchList]);

  // value: "" (none), a message, or { wrong: true } for the wrong-address notice
  const setCardError = (id, value) => setCardErrors((m) => ({ ...m, [id]: value }));
  const cardErrorValue = (err) => {
    const m = mapMemberError(err, "invitations");
    return m.kind === "wrong_address" ? { wrong: true } : m.message;
  };

  const handleAccept = async (item) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(item.id);
    setCardError(item.id, "");
    try {
      const data = await acceptInvitation(item.id);
      const stored = storeLoginResponse(data);
      const target = stored ? getJoinedTarget(data) : { mode: "tenant", url: "/login" };
      setJoined({ organizationName: item.organizationName, target });
    } catch (err) {
      setCardError(item.id, cardErrorValue(err));
      setConfirming(null);
    } finally {
      busyRef.current = false;
      setBusyId(null);
    }
  };

  const handleDecline = async (item) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(item.id);
    setCardError(item.id, "");
    try {
      await declineInvitation(item.id);
      setLoad((s) => ({ ...s, items: s.items.filter((x) => x.id !== item.id) }));
      setConfirming(null);
    } catch (err) {
      setCardError(item.id, cardErrorValue(err));
      setConfirming(null);
    } finally {
      busyRef.current = false;
      setBusyId(null);
    }
  };

  let content;
  if (joined) {
    content = (
      <div className={styles.joinedCard}>
        <JoinedPanel organizationName={joined.organizationName} target={joined.target} />
      </div>
    );
  } else if (load.status === "loading") {
    content = (
      <div aria-busy="true" role="status" aria-label="Loading invitations">
        {[0, 1].map((i) => (
          <div key={i} className={styles.skelCard} style={{ marginBottom: 14 }}>
            <div className={styles.skel} style={{ width: "55%" }} />
            <div className={styles.skel} style={{ width: "80%" }} />
            <div className={styles.skel} style={{ width: "35%" }} />
          </div>
        ))}
      </div>
    );
  } else if (load.status === "forbidden") {
    content = (
      <div className={styles.state}>
        <p className={styles.stateText}>{load.message}</p>
      </div>
    );
  } else if (load.status === "error") {
    content = (
      <div className={styles.state} role="alert">
        {load.wrong ? <WrongAddressNotice /> : <p className={styles.stateText}>{load.message}</p>}
        <button type="button" className={styles.retry} onClick={fetchList}>Retry</button>
      </div>
    );
  } else if (load.items.length === 0) {
    content = (
      <div className={styles.state}>
        <p className={styles.stateText}>You have no invitations</p>
      </div>
    );
  } else {
    content = (
      <ul className={styles.list}>
        {load.items.map((item) => {
          const rl = roleLabel(item.role);
          const expiry = formatDate(item.expiresAt);
          const pause = pauseText(item.planPause);
          const isBusy = busyId === item.id;
          const conf = confirming && confirming.id === item.id ? confirming.kind : null;
          const org = item.organizationName || "this organization";
          return (
            <li key={String(item.id)} className={styles.card}>
              <h2 className={styles.org}>{org}</h2>
              <p className={styles.meta}>
                {rl && <>Role: {rl}<br /></>}
                {item.invitedByName && <>Invited by {item.invitedByName}<br /></>}
                {expiry && <>Expires on {expiry}</>}
              </p>
              {pause && <p className={styles.pause}>{pause}</p>}
              {cardErrors[item.id] && typeof cardErrors[item.id] === "object" && <WrongAddressNotice />}
              {cardErrors[item.id] && typeof cardErrors[item.id] === "string" && (
                <p className={styles.alert} role="alert">{cardErrors[item.id]}</p>
              )}

              {conf ? (
                <div className={styles.confirm}>
                  <p className={styles.confirmText}>
                    {conf === "accept"
                      ? `Join ${org}${rl ? ` as ${rl}` : ""}?`
                      : `Decline the invitation from ${org}?`}
                  </p>
                  <div className={styles.actions} style={{ marginTop: 0 }}>
                    <button
                      type="button"
                      className={styles.accept}
                      disabled={busyId !== null}
                      onClick={() => (conf === "accept" ? handleAccept(item) : handleDecline(item))}
                    >
                      {isBusy ? "Please wait…" : conf === "accept" ? "Yes, join" : "Yes, decline"}
                    </button>
                    <button type="button" className={styles.decline} disabled={busyId !== null} onClick={() => setConfirming(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.accept}
                    disabled={busyId !== null}
                    onClick={() => {
                      setCardError(item.id, "");
                      setConfirming({ id: item.id, kind: "accept" });
                    }}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    className={styles.decline}
                    disabled={busyId !== null}
                    onClick={() => {
                      setCardError(item.id, "");
                      setConfirming({ id: item.id, kind: "decline" });
                    }}
                  >
                    Decline
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <span className={styles.brand}>
          <span className={styles.brandIlm}>ILM</span>
          <span className={styles.brandOra}>ORA</span>
        </span>
        <a className={styles.back} href={home}>Back to my dashboard</a>
      </header>
      <main className={styles.main}>
        <div className={styles.topRow}>
          <h1 className={styles.title}>Your invitations</h1>
          {!joined && (load.status === "ready" || load.status === "error") && (
            <button type="button" className={styles.refresh} onClick={fetchList} disabled={busyId !== null}>
              Refresh
            </button>
          )}
        </div>
        {content}
      </main>
    </div>
  );
}
