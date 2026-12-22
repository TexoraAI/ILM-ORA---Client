// app/(public)/security/[[...slug]]/page.jsx
import IlmOraSecurity from "../../../../src/legacy-pages/Landing/ilmorasecurity";

export function generateMetadata({ params }) {
  const path = (params.slug || []).join("/").replace(/^overview$/, "");
  return {
  title: "Cyber Security | ILM ORA",
  description:
    "Cyber security services, solutions, assessments, consulting, training, quizzes and resources for individuals and businesses.",
  alternates: { canonical: "https://ilmora.texora.ai/security" + (path ? "/" + path : "") },
  };
}

export default function Page() {
  return <IlmOraSecurity />;
}
