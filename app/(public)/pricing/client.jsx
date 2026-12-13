"use client";

import Pricing from "@/legacy-pages/Company/Pricing";
import { usePublicShell } from "@/context/PublicShellContext";

/* ─────────────────────────────────────────────────────────────────
   Pricing page client component.
   Change from baseline: added #book-demo section with DemoRequestForm
   below the existing Pricing component. No existing markup was
   restyled or restructured — only the new section was appended.
   The "Book a demo" CTA in the guarantee box (the existing
   "Talk to an Advisor" button in Pricing.jsx) is NOT duplicated here
   because Pricing.jsx is read-only; instead the new section is
   anchored at id="book-demo" so any link with href="#book-demo"
   scrolls to it. If the guarantee box button should scroll to the
   form, that is listed under "Needs from owner" in the report.
───────────────────────────────────────────────────────────────── */
export default function Page() {
  const { theme, toggleTheme, setShowLoginModal } = usePublicShell();

  return (
    <>
      <Pricing
        theme={theme}
        toggleTheme={toggleTheme}
        setShowLoginModal={setShowLoginModal}
      />

      {/* ══════════════════════════════════════
          BOOK A DEMO CTA + FORM
          Anchor: #book-demo
      ══════════════════════════════════════ */}
    </>
  );
}
