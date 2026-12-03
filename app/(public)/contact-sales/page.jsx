import DemoRequestForm from "@/public/demo/DemoRequestForm";

export const metadata = {
  title: "Contact Sales – ILM ORA",
  description:
    "Talk to the ILM ORA sales team. Tell us about your organisation and your needs and we will get back to you with plans, pricing and next steps.",
  alternates: { canonical: "https://ilmora.texora.ai/contact-sales" },
};

export default function ContactSalesPage() {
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
              Contact Sales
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
            Talk to{" "}
            <span
              style={{
                background: "linear-gradient(135deg,#f97316,#fb923c)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              our sales team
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
            Tell us a little about your organisation and what you need, and
            we will get back to you with the right plan.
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
          <DemoRequestForm source="contact-sales-page" formType="CONTACT_SALES" />
        </div>
      </div>
    </main>
  );
}
