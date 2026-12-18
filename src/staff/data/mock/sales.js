// Mock logic for the sales phase (ported from the demo's sales pages).
// Reads go through staffApi.areaRead("sales", ...), writes through staffApi.areaCall("sales", ...).
import { IND, INT, ROLES } from "./constants";
import { SETTINGS } from "./settings";
import * as S from "./store";
import * as W from "./workflow";

const closed = (l) => ["Won", "Lost"].includes(l.stage);
const executives = () => S.state().staff.filter((x) => x.team === "sales");

// Which leads each sales list shows (demo PAGES).
const views = {
  today: (l) => l.late || l.stage === "New",
  quotes: (l) => l.stage === "Proposal",
  demosBooked: (l) => !!l.demo && !closed(l),
  alerts: (l) => l.late || l.ok === "wait" || l.stage === "New",
  unassigned: (l) => !l.sales,
  late: (l) => l.late,
  approvals: (l) => l.ok === "wait",
};

// Manager tasks plus automatic follow-ups for one executive.
function myTasks({ name }) {
  const given = S.state().tasks.filter((t) => t.to === name);
  const auto = S.state().leads.filter((l) => l.sales === name && views.today(l)).slice(0, 8)
    .map((l) => ({ id: `auto-${l.id}`, leadId: l.id, lead: l.co, by: "Automatic", due: "Today", title: l.late ? "Follow up now" : "Make the first call" }));
  return [...given, ...auto];
}

function reports() {
  const { leads } = S.state();
  const byExecutive = executives().map((x) => {
    const own = leads.filter((l) => l.sales === x.name);
    const won = own.filter((l) => l.stage === "Won").length;
    return { name: x.name, leads: own.length, won, lost: own.filter((l) => l.stage === "Lost").length,
      rate: own.length ? `${Math.round((won * 100) / own.length)}%` : "-", late: own.filter((l) => l.late).length };
  });
  const byProduct = INT.map((interest) => {
    const list = leads.filter((l) => l.interest === interest);
    const won = list.filter((l) => l.stage === "Won");
    return { name: interest, leads: list.length, won: won.length, value: `₹${(won.reduce((a, l) => a + l.val, 0) / 100000).toFixed(1)}L` };
  });
  return { byExecutive, byProduct };
}

function team() {
  const { leads } = S.state();
  return executives().map((x) => ({ name: x.name, team: x.prod, records: leads.filter((l) => l.sales === x.name).length, availability: x.away ? "Away" : "Available" }));
}

function healthChecks() {
  const { leads, staff } = S.state();
  const gaps = [];
  ["sales", "demo", "onb", "svc"].forEach((t) => INT.filter((i) => !["Custom", "Request for Teaching"].includes(i)).forEach((i) => {
    if (!staff.some((x) => x.team === t && x.prods.includes(i) && !x.away)) gaps.push(`${ROLES[t]} for ${i}`);
  }));
  const top = SETTINGS.discount.manager;
  return [
    ["Products with nobody covering a role", gaps.length, gaps.slice(0, 4).join("; "), "Add or un-away someone for that product"],
    ["Leads with no owner", leads.filter((l) => !closed(l) && !l.sales).length, "", "Sales manager assigns them"],
    ["Late leads", leads.filter((l) => l.late).length, "", "Manager checks the owners"],
    [`Discounts above ${top}% waiting`, leads.filter((l) => l.ok === "wait" && l.off > top).length, "", "Approve or send back"],
    ["Paid customers with delayed setup", leads.filter((l) => l.stage === "Won" && !l.handed && l.id % 3 === 0).length, "", "Onboarding manager contacts the agent"],
    ["Late customer issues", leads.reduce((a, l) => a + l.issues.filter(S.slaLate).length, 0), "", "Service manager reassigns"],
    ["People at 80% of their workload", staff.filter((x) => x.max && S.load(x) >= 0.8 * x.max).length, "", "Raise their limit or add someone"],
    ["People away or blocked", staff.filter((x) => x.away).length, "", "Check their open work was moved"],
    ["Failed account creations after payment", 0, "Needs the real backend", "Retry button plus alert to super admin"],
    ["Bounced or failed emails", 0, "Needs SES events", "Show on the lead and alert the owner"],
  ].map(([check, result, detail, todo]) => ({ check, result, detail: detail || "-", status: result ? "ACTION" : "OK", todo }));
}

const lostLeads = () => S.state().leads.filter((l) => l.stage === "Lost")
  .map((l) => ({ id: l.id, co: l.co, interest: l.interest, why: l.why || "Lost", owner: l.sales || "Unassigned" }));

// ---- Sample CSV import ----
const COLUMNS = [
  { name: "Name", needed: true }, { name: "Email", needed: true }, { name: "Phone", needed: false },
  { name: "Organisation", needed: true }, { name: "Industry", needed: true }, { name: "Interest", needed: true },
  { name: "Source", needed: false },
];
const csvColumns = () => COLUMNS;

// Comma separated, double quotes allowed around a value.
function parseCsv(text) {
  const rows = [[]];
  let cell = "";
  let quoted = false;
  const src = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === "," || c === "\n") {
      rows.at(-1).push(cell.trim()); cell = "";
      if (c === "\n") rows.push([]);
    } else cell += c;
  }
  rows.at(-1).push(cell.trim());
  return rows.filter((r) => r.some(Boolean));
}

function importCsv(actor, text) {
  const [head = [], ...rows] = parseCsv(text);
  const at = Object.fromEntries(head.map((h, i) => [h.toLowerCase(), i]));
  const missing = COLUMNS.filter((c) => c.needed && !(c.name.toLowerCase() in at)).map((c) => c.name);
  if (missing.length) return { ok: false, message: `Missing columns: ${missing.join(", ")}.`, problems: [] };
  if (!rows.length) return { ok: false, message: "The file has no rows.", problems: [] };

  const match = (list, value) => list.find((x) => x.toLowerCase() === value.toLowerCase());
  const problems = [];
  let created = 0;
  rows.forEach((r, n) => {
    const get = (column) => r[at[column.toLowerCase()]] || "";
    const fail = (problem) => problems.push({ row: n + 2, problem });
    const empty = COLUMNS.filter((c) => c.needed && !get(c.name)).map((c) => c.name);
    if (empty.length) return fail(`Empty: ${empty.join(", ")}`);
    const interest = match(INT, get("Interest"));
    if (!interest || interest === "Request for Teaching") return fail(`Unknown interest "${get("Interest")}"`);
    const industry = match(IND, get("Industry"));
    if (!industry) return fail(`Unknown industry "${get("Industry")}"`);
    const email = get("Email").toLowerCase();
    if (S.state().leads.some((l) => (l.email || "").toLowerCase() === email)) return fail("Skipped: already a lead");
    const result = W.submitLead(actor, { name: get("Name"), email: get("Email"), phone: get("Phone"), org: get("Organisation"),
      industry, interest, other: "Custom request (CSV import)", via: get("Source") });
    if (result.ok) created++;
    else fail(result.message);
  });
  if (created) S.audit(ROLES[actor.team], `Imported ${created} leads from CSV`);
  return { ok: created > 0, message: `${created} leads created, ${problems.length} rows not imported.`, problems };
}

export default { views, myTasks, reports, team, healthChecks, lostLeads, csvColumns, importCsv };
