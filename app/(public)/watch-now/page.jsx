import WatchNowSection from "@/legacy-pages/Landing/WatchNow";

export const metadata = {
  title: "Watch Now | ILM ORA",
  description: "Watch ILM ORA expert sessions on career guidance, interview prep and hands-on projects, with real stories and walkthroughs.",
  alternates: { canonical: "https://ilmora.texora.ai/watch-now" },
};

export default function Page() {
  return <WatchNowSection asPage />;
}