
import Client from "./client";

export const metadata = {
  title: "Development Engineering Platform | ILM ORA",
  description:
    "Explore ILM ORA's Development Engineering Platform with six learning tracks, structured syllabi, free skill assessments, personalized skill reports and counselor support.",
  alternates: {
    canonical:
      "https://ilmora.texora.ai/development-engineering-platform/overview",
  },
  openGraph: {
    title: "Development Engineering Platform | ILM ORA",
    description:
      "Explore six development engineering learning tracks, free skill assessments, skill reports and counselor support with ILM ORA.",
    url: "https://ilmora.texora.ai/development-engineering-platform/overview",
    type: "website",
  },
};

export default function Page() {
  return <Client />;
}
