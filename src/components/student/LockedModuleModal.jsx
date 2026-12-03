"use client";

import React, { useEffect, useState } from "react";
import { Lock, X } from "lucide-react";
import { studentOnboardingService } from "@/services/studentOnboardingService";
import { joinWaitlist, leaveWaitlist, getMyWaitlist } from "@/services/waitlistService";
import { getApiErrorMessage } from "@/services/apiClient";
import { ACCESS_CODES, lockMessage } from "@/services/accessError";

const FALLBACK = {
  title: "Unlock the full course",
};

const BODY_TEXT =
  "Free modules are open to everyone enrolled. Request access and our team will get in touch about the locked modules, live classes and mentor support.";

const primaryBtn = { width: "100%", padding: 10, borderRadius: 10, border: "none", background: "linear-gradient(135deg,#7c3aed,#a855f7)", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" };
const disabledBtn = { opacity: 0.6, cursor: "not-allowed" };
const linkBtn = { background: "none", border: "none", padding: 0, color: "#7c3aed", fontSize: 12, textDecoration: "underline", cursor: "pointer" };

const serverOrGenericMessage = (err) => {
  const m = err?.response?.data?.message;
  return typeof m === "string" && m.trim() ? m.trim() : getApiErrorMessage(err);
};

// Props: open, onClose, reasonText (existing); reasonCode, landingCourseId (optional).
// Without landingCourseId, or when reasonCode === "COURSE_INACTIVE", no request
// button is shown.
const LockedModuleModal = ({ open, onClose, reasonText, reasonCode, landingCourseId }) => {
  const [info, setInfo] = useState(null);
  // idle | checking | sending | cancelling
  const [busy, setBusy] = useState("idle");
  // null (no request) | REQUESTED | GRANTED | DECLINED
  const [reqStatus, setReqStatus] = useState(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [justSent, setJustSent] = useState(false);
  const [error, setError] = useState("");

  const hasLanding = landingCourseId !== null && landingCourseId !== undefined && landingCourseId !== "";
  const canRequest = hasLanding && reasonCode !== "COURSE_INACTIVE";

  useEffect(() => {
    if (!open || info) return;
    let alive = true;
    studentOnboardingService
      .getLockInfo()
      .then((res) => alive && setInfo(res?.data || FALLBACK))
      .catch(() => alive && setInfo(FALLBACK));
    return () => {
      alive = false;
    };
  }, [open, info]);

  // On open: read my request status for this course (REQUESTED, GRANTED, DECLINED or none).
  useEffect(() => {
    setError("");
    setJustSent(false);
    setReqStatus(null);
    setDecisionNote("");
    if (!open || !canRequest) {
      setBusy("idle");
      return;
    }
    let alive = true;
    setBusy("checking");
    getMyWaitlist()
      .then((res) => {
        if (!alive) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        const mine = list.find((w) => String(w?.landingCourseId) === String(landingCourseId));
        if (mine) {
          setReqStatus(mine.status || "REQUESTED");
          setDecisionNote(typeof mine.decisionNote === "string" ? mine.decisionNote : "");
        }
        setBusy("idle");
      })
      .catch(() => alive && setBusy("idle"));
    return () => {
      alive = false;
    };
  }, [open, canRequest, landingCourseId]);

  // "Request access" and "Request again" both join; the server answers with the new status.
  const handleRequest = async () => {
    setError("");
    setBusy("sending");
    try {
      const res = await joinWaitlist(landingCourseId);
      const next = res?.data?.status || "REQUESTED";
      setReqStatus(next);
      setDecisionNote("");
      setJustSent(next === "REQUESTED");
    } catch (err) {
      setError(serverOrGenericMessage(err));
    } finally {
      setBusy("idle");
    }
  };

  const handleCancel = async () => {
    setError("");
    setBusy("cancelling");
    try {
      await leaveWaitlist(landingCourseId);
      setJustSent(false);
      setReqStatus(null);
      setDecisionNote("");
    } catch (err) {
      setError(serverOrGenericMessage(err));
    } finally {
      setBusy("idle");
    }
  };

  const handleReload = () => {
    window.location.reload();
  };

  if (!open) return null;
  const d = info || FALLBACK;
  // C-4: for MODULE_LOCKED / NOT_ENROLLED / COURSE_INACTIVE the text follows the reason code and any
  // conflicting server text ("Join a batch" in the lock-info title or in reasonText) is ignored.
  const isAccessCode = ACCESS_CODES.includes(reasonCode);
  const shownReason = lockMessage(reasonCode, reasonText);
  const rawTitle = d.title || FALLBACK.title;
  const shownTitle = isAccessCode && /join\s+a\s+batch/i.test(String(rawTitle)) ? FALLBACK.title : rawTitle;
  const sending = busy === "sending";
  const cancelling = busy === "cancelling";
  const checking = busy === "checking";

  return (
    <div
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 10002, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{ background: "#fff", color: "#1f1e1b", borderRadius: 16, padding: 24, maxWidth: 420, width: "100%", position: "relative", boxShadow: "0 20px 50px rgba(0,0,0,0.25)" }}
      >
        <button onClick={onClose} aria-label="Close" style={{ position: "absolute", top: 12, right: 12, background: "none", border: "none", cursor: "pointer" }}>
          <X size={16} />
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <Lock size={18} color="#7c3aed" />
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{shownTitle}</h3>
        </div>
        {shownReason && <p style={{ margin: "0 0 8px", fontSize: 12, color: "#6b7280" }}>{shownReason}</p>}

        {canRequest ? (
          <>
            {reqStatus === "GRANTED" ? (
              <>
                <p style={{ margin: "0 0 18px", fontSize: 13.5, lineHeight: 1.5, color: "#15803d", fontWeight: 600 }}>
                  Access granted. Reload the course to open your modules.
                </p>
                <button onClick={handleReload} style={primaryBtn}>
                  Reload
                </button>
              </>
            ) : reqStatus === "DECLINED" ? (
              <>
                <p style={{ margin: "0 0 8px", fontSize: 13.5, lineHeight: 1.5, color: "#b91c1c", fontWeight: 600 }}>
                  Your request was declined.
                </p>
                {decisionNote && (
                  <p style={{ margin: "0 0 18px", fontSize: 13, lineHeight: 1.5, color: "#4b5563" }}>{decisionNote}</p>
                )}
                {!decisionNote && <div style={{ height: 10 }} />}
                <button
                  onClick={handleRequest}
                  disabled={sending}
                  style={{ ...primaryBtn, ...(sending ? disabledBtn : null) }}
                >
                  {sending ? "Sending..." : "Request again"}
                </button>
              </>
            ) : (
              <>
                <p style={{ margin: "0 0 18px", fontSize: 13.5, lineHeight: 1.5 }}>{BODY_TEXT}</p>
                <button
                  onClick={handleRequest}
                  disabled={checking || sending || reqStatus === "REQUESTED" || cancelling}
                  style={{ ...primaryBtn, ...(checking || sending || reqStatus === "REQUESTED" || cancelling ? disabledBtn : null) }}
                >
                  {sending ? "Sending..." : reqStatus === "REQUESTED" ? "Request sent" : "Request access"}
                </button>
                {reqStatus === "REQUESTED" && (
                  <div style={{ marginTop: 10, textAlign: "center" }}>
                    {justSent && (
                      <p style={{ margin: "0 0 6px", fontSize: 12.5, color: "#15803d" }}>
                        Request sent. Our team will contact you.
                      </p>
                    )}
                    <button onClick={handleCancel} disabled={cancelling} style={{ ...linkBtn, ...(cancelling ? disabledBtn : null) }}>
                      {cancelling ? "Cancelling..." : "Cancel request"}
                    </button>
                  </div>
                )}
              </>
            )}
            {error && (
              <p role="alert" style={{ margin: "10px 0 0", fontSize: 12.5, color: "#b91c1c", textAlign: "center" }}>
                {error}
              </p>
            )}
          </>
        ) : (
          <>
            {reasonCode !== "COURSE_INACTIVE" && (
              <p style={{ margin: "0 0 18px", fontSize: 13.5, lineHeight: 1.5 }}>
                Contact your administrator to get access.
              </p>
            )}
            {reasonCode === "COURSE_INACTIVE" && <div style={{ height: 10 }} />}
            <button onClick={onClose} style={primaryBtn}>
              Close
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default LockedModuleModal;
