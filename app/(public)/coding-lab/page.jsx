import PageClient from "./client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Coding Lab: Online Programming Practice & Learning | ILM ORA",
  description:
    "Learn and practice programming with ILM ORA Coding Lab. Explore coding exercises and improve your programming skills through guided online practice.",
  alternates: {
    canonical: "https://ilmora.texora.ai/coding-lab",
  },
  openGraph: {
    title: "Coding Lab: Online Programming Practice | ILM ORA",
    description:
      "Practice programming online with ILM ORA Coding Lab and improve your coding skills through guided exercises.",
    url: "https://ilmora.texora.ai/coding-lab",
    type: "website",
  },
};

export default function Page() {
  return <PageClient />;
}