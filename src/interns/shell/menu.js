// Icons and groups for the three portals. routes.js stays the list of pages.
import { Activity, BadgeCheck, BarChart3, BookOpen, ClipboardCheck, ClipboardList, Eye, FileCheck2, History, Inbox, LayoutDashboard, Library, ListChecks, Map, Send, UserCheck, Users } from "lucide-react";

export const PORTAL = { manager: "Manager Portal", observer: "Observer Portal", intern: "Intern Portal" };

const ICONS = {
  "": LayoutDashboard, "my-interns": Users, observers: Eye, roadmaps: Map, "assign-work": Send, tasks: ListChecks,
  "review-content": FileCheck2, "check-ins": UserCheck, "check-in": UserCheck, "weekly-kra": BarChart3, reports: ClipboardList,
  requests: Inbox, library: Library, history: History, activity: Activity, "my-courses": BookOpen, "my-tasks": ListChecks,
  "my-activity": Activity, "my-kra": BarChart3, certificate: BadgeCheck, "my-certificate": BadgeCheck, "entry-test": ClipboardCheck,
};
export const iconFor = (slug) => ICONS[slug] || LayoutDashboard;

// Pages not named in a group are shown first, without a heading.
const GROUPS = {
  manager: [["People", ["my-interns", "observers", "check-ins"]], ["Learning", ["roadmaps", "assign-work", "review-content", "library", "tasks"]], ["Results", ["weekly-kra", "reports", "requests", "history", "my-certificate"]]],
  observer: [["Watch", ["my-interns", "activity", "check-ins"]], ["Work", ["tasks", "reports"]]],
  intern: [["Learning", ["my-courses", "my-tasks", "my-activity"]], ["Progress", ["my-kra", "certificate"]]],
};

export function groupPages(area, pages) {
  const groups = GROUPS[area] || [];
  const grouped = new Set(groups.flatMap(([, slugs]) => slugs));
  return [
    ["", pages.filter((p) => !grouped.has(p.slug))],
    ...groups.map(([title, slugs]) => [title, slugs.map((s) => pages.find((p) => p.slug === s)).filter(Boolean)]),
  ].filter(([, list]) => list.length);
}
