// Small rules shared by the screens. The server decides for real.
export const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

// Same "similar name" rule as v5. Requested competencies are not counted.
export function similarCompetency(name, list) {
  const k = norm(name);
  return list.find((c) => {
    const n = norm(c.name);
    return c.status !== "REQUESTED" && (n === k || (n.length > 2 && k.startsWith(n) && k.length - n.length <= 12 && !(n === "java" && k.startsWith("javascript"))));
  });
}
export const isEmail = (s) => /^\S+@\S+\.\S+$/.test(String(s || "").trim());
export const DOMAINS = { IT: "IT", NON_IT: "Non-IT" };
// ASSUMPTION: the organisation uses the default timezone, Asia/Kolkata.
export const orgDay = (add = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(Date.now() + add * 864e5);

// Limits from contract 11E. Return "" when the value is good.
export const nameKey = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
export function nameProblem(value, min, max) {
  const v = String(value || "").trim();
  if (v.length < min) return `Use at least ${min} characters.`;
  if (v.length > max) return `Use ${max} characters or fewer.`;
  if (!/\p{L}/u.test(v)) return "Use letters in the name.";
  return /(.)\1{4,}/iu.test(v) ? "The same character cannot repeat more than 4 times in a row." : "";
}
export const competencyNameProblem = (v) => nameProblem(v, 2, 80);
export const skillNameProblem = (v) => nameProblem(v, 2, 60);
export const familyProblem = (v) => (String(v || "").trim() ? nameProblem(v, 1, 60) : "");
export const MIN_SKILLS = 5;
export const MAX_NAMES = 10;
