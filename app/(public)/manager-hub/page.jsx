import PageClient from "./client";
export const dynamic = "force-dynamic"; // localStorage-dependent render — see Day 2/3 report


export const metadata = {
  title: "Team Learning Management Dashboard for Managers | ILM ORA",
  description:
    "Manage team learning, assign online courses, monitor employee progress and organize training activities with the ILM ORA Manager Hub.",
  alternates: {
    canonical: "https://ilmora.texora.ai/manager-hub",
  },
};


export default function Page() {
  return <PageClient />;
}
