// Mock logic for the admin phase (Phase F). Pure functions: they take plain data in and give rows back,
// so they never touch the store. The staff actions themselves (away, block, remove, add) already live in
// workflow.js and are used through staffApi (setAway, setBlocked, removeStaff, addStaff).
import { DEPT, INT, RC, ROLES, TEAMOF } from "./constants";

export { DEPT, RC };

export const OPS = ["sales", "demo", "onb", "svc"];
const NO_PRODUCT = ["Custom", "Request for Teaching"];
// The interests a person can be assigned (the demo hides the two without a team).
export const ASSIGNABLE = INT.filter((i) => !NO_PRODUCT.includes(i));

const open = (l) => !["Won", "Lost"].includes(l.stage);
const rupees = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

// Approvals page: only discounts above 20% waiting for the super admin.
export const needsSuperAdmin = (l) => l.ok === "wait" && l.off > 20;
// Provisioning page: paid customers.
export const isPaid = (l) => l.stage === "Won";

// Staff page rows. `people` comes from staffApi.listPeople (each has `load`).
export function staffRows(people) {
  return people.map((x) => ({
    name: x.name,
    team: x.team,
    role: ROLES[x.team],
    products: x.prods.length > 6 ? "All" : x.prods.join(", ") || "-",
    open: OPS.includes(x.team) ? x.load : "-",
    max: x.max || "-",
    status: x.blocked ? "Blocked" : x.away ? "Away" : "Available",
    away: !!x.away,
    blocked: !!x.blocked,
  }));
}

// Add staff: what the chosen role needs.
export function roleNeeds(role) {
  const c = RC[role] || {};
  return {
    products: c.p === "multi",
    max: !!c.w,
    note: !role ? "" : c.p === "all" ? "This role covers all products, so no product is needed." : c.p === "multi" ? "" : "This role needs no product.",
  };
}

export const ROLES_TABLE = [
  ["Super admin", "Owner", "Everything", "Staff, roles, products, rules, approvals above 20%, block, reassign any work", "Customer passwords"],
  ["Sales manager", "Super admin", "All leads, team workload", "Assign, approve up to 20%, routing rules, templates, CSV import", "Add staff, onboarding setup"],
  ["Sales executive", "Super admin", "Own leads", "Call, qualify, book demo, send quote, mark lost", "Other people's leads"],
  ["Demo person", "Super admin", "Assigned demos", "Run demo, write notes, promised features, no show", "Prices, quotes"],
  ["Onboarding manager", "Super admin", "All paid customers", "Reassign agents, watch delays", "Sales prices"],
  ["Onboarding agent", "Super admin", "Assigned customers", "Checklist, hand over login and guide", "Sales history"],
  ["Service manager", "Super admin", "All active customers, issues", "Reassign agents, renewals", "Sales prices"],
  ["Service agent", "Super admin", "Assigned customers", "Reply, resolve issues", "Sales history"],
  ["Finance", "Super admin", "Won deals, discounts", "Check paid amount against quote", "Edit leads"],
  ["Trainer reviewer / Content manager", "Super admin", "Academic pages only", "Review trainers, catalog, batches", "Sales and customers"],
];

const free = (people, team, interest) => people.filter((x) => x.team === team && x.prods.includes(interest) && !x.away).length;

// Products page: each interest, where it goes, and how many free people per role.
export function productRows(people) {
  return INT.map((i) => ({
    interest: i,
    goesTo: i === "Request for Teaching" ? "Trainer reviewer" : TEAMOF[i] || "Sales manager",
    ...Object.fromEntries(OPS.map((t) => [t, `${free(people, t, i)} available`])),
  }));
}

// Reports page: by executive and by product. `leads` = every lead.
export function reportData(leads, people) {
  const byExec = people.filter((x) => x.team === "sales").map((x) => {
    const a = leads.filter((l) => l.sales === x.name);
    const won = a.filter((l) => l.stage === "Won").length;
    return {
      name: x.name, leads: a.length, won, lost: a.filter((l) => l.stage === "Lost").length,
      pct: a.length ? `${Math.round((won * 100) / a.length)}%` : "-", late: a.filter((l) => l.late).length,
    };
  });
  const byProduct = INT.map((i) => {
    const a = leads.filter((l) => l.interest === i);
    const w = a.filter((l) => l.stage === "Won");
    return { interest: i, leads: a.length, won: w.length, value: rupees(w.reduce((q, l) => q + (l.val || 0), 0)) };
  });
  return { byExec, byProduct };
}

// Health checks page: the 10 live checks. `slaLate` is passed in from staffApi.
export function healthChecks(leads, people, slaLate, load = (x) => x.load) {
  const gaps = [];
  OPS.forEach((t) => ASSIGNABLE.forEach((i) => { if (!free(people, t, i)) gaps.push(`${ROLES[t]} for ${i}`); }));
  const row = (check, result, detail, todo) => ({ check, result, detail, status: String(result) === "0" ? "OK" : "ACTION", todo });
  return [
    row("Products with nobody covering a role", gaps.length, gaps.slice(0, 4).join("; ") || "-", "Add or un-away someone for that product"),
    row("Leads with no owner", leads.filter((l) => open(l) && !l.sales).length, "", "Sales manager assigns them"),
    row("Late leads", leads.filter((l) => l.late).length, "", "Manager checks the owners"),
    row("Discounts above 20% waiting", leads.filter(needsSuperAdmin).length, "", "Approve or send back"),
    row("Paid customers with delayed setup", leads.filter((l) => l.stage === "Won" && !l.handed && l.id % 3 === 0).length, "", "Onboarding manager contacts the agent"),
    row("Late customer issues", leads.reduce((a, l) => a + (l.issues || []).filter(slaLate).length, 0), "", "Service manager reassigns"),
    row("People at 80% of their workload", people.filter((x) => x.max && load(x) >= 0.8 * x.max).length, "", "Raise their limit or add someone"),
    row("People away or blocked", people.filter((x) => x.away).length, "", "Check their open work was moved"),
    row("Failed account creations after payment", "0", "Needs the real backend", "Retry button plus alert to super admin"),
    row("Bounced or failed emails", "0", "Needs SES events", "Show on the lead and alert the owner"),
  ];
}

// Activity log: newest first, at most 60 (as the demo).
export const activityRows = (audit) => audit.slice(0, 60).map((x) => ({ time: x.t, who: x.who, what: x.what }));

export default { staffRows, roleNeeds, productRows, reportData, healthChecks, activityRows };
