import DemoRequestForm from "@/public/demo/DemoRequestForm";

export const metadata = {
  title: "Book a Demo – ILM ORA",
  description:
    "Request a personalised ILM ORA demo. Fill in your details and our team will reach out to show you how ILM ORA can work for your organisation.",
  alternates: { canonical: "https://ilmora.texora.ai/request-demo" },
};

export default function RequestDemoPage() {
  return (
    <main
      style={{
        minHeight: "100vh",
        fontFamily: "'Sora','Plus Jakarta Sans',sans-serif",
        padding: "56px 16px 100px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: 680, margin: "0 auto" }}>
        {/* Page heading */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          {/* Badge */}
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

          <h1
            style={{
              fontFamily: "'Plus Jakarta Sans',sans-serif",
              fontSize: "clamp(28px,5vw,44px)",
              fontWeight: 900,
              color: "#1a2340",
              letterSpacing: "-1.5px",
              lineHeight: 1.1,
              margin: "0 0 16px",
            }}
          >
            See ILM ORA{" "}
            <span
              style={{
                background: "linear-gradient(135deg,#f97316,#fb923c)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              in action
            </span>
          </h1>

          <p
            style={{
              fontSize: 15.5,
              color: "#475569",
              lineHeight: 1.75,
              maxWidth: 500,
              margin: "0 auto",
              fontFamily: "'Sora',sans-serif",
              fontWeight: 500,
            }}
          >
            Fill in your details below and one of our team will reach out within
            one business day to arrange a personalised walkthrough.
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
          <DemoRequestForm source="request-demo-page" />
        </div>
      </div>
    </main>
  );
}
