"use client";
import { PageContainer, T, CLAUDE_ACCENT, useAutoDarkMode } from "@/design-system";
import { ToastProvider } from "./toast";

// Coral theme variables for every intern screen.
export function useImVars() {
  const mode = useAutoDarkMode() ? "dark" : "light";
  const c = T[mode];
  return { "--im-card": c.cardBg, "--im-border": c.border, "--im-text": c.text, "--im-sub": c.textSub, "--im-accent": CLAUDE_ACCENT, "--im-danger": mode === "dark" ? "#fca5a5" : "#b91c1c" };
}

export default function ImRoot({ children }) {
  const mode = useAutoDarkMode() ? "dark" : "light";
  const c = T[mode];
  const vars = useImVars();
  return (
    <div style={vars} className="min-w-0">
      <ToastProvider>
        <PageContainer mode={mode} pageBg={c.pageBg} textColor={c.text}>
          {children}
        </PageContainer>
      </ToastProvider>
    </div>
  );
}
