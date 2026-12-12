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
} from "lucide-react";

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
        label: "Leads",
        labelFor: (ctx) =>
          ctx.roleCodes.includes("FINANCE") && !ctx.isManager ? "Won deals" : "Leads",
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
        show: (ctx) => ctx.can("tasks:view"),
      },
      {
        key: "alerts",
        label: "Alerts",
        href: "/staff/alerts",
        icon: Bell,
        ready: true,
        description: "Sales alerts that need your attention.",
        show: (ctx) => ctx.can("tasks:view"),
      },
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
        // TODO 4c: restrict to catalog permission (for now every logged-in STAFF user sees this item).
        show: () => true,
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
        label: "Assignment rules",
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
        show: (ctx) => ctx.isManager,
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
        description: "Deleted courses and modules, kept for 14 days.",
        show: (ctx) => ctx.isManager,
      },
    ],
  },
  {
    key: "superadmin",
    title: "Super admin",
    show: (ctx) => ctx.isSuperAdmin,
    items: [
      {
        key: "provisioning",
        label: "Provisioning",
        href: "/staff/provisioning",
        icon: ShieldCheck,
        ready: true,
        description: "Set up staff accounts and access.",
        show: (ctx) => ctx.isSuperAdmin,
      },
    ],
  },
];

export function getItemLabel(item, ctx) {
  return typeof item.labelFor === "function" ? item.labelFor(ctx) : item.label;
}

// Groups the user may see, each with only the items the user may see.
// Groups that end up empty are dropped.
export function getVisibleMenu(ctx) {
  return staffMenu
    .filter((group) => group.show(ctx))
    .map((group) => ({
      key: group.key,
      title: group.title,
      items: group.items.filter((item) => item.show(ctx)),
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
export const staffModules = [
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
      { title: "Main", keys: ["leads", "tasks", "alerts"] },
      { title: "Manager", keys: ["dashboard", "assignment-rules", "templates", "imports"] },
    ],
  },
  {
    key: "trainer-review",
    label: "Trainer Review",
    icon: GraduationCap,
    sections: [{ title: "Main", keys: ["trainer-applications"] }],
  },
  {
    key: "content-manager",
    label: "Content Manager",
    icon: Library,
    sections: [
      { title: "Main", keys: ["batch-templates", "waitlist-demand", "catalog", "trash"] },
    ],
  },
  {
    key: "superadmin",
    label: "Super admin",
    icon: ShieldCheck,
    sections: [{ title: "Main", keys: ["provisioning"] }],
  },
];

// Modules the user may see. Each has sections with the visible items, plus
// `href` (first clickable item) for the main sidebar link.
// An item that no module lists is put in a "More" module so it is never lost.
export function getVisibleModules(ctx) {
  const visible = new Map(); // item key -> item
  for (const group of staffMenu) {
    if (!group.show(ctx)) continue;
    for (const item of group.items) {
      if (item.show(ctx)) visible.set(item.key, item);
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