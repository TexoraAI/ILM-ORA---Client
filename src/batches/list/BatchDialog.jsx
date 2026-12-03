"use client";

// A simple modal dialog for the Batches screen (native elements, no dependency). Escape and the x button
// close it. The page behind does not scroll while it is open, the keyboard focus stays inside, and the focus
// goes back to the element that opened it. Clicking the dark area does NOT close it, so a half-filled form
// is never lost by accident. It never throws, never logs and never stores anything.
import { useEffect, useId, useRef } from "react";
import styles from "./batches.module.css";

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export default function BatchDialog({ title, onClose, children }) {
  const titleId = useId();
  const panelRef = useRef(null);

  useEffect(() => {
    let previous = null;
    let overflow = "";
    try {
      previous = document.activeElement;
      overflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      if (panelRef.current) panelRef.current.focus();
    } catch (ignored) {
      // focus handling is a convenience only
    }
    return () => {
      try {
        document.body.style.overflow = overflow;
        if (previous && typeof previous.focus === "function") previous.focus();
      } catch (ignored) {
        // nothing to restore
      }
    };
  }, []);

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (typeof onClose === "function") onClose();
      return;
    }
    if (e.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll(FOCUSABLE));
    if (items.length === 0) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className={styles.overlay}>
      <div
        ref={panelRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <div className={styles.dialogHead}>
          <h2 id={titleId} className={styles.dialogTitle}>
            {title}
          </h2>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            {"\u00d7"}
          </button>
        </div>
        <div className={styles.dialogBody}>{children}</div>
      </div>
    </div>
  );
}
