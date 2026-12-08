"use client";

// Docked detail / form panel used by the staff list screens (Leads, Trainer applications, Catalog).
// The panel sits next to the list inside the page: no dim layer, no blur. On screens under
// 1024px it becomes a full-screen sheet. It can be resized by dragging its left edge and
// expanded to the full content width. Any dialog opened from inside it stays inside it.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ExternalLink, Maximize2, Minimize2, X } from "lucide-react";
import d from "./dock.module.css";

const MIN_W = 380;

export default function DockLayout({
  open,
  title,
  fullHref,
  onClose,
  renderDock, // (expanded: boolean) => node
  defaultWidth = 560,
  children, // the list
}) {
  const [width, setWidth] = useState(defaultWidth);
  const [expanded, setExpanded] = useState(false);
  const dragRef = useRef(null);

  useEffect(() => {
    if (!open) setExpanded(false);
  }, [open]);

  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current) return;
      const max = Math.min(980, Math.round(window.innerWidth * 0.65));
      setWidth(Math.max(MIN_W, Math.min(max, dragRef.current.w + (dragRef.current.x - e.clientX))));
    };
    const onUp = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const onDragStart = (e) => {
    e.preventDefault();
    dragRef.current = { x: e.clientX, w: width };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  return (
    <div className={`${d.split} ${open && expanded ? d.splitExpanded : ""}`}>
      <div className={d.list}>{children}</div>
      {open ? (
        <aside
          className={`${d.aside} ${expanded ? d.asideExpanded : ""}`}
          style={{ "--dock-w": `${width}px` }}
          aria-label={title}
        >
          <div className={d.grip} onPointerDown={onDragStart} title="Drag to resize" aria-hidden="true">
            <span className={d.gripBar} />
          </div>
          <div className={d.panel}>
            <div className={d.head}>
              <h2 className={d.title}>{title}</h2>
              <div className={d.actions}>
                {fullHref ? (
                  <Link href={fullHref} className={d.iconBtn} aria-label="Open as full page" title="Open as full page">
                    <ExternalLink size={16} aria-hidden="true" />
                  </Link>
                ) : null}
                <button
                  type="button"
                  className={`${d.iconBtn} ${d.expandBtn}`}
                  onClick={() => setExpanded((v) => !v)}
                  aria-label={expanded ? "Collapse panel" : "Expand panel"}
                  title={expanded ? "Collapse panel" : "Expand panel"}
                >
                  {expanded ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
                </button>
                <button type="button" className={d.iconBtn} onClick={onClose} aria-label="Close panel" title="Close panel">
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
            {/* .body is the containing block for any fixed dialog opened inside the panel */}
            <div className={d.body}>
              <div className={d.scroll}>{renderDock(expanded)}</div>
            </div>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
