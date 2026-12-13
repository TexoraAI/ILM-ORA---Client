"use client";

import { useState, useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "@/lib/routerCompat";
import PublicLayout from "../Landing/components/PublicLayout";
import { Zap, Check, X, ShieldCheck, Lock, RotateCcw, Award, GraduationCap, ArrowRight } from "lucide-react";

/* ── Design tokens ── */
/* Brand/accent colors stay fixed across both themes */
const BRAND = {
  navy:    "#1a2340",
  orange:  "#f97316",
  orangeD: "#ea580c",
  orangeL: "#fff3e8",
  orangeB: "#fcd4a8",
  green:   "#16a34a",
  indigo:  "#6366f1",
  white:   "#ffffff",
};

/* Surface/text colors change with the theme toggle.
   Light = white page with a light grid, Dark = homepage-style near-black.
   `sub` = sub-heading colour. */
const THEMES = {
  light: {
    bg:      "#ffffff",
    grid:    "rgba(100,116,139,0.2)",
    cream2:  "#f6f3ee",
    surface: "#ffffff",
    heading: "#1a2340",
    text:    "#334155",
    muted:   "#5b6475",
    muted2:  "#8a93a6",
    sub:     "#5b6475",
    border:  "#e9e5df",
    borderM: "#d9d3c9",
  },
  dark: {
    bg:      "#0d1017",
    grid:    "rgba(255,255,255,0.04)",
    cream2:  "#10141c",
    surface: "#141821",
    heading: "#ffffff",
    text:    "#e2e8f0",
    muted:   "#a7b0c0",
    muted2:  "#8b93a6",
    sub:     "#c7d0e0",
    border:  "#232936",
    borderM: "#2c3345",
  },
};

function buildStyles(T) {
  return `
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');

/* Scoped to .pricing-page only so nothing leaks into PublicLayout's navbar/footer */
.pricing-page, .pricing-page *, .pricing-page *::before, .pricing-page *::after { box-sizing: border-box; }
.pricing-page { --wrap: 1100px; }
.pricing-page {
  background-color: ${T.bg};
  background-image:
    linear-gradient(${T.grid} 1px, transparent 1px),
    linear-gradient(90deg, ${T.grid} 1px, transparent 1px);
  background-size: 48px 48px;
  -webkit-font-smoothing: antialiased;
}
.pricing-page ::-webkit-scrollbar { width: 4px; }
.pricing-page ::-webkit-scrollbar-track { background: ${T.cream2}; }
.pricing-page ::-webkit-scrollbar-thumb { background: ${T.orange}80; border-radius: 4px; }
.pricing-page a { text-decoration: none; transition: color 0.18s; }

@keyframes fadeUp { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0); } }
@keyframes blink  { 0%,100% { opacity:1; } 50% { opacity:0.35; } }

/* ── Full-width compact panel (hero + FAQ header) ── */
.pricing-page .hero-panel {
  background: ${T.surface};
  border-top: 1px solid ${T.border}; border-bottom: 1px solid ${T.border};
  border-radius: 0; width: 100%;
  padding: 26px max(24px, calc((100% - var(--wrap)) / 2 + 24px));
}

/* ── Pricing card ── */
.pricing-card {
  background: ${T.surface}; border: 1px solid ${T.border};
  border-radius: 18px; padding: 34px 28px;
  position: relative;
  transition: transform 0.25s, box-shadow 0.25s, border-color 0.25s;
}
.pricing-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 16px 40px rgba(26,35,64,0.08);
  border-color: rgba(249,115,22,0.4);
}
.pricing-card.popular { background: ${BRAND.navy}; border-color: ${BRAND.navy}; }
.pricing-card.popular:hover { border-color: ${BRAND.orange}; }

/* ── FAQ ── */
.faq-card {
  background: ${T.surface}; border: 1px solid ${T.border};
  border-radius: 14px; margin-bottom: 10px; overflow: hidden;
  cursor: pointer; transition: border-color 0.2s, box-shadow 0.2s;
}
.faq-card:hover { border-color: rgba(249,115,22,0.35); box-shadow: 0 4px 18px rgba(0,0,0,0.05); }
.faq-card.open  { border-color: rgba(249,115,22,0.45); box-shadow: 0 6px 24px rgba(249,115,22,0.08); }

/* Responsive: big desktop / Mac -> laptop -> iPad -> iPad mini -> phones (iPhone, Pixel, small) */
@media(min-width:1600px){ .pricing-page { --wrap: 1280px; } }
@media(min-width:2200px){ .pricing-page { --wrap: 1480px; } }
@media(max-width:1200px){ .pricing-cards-container { padding: 28px 24px 32px !important; } }
@media(max-width:960px){
  .cards-grid { grid-template-columns: repeat(2,1fr) !important; gap: 28px 20px !important; }
  .cards-grid > .pricing-card:last-child:nth-child(odd) { grid-column: 1 / -1; justify-self: center; width: calc(50% - 10px); }
}
@media(max-width:820px){
  .guarantee-box { margin: 0 20px 28px !important; padding: 36px 24px !important; }
  .faq-section { padding: 20px 20px 40px !important; }
}
@media(max-width:700px){
  .cards-grid { grid-template-columns: 1fr !important; max-width: 480px; margin-left: auto !important; margin-right: auto !important; }
  .cards-grid > .pricing-card:last-child:nth-child(odd) { width: 100%; }
  .pricing-cards-container { padding: 24px 16px 28px !important; }
  .pricing-page .hero-panel { padding: 18px 16px; }
  .billing-toggle { flex-wrap: wrap; justify-content: center; }
}
@media(max-width:480px){
  .role-chip { padding: 7px 14px !important; font-size: 12px !important; }
  .pricing-card { padding: 28px 22px !important; }
  .price-amount { font-size: 36px !important; }
  .guarantee-box { padding: 30px 18px !important; margin: 0 16px 28px !important; border-radius: 18px !important; }
  .faq-section { padding: 16px 16px 36px !important; }
  .trust-strip span { font-size: 12px !important; padding: 7px 12px !important; }
  .toast-el { max-width: calc(100vw - 32px) !important; white-space: normal !important; text-align: center !important; }
}
@media(max-width:360px){
  .pricing-card { padding: 24px 18px !important; }
  .price-amount { font-size: 32px !important; }
  .pricing-page .hero-panel { padding: 16px 14px; }
}
`;
}

const studentPlans = [
  {
    id: "student-starter", name: "Starter", monthlyPrice: 0, annualPrice: 0,
    period: "Free forever",
    desc: "Perfect for exploring ILM ORA and getting a feel for our platform.",
    cta: "Get Started Free", ctaType: "outline", popular: false, accentColor: BRAND.green,
    features: [
      { text: "Access to 3 free courses",       included: true  },
      { text: "Community forum access",          included: true  },
      { text: "Weekly live Q&A sessions",        included: true  },
      { text: "Basic learning path",             included: true  },
      { text: "Mentor 1-on-1 sessions",          included: false },
      { text: "Certificate of completion",       included: false },
      { text: "Career support & resume review",  included: false },
    ],
  },
  {
    id: "student-pro", name: "Pro Learner", monthlyPrice: 1499, annualPrice: 999,
    period: "/month · billed as shown",
    desc: "For professionals serious about mastering Product, Design, Growth & Marketing.",
    cta: "Start Learning →", ctaType: "primary", popular: true, accentColor: BRAND.orange,
    features: [
      { text: "Full course library (50+ courses)", included: true  },
      { text: "Live cohort-based learning",        included: true  },
      { text: "2 mentor sessions/month",           included: true  },
      { text: "Certificate of completion",         included: true  },
      { text: "Priority community access",         included: true  },
      { text: "Downloadable resources",            included: true  },
      { text: "Dedicated career coach",            included: false },
    ],
  },
  {
    id: "student-elite", name: "Elite", monthlyPrice: 3999, annualPrice: 2799,
    period: "/month · billed as shown",
    desc: "For those who want industry-expert mentorship and guaranteed career outcomes.",
    cta: "Go Elite →", ctaType: "navy", popular: false, accentColor: BRAND.indigo,
    features: [
      { text: "Everything in Pro Learner",    included: true },
      { text: "Unlimited mentor sessions",    included: true },
      { text: "Dedicated career coach",       included: true },
      { text: "Resume & LinkedIn review",     included: true },
      { text: "Mock interviews with experts", included: true },
      { text: "Job referral network access",  included: true },
      { text: "1-year placement support",     included: true },
    ],
  },
];

const trainerPlans = [
  {
    id: "trainer-basic", name: "Trainer Basic", monthlyPrice: 0, annualPrice: 0,
    period: "Free forever",
    desc: "Get started teaching on ILM ORA with essential tools.",
    cta: "Get Started Free", ctaType: "outline", popular: false, accentColor: BRAND.green,
    features: [
      { text: "Create up to 2 batches",        included: true  },
      { text: "Basic attendance & reports",    included: true  },
      { text: "Community support",             included: true  },
      { text: "Upload recorded classes",       included: true  },
      { text: "AI Companion for content",      included: false },
      { text: "Live session analytics",        included: false },
      { text: "Payout priority processing",    included: false },
    ],
  },
  {
    id: "trainer-elite", name: "Trainer Elite", monthlyPrice: 1299, annualPrice: 899,
    period: "/month · billed as shown",
    desc: "For trainers who want to scale batches and earnings with AI tools.",
    cta: "Go Elite →", ctaType: "primary", popular: true, accentColor: BRAND.orange,
    features: [
      { text: "Unlimited batches",                 included: true },
      { text: "AI Companion for content & quiz",   included: true },
      { text: "Advanced performance analytics",    included: true },
      { text: "Live session tools & recordings",   included: true },
      { text: "Priority payouts",                  included: true },
      { text: "Skill map builder",                 included: true },
      { text: "Dedicated trainer success manager", included: false },
    ],
  },
  {
    id: "trainer-pro-plus", name: "Trainer Pro+", monthlyPrice: 2999, annualPrice: 2099,
    period: "/month · billed as shown",
    desc: "For top trainers running multiple cohorts with a dedicated success manager.",
    cta: "Go Pro+ →", ctaType: "navy", popular: false, accentColor: BRAND.indigo,
    features: [
      { text: "Everything in Trainer Elite",       included: true },
      { text: "Dedicated trainer success manager", included: true },
      { text: "Co-marketing & featured placement", included: true },
      { text: "Custom branded classroom",          included: true },
      { text: "Early access to new tools",         included: true },
      { text: "Highest revenue share tier",        included: true },
      { text: "1-on-1 strategy sessions",          included: true },
    ],
  },
];

const businessPlans = [
  {
    id: "business-starter", name: "Business Starter", monthlyPrice: 0, annualPrice: 0,
    period: "Free forever",
    desc: "Try ILM ORA for Business with a small team before scaling up.",
    cta: "Get Started Free", ctaType: "outline", popular: false, accentColor: BRAND.green,
    features: [
      { text: "Up to 10 employee seats",     included: true  },
      { text: "Basic org dashboard",         included: true  },
      { text: "Assign from course catalog",  included: true  },
      { text: "Email support",               included: true  },
      { text: "Advanced analytics & ROI",    included: false },
      { text: "Multiple branches",           included: false },
      { text: "Dedicated account manager",   included: false },
    ],
  },
  {
    id: "business-pro", name: "Business Pro", monthlyPrice: 8999, annualPrice: 6299,
    period: "/month · billed as shown",
    desc: "For growing organizations training teams across departments.",
    cta: "Go Pro →", ctaType: "primary", popular: true, accentColor: BRAND.orange,
    features: [
      { text: "Up to 200 employee seats",          included: true },
      { text: "Advanced analytics & ROI tracking", included: true },
      { text: "Multiple branches & departments",   included: true },
      { text: "Bulk batch creation",               included: true },
      { text: "Priority support",                  included: true },
      { text: "Custom reports for leadership",     included: true },
      { text: "Dedicated account manager",         included: false },
    ],
  },
  {
    id: "business-enterprise", name: "Enterprise", monthlyPrice: 24999, annualPrice: 17499,
    period: "/month · billed as shown",
    desc: "For large enterprises needing unlimited scale and dedicated support.",
    cta: "Contact Sales →", ctaType: "navy", popular: false, accentColor: BRAND.indigo,
    features: [
      { text: "Unlimited employee seats",         included: true },
      { text: "Unlimited branches & departments", included: true },
      { text: "Dedicated account manager",        included: true },
      { text: "Custom integrations & SSO",        included: true },
      { text: "SLA-backed priority support",      included: true },
      { text: "Co-branded certification programs",included: true },
      { text: "Quarterly business reviews",       included: true },
    ],
  },
];

const partnershipPlans = [
  {
    id: "partnership-starter", name: "Partner Starter", monthlyPrice: 0, annualPrice: 0,
    period: "Free forever",
    desc: "Explore co-branded partnership opportunities with ILM ORA.",
    cta: "Get Started Free", ctaType: "outline", popular: false, accentColor: BRAND.green,
    features: [
      { text: "1 active partnership program",  included: true  },
      { text: "Basic lead tracking",           included: true  },
      { text: "Co-branded course (1)",         included: true  },
      { text: "Community support",             included: true  },
      { text: "Revenue sharing dashboard",     included: false },
      { text: "Marketing co-promotion",        included: false },
      { text: "Dedicated partnership manager", included: false },
    ],
  },
  {
    id: "partnership-growth", name: "Partner Growth", monthlyPrice: 4999, annualPrice: 3499,
    period: "/month · billed as shown",
    desc: "For partners actively growing leads, co-branded courses and revenue.",
    cta: "Grow With Us →", ctaType: "primary", popular: true, accentColor: BRAND.orange,
    features: [
      { text: "Up to 5 active programs",        included: true },
      { text: "Full revenue sharing dashboard", included: true },
      { text: "Co-branded courses (up to 5)",   included: true },
      { text: "Lead pipeline & reports",        included: true },
      { text: "Marketing co-promotion",         included: true },
      { text: "Priority certification issuance",included: true },
      { text: "Dedicated partnership manager",  included: false },
    ],
  },
  {
    id: "partnership-elite", name: "Partner Elite", monthlyPrice: 12999, annualPrice: 8999,
    period: "/month · billed as shown",
    desc: "For strategic partners running large-scale joint certification programs.",
    cta: "Go Elite →", ctaType: "navy", popular: false, accentColor: BRAND.indigo,
    features: [
      { text: "Unlimited active programs",     included: true },
      { text: "Unlimited co-branded courses",  included: true },
      { text: "Dedicated partnership manager", included: true },
      { text: "Highest revenue share tier",    included: true },
      { text: "Featured placement on ILM ORA", included: true },
      { text: "Joint marketing campaigns",     included: true },
      { text: "Quarterly strategy reviews",    included: true },
    ],
  },
];

const PLAN_SETS = {
  student:     { label: "Student",     plans: studentPlans },
  trainer:     { label: "Trainer",     plans: trainerPlans },
  business:    { label: "Business",    plans: businessPlans },
  partnership: { label: "Partnership", plans: partnershipPlans },
};
export { PLAN_SETS };

const faqs = [
  { q: "Can I switch plans anytime?", a: "Yes! You can upgrade or downgrade your plan at any time from your account settings. Changes take effect from your next billing cycle." },
  { q: "Are the courses taught in Hindi or English?", a: "Our courses are available in both Hindi and English. Each course listing clearly indicates the language of instruction so you can choose what suits you best." },
  { q: "What payment methods are accepted?", a: "We accept UPI, Debit/Credit cards, Net Banking, and EMI options via Razorpay. All payments are secured with 256-bit SSL encryption." },
  { q: "Do I get lifetime access to course content?", a: "Pro and Elite subscribers have access to all content as long as their subscription is active. Certificates earned remain yours permanently even after cancellation." },
  { q: "Is there a student discount available?", a: "Yes! Students with a valid .edu email or college ID can get an additional 20% off on Pro and Elite plans. Contact our support team to apply the discount." },
];

function CtaLabel({ cta }) {
  const hasArrow = /→\s*$/.test(cta);
  return (
    <>
      {cta.replace(/\s*→\s*$/, "")}
      {hasArrow && <ArrowRight size={15} />}
    </>
  );
}

const TRUST = [
  { icon: Lock,          text: "Secure Payments via Razorpay" },
  { icon: RotateCcw,     text: "7-Day Money-Back Guarantee" },
  { icon: Award,         text: "Certificate Included" },
  { icon: GraduationCap, text: "Learn at Your Own Pace" },
];

const fmt = (n) => (n === 0 ? "0" : n.toLocaleString("en-IN"));

export default function Pricing({ theme, toggleTheme, setShowLoginModal }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const [isAnnual, setIsAnnual] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [viewRole, setViewRole] = useState(null);
  const [toast, setToast] = useState({ msg: "", show: false });

  const isDarkTheme = theme === "dark";
  const T = { ...BRAND, ...THEMES[isDarkTheme ? "dark" : "light"] };
  const STYLES = buildStyles(T);

  /* Resolve which plan-set to show based on logged-in user's role */
  const storedRole = (
    (typeof window !== "undefined" ? localStorage.getItem("role") : null) || "student"
  ).toLowerCase();
  const roleKey = ["tenant_admin", "admin", "business"].includes(storedRole)
    ? "business"
    : ["trainer"].includes(storedRole)
      ? "trainer"
      : ["partnership"].includes(storedRole)
        ? "partnership"
        : "student";
  const activePlanSet = PLAN_SETS[viewRole || roleKey];
  const plans = activePlanSet.plans;

  const showToast = (msg) => {
    setToast({ msg, show: true });
    setTimeout(() => setToast((t) => ({ ...t, show: false })), 2400);
  };

  const handleChoosePlan = (plan) => {
    // TODO: replace with a real API call, e.g. userService.selectPlan(plan.id)
    localStorage.setItem("selectedPlan", plan.id);
    showToast(`"${plan.name}" selected!`);

    if (returnTo) {
      setTimeout(() => navigate(returnTo), 700);
      return;
    }

    const isLoggedIn = !!localStorage.getItem("lms_token");
    if (!isLoggedIn && typeof setShowLoginModal === "function") {
      setShowLoginModal(true);
    } else if (!isLoggedIn) {
      setTimeout(() => navigate("/"), 700);
    }
  };

  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);

  const btnBase = {
    width: "100%", padding: "13px", borderRadius: 12, fontSize: 14,
    display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
    cursor: "pointer", fontFamily: "'Plus Jakarta Sans',sans-serif", transition: "all .2s",
  };

  return (
    <>
      <style>{STYLES}</style>

      <PublicLayout theme={theme} toggleTheme={toggleTheme} setShowLoginModal={setShowLoginModal}>
        <div
          className="pricing-page"
          style={{
            minHeight: "100vh",
            fontFamily: "'Sora','Plus Jakarta Sans',sans-serif",
            color: T.text,
          }}
        >

          {/* ══ HERO (full-width compact panel) ══ */}
          <section className="hero-section" style={{ padding: 0 }}>
            <div className="hero-panel" style={{ textAlign: "left" }}>

              {/* "Showing plans for" chips */}
              <div style={{
                display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
                justifyContent: "flex-start", marginBottom: 14, animation: "fadeUp 0.5s 0.05s ease both",
              }}>
                <span style={{
                  padding: "8px 18px", borderRadius: 999,
                  background: T.surface, border: `1px solid ${T.border}`,
                  fontSize: 11, fontWeight: 500, letterSpacing: "0.12em",
                  color: T.muted, fontFamily: "'DM Mono',monospace", textTransform: "uppercase",
                }}>
                  Showing plans for
                </span>
                {[["student","Learner"],["trainer","Trainer"],["business","Organization"],["partnership","Partnership"]].map(([key,label]) => {
                  const on = (viewRole || roleKey) === key;
                  return (
                    <button key={key} className="role-chip" onClick={() => setViewRole(key)} style={{
                      padding: "8px 18px", borderRadius: 999, cursor: "pointer",
                      background: on ? T.orange : T.surface, color: on ? "#fff" : T.heading,
                      border: `1px solid ${on ? T.orange : T.border}`,
                      fontSize: 13, fontWeight: 500, fontFamily: "'Plus Jakarta Sans',sans-serif",
                      transition: "all .2s",
                    }}>{label}</button>
                  );
                })}
              </div>

              {/* Heading */}
              <h1 style={{
                fontFamily: "'Plus Jakarta Sans',sans-serif",
                fontSize: "clamp(24px,3vw,30px)", fontWeight: 400,
                color: T.heading, lineHeight: 1.15, letterSpacing: "-0.4px",
                margin: "0 0 8px", animation: "fadeUp 0.52s 0.1s ease both",
              }}>
                Invest in Your{" "}
                <span style={{ color: T.orange }}>Top 1%</span>{" "}
                Future
              </h1>

              {/* Sub-heading */}
              <p style={{
                fontSize: 13, color: T.sub, lineHeight: 1.7, fontWeight: 400,
                maxWidth: "none", margin: "0 0 18px",
                fontFamily: "'Sora',sans-serif", animation: "fadeUp 0.52s 0.16s ease both",
              }}>
                Choose the plan that fits your learning goals. No hidden fees, cancel anytime.
              </p>

              {/* Billing Toggle */}
              <div className="billing-toggle" style={{
                display: "inline-flex", alignItems: "center", gap: 4,
                background: T.surface, border: `1px solid ${T.border}`,
                borderRadius: 100, padding: "5px 6px",
              }}>
                {[{ label: "Monthly", annual: false }, { label: "Annual", annual: true }].map(({ label, annual }) => (
                  <span
                    key={label}
                    onClick={() => setIsAnnual(annual)}
                    style={{
                      fontSize: 13.5, fontWeight: 500, padding: "8px 20px",
                      borderRadius: 100, cursor: "pointer",
                      fontFamily: "'Sora',sans-serif",
                      display: "flex", alignItems: "center", gap: 8, transition: "all .2s",
                      background: isAnnual === annual ? T.orange : "transparent",
                      color: isAnnual === annual ? "#fff" : T.muted,
                    }}
                  >
                    {label}
                    {annual && (
                      <span style={{
                        background: "#dcfce7", color: "#16a34a",
                        fontSize: 10.5, fontWeight: 500, padding: "2px 9px",
                        borderRadius: 100, fontFamily: "'DM Mono',monospace",
                      }}>
                        Save 30%
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* ══ PRICING CARDS ══ */}
          <div className="pricing-cards-container" style={{ maxWidth: "var(--wrap)", margin: "0 auto", padding: "32px 24px 28px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
              <span style={{ fontSize: 12, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase", color: T.muted, fontFamily: "'DM Mono',monospace", whiteSpace: "nowrap" }}>Popular Plans</span>
              <div style={{ flex: 1, height: 1, background: T.borderM }} />
            </div>
            <div className="cards-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 24 }}>
              {plans.map((plan) => (
                <div key={plan.id} className={`pricing-card ${plan.popular ? "popular" : ""}`}>

                  {plan.popular && (
                    <div style={{
                      position: "absolute", top: -14, left: "50%", transform: "translateX(-50%)",
                      background: T.orange, color: "#fff", fontSize: 11.5, fontWeight: 600,
                      padding: "6px 16px", borderRadius: 100, whiteSpace: "nowrap",
                      display: "flex", alignItems: "center", gap: 5,
                      fontFamily: "'Plus Jakarta Sans',sans-serif", letterSpacing: "0.03em",
                      boxShadow: "0 4px 14px rgba(249,115,22,0.35)",
                    }}>
                      <Zap size={12} fill="currentColor" /> Most Popular
                    </div>
                  )}

                  {/* Plan name */}
                  <div style={{
                    fontSize: 11, fontWeight: 500, letterSpacing: "0.14em",
                    textTransform: "uppercase", fontFamily: "'DM Mono',monospace",
                    color: plan.popular ? "#f07a36" : plan.accentColor, marginBottom: 16,
                  }}>
                    {plan.name}
                  </div>

                  {/* Price */}
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 4, marginBottom: 4 }}>
                    <span style={{ fontSize: 18, fontWeight: 500, lineHeight: 1.7, color: plan.popular ? "#fff" : T.heading }}>₹</span>
                    <span className="price-amount" style={{
                      fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 500,
                      fontSize: 40, lineHeight: 1, letterSpacing: "-1.2px",
                      color: plan.popular ? "#fff" : T.heading,
                    }}>
                      {fmt(isAnnual ? plan.annualPrice : plan.monthlyPrice)}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 400, color: plan.popular ? "rgba(255,255,255,0.6)" : T.sub, marginBottom: 14, fontFamily: "'Sora',sans-serif" }}>
                    {plan.period}
                  </div>

                  <p style={{ fontSize: 12.5, fontWeight: 400, lineHeight: 1.7, marginBottom: 20, fontFamily: "'Sora',sans-serif", minHeight: 44, color: plan.popular ? "rgba(255,255,255,0.75)" : T.sub }}>
                    {plan.desc}
                  </p>

                  <hr style={{ border: "none", borderTop: `1px solid ${plan.popular ? "rgba(255,255,255,0.15)" : T.border}`, margin: "0 0 18px" }} />

                  {/* Features */}
                  <ul style={{ listStyle: "none", padding: 0, margin: "0 0 24px", display: "flex", flexDirection: "column", gap: 10 }}>
                    {plan.features.map((f, i) => (
                      <li key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 13, fontWeight: 400, fontFamily: "'Sora',sans-serif", lineHeight: 1.5 }}>
                        <span style={{
                          flexShrink: 0, marginTop: 2, display: "flex",
                          color: f.included
                            ? plan.popular ? "#f07a36" : plan.accentColor
                            : plan.popular ? "rgba(255,255,255,0.25)" : "#d1d5db",
                        }}>
                          {f.included ? <Check size={14} strokeWidth={2.6} /> : <X size={14} strokeWidth={2.2} />}
                        </span>
                        <span style={{ color: plan.popular ? (f.included ? "#fff" : "rgba(255,255,255,0.4)") : (f.included ? T.text : T.muted2) }}>
                          {f.text}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA */}
                  {plan.ctaType === "outline" && (
                    <button
                      onClick={() => handleChoosePlan(plan)}
                      style={{ ...btnBase, fontWeight: 600, background: "transparent", border: `1px solid ${T.borderM}`, color: T.heading }}
                      onMouseEnter={e => { e.currentTarget.style.borderColor = T.orange; e.currentTarget.style.color = T.orange; e.currentTarget.style.background = isDarkTheme ? "rgba(249,115,22,0.1)" : T.orangeL; }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = T.borderM; e.currentTarget.style.color = T.heading; e.currentTarget.style.background = "transparent"; }}
                    ><CtaLabel cta={plan.cta} /></button>
                  )}
                  {plan.ctaType === "primary" && (
                    <button
                      onClick={() => handleChoosePlan(plan)}
                      style={{ ...btnBase, fontWeight: 600, background: `linear-gradient(135deg,${T.orange},${T.orangeD})`, border: "none", color: "#fff", boxShadow: "0 6px 18px rgba(249,115,22,0.3)" }}
                      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 10px 26px rgba(249,115,22,0.45)"; }}
                      onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 6px 18px rgba(249,115,22,0.3)"; }}
                    ><CtaLabel cta={plan.cta} /></button>
                  )}
                  {plan.ctaType === "navy" && (
                    <button
                      onClick={() => handleChoosePlan(plan)}
                      style={{ ...btnBase, fontWeight: 600, background: `linear-gradient(135deg,${T.navy},#263059)`, border: isDarkTheme ? "1px solid #2c3345" : "none", color: "#fff", boxShadow: "0 6px 18px rgba(26,35,64,0.22)" }}
                      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; }}
                      onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; }}
                    ><CtaLabel cta={plan.cta} /></button>
                  )}
                </div>
              ))}
            </div>

            {/* Trust strip */}
            <div className="trust-strip" style={{ display: "flex", justifyContent: "center", gap: 14, flexWrap: "wrap", marginTop: 28 }}>
              {TRUST.map(({ icon: Ic, text }) => (
                <span key={text} style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  fontSize: 12.5, fontWeight: 500, color: T.muted, fontFamily: "'Sora',sans-serif",
                  padding: "8px 16px", borderRadius: 999, background: T.surface, border: `1px solid ${T.border}`,
                }}>
                  <Ic size={14} color={T.orange} strokeWidth={2} />
                  {text}
                </span>
              ))}
            </div>
          </div>

          {/* ══ GUARANTEE ══ */}
          <div className="guarantee-box" style={{
            background: T.navy, color: "#fff", borderRadius: 22,
            textAlign: "center", padding: "44px 32px",
            maxWidth: "var(--wrap)", margin: "0 auto 36px",
          }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
              <div style={{
                width: 56, height: 56, borderRadius: 16,
                background: "rgba(249,115,22,0.18)", border: "1.5px solid rgba(249,115,22,0.4)",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26,
              }}>
                <ShieldCheck size={26} color={T.orange} strokeWidth={1.8} />
              </div>
            </div>

            <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 400, fontSize: "clamp(20px,2.4vw,24px)", letterSpacing: "-0.4px", margin: "0 0 10px", color: "#fff" }}>
              100% <span style={{ color: T.orange }}>Money-Back</span> Guarantee
            </h2>
            <p style={{ color: "#c7d0e0", fontSize: 12.5, fontWeight: 400, maxWidth: 460, margin: "0 auto", lineHeight: 1.8, fontFamily: "'Sora',sans-serif" }}>
              Not satisfied within 7 days? We'll refund every rupee — no questions asked.
            </p>
          </div>

          {/* ══ FAQ header (full-width compact panel) ══ */}
          <div className="hero-panel" style={{ textAlign: "left" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase", color: T.muted, fontFamily: "'DM Mono',monospace", whiteSpace: "nowrap" }}>Got Questions?</span>
              <div style={{ flex: 1, height: 1, background: T.borderM }} />
            </div>
            <h2 style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 400, fontSize: "clamp(20px,2.4vw,24px)", color: T.heading, letterSpacing: "-0.5px", margin: "0 0 8px" }}>
              Frequently Asked <span style={{ color: T.orange }}>Questions</span>
            </h2>
            <p style={{ fontSize: 12.5, fontWeight: 400, color: T.sub, fontFamily: "'Sora',sans-serif", lineHeight: 1.75, maxWidth: "none", margin: 0 }}>
              Quick answers about plans, billing and access.
            </p>
          </div>

          {/* ══ FAQ list ══ */}
          <section className="faq-section" style={{ maxWidth: "var(--wrap)", margin: "0 auto", padding: "24px 24px 48px" }}>
            {faqs.map((faq, i) => (
              <div key={i} className={`faq-card ${openFaq === i ? "open" : ""}`} onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 22px", gap: 16 }}>
                  <span style={{ fontFamily: "'Plus Jakarta Sans',sans-serif", fontWeight: 600, fontSize: 13.5, color: T.heading }}>
                    {faq.q}
                  </span>
                  <div style={{
                    width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                    border: `1px solid ${openFaq === i ? T.orange : T.border}`,
                    background: openFaq === i ? (isDarkTheme ? "rgba(249,115,22,0.12)" : T.orangeL) : T.cream2,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 17, color: openFaq === i ? T.orange : T.muted,
                    transition: "all .25s", transform: openFaq === i ? "rotate(45deg)" : "rotate(0deg)",
                  }}>
                    +
                  </div>
                </div>
                <div style={{ maxHeight: openFaq === i ? "300px" : "0", overflow: "hidden", transition: "max-height 0.35s ease" }}>
                  <div style={{ padding: "0 22px 16px", fontSize: 12.5, color: T.sub, lineHeight: 1.8, fontFamily: "'Sora',sans-serif", fontWeight: 400 }}>
                    {faq.a}
                  </div>
                </div>
              </div>
            ))}
          </section>

          {/* Toast */}
          <div className="toast-el" style={{
            position: "fixed", bottom: 28, left: "50%",
            transform: `translateX(-50%) translateY(${toast.show ? "0" : "20px"})`,
            background: T.navy, color: "#fff", padding: "13px 24px", borderRadius: 12,
            fontSize: "0.84rem", fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,0.25)",
            zIndex: 2000, opacity: toast.show ? 1 : 0, transition: "0.3s",
            pointerEvents: "none", whiteSpace: "nowrap", fontFamily: "'Sora',sans-serif",
          }}>
            {toast.msg}
          </div>

        </div>
      </PublicLayout>
    </>
  );
}