"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// Intern screens only. Other portals have their own toast files.
const ToastContext = createContext(() => {});
// const toast = useToast(); toast("Saved"); toast("Could not save", "error");
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [item, setItem] = useState(null);
  const [mounted, setMounted] = useState(false);
  const timer = useRef(null);
  const show = useCallback((message, type = "success") => {
    clearTimeout(timer.current);
    setItem({ message, type });
    timer.current = setTimeout(() => setItem(null), type === "error" ? 6000 : 4000);
  }, []);
  useEffect(() => { setMounted(true); return () => clearTimeout(timer.current); }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* Top right, on <body>, so no page box or footer can trap it. */}
      {mounted && createPortal(
        <div aria-live="polite" style={{ top: "calc(12px + env(safe-area-inset-top, 0px))" }} className="pointer-events-none fixed right-3 left-3 z-[11001] flex justify-end">
          {item && (
            <div className={`max-w-sm min-w-0 break-words rounded-lg border border-white/15 px-4 py-3 text-sm text-white shadow-lg ${item.type === "error" ? "bg-red-700" : "bg-neutral-800"}`}>{item.message}</div>
          )}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}
