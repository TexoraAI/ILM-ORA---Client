// The only data entry point for the new staff screens. Screens never import mock files.
// Mock flag on: sample data. Flag off: the real calls are added by later prompts.
import { STAFF_MOCK } from "./mockFlag";
import * as S from "./mock/store";
import * as W from "./mock/workflow";
import * as C from "./mock/constants";
import { SETTINGS } from "./mock/settings";

export { SETTINGS };
export { SUPPORT, replyAddress } from "./supportConfig";
export const { INT, IND, ST, P, TEAMOF, TEAM_OF_ROLE, ROLES, PI, JOB, COL, FEAT, fieldsFor, STEPS, featOn, status, DOF, INTEREST_LEVELS, dueAmount, fmtDate, renewalInfo, setupDueDate } = C;
export const { slaLate, issueHours, lab } = S;
export const SALES_VIEWS = S.areas.sales.views;
export const reassignTeam = W.reassignTeam;
export const canReassignTo = W.canReassignTo;
export const subscribe = S.subscribe;

function guard(name) { if (!STAFF_MOCK) throw new Error(`${name} is not connected to the backend yet`); }
const read = (fn) => async (...args) => { guard(fn.name); return structuredClone(fn(...args)); };
const write = (fn) => async (...args) => { guard(fn.name); const result = fn(...args); S.save(); return result; };

// Which sample person "you" are, per role (the demo's person picker).
const acting = {};
export function setActingPerson(team, name) { acting[team] = name; S.save(); }
export function getActor(roleCode, isSuperAdmin = false) {
  if (isSuperAdmin) return { team: "super", name: "" };
  const team = C.TEAM_OF_ROLE[roleCode] || "";
  const people = S.state().staff.filter((s) => s.team === team);
  return { team, name: (people.find((s) => s.name === acting[team]) || people[0])?.name || "" };
}

export const listLeads = read(function listLeads(actor) { return actor ? W.visibleLeads(actor) : S.state().leads; });
export const getLead = read(function getLead(id) { return S.state().leads.find((l) => String(l.id) === String(id)) || null; });
export const listInterests = read(function listInterests() { return C.INT; });
export const listPeople = read(function listPeople() { return S.state().staff.map((s) => ({ ...s, load: S.load(s) })); });
export const listMessages = read(function listMessages(actor) {
  const me = actor.name || "Super admin";
  const all = S.state().msgs;
  return { inbox: all.filter((m) => m.to === me), sent: all.filter((m) => m.from === me), unread: all.filter((m) => m.to === me && !m.read).length };
});
export const listEmails = read(function listEmails(actor, leadId) {
  const ids = new Set(leadId ? [Number(leadId)] : W.visibleLeads(actor).map((l) => l.id));
  const co = Object.fromEntries(S.state().leads.map((l) => [l.id, l.co]));
  return S.state().mail.filter((m) => ids.has(m.leadId)).map((m) => ({ ...m, company: co[m.leadId] }));
});
export const listRecipients = read(function listRecipients(actor) { return W.recipients(actor).map((value) => ({ value, label: S.lab(value) })); });
export const listTemplates = read(W.templates);
export const listTasks = read(function listTasks() { return S.state().tasks; });
export const listAudit = read(function listAudit() { return S.state().audit; });

export const submitLead = write(W.submitLead);
export const logCall = write(W.logCall);
export const qualify = write(W.qualify);
export const bookDemo = write(W.bookDemo);
export const rebookDemo = write(W.rebookDemo);
export const demoDone = write(W.demoDone);
export const noShow = write(W.noShow);
export const remind = write(W.remind);
export const sendQuote = write(W.sendQuote);
export const approve = write(W.approve);
export const pay = write(W.pay);
export const markLost = write(W.markLost);
export const reopen = write(W.reopen);
export const toggleFeature = write(W.toggleFeature);
export const toggleStep = write(W.toggleStep);
export const handOver = write(W.handOver);
export const raiseIssue = write(W.raiseIssue);
export const resolveIssue = write(W.resolveIssue);
export const passSixHours = write(W.passSixHours);
export const addNote = write(W.addNote);
export const reassign = write(W.reassign);
export const sendMessage = write(W.sendMessage);
export const markRead = write(W.markRead);
export const askManager = write(W.askManager);
export const sendEmail = write(W.sendEmail);
export const simulateReply = write(W.simulateReply);
export const assignTask = write(W.assignTask);
export const taskDone = write(W.taskDone);
export const setAway = write(W.setAway);
export const setBlocked = write(W.setBlocked);
export const removeStaff = write(W.removeStaff);
export const addStaff = write(W.addStaff);
export const resetSample = write(S.reset);
// Read-only area call: does not save, so it is safe inside useData.
export const areaRead = read(function areaRead(area, name, ...args) { return S.areas[area][name](...args); });
export const areaCall = write(function areaCall(area, name, ...args) { return S.areas[area][name](...args); });
