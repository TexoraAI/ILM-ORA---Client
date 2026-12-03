"use client";

import Pricing from "@/legacy-pages/Company/Pricing";
import { usePublicShell } from "@/context/PublicShellContext";
import DemoRequestForm from "@/public/demo/DemoRequestForm";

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
      <section
        id="book-demo"
        style={{
          fontFamily: "'Sora','Plus Jakarta Sans',sans-serif",
          padding: "72px 16px 100px",
          scrollMarginTop: 72,
        }}
        aria-labelledby="book-demo-heading"
      >
        <div style={{ maxWidth: 680, margin: "0 auto" }}>
          {/* Section heading */}
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 9,
                padding: "8px 22px",
                borderRadius: 999,
                background: "#fff3e8",
                border: "1.5px solid #fcd4a8",
                marginBottom: 24,
              }}
            >
              <div
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  background: "#f97316",
                }}
              />
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: "#f97316",
                  fontFamily: "'Plus Jakarta Sans',sans-serif",
                  letterSpacing: "0.07em",
                  textTransform: "uppercase",
                }}
              >
                Book a Demo
              </span>
            </div>

            <h2
              id="book-demo-heading"
              style={{
                fontFamily: "'Plus Jakarta Sans',sans-serif",
                fontSize: "clamp(26px,4vw,38px)",
                fontWeight: 900,
                color: "#1a2340",
                letterSpacing: "-1px",
                lineHeight: 1.12,
                margin: "0 0 14px",
              }}
            >
              Want to see ILM ORA{" "}
              <span
                style={{
                  background: "linear-gradient(135deg,#f97316,#fb923c)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                for your team?
              </span>
            </h2>

            <p
              style={{
                fontSize: 15.5,
                color: "#475569",
                lineHeight: 1.75,
                maxWidth: 480,
                margin: "0 auto",
                fontFamily: "'Sora',sans-serif",
                fontWeight: 500,
              }}
            >
              Tell us about your organisation and we'll arrange a personalised
              walkthrough — usually within one business day.
            </p>
          </div>

          {/* Form card */}
          <div
            style={{
              background: "#ffffff",
              border: "1.5px solid #e5d9c8",
              borderRadius: 20,
              padding: "40px 36px",
              boxShadow: "0 8px 32px rgba(26,35,64,0.06)",
            }}
          >
            <DemoRequestForm source="pricing-page" />
          </div>
        </div>
      </section>
    </>
  );
}
