// "Filter by skill" on the Members list. Pure helpers.

const sourceOf = (key) => String(key).split(":")[0]; // PLATFORM or ORG
const byText = (a, b) => a.localeCompare(b);

// skills: catalog entries { key, name, parentName, active }.
// Returns [{ value, name, source, key, children: [{ value, key, label }] }], sorted by name.
// key is "" when the catalog names a skill group only as the parent of its skills.
export function buildSkillGroups(skills) {
  const groups = new Map();
  const groupFor = (source, name) => {
    const value = `group:${source}:${name}`;
    if (!groups.has(value)) groups.set(value, { value, name, source, key: "", label: name, children: [] });
    return groups.get(value);
  };
  const labelOf = (s) => (s.active ? s.name : `${s.name} (inactive)`);
  for (const s of skills || []) {
    const source = sourceOf(s.key);
    if (s.parentName) {
      groupFor(source, s.parentName).children.push({ value: s.key, key: s.key, label: labelOf(s) });
    } else {
      const group = groupFor(source, s.name);
      group.key = s.key;
      group.label = labelOf(s);
    }
  }
  const list = [...groups.values()];
  list.forEach((g) => g.children.sort((a, b) => byText(a.label, b.label)));
  return list.sort((a, b) => byText(a.name, b.name));
}

// Does a trainer with these skills match the picked option?
export function matchesSkill(trainerSkills, value, groups) {
  const list = Array.isArray(trainerSkills) ? trainerSkills : [];
  const group = groups.find((g) => g.value === value);
  if (!group) return list.some((s) => s.key === value);
  return list.some(
    (s) => (group.key && s.key === group.key) || (s.parentName === group.name && sourceOf(s.key) === group.source),
  );
}

export function indexTrainers(trainers) {
  const byId = new Map();
  const byEmail = new Map();
  for (const t of trainers) {
    byId.set(String(t.userId), t);
    const email = t.email.trim().toLowerCase();
    if (email) byEmail.set(email, t);
  }
  return { byId, byEmail };
}

// Matched by userId, then by email (any case).
export const findTrainer = (index, member) =>
  index.byId.get(String(member.id)) || index.byEmail.get(member.email.trim().toLowerCase()) || null;
