// Core mock store: state, routing, logging. Screens never import this; they use staffApi.js.
import { CALENDRY, GP, INT, P, ROLES, ST, TD, TEAMOF, TPL, DOF, STEPS, addMonths, PLAN_MONTHS } from "./constants";
import { SETTINGS } from "./settings";
import { SUPPORT } from "../supportConfig";
import sales from "./sales";
import demo from "./demo";
import onboarding from "./onboarding";
import service from "./service";
import finance from "./finance";
import admin from "./admin";

const KEY = "staff-mock-v1";
let S = null;
const listeners = new Set();

export function state() {
  if (S) return S;
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (_) { S = null; }
  if (!S) seed();
  return S;
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) { /* storage blocked: memory only */ }
  listeners.forEach((fn) => fn());
}
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function reset() { seed(); save(); }

export const areas = { sales, demo, onboarding, service, finance, admin };

export const now = () => new Date().toISOString();
export const log = (l, text) => l.log.unshift(text);
export const audit = (who, what) => state().audit.unshift({ t: now(), who, what });

export const isOpen = (team, l) =>
  team === "sales" ? !["Won", "Lost"].includes(l.stage)
    : team === "demo" ? l.stage === "Demo" && !l.note
      : team === "onb" ? l.stage === "Won" && !l.handed
        : l.handed;
export const load = (s) => state().leads.filter((l) => l[s.team] === s.name && isOpen(s.team, l)).length;

function turn(key, list) {
  const i = S.turn[key] || 0;
  S.turn[key] = i + 1;
  return list[i % list.length].name;
}
// Route by interest, then turn; skip people away or at their limit. "" = nobody.
export function pick(team, interest) {
  const list = state().staff.filter((s) => s.team === team && s.prods.includes(interest) && !s.away && load(s) < s.max);
  if (!list.length) return "";
  if (team !== "demo") return turn(team + interest, list);
  const min = Math.min(...list.map(load));
  return turn(team + interest, list.filter((s) => load(s) === min));
}

export function add(co, contact, interest, need, owner) {
  state();
  const l = {
    id: ++S.seq, co, contact, interest, prod: TEAMOF[interest] || "", need,
    val: 50000 + ((S.seq * 7919) % 150) * 1000, stage: "New", createdAt: now(),
    sales: owner || pick("sales", interest), demo: "", onb: "", svc: "",
    note: "", off: 0, ok: "", att: 0, checks: [], handed: false, issues: [], late: false, log: [],
  };
  log(l, l.sales ? `Auto-assigned to ${l.sales}` : "No executive available: sent to Unassigned");
  S.leads.unshift(l);
  return l;
}

// Hours between two dates, counting working time only.
export function workingHours(from, to = new Date()) {
  const at = (day, hm) => { const [h, m] = hm.split(":").map(Number); const d = new Date(day); d.setHours(h, m, 0, 0); return d; };
  const start = new Date(from);
  const end = new Date(to);
  let ms = 0;
  for (const d = new Date(start); at(d, "00:00") <= end; d.setDate(d.getDate() + 1)) {
    if (!SETTINGS.workDays.includes(d.getDay())) continue;
    ms += Math.max(0, Math.min(end, at(d, SETTINGS.workEnd)) - Math.max(start, at(d, SETTINGS.workStart)));
  }
  return ms / 3600000;
}
// issue.age = hours added by "Simulate 6 hours passing". A solved issue stops counting at resolvedAt.
export const issueHours = (x) => (x.age || 0) + (x.openedAt ? workingHours(x.openedAt, x.resolvedAt || new Date()) : 0);
export const slaLate = (x) => !x.done && issueHours(x) > SETTINGS.slaHours[x.pri || "Normal"];

export const tplFor = (team) => Object.keys(TPL).filter((k) => team === "super" || TD[k] === DOF[team]);
export const fillT = (text, l) =>
  l ? text.replace(/\{name\}/g, l.contact).replace(/\{company\}/g, l.co)
    .replace(/\{product\}/g, l.interest || l.prod).replace(/\{demo_link\}/g, SUPPORT.meetingBase + l.id) : text;

// Display name with role and products
export function lab(name) {
  if (name === "Everyone") return "Everyone (all staff)";
  if (name === "Super admin") return "Super admin (owner, all products)";
  if (name === "All my team") return "All my team (all products)";
  if (name.startsWith("grp:")) return `All people on ${name.slice(4)}`;
  const x = state().staff.find((s) => s.name === name);
  if (!x) return name;
  const prods = x.prods.length >= 7 ? "all products" : x.prods.join(", ") || "no product";
  return `${name} (${ROLES[x.team]}, ${prods})`;
}

const NAMES = {
  sales: ["Asha", "Ravi", "Meena", "Kiran", "Anil", "Bhanu"],
  demo: ["Divya", "Arjun", "Neha", "Sameer", "Tara", "Uday"],
  onb: ["Priya", "Imran", "Lata", "Vijay", "Gita", "Hari"],
  svc: ["Farah", "Mohan", "Sana", "Rahul", "Isha", "Jay"],
};
const SEED_INTERESTS = ["LMS", "Workspace", "Customize Training", CALENDRY, "Corporate Training", "Workshop"];

export function seed() {
  S = { seq: 0, turn: {}, leads: [], staff: [], mail: [], apps: [], tasks: [], audit: [], msgs: [] };
  Object.entries(NAMES).forEach(([team, names]) => names.forEach((name, i) => {
    const prod = P[Math.floor(i / 2)];
    S.staff.push({ name, team, prod, prods: [...GP[prod]], away: false, blocked: false, max: 40 });
  }));
  [["Suresh", "sm"], ["Omkar", "om"], ["Sunita", "svm"], ["Fatima", "fin"]].forEach(([name, team]) =>
    S.staff.push({ name, team, prod: "All", prods: [...INT], away: false, blocked: false, max: 0 }));

  // Days from today until the plan ends, for the sample handed-over customers (some end within 7 days).
  const ENDS = [3, 6, 20, 60, 150, 240, 330, 5];
  let handed = 0;
  for (let i = 1; i <= 100; i++) {
    const l = add(`Sample Co ${i}`, `Contact ${i}`, SEED_INTERESTS[i % 6], `Training for ${20 + i} people`);
    const k = Math.floor(i / 2) % 7;
    l.stage = ST[k];
    l.late = k < 6 && i % 9 === 0;
    if (i === 1) S.tasks.push({ id: 1, to: l.sales, by: "Sales manager", title: "Call back every late lead today", due: "Today", lead: "", done: false });
    if (k >= 3) {
      l.demo = pick("demo", l.interest);
      if (k > 3) l.note = "Liked reports and roles";
    }
    if (k === 6) {
      l.onb = pick("onb", l.interest);
      if (i % 4 < 2) {
        l.checks = STEPS(l).map((_, n) => n);
        l.handed = true;
        l.svc = pick("svc", l.interest);
        const end = new Date(); end.setDate(end.getDate() + ENDS[handed++ % ENDS.length]);
        l.planEnd = end.toISOString();
        l.handedAt = addMonths(l.planEnd, -PLAN_MONTHS);
        if (i % 8 < 2) l.issues.push({ t: "Cannot invite members", done: false, pri: "Normal", age: 0 });
      }
    }
  }
}
