import RaiseIssueForm from "@/public/issue/RaiseIssueForm";

export const metadata = { title: "Raise an issue | ILM ORA" };

export default function RaiseIssuePage() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "48px 16px" }}>
      <h1 className="mb-2 text-3xl font-bold text-gray-900 dark:text-white">Raise an issue</h1>
      <p>For existing customers. Tell us what is wrong and which product it is about.</p>
      <RaiseIssueForm />
    </main>
  );
}
