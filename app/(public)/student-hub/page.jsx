import PageClient from "./client";
export const dynamic = "force-dynamic"; // localStorage-dependent render — see Day 2/3 report


export const metadata = {
  title: "Student Learning Hub | Online Classes & Progress Tracking | ILM ORA",
  description:
    "Access online classes, assignments, learning progress, certificates and study resources in the ILM ORA Student Hub.",
  alternates: {
    canonical: "https://ilmora.texora.ai/student-hub",
  },
};


export default function Page() {
  return <PageClient />;
}
