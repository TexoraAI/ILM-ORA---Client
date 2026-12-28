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
