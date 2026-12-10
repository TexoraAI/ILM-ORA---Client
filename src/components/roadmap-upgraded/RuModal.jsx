"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/**
 * Shared modal shell for Quiz / Video / Article / PDF modals.
 * Adds what the four inline-styled overlays were missing: Escape to close,
 * background scroll lock, dialog semantics, focus moved into the dialog,
 * and a bottom-sheet layout on phones (see .ru-modal in the CSS).
 *
 * Props: title, onClose, width (px), tall (bool), footer (node),
 *        closeDisabled (bool — e.g. while a save is in flight), children
 */
export default function RuModal({ title, onClose, width = 640, tall = false, footer, closeDisabled = false, children }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = closeDisabled ? null : onClose;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && closeRef.current) closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const prevFocus = document.activeElement;
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      if (prevFocus && typeof prevFocus.focus === "function") prevFocus.focus();
    };
  }, []);

  return (
    <div
      className="ru-modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && closeRef.current) closeRef.current();
      }}
    >
      <div
        ref={dialogRef}
        className={`ru-modal${tall ? " tall" : ""}`}
        style={{ "--ru-modal-w": `${width}px` }}
        role="dialog"
        aria-modal="true"
        aria-label={title || "Dialog"}
        tabIndex={-1}
      >
        <div className="ru-modal-head">
          <h3>{title}</h3>
          <button type="button" className="ru-icon-btn" onClick={onClose} disabled={closeDisabled} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="ru-modal-body">{children}</div>
        {footer && <div className="ru-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
