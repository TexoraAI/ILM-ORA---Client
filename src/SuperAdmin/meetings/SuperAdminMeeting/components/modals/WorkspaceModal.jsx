"use client";

import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import useDrawerResize, { useShellIsDark } from "./useDrawerResize";

/* -----------------------------------------------------------------------
 * WorkspaceModal — the single reusable panel shell used by every real
 * Workspace form (EventForm, ScheduleForm, EmailComposer, ContactForm,
 * MeetingSetup, JoinMeetingModal, BookingPages, transcript viewer ...).
 *
 * Renders as a right-docked slide-in panel (not a centered popup) with a
 * drag handle on its left edge to resize its width. Resizing logic is
 * shared with the Note Tracker drawer through ./useDrawerResize.
 *
 * Docked mode (default when there is room): the page content narrows and the
 * panel sits beside it, nothing dimmed or covered. Overlay mode only on small
 * screens. The panel is portaled to document.body but starts below the host
 * app's own nav bar (it stays visible), and
 * mirrors the shell's dark mode through the `ws-portal` wrapper because a
 * portal sits outside `.workspace-shell`.
 * ----------------------------------------------------------------------- */

export default function WorkspaceModal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  width = 640,
  closeOnBackdrop = true,
}) {
  const scrimRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const {
    width: panelWidth,
    isDragging,
    handleProps,
    docked,
    top: topOffset,
  } = useDrawerResize(width);
  const isDark = useShellIsDark();

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onCloseRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    // Docked: the page beside the panel stays scrollable and usable.
    const prevOverflow = document.body.style.overflow;
    if (!docked) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      if (!docked) document.body.style.overflow = prevOverflow;
    };
  }, [docked]);

  const handleBackdropMouseDown = (e) => {
    if (!docked && closeOnBackdrop && e.target === scrimRef.current) onClose?.();
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`wm-scrim ws-portal${isDark ? " dark" : ""}${docked ? " wm-scrim--docked" : ""}`}
      ref={scrimRef}
      style={{ "--wm-top": `${topOffset}px` }}
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        className={`wm-panel${isDragging ? " wm-panel--dragging" : ""}`}
        style={{ "--wm-width": `${panelWidth}px` }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wm-modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="wm-resize-handle" {...handleProps}>
          <span className="wm-resize-grip" />
        </div>

        <div className="wm-header">
          <div className="wm-header-text">
            <h2 id="wm-modal-title">{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            type="button"
            className="wm-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="wm-body">{children}</div>
        {footer && <div className="wm-footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
