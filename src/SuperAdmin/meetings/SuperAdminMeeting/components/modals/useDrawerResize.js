"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/* -----------------------------------------------------------------------
 * Shared behaviour for every right-docked, drag-to-resize form panel
 * (WorkspaceModal + the Note Tracker's NtModal). One implementation, so
 * every form in the Workspace opens and resizes exactly the same way.
 *
 *  - DOCKED mode (enough room): the panel sits inside the page, on the right,
 *    and the page content narrows beside it — nothing is covered or dimmed,
 *    exactly like the Featured Programs "Add Program" panel
 *  - OVERLAY mode (phones, small windows): the panel slides over the page
 *  - width is clamped between MIN_WIDTH and the room that is actually available
 *  - dragging uses pointer capture on the handle itself, so there are no
 *    window listeners to leak and mouse / touch / pen all work
 *  - the handle is keyboard accessible (←/→ resize, Home resets)
 *  - the panel starts just below the host app's top bar (measured from
 *    `.workspace-shell`) instead of covering it
 * ----------------------------------------------------------------------- */

export const MIN_WIDTH = 380;
export const MAX_WIDTH_MARGIN = 96; // overlay mode: keep this much of the page visible on the left
const MIN_CONTENT = 340; // dock mode: the page keeps at least this much room next to the panel
const MIN_DOCK_AREA = 840; // below this page width (tablet portrait, phones) panels overlay instead
const KEY_STEP = 24;

/* ---- layout measuring ------------------------------------------------- */

const getShell = () =>
  typeof document === "undefined" ? null : document.querySelector(".workspace-shell");

/** Width of the page area that sits beside the inner Workspace sidebar. */
function measureAvailable(shell) {
  if (!shell) return 0;
  const rect = shell.getBoundingClientRect();
  let sidebar = 0;
  try {
    const cols = getComputedStyle(shell).gridTemplateColumns.split(" ").filter(Boolean);
    if (cols.length > 1) sidebar = parseFloat(cols[0]) || 0;
  } catch {
    /* ignore */
  }
  return Math.max(0, rect.width - sidebar);
}

/** Top (px) of the visible content region: below the host's own header/nav bar. */
function measureTop(shell) {
  if (!shell) return 0;
  let el = shell.parentElement;
  while (el && el !== document.body && el !== document.documentElement) {
    const oy = getComputedStyle(el).overflowY;
    if (oy === "auto" || oy === "scroll") {
      return Math.max(0, Math.round(el.getBoundingClientRect().top));
    }
    el = el.parentElement;
  }
  return Math.max(0, Math.round(shell.getBoundingClientRect().top));
}

/** Distance between the shell's right edge and the viewport's right edge. */
function measureRightGap(shell) {
  if (!shell) return 0;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  return Math.max(0, Math.round(vw - shell.getBoundingClientRect().right));
}

/**
 * Where can the panel go?
 *  docked  → inside the page, content narrows beside it (like Featured Programs)
 *  overlay → not enough room (phones, small windows): slides over the page
 */
function measureLayout() {
  const shell = getShell();
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const avail = measureAvailable(shell);
  const docked = !!shell && avail >= MIN_DOCK_AREA && avail - MIN_WIDTH >= MIN_CONTENT;
  const max = docked
    ? Math.max(MIN_WIDTH, Math.round(avail - MIN_CONTENT))
    : Math.max(MIN_WIDTH, vw - MAX_WIDTH_MARGIN);
  return {
    docked,
    avail,
    max,
    top: measureTop(shell),
    rightGap: measureRightGap(shell),
  };
}

const clampW = (w, max) => Math.round(Math.min(Math.max(w, MIN_WIDTH), max));

/** Docked panels start at roughly half of the page area so both stay usable. */
const startWidth = (wanted, layout) =>
  clampW(layout.docked ? Math.min(wanted, Math.round(layout.avail * 0.5)) : wanted, layout.max);

/* ---- dock registry: reserves room on the page for open docked panels ---- */

const dockStack = [];
function applyDock() {
  const shell = getShell();
  if (!shell) return;
  const top = dockStack[dockStack.length - 1];
  if (top) {
    shell.classList.add("has-drawer");
    shell.style.setProperty("--wm-dock", `${Math.max(0, top.pad)}px`);
    shell.classList.toggle("has-drawer--dragging", !!top.dragging);
  } else {
    shell.classList.remove("has-drawer", "has-drawer--dragging");
    shell.style.removeProperty("--wm-dock");
  }
}

/** Top offset (px) so the panel never hides the host nav bar (kept for compatibility). */
export function useShellTopOffset() {
  const [top, setTop] = useState(() => measureTop(getShell()));
  useEffect(() => {
    const compute = () => setTop(measureTop(getShell()));
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);
  return top;
}

/** Whether the Workspace is currently in dark mode (portaled panels live outside `.workspace-shell`). */
export function useShellIsDark() {
  const [dark, setDark] = useState(() => {
    if (typeof document === "undefined") return false;
    return !!document.querySelector(".workspace-shell.dark");
  });
  useEffect(() => {
    const shell = getShell();
    if (!shell || typeof MutationObserver === "undefined") return undefined;
    const sync = () => setDark(shell.classList.contains("dark"));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(shell, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);
  return dark;
}

export default function useDrawerResize(defaultWidth = 640) {
  const [layout, setLayout] = useState(() => measureLayout());
  const [width, setWidth] = useState(() => startWidth(defaultWidth, measureLayout()));
  const [isDragging, setIsDragging] = useState(false);
  const drag = useRef(null);
  const defaultRef = useRef(defaultWidth);
  defaultRef.current = defaultWidth;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const entry = useRef({ pad: 0, dragging: false });
  entry.current.pad = width - layout.rightGap;
  entry.current.dragging = isDragging;

  // A new default width (prop change) re-seeds the panel.
  useEffect(() => {
    setWidth(startWidth(defaultWidth, layoutRef.current));
  }, [defaultWidth]);

  // Window / device resized or rotated: re-measure and keep the panel inside the page.
  useEffect(() => {
    const onResize = () => {
      const next = measureLayout();
      setLayout(next);
      setWidth((w) => clampW(w, next.max));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Docked: reserve room on the page so content sits beside the panel instead of under it.
  useLayoutEffect(() => {
    const e = entry.current;
    if (!layout.docked) return undefined;
    dockStack.push(e);
    applyDock();
    return () => {
      const i = dockStack.indexOf(e);
      if (i >= 0) dockStack.splice(i, 1);
      applyDock();
    };
  }, [layout.docked]);
  useLayoutEffect(() => {
    if (layout.docked) applyDock();
  }, [width, layout.rightGap, layout.docked, isDragging]);

  // Safety net: never leave the page with a stuck cursor / disabled selection.
  useEffect(
    () => () => {
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    },
    [],
  );

  const endDrag = useCallback(() => {
    drag.current = null;
    setIsDragging(false);
    document.body.style.userSelect = "";
    document.body.style.cursor = "";
  }, []);

  const onPointerDown = useCallback(
    (e) => {
      if (e.button != null && e.button !== 0) return;
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* older browsers: fall back to plain pointer events on the handle */
      }
      drag.current = { startX: e.clientX, startWidth: width };
      setIsDragging(true);
      document.body.style.userSelect = "none";
      document.body.style.cursor = "ew-resize";
    },
    [width],
  );

  const onPointerMove = useCallback((e) => {
    if (!drag.current) return;
    // docked right: dragging left grows the panel
    setWidth(
      clampW(drag.current.startWidth + (drag.current.startX - e.clientX), layoutRef.current.max),
    );
  }, []);

  const onPointerUp = useCallback(
    (e) => {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
      endDrag();
    },
    [endDrag],
  );

  const reset = useCallback(
    () => setWidth(startWidth(defaultRef.current, layoutRef.current)),
    [],
  );

  const onKeyDown = useCallback(
    (e) => {
      const max = layoutRef.current.max;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setWidth((w) => clampW(w + KEY_STEP, max));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setWidth((w) => clampW(w - KEY_STEP, max));
      } else if (e.key === "Home") {
        e.preventDefault();
        reset();
      }
    },
    [reset],
  );

  const handleProps = {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: onPointerUp,
    onLostPointerCapture: endDrag,
    onDoubleClick: reset,
    onKeyDown,
    role: "separator",
    "aria-orientation": "vertical",
    "aria-label": "Drag to resize panel",
    "aria-valuenow": width,
    "aria-valuemin": MIN_WIDTH,
    "aria-valuemax": layout.max,
    tabIndex: 0,
    title: "Drag to resize · double-click to reset",
  };

  return {
    width,
    isDragging,
    handleProps,
    docked: layout.docked,
    top: layout.top,
  };
}
