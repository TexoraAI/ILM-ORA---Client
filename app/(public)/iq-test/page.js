import IQTest from "../../../src/legacy-pages/Landing/iq-test";

export const metadata = {
  alternates: { canonical: "https://ilmora.texora.ai/iq-test" },
  title: "IQ Test – ILM ORA",
  description:
    "Practice reasoning assessment with logical, verbal, numerical and spatial questions, results and a detailed report.",
};

export default function Page() {
  return <IQTest />;
}
