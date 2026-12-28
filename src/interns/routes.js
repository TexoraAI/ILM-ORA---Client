// All routes and menu labels. Pages are wired in InternPage.jsx and AdminInternSection.jsx.
export const ADMIN_BASE = "/admin/intern-management";

const t = (...pairs) => pairs.map(([id, label]) => ({ id, label }));
const page = (slug, label, extra = {}) => ({ slug, label, ...extra });

const TASK_TABS = t(["active", "Active"], ["suggested", "Suggested"], ["completed", "Completed"]);

// Admin menu. ASSUMPTION: the URL slugs ("people", "kra", "reports").
export const ADMIN_PAGES = [
  page("", "Overview"),
  page("competencies", "Competencies", { desc: "What interns can be tested and trained on." }),
  page("people", "Teams & People", { tabs: t(["managers", "Managers"], ["teams", "Teams"], ["observers", "Observers"], ["interns", "Interns"]) }),
  page("requests", "Requests", { desc: "Things waiting for your decision." }),
  page("tasks", "Tasks", { tabs: TASK_TABS }),
  page("library", "Content Library", { desc: "Courses, who is doing which module, and approved content." }),
  page("kra", "KRA & Certificates", { tabs: t(["kra-settings", "KRA Settings"], ["certificates", "Certificates"]) }),
  page("reports", "Reports & History", { tabs: t(["reports", "Reports"], ["history", "History"]) }),
  page("permissions", "Permissions"),
  page("courses", "Courses"),
  page("settings", "Settings"),
];

export const adminHref = (slug) => (slug ? `${ADMIN_BASE}/${slug}` : ADMIN_BASE);

export const ROLE_PAGES = {
  manager: [
    page("", "Dashboard"),
    page("my-interns", "My Interns"),
    page("observers", "Observers"),
    page("roadmaps", "Roadmaps", { desc: "One detailed course per competency." }),
    page("assign-work", "Assign Work", { desc: "Three steps: competency, interns, modules." }),
    page("tasks", "Tasks", { tabs: TASK_TABS }),
    page("review-content", "Review Content", { countKey: "review", showZero: true, tabs: t(["waiting", "Waiting"], ["all", "All modules"]) }),
    page("check-ins", "Check-ins"),
    page("weekly-kra", "Weekly KRA"),
    page("reports", "Reports", { desc: "Observer reports and team numbers." }),
    page("requests", "Requests", { countKey: "requests", desc: "Edit and delete requests from your interns." }),
    page("library", "Content Library"),
    page("history", "History"),
    page("my-certificate", "My Certificate"),
  ],
  observer: [
    page("", "Dashboard"),
    page("my-interns", "My Interns"),
    page("activity", "Activity"),
    page("check-ins", "Check-ins"),
    page("tasks", "Tasks", { tabs: TASK_TABS }),
    page("reports", "Reports", { desc: "Send one daily and one weekly report to your manager.", tabs: t(["daily", "Daily report"], ["weekly", "Weekly report"]) }),
  ],
  intern: [
    page("", "Dashboard"),
    page("check-in", "Check-in"),
    page("my-courses", "My Courses"),
    page("my-tasks", "My Tasks", { tabs: TASK_TABS.filter((x) => x.id !== "suggested") }),
    page("my-activity", "My Activity"),
    page("my-kra", "My KRA"),
    page("certificate", "Certificate"),
  ],
};
export const ENTRY_TEST_PAGE = page("entry-test", "Entry Test");

export const peopleHref = (tab, internId) =>
  `${adminHref("people")}?tab=${tab}${internId == null ? "" : `&intern=${encodeURIComponent(internId)}`}`;

export const roleHref = (area, slug) => (slug ? `/interns/${area}/${slug}` : `/interns/${area}`);

// Fails closed: no account data means no pages.
export function internPages(area, account) {
  if (area !== "intern") return ROLE_PAGES[area] || [];
  if (!account) return [];
  return account.unlocked === true ? ROLE_PAGES.intern : [ENTRY_TEST_PAGE];
}
