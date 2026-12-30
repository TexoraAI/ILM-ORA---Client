"use client";
// Intern popups only. The shared ResponsiveModal (also used by Trainer) is not changed.
// Why a separate one: ResponsiveModal is portalled to <body>, so the intern --im-* colours did not reach it,
// and its look depends on global CSS classes and the --card variable. This one sets its own colours.
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Button, T, useAutoDarkMode } from "@/design-system";
import { useFocusTrap } from "@/design-system/hooks/useFocusTrap";
import { useLockBodyScroll } from "@/design-system/hooks/useLockBodyScroll";
import { Form } from "./form";
import { useImVars } from "./ImRoot";

export function InternModal({ title, children, onClose, closeOnBackdrop = true }) {
  const [mounted, setMounted] = useState(false);
  const panel = useRef(null);
  const titleId = useId();
  const vars = useImVars();
  const c = T[useAutoDarkMode() ? "dark" : "light"];
  useEffect(() => setMounted(true), []);
  useLockBodyScroll(mounted);
  useFocusTrap(panel, mounted);
  // Start on the first field, if there is one.
  useEffect(() => {
    if (mounted) panel.current?.querySelector("[data-body] :is(input,select,textarea):not([disabled])")?.focus({ preventScroll: true });
  }, [mounted]);
  useEffect(() => {
    if (!mounted) return undefined;
    const onKey = (e) => { if (e.key === "Escape") { e.stopPropagation(); onClose?.(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mounted, onClose]);
  if (!mounted) return null;
  return createPortal(
    <div style={{ ...vars, background: "rgba(0,0,0,0.6)" }} className="fixed inset-0 z-[11000] flex items-end justify-center sm:items-center sm:p-4"
      onPointerDown={(e) => { if (closeOnBackdrop && e.target === e.currentTarget) onClose?.(); }}>
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        style={{ background: c.cardBg, color: c.text, border: `1px solid ${c.border}` }}
        className="flex max-h-[92dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-2xl text-left shadow-2xl outline-none sm:rounded-2xl">
        <div className="flex shrink-0 items-start justify-between gap-3 px-5 pt-4 pb-3">
          <h2 id={titleId} className="m-0 min-w-0 break-words text-lg font-bold">{title}</h2>
          <button type="button" aria-label="Close" onClick={() => onClose?.()} className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-inherit"><X size={18} /></button>
        </div>
        <div data-body className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
      </div>
    </div>,
    document.body
  );
}

// The one dialog for F2-F5. Mount it only while open. It closes itself after a good save.
export function FormDialog({ title, children, onSubmit, onClose, submitLabel, variant, validate, onError }) {
  return (
    <InternModal onClose={onClose} title={title} closeOnBackdrop={false}>
      <Form inDialog submitLabel={submitLabel} variant={variant} validate={validate} onError={onError}
        onSubmit={async () => { await onSubmit(); onClose(); }}
        secondary={(busy) => <Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button>}>
        {children}
      </Form>
    </InternModal>
  );
}
