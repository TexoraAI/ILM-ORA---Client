"use client";

import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

/* -----------------------------------------------------------------------
 * Shared toast/notification system.
 * Every button across the 13 workspace pages that doesn't have a real
 * destination (no modal system, no backend) now calls showToast(...) so
 * clicking it always produces a visible, real result instead of doing
 * nothing. Purely additive — no existing state/logic/markup was removed.
 * ----------------------------------------------------------------------- */

const ToastContext = createContext(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  // showToast("Saved")            -> success toast (green check)
  // showToast("Failed", "error")   -> error toast (red X, stays a little longer)
  const showToast = useCallback((message, type = "success") => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => {
      setToasts((t) => t.filter((toast) => toast.id !== id));
    }, type === "error" ? 5000 : 2600);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div
            className={`toast-item${t.type === "error" ? " is-error" : ""}`}
            key={t.id}
            role={t.type === "error" ? "alert" : undefined}
          >
            {t.type === "error" ? <XCircle size={16} /> : <CheckCircle2 size={16} />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
