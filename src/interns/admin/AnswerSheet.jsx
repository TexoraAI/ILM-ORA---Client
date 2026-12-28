"use client";
// ADMIN ONLY. This shows correct answers. Never import it outside src/interns/admin.
import { Table } from "../ui/data";

const TYPES = [["MCQ", "MCQ"], ["TRUE_FALSE", "True/False"], ["WRITTEN", "Written"]];
const CATEGORIES = { TECHNICAL: "Technical", APTITUDE: "Aptitude", REASONING: "Reasoning", BEHAVIOURAL: "Behavioural" };
const show = (v) => (v === true ? "True" : v === false ? "False" : v == null || v === "" ? "No answer" : String(v));

export default function AnswerSheet({ items = [] }) {
  if (!items.length) return <p className="m-0 text-sm opacity-70">No answer sheet yet.</p>;
  const sections = Object.entries(CATEGORIES).map(([key, label]) => {
    const own = items.filter((x) => x.category === key);
    return { id: key, label, n: own.length, got: own.reduce((a, x) => a + x.marks, 0), max: own.reduce((a, x) => a + x.maxMarks, 0) };
  }).filter((s) => s.n);
  return (
    <div className="space-y-3 text-sm">
      <p className="m-0">{sections.map((s) => `${s.label}: ${s.got} of ${s.max}`).join(". ")}.</p>
      {TYPES.map(([type, title]) => {
        const rows = items.map((x, n) => ({ ...x, id: n })).filter((x) => x.type === type);
        return rows.length > 0 && (
          <section key={type}>
            <h4 className="my-1 font-semibold">{title}</h4>
            <Table rows={rows} pageSize={50} columns={[
              { key: "text", label: "Question" },
              { key: "answer", label: "Intern answer", render: (x) => show(x.answer) },
              { key: "correct", label: "Correct answer", render: (x) => show(x.correctAnswer) },
              { key: "marks", label: "Marks", render: (x) => `${x.marks} of ${x.maxMarks}` },
            ]} />
          </section>
        );
      })}
    </div>
  );
}
