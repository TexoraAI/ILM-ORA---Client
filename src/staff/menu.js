// Staff menu config. Plain data, no JSX.
// ready:false  -> shown greyed with a "Soon" tag, not clickable (no link, no 404).
// Later tasks flip ready to true, one item at a time.
// show(ctx): ctx is the value of useStaff() (can, canAny, isManager, isSuperAdmin, roleCodes).
// labelFor(ctx) (optional): label that depends on the user; falls back to label.
import {
  LayoutDashboard,
  Users,
  ListChecks,
  Bell,
  Gauge,
  Shuffle,
  Mail,
  Upload,
  ShieldCheck,
  UserCheck,
  LayoutTemplate,
  Hourglass,
  Library,
  Trash2,
  Briefcase,
  GraduationCap,
  Sun,
  FileText,
  CalendarCheck,
  Kanban,
  UserPlus,
  Clock,
  BadgeCheck,
  ClipboardList,
  BarChart3,
  UsersRound,
  HeartPulse,
  Presentation,
  Calendar,
  CircleCheck,
  Building2,
  ListTodo,
  AlarmClock,
  Handshake,
  LifeBuoy,
  RefreshCw,
  Trophy,
  TriangleAlert,
  Percent,
  MessagesSquare,
  Inbox,
  MailPlus,
  Package,
  Route,
  UserCog,
  KeyRound,
  History,
  Wallet,
  Settings2,
  BookOpenCheck,
} from "lucide-react";
import { hasOnlyNewRoles } from "./permissions";
import { STAFF_MOCK } from "./data/mockFlag";

// Service staff can read their own alerts while issues, enquiry routing or renewal reminders are on.
export const hasServiceAlerts = (flags) => Boolean(flags?.issues || flags?.enquiries || flags?.renewals);

// An item added for the new roles. It starts greyed ("Soon"); add ready: true when its page exists.
// `permission` null means the group rule alone decides (super admin items).
function newItem(key, label, href, icon, permission, description) {
  const show = permission ? (ctx) => ctx.can(permission) : (ctx) => ctx.isSuperAdmin;
  return { key, label, href, icon, description, show, ready: false, isNew: true };
}

// A page that exists with sample data only: clickable in mock mode, unchanged ("Soon" or hidden) without it.
const sample = (item, show) => ({ ...item, ready: STAFF_MOCK, ...(show ? { show } : {}) });
// A page that has a real screen in both modes (sample data in sample mode, the real API otherwise). Roles still hide it
// through `show`; the server answers 403 if a role changes after the menu was drawn, and the screen says so.
const real = (item, show) => ({ ...item, ready: true, ...(show ? { show } : {}) });
// Sales manager pages that the super admin already has in the Super admin group (live mode only, so no double entry).
const salesManagerLive = (ctx) => ctx.can("leads:manage") && (STAFF_MOCK || !ctx.isSuperAdmin);
// Agent items: managers also hold the view permission, but the demo shows them only to agents (and the super admin).
const agentOnly = (view, manage) => (ctx) => ctx.can(view) && (!ctx.can(manage) || ctx.isSuperAdmin);
const isExecutive = (ctx) => ctx.can("leads:edit") && !ctx.roleCodes.includes("SALES_MANAGER");
// Real sales mail (GET /emails) is for the sales roles and the super admin. Other teams have no email list yet.
const salesMailRole = (ctx) => ctx.isSuperAdmin || ctx.roleCodes.some((r) => r === "SALES_EXECUTIVE" || r === "SALES_MANAGER");
const otherMailRole = (ctx) => ctx.can("messages:view") && !salesMailRole(ctx) && !ctx.roleCodes.includes("DEMO_PERSON") && !ctx.roleCodes.includes("FINANCE");
// Approvals (GET /approvals): managers and the super admin only; the executive gets 403, so never list it for them.
const managerTasksOn = (ctx) => !STAFF_MOCK && Boolean(ctx.flags?.managerTasks);
const canApprove = (ctx) => ctx.can("leads:manage") && (ctx.isSuperAdmin || !ctx.roleCodes.includes("SALES_EXECUTIVE"));

export const staffMenu = [
  {
    key: "main",
    title: null,
    show: () => true,
    items: [
      {
        key: "overview",
        label: "Overview",
        href: "/staff",
        icon: LayoutDashboard,
        ready: true,
        description: "Your role and what you can access.",
        show: () => true,
      },
      {
        key: "leads",
        label: "All leads",
        labelFor: (ctx) => {
          if (ctx.roleCodes.includes("FINANCE") && !ctx.isManager) return "Won deals";
          return STAFF_MOCK && ctx.roleCodes.includes("SALES_EXECUTIVE") && !ctx.isManager ? "My leads" : "All leads";
        },
        href: "/staff/leads",
        icon: Users,
        ready: true,
        description: "Sales leads and quotes.",
        show: (ctx) => ctx.can("leads:view"),
      },
      {
        key: "tasks",
        label: "My tasks",
        href: "/staff/tasks",
        icon: ListChecks,
        ready: true,
        description: "Your follow-up tasks.",
        show: (ctx) => ctx.can("tasks:view") && ctx.can("leads:view"),
      },
      {
        key: "alerts",
        label: "Alerts",
        href: "/staff/alerts",
        icon: Bell,
        ready: true,
        description: "Sales alerts that need your attention.",
        show: (ctx) => (ctx.can("tasks:view") && ctx.can("leads:view")) || ctx.can("trainer_applications:view") || (hasServiceAlerts(ctx.flags) && ctx.can("issues:view")),
      },
      // Manager tasks (Step 12). Live mode only, while the switch is on. The sales manager has them as a tab on "Tasks".
      {
        key: "given-tasks",
        label: "Tasks",
        href: "/staff/tasks/given",
        icon: ClipboardList,
        ready: true,
        description: "Tasks you gave to your team.",
        show: (ctx) => managerTasksOn(ctx) && ctx.can("team_tasks:manage") && !ctx.roleCodes.includes("SALES_MANAGER"),
      },
      {
        key: "my-manager-tasks",
        label: "My tasks",
        href: "/staff/tasks/mine",
        icon: ListChecks,
        ready: true,
        description: "Tasks your manager gave you.",
        show: (ctx) => managerTasksOn(ctx) && ctx.can("tasks:view") && !ctx.isSuperAdmin && !ctx.roleCodes.some((r) => r === "SALES_MANAGER" || r === "SALES_EXECUTIVE"),
      },
      real(newItem("today", "Today", "/staff/sales/today", Sun, "leads:edit", "What needs your attention today."), isExecutive),
      // No list endpoint for quotes yet (quotes are made and tracked on the lead), so live mode does not list this page.
      sample(newItem("quotes", "Quotes", "/staff/sales/quotes", FileText, "quotes:create", "Quotes you made and their status."), (ctx) => STAFF_MOCK && isExecutive(ctx) && ctx.can("quotes:create")),
      { ...sample(newItem("demos-booked", "Demos booked", "/staff/sales/demos-booked", CalendarCheck, "leads:edit", "Booked demos, who gives them and their status."), (ctx) => isExecutive(ctx) || (!STAFF_MOCK && ctx.roleCodes.includes("SALES_MANAGER") && !ctx.isSuperAdmin)), flag: "demos" },
      // Executive dashboard: sample numbers in mock mode, GET /dashboard/me otherwise. New lead: the real dialog (POST /leads).
      real(newItem("sales-dashboard", "Dashboard", "/staff/dashboard", Gauge, "leads:edit", "Your numbers today."), (ctx) => isExecutive(ctx) && !ctx.isManager),
      real(newItem("new-lead", "Create lead", "/staff/sales/new-lead", UserPlus, "leads:create", "Add a lead yourself."), (ctx) => ctx.can("leads:create")),
      {
        key: "trainer-applications",
        label: "Trainer applications",
        href: "/staff/trainer-applications",
        icon: UserCheck,
        ready: true,
        description: "Review applications from new trainers.",
        show: (ctx) => ctx.can("trainer_applications:view"),
      },
      {
        key: "teaching-requests",
        label: "Teaching requests",
        href: "/staff/teaching-requests",
        icon: BookOpenCheck,
        ready: true,
        description: "Teaching requests from customers (read only).",
        show: (ctx) => ctx.can("trainer_applications:view"),
      },
      {
        key: "batch-templates",
        label: "Batch templates",
        href: "/staff/batch-templates",
        icon: LayoutTemplate,
        ready: true,
        description: "Course batch templates.",
        show: (ctx) => ctx.can("batch_templates:view"),
      },
      {
        key: "waitlist-demand",
        label: "Waitlist demand",
        href: "/staff/waitlist-demand",
        icon: Hourglass,
        ready: true,
        description: "Courses people are waiting for.",
        show: (ctx) => ctx.can("waitlist:view"),
      },
      {
        key: "catalog",
        label: "Catalog courses",
        href: "/staff/catalog",
        icon: Library,
        ready: true,
        description: "Catalog courses, their items and Free / Pro access.",
        // TODO 4c: restrict to catalog permission (for now hidden only from users who have new roles alone).
        show: (ctx) => !hasOnlyNewRoles(ctx.roleCodes),
      },
    ],
  },
  {
    key: "manager",
    title: "Manager",
    show: (ctx) => ctx.isManager,
    items: [
      {
        key: "dashboard",
        label: "Dashboard",
        href: "/staff/dashboard",
        icon: Gauge,
        ready: true,
        description: "Team numbers at a glance.",
        show: (ctx) => ctx.isManager,
      },
      {
        key: "assignment-rules",
        label: STAFF_MOCK ? "Routing rules" : "Assignment rules",
        href: "/staff/assignment-rules",
        icon: Shuffle,
        ready: true,
        description: "How new leads are assigned.",
        show: (ctx) => ctx.isManager,
      },
      {
        key: "templates",
        label: "Email templates",
        href: "/staff/templates",
        icon: Mail,
        ready: true,
        description: "Email templates for the sales team.",
        // Mock mode lists it once, under Communication.
        show: (ctx) => ctx.isManager && !STAFF_MOCK,
      },
      {
        key: "imports",
        label: "CSV import",
        href: "/staff/imports",
        icon: Upload,
        ready: true,
        description: "Bring in leads from a CSV file.",
        show: (ctx) => ctx.isManager,
      },
      {
        key: "trash",
        label: "Trash",
        href: "/staff/trash",
        icon: Trash2,
        ready: true,
        description: STAFF_MOCK ? "Deleted courses and modules, kept for 14 days." : "Lost and disqualified leads.",
        show: (ctx) => ctx.isManager,
      },
      real(newItem("pipeline", "Pipeline", "/staff/sales/pipeline", Kanban, "leads:manage", "Team leads by stage.")),
      real(newItem("unassigned", "Unassigned", "/staff/sales/unassigned", UserPlus, "leads:manage", "Leads that have no owner yet.")),
      real(newItem("late", "Late", "/staff/sales/late", Clock, "leads:manage", "Leads and follow-ups that are overdue.")),
      // Listed only while discount approval is on (a 404 means it is off), and never for executives.
      { ...sample(newItem("approvals", "Approvals", "/staff/sales/approvals", BadgeCheck, "leads:manage", "Requests waiting for your decision."), (ctx) => canApprove(ctx) && salesManagerLive(ctx)), flag: "discount" },
      real(newItem("team-tasks", "Tasks", "/staff/sales/tasks", ClipboardList, "leads:manage", "Tasks across the sales team.")),
      real(newItem("reports", "Reports", "/staff/sales/reports", BarChart3, "leads:manage", "Sales results and trends."), salesManagerLive),
      real(newItem("team", "Team", "/staff/sales/team", UsersRound, "leads:manage", "Your sales people and their workload."), salesManagerLive),
      real(newItem("health-checks", "Health checks", "/staff/sales/health", HeartPulse, "leads:manage", "Gaps in lead data and follow-ups."), salesManagerLive),
    ],
  },
  {
    key: "superadmin",
    title: "Super admin",
    show: (ctx) => ctx.isSuperAdmin,
    items: [
      // View-only list of every lead (GET /sales/all-leads). Live mode only: sample mode already has "All leads".
      real(newItem("all-leads", "Leads", "/staff/sales/all-leads", Users, null, "All leads. View only."), (ctx) => !STAFF_MOCK && ctx.isSuperAdmin),
      real(newItem("sales-team", "Sales team", "/staff/sales/sales-team", UsersRound, null, "Sales staff and their open leads."), (ctx) => !STAFF_MOCK && ctx.isSuperAdmin),
      {
        key: "provisioning",
        label: "Provisioning",
        href: "/staff/provisioning",
        icon: ShieldCheck,
        ready: true,
        description: "Set up staff accounts and access.",
        show: (ctx) => ctx.isSuperAdmin,
      },
      // Live mode: always listed; a 404 (discount approval off) shows the "switched off" box on the page.
      real(newItem("discount-approvals", STAFF_MOCK ? "Approvals (above 20%)" : "Discount approvals", "/staff/admin/approvals", Percent, null, "Discounts above 20% waiting for approval.")),
      // Staff, Add staff and Roles and control are hidden from the Sales CRM panel: staff are managed from
      // "Staff & Roles" in the main Super admin sidebar. Only the super admin could see these three, so no
      // other role changes. Their routes (/staff/admin/staff, /add-staff, /roles) are kept.
      // real(newItem("staff-users", "Staff", "/staff/admin/staff", UserCog, null, "Staff accounts.")),
      // Sample mode: the sample Add staff form. Live mode: the Staff screen opens its real "New staff user" dialog (?new=1).
      // real(newItem("add-staff", "Add staff", STAFF_MOCK ? "/staff/admin/add-staff" : "/staff/admin/staff?new=1", UserPlus, null, "Create a login. Pick the department, then the role.")),
      // real(newItem("roles", "Roles and control", "/staff/admin/roles", KeyRound, null, "What each role can do.")),
      real(newItem("products", "Products", "/staff/admin/products", Package, null, "Products you sell.")),
      {
        key: "crm-settings",
        label: "CRM settings",
        href: "/staff/admin/crm-settings",
        icon: Settings2,
        ready: true,
        description: "Switches for lead routing and assignment.",
        show: (ctx) => ctx.isSuperAdmin,
      },
      // Sample mode: the sample Assignment rules page. Live mode: the real rotation view (GET /sales/routing/rules); a 404 shows the "switched off" box.
      real(newItem("routing-rules", "Routing rules", STAFF_MOCK ? "/staff/assignment-rules" : "/staff/admin/routing-rules", Route, null, "Which team gets which work.")),
      real(newItem("admin-reports", "Reports", "/staff/admin/reports", BarChart3, null, "Results across all teams.")),
      real(newItem("admin-health-checks", "Health checks", "/staff/admin/health", HeartPulse, null, "Problems across all teams.")),
      // No backend: listed with a "Soon" tag in live mode.
      { ...sample(newItem("activity-log", "Activity log", "/staff/admin/activity", History, null, "Who changed what, and when.")), ...(STAFF_MOCK ? {} : { alwaysSoon: true }) },
    ],
  },
  {
    key: "demo",
    title: "Demo",
    show: (ctx) => ctx.can("demos:view"),
    items: [
      { ...sample(newItem("my-demos", "My demos", "/staff/demo/my-demos", Presentation, "demos:view", "Demos assigned to you.")), flag: "demos" },
      { ...sample(newItem("demo-calendar", "Calendar", "/staff/demo/calendar", Calendar, "demos:view", "Your demo schedule.")), flag: "demos" },
      { ...sample(newItem("completed-demos", "Completed", "/staff/demo/completed", CircleCheck, "demos:view", "Demos you have finished.")), flag: "demos" },
    ],
  },
  {
    key: "onboarding",
    title: "Onboarding",
    show: (ctx) => ctx.can("onboarding:view"),
    items: [
      { ...sample(newItem("my-onboardings", "My customers", "/staff/onboarding/my-customers", Building2, "onboarding:view", "Customers you are onboarding."), agentOnly("onboarding:view", "onboarding:manage")), flag: "onboarding" },
      { ...sample(newItem("onboarding-checklist", "Checklist", "/staff/onboarding/checklist", ListTodo, "onboarding:view", "Setup steps for each customer."), agentOnly("onboarding:view", "onboarding:manage")), flag: "onboarding" },
      { ...sample(newItem("completed-onboardings", "Completed", "/staff/onboarding/completed", CircleCheck, "onboarding:view", "Customers who finished onboarding."), agentOnly("onboarding:view", "onboarding:manage")), flag: "onboarding" },
    ],
  },
  {
    key: "onboarding-manager",
    title: "Onboarding · Manager",
    show: (ctx) => ctx.can("onboarding:manage"),
    items: [
      { ...sample(newItem("onboarding-dashboard", "Dashboard", "/staff/onboarding/dashboard", Gauge, "onboarding:manage", "Onboarding numbers at a glance.")), flag: "onboarding" },
      { ...sample(newItem("onboarding-customers", "Customers", "/staff/onboarding/customers", Building2, "onboarding:manage", "All customers in onboarding.")), flag: "onboarding" },
      { ...sample(newItem("onboarding-delayed", "Delayed", "/staff/onboarding/delayed", AlarmClock, "onboarding:manage", "Onboardings running late.")), flag: "onboarding" },
      { ...sample(newItem("onboarding-handed-over", "Handed over", "/staff/onboarding/handed-over", Handshake, "onboarding:manage", "Customers passed to the service team.")), flag: "onboarding" },
      real(newItem("onboarding-team", "Team", "/staff/onboarding/team", UsersRound, "onboarding:manage", "Your onboarding people and their workload.")),
    ],
  },
  {
    key: "service",
    title: "Service",
    show: (ctx) => ctx.can("issues:view"),
    items: [
      { ...sample(newItem("my-issues", "My issues", "/staff/service/my-issues", LifeBuoy, "issues:view", "Customer issues assigned to you."), agentOnly("issues:view", "issues:manage")), flag: "issues" },
      { ...sample(newItem("my-service-customers", "My customers", "/staff/service/my-customers", Building2, "issues:view", "Customers you look after."), agentOnly("issues:view", "issues:manage")), flag: "issues" },
      // Listed only while existing_customer_routing_enabled is on (never in sample mode).
      { ...newItem("enquiries", "Enquiries", "/staff/service/enquiries", Inbox, "issues:view", "Requests from existing customers."), ready: true, show: (ctx) => Boolean(ctx.flags?.enquiries) && ctx.can("issues:view") },
    ],
  },
  {
    key: "service-manager",
    title: "Service · Manager",
    show: (ctx) => ctx.can("issues:manage"),
    items: [
      { ...sample(newItem("service-dashboard", "Dashboard", "/staff/service/dashboard", Gauge, "issues:manage", "Service numbers at a glance.")), flag: "issues" },
      { ...sample(newItem("issues", "Issues", "/staff/service/issues", LifeBuoy, "issues:manage", "All customer issues.")), flag: "issues" },
      { ...sample(newItem("service-customers", "Customers", "/staff/service/customers", Building2, "issues:manage", "All customers in service.")), flag: "issues" },
      { ...sample(newItem("renewals", "Renewals", "/staff/service/renewals", RefreshCw, "issues:manage", "Renewals coming up.")), flag: "renewals" },
      real(newItem("service-team", "Team", "/staff/service/team", UsersRound, "issues:manage", "Your service people and their workload.")),
    ],
  },
  {
    key: "finance",
    title: "Finance",
    show: (ctx) => ctx.can("finance:view"),
    items: [
      real(newItem("won-deals", "Won deals", "/staff/finance/won-deals", Trophy, "finance:view", "Deals that were won.")),
      real(newItem("mismatches", "Mismatches", "/staff/finance/mismatches", TriangleAlert, "finance:view", "Payments that do not match the deal.")),
      real(newItem("discounts", "Discounts", "/staff/finance/discounts", Percent, "finance:view", "Discounts given on deals.")),
    ],
  },
  {
    key: "communication",
    title: "Communication",
    show: (ctx) => ctx.can("messages:view"),
    items: [
      { ...sample(newItem("team-messages", "Team messages", "/staff/messages", MessagesSquare, "messages:view", "Messages between staff.")), flag: "messages" },
      // Sales roles: the real list (GET /emails). Onboarding and service: no backend list yet, so "Soon" (sample data in mock mode).
      real(newItem("emails", "Emails", "/staff/emails", Inbox, "messages:view", "Emails sent to and from customers."), (ctx) => ctx.can("messages:view") && !ctx.roleCodes.includes("DEMO_PERSON") && (STAFF_MOCK || salesMailRole(ctx))),
      { ...sample(newItem("emails-soon", "Emails", "/staff/emails", Inbox, "messages:view", "Emails sent to and from customers."), (ctx) => !STAFF_MOCK && otherMailRole(ctx)), alwaysSoon: true },
      { ...sample(newItem("comm-templates", "Email templates", "/staff/templates", MailPlus, "messages:view", "Ready-made emails."), (ctx) => ctx.can("messages:view") && (STAFF_MOCK || !ctx.isManager)), flag: "templates" },
    ],
  },
];

export function getItemLabel(item, ctx) {
  return typeof item.labelFor === "function" ? item.labelFor(ctx) : item.label;
}

// Unfinished new items are listed only for the super admin and in mock "View as" mode.
function isListed(item, ctx) {
  if (!item.show(ctx)) return false;
  // Live mode: a page behind a CRM switch that is off is hidden for everyone (a 404 means "feature off"),
  // not shown as "Soon". "Soon" is kept for pages that have no backend at all.
  if (!STAFF_MOCK && item.flag && !item.ready && ctx.flags && ctx.flags.loaded) return false;
  // alwaysSoon: shown greyed with "Soon" to everyone who may see it (pages with no backend that the team expects).
  return !(item.isNew && !item.ready && !ctx.showUnfinished && !item.alwaysSoon);
}

// New pages this user's permissions allow, finished or not (used by the Overview).
export function getNewPages(ctx) {
  return staffMenu
    .filter((group) => group.show(ctx))
    .map((group) => ({
      key: group.key,
      title: group.title || "Sales CRM",
      items: group.items.filter((item) => item.isNew && item.show(ctx)).map((item) => live(item, ctx)),
    }))
    .filter((group) => group.items.length > 0);
}

// Groups the user may see, each with only the items the user may see.
// Groups that end up empty are dropped.
// Items with a `flag` become ready when that CRM switch is on (ctx.flags).
const live = (item, ctx) => (item.flag && ctx.flags?.[item.flag] ? { ...item, ready: true } : item);

export function getVisibleMenu(ctx) {
  if (!STAFF_MOCK) return getLiveGroups(ctx);
  return staffMenu
    .filter((group) => group.show(ctx))
    .map((group) => ({
      key: group.key,
      title: group.title,
      items: group.items.map((item) => live(item, ctx)).filter((item) => isListed(item, ctx)),
    }))
    .filter((group) => group.items.length > 0);
}

export function getMenuItem(key) {
  for (const group of staffMenu) {
    const found = group.items.find((item) => item.key === key);
    if (found) return found;
  }
  return null;
}

// Overview matches only "/staff" exactly; the others also match sub-pages.
export function isItemActive(item, pathname) {
  const path = (pathname || "").replace(/\/+$/, "") || "/";
  if (item.href === "/staff") return path === "/staff";
  return path === item.href || path.startsWith(item.href + "/");
}

// ---------------------------------------------------------------------------
// Layout layer (UI only). Groups the items above into the main-sidebar modules
// and the sub-sidebar sections. It never decides who may see what: visibility
// always comes from group.show + item.show above, so permissions are unchanged.
// ---------------------------------------------------------------------------
// Sample mode keeps this layout exactly as it was.
const sampleModules = [
  {
    key: "overview",
    label: "Overview",
    icon: LayoutDashboard,
    sections: [{ title: null, keys: ["overview"] }],
  },
  {
    key: "sales",
    label: "Sales CRM",
    icon: Briefcase,
    sections: [
      { title: "Main", keys: STAFF_MOCK
          ? ["sales-dashboard", "today", "leads", "tasks", "alerts", "quotes", "demos-booked", "new-lead"]
          : ["leads", "tasks", "alerts", "today", "quotes", "demos-booked"] },
      {
        title: "Manager",
        keys: [
          "dashboard", "assignment-rules", "templates", "imports",
          "pipeline", "unassigned", "late", "approvals", "team-tasks", "reports", "team", "health-checks",
          ...(STAFF_MOCK ? ["trash"] : []), // lost leads; without mock data Trash stays under Catalog
        ],
      },
    ],
  },
  {
    key: "academics",
    label: "Trainers & Batches",
    icon: GraduationCap,
    sections: [
      { title: "Main", keys: ["trainer-applications", "teaching-requests", "batch-templates", "waitlist-demand"] },
    ],
  },
  {
    key: "catalog",
    label: "Catalog",
    icon: Library,
    sections: [{ title: "Main", keys: STAFF_MOCK ? ["catalog"] : ["catalog", "trash"] }],
  },
  {
    key: "superadmin",
    label: "Super admin",
    icon: ShieldCheck,
    sections: [{ title: "Main", keys: ["sales-team", "provisioning", "discount-approvals", "staff-users", "add-staff", "roles", "products", "crm-settings", "routing-rules", "admin-reports", "admin-health-checks", "activity-log"] }],
  },
  {
    key: "demo",
    label: "Demo",
    icon: Presentation,
    sections: [
      { title: "Main", keys: ["my-demos", "demo-calendar", "completed-demos"] },
    ],
  },
  {
    key: "onboarding",
    label: "Onboarding",
    icon: Handshake,
    sections: [
      { title: "Main", keys: ["my-onboardings", "onboarding-checklist", "completed-onboardings"] },
      { title: "Manager", keys: ["onboarding-dashboard", "onboarding-customers", "onboarding-delayed", "onboarding-handed-over", "onboarding-team"] },
    ],
  },
  {
    key: "service",
    label: "Service",
    icon: LifeBuoy,
    sections: [
      { title: "Main", keys: ["my-issues", "my-service-customers", "enquiries"] },
      { title: "Manager", keys: ["service-dashboard", "issues", "service-customers", "renewals", "service-team"] },
    ],
  },
  {
    key: "finance",
    label: "Finance",
    icon: Wallet,
    sections: [
      { title: "Main", keys: ["won-deals", "mismatches", "discounts"] },
    ],
  },
  {
    key: "communication",
    label: "Communication",
    icon: MessagesSquare,
    sections: [
      { title: "Main", keys: ["team-messages", "emails", "comm-templates"] },
    ],
  },
];

// Live layout (sample mode off), grouped like the demo: Home, Leads and deals, Activities, Communication,
// Reports, Team, Admin. Items the user may not see, or whose CRM switch is off, are simply not listed.
// Onboarding and service customer pages sit under Team (sections "Onboarding" and "Service"); their agent queues under Activities.
const liveModules = [
  {
    key: "home",
    label: "Home",
    icon: LayoutDashboard,
    sections: [{ title: null, keys: ["overview", "dashboard", "sales-dashboard", "onboarding-dashboard", "service-dashboard", "today", "alerts"] }],
  },
  {
    key: "leads-deals",
    label: "Leads and deals",
    icon: Briefcase,
    sections: [
      { title: "Leads", keys: ["leads", "new-lead", "pipeline", "unassigned", "late", "quotes", "approvals", "discount-approvals"] },
      { title: "Finance", keys: ["won-deals", "mismatches", "discounts"] },
    ],
  },
  {
    key: "activities",
    label: "Activities",
    icon: ListChecks,
    sections: [
      { title: "Sales", keys: ["tasks", "team-tasks", "demos-booked"] },
      { title: "Demos", keys: ["my-demos", "demo-calendar", "completed-demos"] },
      { title: "Onboarding", keys: ["my-onboardings", "onboarding-checklist", "completed-onboardings"] },
      { title: "Service", keys: ["my-issues", "my-service-customers", "enquiries"] },
    ],
  },
  {
    key: "communication",
    label: "Communication",
    icon: MessagesSquare,
    sections: [{ title: "Main", keys: ["team-messages", "emails", "emails-soon", "comm-templates", "templates"] }],
  },
  {
    key: "reports",
    label: "Reports",
    icon: BarChart3,
    sections: [{ title: "Main", keys: ["reports", "admin-reports", "health-checks", "admin-health-checks"] }],
  },
  {
    key: "team",
    label: "Team",
    icon: UsersRound,
    sections: [
      { title: "People", keys: ["team", "onboarding-team", "service-team"] },
      { title: "Onboarding", keys: ["onboarding-customers", "onboarding-delayed", "onboarding-handed-over"] },
      { title: "Service", keys: ["issues", "service-customers", "renewals"] },
    ],
  },
  {
    key: "admin",
    label: "Admin",
    icon: ShieldCheck,
    sections: [
      { title: "Setup", keys: ["provisioning", "crm-settings", "assignment-rules", "routing-rules", "imports", "trash", "activity-log"] },
      { title: "Staff", keys: ["staff-users", "add-staff", "roles", "products"] },
      { title: "Trainers and batches", keys: ["trainer-applications", "teaching-requests", "batch-templates", "waitlist-demand"] },
      { title: "Catalog", keys: ["catalog"] },
    ],
  },
];

export const staffModules = STAFF_MOCK ? sampleModules : liveModules;

// Modules the user may see. Each has sections with the visible items, plus
// `href` (first clickable item) for the main sidebar link.
// An item that no module lists is put in a "More" module so it is never lost.
export function getVisibleModules(ctx) {
  if (!STAFF_MOCK) return getLiveModules(ctx);
  const visible = new Map(); // item key -> item
  for (const group of staffMenu) {
    if (!group.show(ctx)) continue;
    for (const item of group.items) {
      const it = live(item, ctx);
      if (isListed(it, ctx)) visible.set(it.key, it);
    }
  }

  const used = new Set();
  const modules = staffModules.map((mod) => ({
    key: mod.key,
    label: mod.label,
    icon: mod.icon,
    sections: mod.sections.map((section) => ({
      title: section.title,
      items: section.keys
        .filter((k) => visible.has(k))
        .map((k) => {
          used.add(k);
          return visible.get(k);
        }),
    })),
  }));

  const leftovers = [...visible.values()].filter((item) => !used.has(item.key));
  if (leftovers.length > 0) {
    modules.push({
      key: "more",
      label: "More",
      icon: LayoutDashboard,
      sections: [{ title: "Main", items: leftovers }],
    });
  }

  return modules
    .map((mod) => {
      const sections = mod.sections.filter((s) => s.items.length > 0);
      const all = sections.flatMap((s) => s.items);
      const first = all.find((item) => item.ready);
      return { ...mod, sections, itemCount: all.length, href: first ? first.href : null };
    })
    .filter((mod) => mod.itemCount > 0);
}

// ---------------------------------------------------------------------------
// Live sidebar (sample mode off): exactly the demo's sidebar for each role.
// Source: docs/ILM_ORA_flow_demo_FINAL_spec.html (PAGES per role, NG item -> group, GN group names, ORD group order).
// Each role lists its groups and, per group, [item key, label shown] in the demo's order. Only the menu entry is
// decided here: item.show (permissions), CRM switches and "Soon" still come from the items above, and no route changes.
// ---------------------------------------------------------------------------
const GROUP_ORDER = ["Home", "Leads and deals", "Activities", "Communication", "Customers", "Reports", "Team", "Admin"];
const GROUP_ICON = {
  "Home": LayoutDashboard,
  "Leads and deals": Briefcase,
  "Activities": ListChecks,
  "Communication": MessagesSquare,
  "Customers": Building2,
  "Reports": BarChart3,
  "Team": UsersRound,
  "Admin": ShieldCheck,
};

export const LIVE_DEMO_MENU = {
  SUPER_ADMIN: [
    ["Home", [["dashboard", "Dashboard"]]],
    ["Leads and deals", [["all-leads", "Leads"], ["discount-approvals", "Discount approvals"]]],
    ["Activities", [["given-tasks", "Tasks"]]],
    ["Communication", [["team-messages", "Team messages"]]],
    ["Customers", [["provisioning", "Provisioning"]]],
    ["Reports", [["admin-reports", "Reports"]]],
    ["Team", [["sales-team", "Sales team"], ["staff-users", "Staff"], ["add-staff", "Add staff"], ["roles", "Roles and control"]]],
    ["Admin", [["admin-health-checks", "Health checks"], ["products", "Products"], ["routing-rules", "Routing rules"], ["crm-settings", "CRM settings"], ["activity-log", "Activity log"]]],
  ],
  SALES_MANAGER: [
    ["Home", [["dashboard", "Dashboard"]]],
    ["Leads and deals", [["pipeline", "Pipeline"], ["unassigned", "Unassigned"], ["late", "Late"], ["approvals", "Approvals"], ["new-lead", "Create lead"]]],
    ["Activities", [["team-tasks", "Tasks"], ["demos-booked", "Demos booked"]]],
    ["Communication", [["team-messages", "Team messages"], ["emails", "Emails"], ["templates", "Email templates"]]],
    ["Reports", [["reports", "Reports"]]],
    ["Team", [["team", "Team"]]],
    ["Admin", [["health-checks", "Health checks"], ["assignment-rules", "Routing rules"], ["imports", "CSV import"], ["trash", "Trash"]]],
  ],
  SALES_EXECUTIVE: [
    ["Home", [["sales-dashboard", "Dashboard"], ["today", "Today"], ["alerts", "Alerts"]]],
    ["Leads and deals", [["leads", "My leads"], ["quotes", "Quotes"], ["new-lead", "Create lead"]]],
    ["Activities", [["tasks", "My tasks"], ["demos-booked", "Demos booked"]]],
    ["Communication", [["team-messages", "Team messages"], ["emails", "Emails"], ["comm-templates", "Email templates"]]],
  ],
  DEMO_PERSON: [
    ["Activities", [["my-demos", "My demos"], ["demo-calendar", "Calendar"], ["completed-demos", "Completed"], ["my-manager-tasks", "My tasks"]]],
    ["Communication", [["team-messages", "Team messages"], ["comm-templates", "Email templates"]]],
  ],
  ONBOARDING_MANAGER: [
    ["Home", [["onboarding-dashboard", "Dashboard"]]],
    ["Activities", [["given-tasks", "Tasks"], ["my-manager-tasks", "My tasks"]]],
    ["Communication", [["team-messages", "Team messages"], ["emails-soon", "Emails"], ["comm-templates", "Email templates"]]],
    ["Customers", [["onboarding-customers", "Customers"], ["onboarding-delayed", "Delayed"], ["onboarding-handed-over", "Handed over"]]],
    ["Team", [["onboarding-team", "Team"]]],
  ],
  ONBOARDING_AGENT: [
    ["Activities", [["completed-onboardings", "Completed"], ["my-manager-tasks", "My tasks"]]],
    ["Communication", [["team-messages", "Team messages"], ["comm-templates", "Email templates"], ["emails-soon", "Emails"]]],
    ["Customers", [["my-onboardings", "My customers"], ["onboarding-checklist", "Checklist"]]],
  ],
  SERVICE_MANAGER: [
    ["Home", [["service-dashboard", "Dashboard"]]],
    ["Activities", [["given-tasks", "Tasks"], ["my-manager-tasks", "My tasks"]]],
    ["Communication", [["team-messages", "Team messages"], ["emails-soon", "Emails"], ["comm-templates", "Email templates"]]],
    ["Customers", [["issues", "Issues"], ["service-customers", "Customers"], ["renewals", "Renewals"], ["enquiries", "Enquiries"]]],
    ["Team", [["service-team", "Team"]]],
  ],
  SERVICE_AGENT: [
    ["Activities", [["my-manager-tasks", "My tasks"]]],
    ["Communication", [["team-messages", "Team messages"], ["comm-templates", "Email templates"], ["emails-soon", "Emails"]]],
    ["Customers", [["my-issues", "My issues"], ["my-service-customers", "My customers"], ["enquiries", "Enquiries"]]],
  ],
  FINANCE: [
    ["Leads and deals", [["won-deals", "Won deals"], ["mismatches", "Mismatches"], ["discounts", "Discounts"]]],
  ],
  // The demo has no group for these two roles' pages, so its code files them under the default group "Customers".
  TRAINER_REVIEWER: [
    ["Customers", [["trainer-applications", "Trainer applications"], ["teaching-requests", "Teaching requests"], ["waitlist-demand", "Waitlist demand"]]],
  ],
  CONTENT_MANAGER: [
    ["Customers", [["catalog", "Catalog courses"], ["batch-templates", "Batch templates"], ["waitlist-demand", "Waitlist demand"]]],
  ],
};

// Which demo menus apply to this user. The super admin has only the Super admin menu.
export function liveRoleKeys(ctx) {
  if (ctx.isSuperAdmin) return ["SUPER_ADMIN"];
  return (ctx.roleCodes || []).filter((code) => LIVE_DEMO_MENU[code]);
}

// [{ key, title, items }] in the demo's group order. A user with several roles gets the groups merged
// (items in role order, no item twice). A user with no known role only gets Overview.
function getLiveGroups(ctx) {
  const byKey = new Map();
  staffMenu.forEach((group) => group.items.forEach((item) => byKey.set(item.key, item)));

  const groups = new Map(); // group name -> items
  const seen = new Set();
  liveRoleKeys(ctx).forEach((role) => {
    LIVE_DEMO_MENU[role].forEach(([groupName, entries]) => {
      entries.forEach(([key, label]) => {
        const base = byKey.get(key);
        if (!base || seen.has(key)) return;
        const item = { ...live(base, ctx), label, labelFor: undefined };
        if (!item.show(ctx) || !isListed(item, ctx)) return;
        seen.add(key);
        if (!groups.has(groupName)) groups.set(groupName, []);
        groups.get(groupName).push(item);
      });
    });
  });

  if (groups.size === 0) {
    const overview = byKey.get("overview");
    return overview ? [{ key: "home", title: "Home", items: [overview] }] : [];
  }
  return GROUP_ORDER.filter((name) => groups.has(name)).map((name) => ({
    key: name.toLowerCase().replace(/ /g, "-"),
    title: name,
    items: groups.get(name),
  }));
}

function getLiveModules(ctx) {
  return getLiveGroups(ctx).map((group) => {
    const first = group.items.find((item) => item.ready);
    return {
      key: group.key,
      label: group.title,
      icon: GROUP_ICON[group.title] || LayoutDashboard,
      sections: [{ title: null, items: group.items }],
      itemCount: group.items.length,
      href: first ? first.href : null,
    };
  });
}
