import HRHub from "@/legacy-pages/Landing/hr-hub";

export const metadata = {
  alternates: { canonical: "https://ilmora.texora.ai/Hr-Hub" },
  title: "HR Hub | ILM ORA",
  description:
    "Learn HR with 21 modules, templates, case studies and demos in a guided 24-week journey.",
};

export default function Page() {
  return <HRHub />;
}