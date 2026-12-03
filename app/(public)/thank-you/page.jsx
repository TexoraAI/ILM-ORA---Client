import Link from "next/link";

// Confirmation page shown after a public form is sent.
// Not for search engines. The address carries only ?type=demo or ?type=contact,
// never any personal data.
export const metadata = {
  title: "Thank you – ILM ORA",
  description: "We received your message. Our team will contact you soon.",
  robots: { index: false, follow: false },
};

const MESSAGES = {
  demo: "Thanks, we received your demo request. Our team will contact you soon.",
  contact: "Thanks, we received your message. Our team will contact you soon.",
};
const GENERIC_MESSAGE = "Thanks, we received your request. Our team will contact you soon.";

// The type is read from the page's searchParams prop on the server, so no
// client hook (useSearchParams) is used and no Suspense boundary is needed.
export default function ThankYouPage({ searchParams }) {
  const raw = searchParams?.type;
  const type = Array.isArray(raw) ? raw[0] : raw;
  const message =
    type === "demo" || type === "contact" ? MESSAGES[type] : GENERIC_MESSAGE;

  const linkStyle = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "13px 26px",
    borderRadius: 12,
    fontWeight: 700,
    fontSize: 14,
    fontFamily: "'Plus Jakarta Sans',sans-serif",
    textDecoration: "none",
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        fontFamily: "'Sora','Plus Jakarta Sans',sans-serif",
        padding: "72px 16px 100px",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          maxWidth: 560,
          margin: "0 auto",
          textAlign: "center",
          background: "#ffffff",
          border: "1.5px solid #e5d9c8",
          borderRadius: 20,
          padding: "48px 32px",
          boxShadow: "0 8px 32px rgba(26,35,64,0.06)",
        }}
      >
        <div aria-hidden="true" style={{ fontSize: 44, marginBottom: 16 }}>
          🎉
        </div>
        <h1
          style={{
            fontFamily: "'Plus Jakarta Sans',sans-serif",
            fontSize: "clamp(26px,4.5vw,36px)",
            fontWeight: 900,
            color: "#1a2340",
            letterSpacing: "-1px",
            lineHeight: 1.15,
            margin: "0 0 14px",
          }}
        >
          Thank you
        </h1>
        <p
          role="status"
          style={{
            fontSize: 16,
            color: "#475569",
            lineHeight: 1.75,
            margin: "0 auto 32px",
            maxWidth: 440,
            fontWeight: 500,
          }}
        >
          {message}
        </p>
        <div
          style={{
            display: "flex",
            gap: 12,
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <Link
            href="/"
            style={{
              ...linkStyle,
              background: "linear-gradient(135deg,#f97316,#fb923c)",
              color: "#ffffff",
              border: "1.5px solid transparent",
            }}
          >
            Back to home
          </Link>
          <Link
            href="/pricing"
            style={{
              ...linkStyle,
              background: "transparent",
              color: "#1a2340",
              border: "1.5px solid #e5d9c8",
            }}
          >
            View pricing
          </Link>
        </div>
      </div>
    </main>
  );
}
