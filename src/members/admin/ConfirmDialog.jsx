"use client";

// Small reusable modal pieces for the Members hub, plus a few tiny helpers the tabs share
// (kept here because no other new file is allowed): ModalShell, ConfirmDialog, describeError,
// formatDate, normalizeRole, roleLabel, Chip helpers, Pager.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { mapMemberError } from "@/members/messages";
import styles from "./members.module.css";

export const ADMIN_ONLY_MESSAGE = "Only organization admins can manage members.";

// context: "add" | "link" | "cancel" | "remove" | "revoke" | "block" | "list". Returns { message, kind }.
// Recognized server texts (kind "server") are always shown as they are.
export function describeError(error, context) {
  const mapped = mapMemberError(error, context);
  const status = error && error.response ? error.response.status : null;
  if (context === "block" && mapped.kind !== "wrong_address") {
    if (status === 403) {
      return {
        message:
          "You cannot block or unblock this person. Only organization admins can do this, and only for employees and trainers of their own organization.",
        kind: "forbidden",
      };
    }
    if (status === 409) {
      return {
        message: "This account cannot be blocked or unblocked right now. Refresh the list and try again.",
        kind: "conflict",
      };
    }
    if (status === 404) {
      return { message: "This member was not found.", kind: "not_found" };
    }
  }
  if (status === 403 && mapped.kind !== "wrong_address") {
    return { message: ADMIN_ONLY_MESSAGE, kind: "forbidden" };
  }
  if (mapped.kind === "generic") {
    if (context === "add" && status === 400) {
      return {
        message:
          "Please check the email and name. A name is required for a person who does not have an account yet.",
        kind: "bad_request",
      };
    }
    if (context === "link" && status === 409) {
      return {
        message: "No seat is available for this role, or the organization is not active.",
        kind: "conflict",
      };
    }
    if (context === "cancel" && status === 409) {
      return { message: "This invitation can no longer be cancelled.", kind: "conflict" };
    }
    if (context === "remove" && status === 404) {
      return { message: "This member was not found.", kind: "not_found" };
    }
  }
  return mapped;
}

export function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function normalizeRole(role) {
  return String(role == null ? "" : role).replace(/^ROLE_/i, "").toUpperCase();
}

export function roleLabel(role) {
  const r = normalizeRole(role);
  if (r === "STUDENT") return "Employee";
  if (r === "TRAINER") return "Trainer";
  if (r === "TENANT_ADMIN") return "Organization admin";
  if (r === "ADMIN") return "Admin";
  return r ? r.charAt(0) + r.slice(1).toLowerCase().replace(/_/g, " ") : "—";
}

export function RoleChip({ role }) {
  const r = normalizeRole(role);
  const cls =
    r === "STUDENT"
      ? styles.chipStudent
      : r === "TRAINER"
        ? styles.chipTrainer
        : r === "TENANT_ADMIN" || r === "ADMIN"
          ? styles.chipAdmin
          : "";
  return <span className={`${styles.chip} ${cls}`}>{roleLabel(role)}</span>;
}

const STATUS_STYLE = {
  PENDING: ["Pending", "chipWarn"],
  ACCEPTED: ["Accepted", "chipOk"],
  DECLINED: ["Declined", ""],
  CANCELLED: ["Cancelled", ""],
  EXPIRED: ["Expired", ""],
  ACTIVE: ["Active", "chipOk"],
  REVOKED: ["Revoked", "chipBad"],
  USED_UP: ["Used up", ""],
};

export function StatusChip({ status }) {
  const key = String(status == null ? "" : status).toUpperCase();
  const known = STATUS_STYLE[key];
  const label = known ? known[0] : key ? key.charAt(0) + key.slice(1).toLowerCase().replace(/_/g, " ") : "—";
  const cls = known && known[1] ? styles[known[1]] : "";
  return <span className={`${styles.chip} ${cls}`}>{label}</span>;
}

export function Pager({ page, totalPages, totalElements, disabled, onPage }) {
  const pages = Math.max(1, Number(totalPages) || 1);
  return (
    <div className={styles.pager}>
      <span>
        Page {page + 1} of {pages}
        {Number.isFinite(Number(totalElements)) ? ` · ${Number(totalElements)} in total` : ""}
      </span>
      <span className={styles.pagerBtns}>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`}
          disabled={disabled || page <= 0}
          onClick={() => onPage(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`}
          disabled={disabled || page + 1 >= pages}
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </span>
    </div>
  );
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Backdrop + dialog panel in document.body. onEscape / onBackdrop may be undefined (then ignored).
export function ModalShell({ labelledBy, onEscape, onBackdrop, wide, children }) {
  const panelRef = useRef(null);
  const escapeRef = useRef(onEscape);
  escapeRef.current = onEscape;

  useEffect(() => {
    const previous = typeof document !== "undefined" ? document.activeElement : null;
    const panel = panelRef.current;
    if (panel) {
      const first = panel.querySelector("[data-autofocus]") || panel.querySelector(FOCUSABLE) || panel;
      first.focus();
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (escapeRef.current) escapeRef.current();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const nodes = Array.from(panelRef.current.querySelectorAll(FOCUSABLE));
        if (nodes.length === 0) {
          e.preventDefault();
          return;
        }
        const firstNode = nodes[0];
        const lastNode = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === firstNode) {
          e.preventDefault();
          lastNode.focus();
        } else if (!e.shiftKey && document.activeElement === lastNode) {
          e.preventDefault();
          firstNode.focus();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previous && typeof previous.focus === "function") previous.focus();
    };
  }, []);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className={`${styles.themed} ${styles.backdrop}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onBackdrop) onBackdrop();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`${styles.dialog} ${wide ? styles.dialogWide : ""}`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

// Mounted = open. Escape and the backdrop cancel, except while busy.
export default function ConfirmDialog({
  title,
  text,
  note = "",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  busy = false,
  error = "",
  danger = false,
  onConfirm,
  onCancel,
}) {
  return (
    <ModalShell
      labelledBy="members-confirm-title"
      onEscape={busy ? undefined : onCancel}
      onBackdrop={busy ? undefined : onCancel}
    >
      <h2 id="members-confirm-title" className={styles.dialogTitle}>
        {title}
      </h2>
      {text ? <p className={styles.dialogText}>{text}</p> : null}
      {note ? (
        <p className={styles.dialogText} role="note">
          <strong>{note}</strong>
        </p>
      ) : null}
      {error ? (
        <p className={styles.inlineErr} role="alert">
          {error}
        </p>
      ) : null}
      <div className={styles.dialogActions}>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnSecondary}`}
          onClick={onCancel}
          disabled={busy}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          data-autofocus
          className={`${styles.btn} ${danger ? styles.btnDanger : styles.btnPrimary}`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? "Working…" : confirmLabel}
        </button>
      </div>
    </ModalShell>
  );
}
