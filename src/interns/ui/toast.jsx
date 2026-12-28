"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const ToastContext = createContext(() => {});
// const toast = useToast(); toast("Saved"); toast("Could not save", "error");
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [item, setItem] = useState(null);
  const timer = useRef(null);
  const show = useCallback((message, type = "success") => {
    clearTimeout(timer.current);
    setItem({ message, type });
    timer.current = setTimeout(() => setItem(null), 4000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="fixed bottom-4 left-4 right-4 z-[10000] flex justify-center pointer-events-none">
        {item && (
          <div className={`rounded-lg px-4 py-2 text-sm text-white shadow-lg ${item.type === "error" ? "bg-red-700" : "bg-neutral-800"}`}>{item.message}</div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
