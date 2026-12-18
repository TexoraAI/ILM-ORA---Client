// Read-only "Required skills" for the trainer screens. Renders nothing when there are none.
import { FONT_FAMILY, RADIUS } from "@/design-system";
import { readSkills, skillLabel } from "./groupSkills";

export default function RequiredSkillsList({ skills, t, style, title = "Required skills" }) {
  const list = readSkills(skills);
  if (list.length === 0) return null;
  return (
    <div style={{ fontFamily: FONT_FAMILY, ...style }}>
      <p style={{ fontSize: 11, fontWeight: 700, color: t.textSub, margin: "0 0 6px" }}>{title}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {list.map((s) => (
          <span key={s.key} style={{ fontSize: 11, fontWeight: 600, color: t.text, background: t.iconBg, border: `1px solid ${t.iconBorder}`, borderRadius: RADIUS.chip, padding: "3px 9px" }}>
            {skillLabel(s)}
          </span>
        ))}
      </div>
    </div>
  );
}
