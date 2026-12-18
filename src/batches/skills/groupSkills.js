// Helpers for a batch's required skills (groupSkills: [{ key, name, parentName }]).
export const MAX_GROUP_SKILLS = 10;

export const skillLabel = (s) => (s.parentName ? `${s.parentName} > ${s.name}` : s.name);

// For read-only display: anything unreadable is left out.
export const readSkills = (list) => (Array.isArray(list) ? list.filter((s) => s && s.key && s.name) : []);

export const sameKeys = (a, b) => a.length === b.length && a.every((k) => b.includes(k));
