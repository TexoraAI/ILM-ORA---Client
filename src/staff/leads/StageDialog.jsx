"use client";

// Move stage modal. The choices come from allowedStageTargets (never WON). LOST and DISQUALIFIED ask for a
// loss reason (required) and a note (required when the reason is OTHER); other moves have an optional note.
// A 400 "Missing: ..." answer is shown as a bullet list inside the dialog and the dialog stays open.
//
// This file also exports DialogShell, the modal frame (focus trap, Escape, backdrop, scroll lock) that the
// other F3b dialogs reuse, so no extra shared file is needed.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { getApiErrorMessage } from "@/services/apiClient";
import { moveStage, isConflictError, isStaleConflict, getServerMessage, parseMissingRequirements } from "./leadsApi";
import {
  allowedStageTargets,
  CLOSING_STAGES,
  LOSS_REASON_ORDER,
  lossReasonLabel,
  stageLabel,
} from "./leadConstants";
import shared from "./leads.module.css";
import styles from "./leadDetail.module.css";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const DISCARD_MESSAGE = "Close this form? What you typed will be lost.";
const NOTE_MAX = 500; // LeadStageService: f.multiline("note", 500, false)

// The server names fields in code style; the dialog shows plain words.
const MISSING_WORDS = {
  lossReason: "Loss reason",
  needSummary: "Need summary",
  budgetRange: "Budget range",
  timeline: "Timeline",
  plannedPlan: "Planned plan",
  plannedSeats: "Planned seats",
  nextFollowUpAt: "Next follow-up date",
};

export function describeMissing(item) {
  let text = String(item || "");
  Object.keys(MISSING_WORDS).forEach((key) => {
    text = text.split(key).join(MISSING_WORDS[key]);
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Generic modal frame. children = body content, footer = buttons. Renders a <form> when onSubmit is given.
export function DialogShell({ title, onClose, busy = false, dirty = false, onSubmit, children, footer, wide = false }) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const dialogRef = useRef(null);
  const busyRef = useRef(busy);
  const dirtyRef = useRef(dirty);
  const onCloseRef = useRef(onClose);
  const downOnBackdropRef = useRef(false);
  busyRef.current = busy;
  dirtyRef.current = dirty;
  onCloseRef.current = onClose;

  const requestClose = useCallback(() => {
    if (busyRef.current) return;
    if (dirtyRef.current && !window.confirm(DISCARD_MESSAGE)) return;
    onCloseRef.current();
  }, []);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const root = dialogRef.current;
    if (root) {
      const first = root.querySelector("input:not([disabled]),select:not([disabled]),textarea:not([disabled])");
      if (first) first.focus();
      else root.focus();
    }
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        requestClose();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused && typeof previouslyFocused.focus === "function") previouslyFocused.focus();
    };
  }, [requestClose]);

  const onDialogKeyDown = (e) => {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const nodes = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE)).filter(
      (el) => el.getClientRects().length > 0,
    );
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onBackdropMouseDown = (e) => {
    downOnBackdropRef.current = e.target === e.currentTarget;
  };
  const onBackdropClick = (e) => {
    if (downOnBackdropRef.current && e.target === e.currentTarget) requestClose();
    downOnBackdropRef.current = false;
  };

  const inner = (
    <>
      <div className={shared.dialogBody}>{children}</div>
      <div className={shared.dialogFoot}>{footer}</div>
    </>
  );

  return (
    <div className={shared.backdrop} onMouseDown={onBackdropMouseDown} onClick={onBackdropClick}>
      <div
        ref={dialogRef}
        className={`${shared.dialog} ${wide ? styles.dialogWide : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onDialogKeyDown}
      >
        <div className={shared.dialogHead}>
          <h2 id={titleId} className={shared.dialogTitle}>
            {title}
          </h2>
          <button type="button" className={shared.iconBtn} onClick={requestClose} aria-label="Close">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {onSubmit ? (
          <form onSubmit={onSubmit} noValidate className={shared.dialogForm}>
            {inner}
          </form>
        ) : (
          <div className={shared.dialogForm}>{inner}</div>
        )}
      </div>
    </div>
  );
}

// onDone(): the move worked (the screen reloads the lead). onReload(): the 409 "Reload" button.
export default function StageDialog({ lead, isManager, onClose, onDone, onReload }) {
  const uid = useId();
  const targets = allowedStageTargets(lead?.stage, { isManager });
  const [toStage, setToStage] = useState(targets[0] || "");
  const [lossReason, setLossReason] = useState("");
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [missing, setMissing] = useState([]);
  const [message, setMessage] = useState("");
  const [conflict, setConflict] = useState(false);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const closing = CLOSING_STAGES.includes(toStage);
  const dirty = Boolean(lossReason || note.trim());

  const clearAnswer = () => {
    setMissing([]);
    setMessage("");
    setConflict(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current || !toStage) return;

    const errors = {};
    const trimmedNote = note.trim();
    if (closing && !lossReason) errors.lossReason = "Choose a loss reason";
    if (closing && lossReason === "OTHER" && !trimmedNote) errors.note = "A note is required when the reason is Other";
    if (trimmedNote.length > NOTE_MAX) errors.note = `Note is too long (max ${NOTE_MAX} characters)`;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const body = { toStage };
    if (closing) body.lossReason = lossReason;
    if (trimmedNote) body.note = trimmedNote;

    sendingRef.current = true;
    setSending(true);
    clearAnswer();
    try {
      await moveStage(lead.id, body);
      if (!mountedRef.current) return;
      onDone();
    } catch (err) {
      if (!mountedRef.current) return;
      if (isConflictError(err)) {
        setConflict(isStaleConflict(err));
        setMessage(getServerMessage(err) || getApiErrorMessage(err));
        return;
      }
      const parsed = parseMissingRequirements(err);
      if (parsed.items.length > 0) {
        setMissing(parsed.items);
        return;
      }
      setMessage(parsed.text || getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  if (targets.length === 0) return null;

  return (
    <DialogShell
      title="Move stage"
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button type="submit" className={shared.btnPrimary} disabled={sending || !toStage}>
            {sending ? "Moving…" : "Move stage"}
          </button>
        </>
      }
    >
      <p className={styles.dialogLead}>
        Current stage: <strong>{stageLabel(lead.stage)}</strong>
      </p>

      {conflict ? (
        <div className={shared.dialogError} role="alert">
          <p className={styles.alertText}>{message}</p>
          <button type="button" className={shared.btnGhost} onClick={onReload}>
            Reload
          </button>
        </div>
      ) : null}

      {missing.length > 0 ? (
        <div className={shared.dialogError} role="alert">
          <p className={styles.alertText}>This lead cannot move yet. Still missing:</p>
          <ul className={styles.missingList}>
            {missing.map((item, index) => (
              <li key={`${index}-${item}`}>{describeMissing(item)}</li>
            ))}
          </ul>
          <p className={styles.alertHint}>Nothing was changed. Fix these and try again.</p>
        </div>
      ) : null}

      {!conflict && missing.length === 0 && message ? (
        <div className={shared.dialogError} role="alert">
          {message}
        </div>
      ) : null}

      <div className={styles.formStack}>
        <div className={shared.field}>
          <label htmlFor={`${uid}-to`} className={shared.label}>
            Move to
          </label>
          <select
            id={`${uid}-to`}
            className={shared.input}
            value={toStage}
            onChange={(e) => {
              setToStage(e.target.value);
              setFieldErrors({});
              clearAnswer();
            }}
          >
            {targets.map((t) => (
              <option key={t} value={t}>
                {stageLabel(t)}
              </option>
            ))}
          </select>
        </div>

        {closing ? (
          <div className={shared.field}>
            <label htmlFor={`${uid}-reason`} className={shared.label}>
              Loss reason <span className={shared.req}>*</span>
            </label>
            <select
              id={`${uid}-reason`}
              className={`${shared.input} ${fieldErrors.lossReason ? shared.inputError : ""}`}
              value={lossReason}
              onChange={(e) => {
                setLossReason(e.target.value);
                setFieldErrors((c) => ({ ...c, lossReason: undefined }));
              }}
              aria-required="true"
              aria-invalid={fieldErrors.lossReason ? "true" : undefined}
            >
              <option value="">Choose a reason</option>
              {LOSS_REASON_ORDER.map((r) => (
                <option key={r} value={r}>
                  {lossReasonLabel(r)}
                </option>
              ))}
            </select>
            {fieldErrors.lossReason ? (
              <p className={shared.fieldError} role="alert">
                {fieldErrors.lossReason}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className={shared.field}>
          <label htmlFor={`${uid}-note`} className={shared.label}>
            Note{" "}
            {closing && lossReason === "OTHER" ? (
              <span className={shared.req}>*</span>
            ) : (
              <span className={styles.optional}>(optional)</span>
            )}
          </label>
          <textarea
            id={`${uid}-note`}
            className={`${shared.input} ${shared.textarea} ${fieldErrors.note ? shared.inputError : ""}`}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setFieldErrors((c) => ({ ...c, note: undefined }));
            }}
            rows={3}
            maxLength={NOTE_MAX}
            aria-invalid={fieldErrors.note ? "true" : undefined}
          />
          {fieldErrors.note ? (
            <p className={shared.fieldError} role="alert">
              {fieldErrors.note}
            </p>
          ) : null}
        </div>
      </div>
    </DialogShell>
  );
}
