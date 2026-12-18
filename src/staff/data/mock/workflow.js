// Actions ported from the demo. actor = { team, name }; team "super" for the super admin.
import { FEAT, IND, INT, INTEREST_LEVELS, MGR, P, PLAN_MONTHS, RC, ROLES, STEPS, TD, TEAMOF, UNDER, addMonths, dueAmount, featOn, fieldsFor, fmtDate, TPL } from "./constants";
import { SETTINGS } from "./settings";
import { replyAddress, SUPPORT } from "../supportConfig";
import * as S from "./store";

const ok = (message = "") => ({ ok: true, message });
const no = (message) => ({ ok: false, message });
const db = () => S.state();
const lead = (id) => db().leads.find((l) => l.id === Number(id));
const me = (a) => a.name || "Super admin";
const OPS = ["sales", "demo", "onb", "svc"];
const onLead = (fn) => (actor, id, ...rest) => {
  const l = lead(id);
  if (!l) return no("Lead not found.");
  const r = fn(actor, l, ...rest) || ok();
  if (r.ok) l.late = false;
  return r;
};

export function visibleLeads({ team, name }) {
  return db().leads.filter((l) =>
    team === "sales" ? l.sales === name : team === "demo" ? l.demo === name && (l.stage === "Demo" || Boolean(l.note))
      : team === "onb" ? l.onb === name : team === "svc" ? l.svc === name
        : team === "om" || team === "fin" ? l.stage === "Won" : team === "svm" ? l.handed : true);
}

function mail(l, subject, body, dir = "Sent", status = "Delivered by SES (automatic)") {
  db().mail.unshift({ leadId: l.id, dir, subject, body, status, t: S.now(),
    from: dir === "Sent" ? SUPPORT.sender : l.email || l.contact, replyTo: replyAddress(l.id) });
}

export function submitLead(actor, f) {
  const t = (k) => String(f[k] || "").trim();
  const teaching = f.interest === "Request for Teaching";
  if (!t("name") || !/\S+@\S+\.\S+/.test(t("email")) || !t("org") || !f.interest
    || (!teaching && !IND.includes(f.industry)) || (f.interest === "Custom" && !t("other")))
    return no("Fill every field marked * with a valid email.");
  if (teaching) { db().apps.unshift([t("name"), t("email"), t("Subject / expertise")]); return ok("Received. This goes to the Trainer reviewer as a teaching request, not to sales."); }
  const info = fieldsFor(f.interest).map(([k]) => (f[k] && f[k].length ? `${k}: ${[].concat(f[k]).join(", ")}` : "")).filter(Boolean).join("; ");
  const covers = db().staff.some((s) => s.name === actor.name && s.prods.includes(f.interest));
  const owner = actor.team === "sales" && covers ? actor.name : actor.team === "sm" ? f.owner : "";
  const l = S.add(t("org"), t("name"), f.interest, f.interest === "Custom" ? t("other") : f.interest, owner);
  Object.assign(l, { industry: f.industry === "Other" ? t("industryOther") || "Other" : f.industry, email: t("email"), phone: t("phone"), info });
  S.log(l, `Added by ${ROLES[actor.team]}${f.via ? ` after ${f.via}` : ""}`);
  return { ...ok(l.sales ? `Saved. ${l.sales} owns this lead and gets the full details.` : "Saved to Unassigned. The sales manager must assign it."), id: l.id };
}

function nextWorkDay(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  while (!SETTINGS.workDays.includes(d.getDay())) d.setDate(d.getDate() + 1);
  return d.toISOString();
}

export const logCall = onLead((actor, l, outcome) => {
  const max = SETTINGS.callAttempts;
  if (outcome === "Connected") { l.stage = "Contacted"; S.log(l, "Call connected"); }
  else if (outcome === "No answer") {
    const k = ++l.att;
    mail(l, k < max ? "Sorry we missed you" : "Last attempt to reach you", k < max
      ? "We tried to call you about ILM ORA. Reply with a good time to talk."
      : "This is our last attempt. Reply any time and we will continue.");
    S.log(l, `No answer, attempt ${k} of ${max}. Email sent automatically`);
    if (k < max) {
      const gap = SETTINGS.callSpacingDays[k - 1] ?? SETTINGS.callSpacingDays.at(-1);
      l.nextCall = nextWorkDay(gap);
      S.log(l, `Next call: in ${gap} working day(s)`);
    } else {
      l.stage = "Lost"; l.why = `Unreachable after ${max} attempts`;
      S.log(l, `${max} attempts failed. Moved to Trash as unreachable. Manager alerted. It reopens if the customer replies`);
    }
  } else if (outcome === "Wrong number") {
    l.att++;
    mail(l, "Please confirm your number", "We could not reach you on the number you gave. Please reply with the right one.");
    S.log(l, "Wrong number. Email sent to confirm contact");
  } else { l.stage = "Lost"; l.why = "Not interested"; S.log(l, "Customer not interested. Closed"); }
});

export const qualify = onLead((a, l) => { l.stage = "Qualified"; S.log(l, "Qualified: need, budget, timeline, decision maker"); });

const slotError = (day, time) => {
  if (!day || !time) return "Choose a day and time.";
  if (day === "Sun" || time < SETTINGS.workStart || time > SETTINGS.workEnd) return "Pick a time inside working hours.";
  return "";
};

export const bookDemo = onLead((a, l, day, time) => {
  const bad = slotError(day, time);
  if (bad) return no(bad);
  const person = S.pick("demo", l.interest);
  if (!person) return no("No demo person available. Manager is alerted.");
  Object.assign(l, { demo: person, stage: "Demo", slot: `${day} ${time}`, noShow: false });
  S.log(l, `Demo booked with ${person} on ${l.slot}`);
  mail(l, "Your ILM ORA demo", `Your demo is on ${l.slot} with ${person}. Join: ${SUPPORT.meetingBase}${l.id}`);
  S.audit(l.sales || "Executive", `Booked ${l.interest} demo for ${l.co} with ${person}`);
  return ok(`Demo booked with ${person} on ${l.slot}. The customer was emailed the meeting link.`);
});

export const demoDone = onLead((a, l, { notes, level, promised } = {}) => {
  if (l.noShow) return no("The customer did not join. The sales executive must rebook the demo first.");
  if (!String(notes || "").trim()) return no("Write demo notes first.");
  if (!INTEREST_LEVELS.includes(level)) return no("Choose the interest level first (Hot, Warm or Cold).");
  Object.assign(l, { note: notes.trim(), lvl: level, prom: promised || "" });
  S.log(l, "Demo done. Executive and manager alerted");
  return ok(`Demo done for ${l.co}. Notes saved, ${level} interest. ${l.sales || "The sales executive"} and the sales manager were alerted. It stays in Completed.`);
});

export const noShow = onLead((a, l) => {
  if (l.stage !== "Demo" || l.note) return no("There is no demo waiting to be given.");
  l.noShow = true;
  S.log(l, "Customer did not join. Reschedule");
  if (l.sales) db().msgs.unshift({ id: db().msgs.length + 1, from: me(a), to: l.sales, subject: `Demo no show: ${l.co}`, body: "The customer did not join the demo. Please rebook it.", customer: l.co, urgent: false, t: S.now(), read: false });
  return ok(`No show recorded for ${l.co}. ${l.sales ? `${l.sales} was told and` : "The sales executive"} can rebook the demo.`);
});

// The executive gives a new day and time after a no show. The same demo person keeps it if still available.
export const rebookDemo = onLead((a, l, day, time) => {
  if (l.stage !== "Demo" || !l.noShow) return no("Only a demo marked no show can be rebooked.");
  const bad = slotError(day, time);
  if (bad) return no(bad);
  const keep = db().staff.find((x) => x.name === l.demo && !x.away && !x.blocked);
  const person = keep ? keep.name : S.pick("demo", l.interest);
  if (!person) return no("No demo person available. Manager is alerted.");
  Object.assign(l, { demo: person, slot: `${day} ${time}`, noShow: false });
  S.log(l, `Demo rebooked with ${person} on ${l.slot}`);
  mail(l, "Your ILM ORA demo: new time", `Your demo is now on ${l.slot} with ${person}. Join: ${SUPPORT.meetingBase}${l.id}`);
  S.audit(l.sales || "Executive", `Rebooked demo for ${l.co} with ${person}`);
  return ok(`Demo rebooked for ${l.slot} with ${person}. The customer was emailed the new time.`);
});

export const remind = onLead((a, l) => {
  mail(l, "Reminder: your demo", `Your demo is on ${l.slot || "the booked time"}. Join: ${SUPPORT.meetingBase}${l.id}`);
  S.log(l, "Reminder email sent by demo person");
  return ok(`Reminder emailed to ${l.contact}${l.email ? ` (${l.email})` : ""}.`);
});

export const sendQuote = onLead((a, l, { plan, seats, discount }) => {
  const off = Number(discount) || 0;
  const { executive, superAdmin } = SETTINGS.discount;
  if (off < 0 || off > superAdmin) return no(`A discount above ${superAdmin}% is not allowed.`);
  Object.assign(l, { plan, seats, off, ok: off > executive ? "wait" : "", stage: "Proposal" });
  S.log(l, l.ok ? "Quote needs approval" : "Quote sent");
});
export const approve = onLead((a, l) => {
  if (l.ok !== "wait") return no("Nothing to approve.");
  if (!(a.team === "super" || (a.team === "sm" && l.off <= SETTINGS.discount.manager))) return no("Only the super admin can approve this discount.");
  l.ok = ""; l.approvedBy = a.team === "super" ? "Super admin" : `${a.name} (${ROLES[a.team]})`; l.approvedAt = S.now();
  S.log(l, "Discount approved, quote sent");
  S.audit(ROLES[a.team], `Approved ${l.off}% discount for ${l.co}`);
});
// amount is optional: blank means the full quote after discount. A different amount is what Finance sees as a mismatch.
export const pay = onLead((a, l, amount) => {
  if (l.stage !== "Proposal" || l.ok === "wait") return no("The quote is not ready for payment.");
  const due = dueAmount(l);
  const paid = amount === undefined || amount === null || String(amount).trim() === "" ? due : Number(amount);
  if (!Number.isFinite(paid) || paid <= 0) return no("Enter a paid amount above 0, or leave it blank for the full quote.");
  l.paidAmount = Math.round(paid); l.paidAt = S.now();
  l.stage = "Won"; l.onb = S.pick("onb", l.interest);
  S.log(l, `Paid. Account created, login held. Onboarding: ${l.onb || "unassigned"}`);
  S.audit("System", `Payment received from ${l.co}. Account created, login held`);
  mail(l, "Payment received", "We received your payment. Setup starts now.");
  return ok(`Payment of ₹${l.paidAmount.toLocaleString("en-IN")} recorded${l.paidAmount === due ? "" : ` (quote is ₹${due.toLocaleString("en-IN")})`}. ${l.co} is now Won.`);
});
export const markLost = onLead((a, l, why) => { l.stage = "Lost"; l.why = why; S.log(l, `Marked lost: ${why}`); });
export const reopen = onLead((a, l) => { l.stage = "New"; l.att = 0; l.why = ""; S.log(l, "Reopened by manager"); });

export const toggleFeature = onLead((a, l, feature, on) => {
  if (!(FEAT[l.interest] || []).includes(feature)) return no("Unknown feature.");
  l.feat = on ? [...new Set([...featOn(l), feature])] : featOn(l).filter((f) => f !== feature);
  S.audit(l.onb || "Onboarding", `Feature ${feature} turned ${on ? "on" : "off"} for ${l.co}`);
  S.log(l, `Feature ${feature} ${on ? "on" : "off"}`);
});
export const toggleStep = onLead((a, l, i, on) => { l.checks = on ? [...new Set([...l.checks, i])] : l.checks.filter((x) => x !== i); });
export const handOver = onLead((a, l) => {
  if (l.checks.length < STEPS(l).length) return no("Tick every setup step first.");
  l.handed = true; l.svc = S.pick("svc", l.interest);
  l.handedAt = S.now(); l.planEnd = addMonths(l.handedAt, PLAN_MONTHS);
  mail(l, "Welcome to ILM ORA", "Your login and guide are ready.");
  S.log(l, `Login and guide sent. Service: ${l.svc || "unassigned"}`);
  S.log(l, `Plan runs ${PLAN_MONTHS} months, ends ${fmtDate(l.planEnd)}`);
  S.audit(l.onb || "Onboarding", `Handed over ${l.co}: login and guide sent`);
  return ok(`Handed over. Login and guide sent. The plan ends on ${fmtDate(l.planEnd)}.`);
});

export const raiseIssue = onLead((a, l, { text, priority = "Normal", source = "Form" }) => {
  l.issues.push({ t: text || `Issue ${l.issues.length + 1}`, done: false, pri: priority, age: 0, src: source, openedAt: S.now() });
  mail(l, "We received your issue", `Your issue is logged. Priority ${priority}, reply within ${SETTINGS.slaHours[priority]} hours.`);
  S.log(l, `Issue raised (${source}), priority ${priority}`);
  S.audit("Customer", `Issue from ${l.co} (${priority}) assigned to ${l.svc || "service manager"}`);
});
export const resolveIssue = onLead((a, l, i) => {
  if (!l.issues[i]) return no("Issue not found.");
  l.issues[i].done = true;
  l.issues[i].resolvedAt = S.now();
  S.log(l, `Issue resolved: ${l.issues[i].t}`);
  mail(l, "Update on your issue", "Your issue has been resolved. Reply here if it comes back.");
  S.audit(l.svc || "Service", `Resolved issue for ${l.co}`);
});
export function passSixHours() {
  db().leads.forEach((l) => l.issues.forEach((x) => { if (!x.done) x.age = (x.age || 0) + 6; }));
  return ok("6 hours passed. Late issues are marked LATE and the service manager is alerted.");
}

export const addNote = onLead((a, l, text) => {
  if (!String(text || "").trim()) return no("Write a note first.");
  S.log(l, `Note by ${ROLES[a.team]}: ${text.trim()}`);
  S.audit(ROLES[a.team], `Added a note on ${l.co}`);
});

export function reassignTeam({ team }, l) {
  if (team === "super") return l.stage !== "Won" ? "sales" : l.handed ? "svc" : "onb";
  return team === "sm" && l.stage !== "Won" ? "sales" : team === "om" && !l.handed ? "onb" : team === "svm" ? "svc" : "";
}
// Who may take this lead. A Custom lead has no product team, so any available sales executive can take it.
// p is a person with `load` (as listPeople returns).
export function canReassignTo(team, l, p) {
  if (p.team !== team || p.blocked) return false;
  if (team === "sales" && l.interest === "Custom") return !p.away && p.load < p.max;
  return p.prods.includes(l.interest);
}
export const reassign = onLead((a, l, to) => {
  const team = reassignTeam(a, l);
  const x = db().staff.find((s) => s.name === to);
  if (!x || !canReassignTo(team, l, { ...x, load: S.load(x) }))
    return no(team === "sales" && l.interest === "Custom" ? "That person is not available (away, blocked or at their limit)." : "That person does not cover this product.");
  l[team] = to; S.log(l, `Reassigned to ${to}`);
  S.audit(ROLES[a.team], `Reassigned ${l.co} to ${to}`);
  return ok(`Reassigned to ${to}.`);
});

export function recipients({ team }) {
  const people = (teams) => db().staff.filter((x) => teams.includes(x.team) && !x.blocked);
  const groups = P.map((g) => `grp:${g}`);
  if (team === "super") return ["Everyone", ...groups, ...people(["sm", "om", "svm"]).map((x) => x.name)];
  if (UNDER[team]) return ["All my team", ...groups, ...people(UNDER[team]).sort((a, b) => a.prod.localeCompare(b.prod)).map((x) => x.name), "Super admin"];
  return MGR[team] ? people([MGR[team]]).map((x) => x.name) : [];
}
export function sendMessage(actor, { to, subject, body, customer = "", urgent = false }) {
  if (!to || !subject || !body) return no("Choose who to send to and fill subject and message.");
  const from = me(actor);
  const under = UNDER[actor.team] || [];
  const others = db().staff.filter((x) => x.name !== from && !x.blocked);
  const names = to === "Everyone" ? others.map((x) => x.name)
    : to === "All my team" ? others.filter((x) => under.includes(x.team)).map((x) => x.name)
      : to.startsWith("grp:") ? others.filter((x) => x.prod === to.slice(4) && (actor.team === "super" || under.includes(x.team))).map((x) => x.name)
        : [to];
  names.forEach((n) => db().msgs.unshift({ id: db().msgs.length + 1, from, to: n, subject, body, customer, urgent, t: S.now(), read: false }));
  return ok(`Message sent to ${names.length} ${names.length === 1 ? "person" : "people"} (${S.lab(to)}).`);
}
export function markRead(actor, id) {
  const m = db().msgs.find((x) => x.id === id && x.to === me(actor));
  if (m) m.read = true;
  return ok();
}
export const askManager = onLead((a, l) => {
  const boss = db().staff.find((x) => x.team === MGR[a.team] && !x.away);
  if (!boss) return no("No manager is available.");
  sendMessage(a, { to: boss.name, subject: `Need help with ${l.co}`, body: "I need your help on this customer.", customer: l.co, urgent: true });
  S.audit(ROLES[a.team], `Asked ${boss.name} for help on ${l.co}`);
  return ok(`Your manager ${boss.name} was told (urgent) and can reply in Team messages.`);
});

export const sendEmail = onLead((a, l, { subject, body }) => {
  if (!subject || !body) return no("Write a subject and message.");
  mail(l, subject, body, "Sent", "Delivered by SES");
  return ok("Sent and saved on the lead.");
});
export const simulateReply = onLead((a, l, { subject, body } = {}) => {
  mail(l, subject ? `Re: ${subject}` : "Re: your demo", body || "Yes, that time works.", "Received", "Received by SES, saved on lead");
  if (l.stage === "Lost" && (l.why || "").startsWith("Unreachable")) { l.stage = "Contacted"; l.why = ""; l.att = 0; S.log(l, "Customer replied: lead reopened"); }
  return ok("Reply saved on the lead. The owner gets an alert.");
});

export function assignTask(actor, { to, title, due, leadName = "" }) {
  if (!to || !title || !due) return no("Choose the executive, write the task and pick the due time.");
  db().tasks.unshift({ id: db().tasks.length + 1, to, by: ROLES[actor.team], title, due, lead: leadName, done: false });
  S.audit(ROLES[actor.team], `Assigned task to ${to}: ${title}`);
  return ok(`Task assigned to ${to}. They get an alert and an email.`);
}
export function taskDone(actor, id) { const t = db().tasks.find((x) => x.id === id); if (t) t.done = true; return ok(); }

// Staff control. Block and Remove share the same guards.
function guard(x) {
  const others = db().staff.filter((y) => y !== x && y.team === x.team && !y.away);
  if (!OPS.includes(x.team)) return ["sm", "om", "svm", "fin"].includes(x.team) && !others.length ? `the only active ${ROLES[x.team]}. Add another person for this role first.` : "";
  const gap = x.prods.filter((p) => !others.some((y) => y.prods.includes(p)));
  return gap.length ? `nobody else would cover ${gap.join(", ")} as ${ROLES[x.team]}. Add someone first.` : "";
}
function moveWork(x, verb) {
  let n = 0;
  if (OPS.includes(x.team)) db().leads.forEach((l) => {
    if (l[x.team] !== x.name || !S.isOpen(x.team, l)) return;
    l[x.team] = S.pick(x.team, l.interest);
    S.log(l, `${x.name} ${verb}: moved to ${l[x.team] || "Unassigned"}`); n++;
  });
  return n;
}
const person = (name) => db().staff.find((s) => s.name === name);
export function setAway(actor, name, away) {
  const x = person(name);
  if (!x || x.blocked) return no("That person cannot be changed.");
  x.away = away; return ok();
}
export function setBlocked(actor, name, blocked) {
  const x = person(name);
  if (!x) return no("Person not found.");
  if (!blocked) { x.blocked = x.away = false; return ok(`${name} unblocked.`); }
  const why = guard(x);
  if (why) return no(`Cannot block ${name}: ${why}`);
  x.away = x.blocked = true;
  const n = moveWork(x, "blocked");
  S.audit("Super admin", `Blocked ${name}, ${n} open items moved`);
  return ok(`${name} blocked. ${n} open items moved to other people automatically.`);
}
export function removeStaff(actor, name) {
  const x = person(name);
  if (!x) return no("Person not found.");
  const why = guard(x);
  if (why) return no(`Cannot remove ${name}: ${why}`);
  x.away = true;
  const n = moveWork(x, "removed");
  db().staff.splice(db().staff.indexOf(x), 1);
  S.audit("Super admin", `Removed ${name} (${ROLES[x.team]}), ${n} open items moved`);
  return ok(`${name} removed. ${n} open items moved to others. History is kept.`);
}
export function addStaff(actor, { name, email, role, products = [], max }) {
  const c = RC[role] || {};
  const clean = String(name || "").replace(/[<>"&]/g, "").trim();
  const prods = c.p === "multi" ? products : c.p === "all" ? [...INT] : [];
  if (!clean || !email || !role || (c.p === "multi" && !prods.length)) return no("Fill every field marked *.");
  if (person(clean)) return no("Someone with that name already exists.");
  db().staff.push({ name: clean, email, team: role, prods, prod: c.p === "all" ? "All" : TEAMOF[prods[0]] || "-", max: c.w ? Number(max) || 20 : 0, away: false, blocked: false });
  S.audit("Super admin", `Created ${clean} as ${ROLES[role]}`);
  return ok(`Staff created as ${ROLES[role]}. A set-password email goes to them.`);
}

export function templates({ team }, leadId) {
  const l = leadId ? lead(leadId) : null;
  return S.tplFor(team).map((name) => ({ name, team: TD[name], subject: S.fillT(TPL[name][0], l), body: S.fillT(TPL[name][1], l), canEdit: ["super", "sm", "om", "svm"].includes(team) }));
}
