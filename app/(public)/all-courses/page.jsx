import PageClient from "./client";
export const dynamic = "force-dynamic"; // localStorage-dependent render — see Day 2/3 report


export const metadata = {
  title: "Explore Online Courses & Live Classes | ILM ORA",
  description:
    "Explore online courses and live expert-led classes in technology, programming, design, marketing and professional skills with ILM ORA.",
  alternates: {
    canonical: "https://ilmora.texora.ai/all-courses",
  },
};

export default function Page() {
  return <PageClient />;
}
