import PageClient from "./client";
export const dynamic = "force-dynamic"; // localStorage-dependent render — see Day 2/3 report


export const metadata = {
  title: "Study Abroad Guidance & International Education Programs | ILM ORA",
  description:
    "Explore study abroad opportunities, international education programs and student guidance with ILM ORA. Get support to plan your overseas education journey.",
  alternates: {
    canonical: "https://ilmora.texora.ai/study-abroad",
  },
};


export default function Page() {
  return <PageClient />;
}
