import PageClient from "./client";
export const dynamic = "force-dynamic"; // localStorage-dependent render — see Day 2/3 report


export const metadata = {
  title: "Trainer Hub | Manage Online Classes & Students | ILM ORA",
  description:
    "Manage live classes, schedule training sessions, track student progress and share course materials with the ILM ORA Trainer Hub.",
  alternates: {
    canonical: "https://ilmora.texora.ai/trainer-hub",
  },
};


export default function Page() {
  return <PageClient />;
}
