"use client";

// Docked side panel (same look and behaviour as the Organizations screen):
// sits inside the page next to the list, no dim layer and no blur, drag the left edge to resize,
// expand to full width, and a full-screen sheet under 1024px. Content comes from the page.
import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, X } from "lucide-react";
import styles from "./staffadmin.module.css";

export default function DockPanel({ title, subtitle, expanded, onToggleExpand, onClose, defaultWidth = 480, children }) {
  const [width, setWidth] = useState(defaultWidth);
  const dragRef = useRef(null);

  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current) return;
      const max = Math.min(900, Math.round(window.innerWidth * 0.6));
      setWidth(Math.max(340, Math.min(max, dragRef.current.w + (dragRef.current.x - e.clientX))));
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
    <aside
      className={`${styles.dock} ${expanded ? styles.dockExpanded : ""}`}
      style={{ "--dock-w": `${width}px` }}
      aria-label={title}
    >
      <div className={styles.dockGrip} onPointerDown={onDragStart} title="Drag to resize" aria-hidden="true">
        <span className={styles.dockGripBar} />
      </div>
      <div className={styles.dockPanel}>
        <div className={styles.dockHead}>
          <div className={styles.dockHeadText}>
            <h2 className={styles.dockTitle}>{title}</h2>
            {subtitle ? <div className={styles.dockSub}>{subtitle}</div> : null}
          </div>
          <div className={styles.dockActions}>
            <button
              type="button"
              className={`${styles.dockIconBtn} ${styles.dockExpandBtn}`}
              onClick={onToggleExpand}
              aria-label={expanded ? "Collapse panel" : "Expand panel"}
              title={expanded ? "Collapse panel" : "Expand panel"}
            >
              {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button type="button" className={styles.dockIconBtn} onClick={onClose} aria-label="Close panel" title="Close panel">
              <X size={16} />
            </button>
          </div>
        </div>
        <div className={styles.dockBody}>{children}</div>
      </div>
    </aside>
  );
}
