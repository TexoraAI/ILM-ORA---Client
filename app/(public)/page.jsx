import PageClient from "./client";
export const dynamic = "force-dynamic"; // localStorage-dependent render — see Day 2/3 report

export const metadata = {
  title: "ILM ORA - LMS, Live Courses & Corporate Training",
  description:
    "ILM ORA is an AI-powered LMS with live courses, workshops, corporate training, workspace and scheduling for students, trainers and organizations.",
  alternates: { canonical: "https://ilmora.texora.ai/" },
};

export default function Page() {
  return <PageClient />;
}