"use client";

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useShellIsDark } from "./useDrawerResize";

/* Small centred confirmation dialog (used before deleting something). */
export default function ConfirmDialog({
  title = "Are you sure?",
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  busy = false,
  danger = true,
  onConfirm,
  onCancel,
}) {
  const isDark = useShellIsDark();
  const cancelRef = useRef(null);
  const cancelFn = useRef(onCancel);
  cancelFn.current = onCancel;

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") cancelFn.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`wm-confirm-scrim ws-portal${isDark ? " dark" : ""}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel?.();
      }}
    >
      <div
        className="wm-confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="wm-confirm-title"
        aria-describedby="wm-confirm-msg"
      >
        <h3 id="wm-confirm-title">{title}</h3>
        <p id="wm-confirm-msg">{message}</p>
        <div className="wm-confirm-actions">
          <button
            type="button"
            className="btn-ghost"
            ref={cancelRef}
            disabled={busy}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={danger ? "btn-danger" : "btn-primary"}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? "Please wait…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
