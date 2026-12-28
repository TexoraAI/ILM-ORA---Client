"use client";
// Read view of course modules. action(module) adds a button (the manager's edit).
export default function ModuleList({ modules, action }) {
  if (!modules?.length) return <p className="text-sm">No modules.</p>;
  return modules.map((m) => (
    <details key={m.moduleId} className="border-t border-(--im-border) py-2 text-sm break-words">
      <summary className="cursor-pointer font-medium">{m.position}. {m.title}</summary>
      <p>Goal: {m.goal}</p>
      {action?.(m)}
      <p className="mb-0">Outcomes</p>
      <ul>{(m.outcomes || []).map((o, i) => <li key={i}>{o}</li>)}</ul>
      {(m.topics || []).map((t) => (
        <div key={t.topicId}>
          <strong>{t.title}</strong>
          <p className="m-0">{t.overview}</p>
          <ul>{(t.subTopics || []).map((s, i) => <li key={i}>{s}</li>)}</ul>
        </div>
      ))}
      <p>Practical task: {m.practicalTask}</p>
    </details>
  ));
}
