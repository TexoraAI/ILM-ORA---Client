// Sidebar group and registry paths for the Admin shell.
import { GraduationCap, LayoutDashboard, Award, Users, Inbox, ListChecks, Library, BadgeCheck, BarChart3, ShieldCheck, BookOpen, Settings } from "lucide-react";
import { ADMIN_PAGES, adminHref } from "./routes";

const ICONS = [LayoutDashboard, Award, Users, Inbox, ListChecks, Library, BadgeCheck, BarChart3, ShieldCheck, BookOpen, Settings];

export const INTERN_ADMIN_PATHS = ADMIN_PAGES.map((p) => adminHref(p.slug));

export const INTERN_ADMIN_GROUP = {
  name: "Intern Management",
  icon: GraduationCap,
  children: ADMIN_PAGES.map((p, i) => ({ name: p.label, path: adminHref(p.slug), icon: ICONS[i] })),
};
