import ProjectManagement from "../../../src/legacy-pages/Landing/ProjectManagement";

export const metadata = {
  alternates: { canonical: "https://ilmora.texora.ai/projectmanagement" },
  title: "ILM ORA Project Management",
  description: "One intelligent workspace for projects, tasks, teams and workflows.",
};

export default function Page() {
  return <ProjectManagement />;
}
