// A group's required skills, read-only. Renders nothing when there are none.
import { readSkills, skillLabel } from "@/batches/skills/groupSkills";

export default function GroupSkills({ skills, label = "Required skills:" }) {
  const list = readSkills(skills);
  if (list.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-gray-500">{label}</span>
      {list.map((s) => (
        <span key={s.key} className="rounded-full border border-gray-300 px-2 py-0.5">
          {skillLabel(s)}
        </span>
      ))}
    </div>
  );
}
