import PageClient from "./client";
export const dynamic = "force-dynamic"; // localStorage-dependent render — see Day 2/3 report


export const metadata = {
  title: "Free Online Resume Builder | Create a Professional Resume | ILM ORA",
  description:
    "Create a professional resume online with the ILM ORA Resume Builder. Choose a resume template, add your details and download your resume.",
  alternates: {
    canonical: "https://ilmora.texora.ai/resume-builder",
  },
};


export default function Page() {
  return <PageClient />;
}
