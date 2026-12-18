"use client";

// The "Required skills" input: SkillPicker plus loading and error states of the skill list.
import SkillPicker from "@/members/admin/SkillPicker";
import useSkillCatalog from "@/members/admin/useSkillCatalog";
import { MAX_GROUP_SKILLS, skillLabel } from "./groupSkills";

// current: the batch's saved skills (edit only), so a selected one always has a name.
export default function RequiredSkillsField({ id, value, onChange, disabled, current = [] }) {
  const state = useSkillCatalog();

  const known = new Set(state.skills.map((s) => s.key));
  const options = [
    ...state.skills,
    ...current.filter((s) => !known.has(s.key)).map((s) => ({ key: s.key, label: skillLabel(s), active: false })),
  ];

  if (state.status === "loading") return <p role="status">Loading skills…</p>;
  if (state.status === "error") {
    return (
      <p role="alert">
        Skills could not be loaded.{" "}
        <button type="button" className="underline" onClick={state.reload}>
          Retry
        </button>
      </p>
    );
  }
  return (
    <SkillPicker
      id={id}
      options={options}
      value={value}
      onChange={onChange}
      disabled={disabled}
      limit={MAX_GROUP_SKILLS}
      addFrom={state}
    />
  );
}
