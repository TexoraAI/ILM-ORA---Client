import PageClient from "./client";
export const dynamic = "force-dynamic"; // localStorage-dependent render — see Day 2/3 report


export const metadata = {
  title: "AI Study Assistant | Ask Questions & Learn Smarter | ILM ORA",
  description:
    "Get help with study questions, practice activities, topic explanations and personalized learning guidance using the ILM ORA AI Companion.",
  alternates: {
    canonical: "https://ilmora.texora.ai/ai-companion",
  },
};


export default function Page() {
  return <PageClient />;
}
