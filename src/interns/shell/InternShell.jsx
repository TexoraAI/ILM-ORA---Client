"use client";
// Same look as the existing portals: brand and portal name, sidebar with icons and groups, top header.
// No search, notifications or courses: the gateway blocks those for these three roles (contract 2).
import { useEffect, useState } from "react";
import { LogOut, Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun, User, X } from "lucide-react";
import { useAutoDarkMode } from "@/design-system";
import { getMyName } from "../api/internApi";
import { useLoad } from "../hooks";
import { roleHref } from "../routes";
import { AppLink } from "../ui/parts";
import ImRoot from "../ui/ImRoot";
import { signOut } from "../ui/signOut";
import { groupPages, iconFor, PORTAL } from "./menu";
import OrgLogo from "@/components/OrgLogo";

// Same "theme" key and "dark" class as the main shell.
function useThemeToggle() {
  const dark = useAutoDarkMode();
  useEffect(() => {
    try { document.documentElement.classList.toggle("dark", localStorage.getItem("theme") === "dark"); } catch {}
  }, []);
  return [dark, () => {
    document.documentElement.classList.toggle("dark", !dark);
    try { localStorage.setItem("theme", dark ? "light" : "dark"); } catch {}
  }];
}

// The sidebar colours of the existing portals.
const COLORS = {
  light: { "--sb-bg": "#F5F4F0", "--sb-line": "rgba(31,30,28,0.08)", "--sb-text": "#1F1E1B", "--sb-muted": "#83827A", "--sb-hover": "rgba(31,30,28,0.045)", "--sb-active": "rgba(31,30,28,0.07)", "--sb-head": "#ffffff" },
  dark: { "--sb-bg": "#191817", "--sb-line": "rgba(255,255,255,0.08)", "--sb-text": "#f2f1ee", "--sb-muted": "#a3a29b", "--sb-hover": "rgba(255,255,255,0.06)", "--sb-active": "rgba(255,255,255,0.1)", "--sb-head": "#0a0a0a" },
};
const ICON_BUTTON = "inline-flex h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border-0 bg-transparent px-2 text-sm text-(--sb-text) hover:bg-(--sb-hover)";

const Brand = ({ area }) => (
  <div className="min-w-0">
    <OrgLogo fallback={<p className="m-0 whitespace-nowrap font-serif text-[20px] font-bold leading-none"><span className="text-green-600">ILM</span><span className="ml-1 text-orange-500">ORA</span></p>} />
    <p className="m-0 mt-1 text-[9.5px] font-semibold tracking-wider text-(--sb-muted) uppercase">{PORTAL[area]}</p>
  </div>
);

export default function InternShell({ area, pages, slug, counts = {}, onNavigate, children }) {
  const [open, setOpen] = useState(false); // phone drawer
  const [small, setSmall] = useState(false); // desktop: icons only
  const [dark, toggle] = useThemeToggle();
  const myName = useLoad(getMyName, "my-name");
  const name = myName.data || "";
  const { reload: renamed } = myName;
  useEffect(() => {
    window.addEventListener("im:profile", renamed);
    return () => window.removeEventListener("im:profile", renamed);
  }, [renamed]);
  const go = (href) => { setOpen(false); onNavigate(href); };
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const menu = (compact) => (
    <nav aria-label="Intern menu" className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
      {groupPages(area, pages).map(([title, list]) => (
        <div key={title || "top"} className="mb-1">
          {title && !compact && <p className="m-0 px-3 pt-3 pb-1 text-[11px] font-semibold text-(--sb-muted)">{title}</p>}
          {list.map((p) => {
            const active = p.slug === slug;
            const Icon = iconFor(p.slug);
            const count = counts[p.countKey];
            const badge = count > 0 || (p.showZero && count === 0);
            return (
              <AppLink key={p.slug} href={roleHref(area, p.slug)} onNavigate={go} aria-current={active ? "page" : undefined} title={compact ? p.label : undefined} aria-label={compact ? p.label : undefined}
                className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-(--sb-text) no-underline hover:bg-(--sb-hover) ${active ? "bg-(--sb-active) font-semibold" : "font-medium"} ${compact ? "justify-center" : ""}`}>
                <Icon size={18} strokeWidth={1.75} className="shrink-0" aria-hidden />
                {!compact && <span className="min-w-0 flex-1 truncate">{p.label}</span>}
                {badge && <span className={`rounded-full bg-[#D97757] px-1.5 text-xs text-white ${compact ? "absolute top-0 right-0" : ""}`}>{count}</span>}
              </AppLink>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div style={COLORS[dark ? "dark" : "light"]} className="flex min-h-dvh text-(--sb-text)">
      <aside className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-(--sb-line) bg-(--sb-bg) md:flex ${small ? "w-16" : "w-64"}`}>
        <div className="flex items-center justify-between gap-2 px-3 py-4">
          {!small && <Brand area={area} />}
          <button type="button" className={ICON_BUTTON} aria-label={small ? "Open menu" : "Fold menu"} onClick={() => setSmall(!small)}>{small ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
        </div>
        {menu(small)}
      </aside>
      {open && (
        <div className="fixed inset-0 z-[60] flex md:hidden">
          <div role="dialog" aria-modal="true" aria-label="Menu" className="flex w-72 max-w-[85vw] flex-col bg-(--sb-bg)">
            <div className="flex items-center justify-between gap-2 px-3 py-4"><Brand area={area} /><button type="button" autoFocus className={ICON_BUTTON} aria-label="Close menu" onClick={() => setOpen(false)}><X size={18} /></button></div>
            {menu(false)}
          </div>
          <button type="button" tabIndex={-1} aria-label="Close menu" className="flex-1 border-0 bg-black/40" onClick={() => setOpen(false)} />
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-(--sb-line) bg-(--sb-head) px-3 py-2">
          <button type="button" className={`${ICON_BUTTON} md:hidden`} aria-expanded={open} aria-label="Menu" onClick={() => setOpen(true)}><Menu size={20} /></button>
          <span className="md:hidden"><Brand area={area} /></span>
          <span className="flex-1" />
          <button type="button" className={ICON_BUTTON} aria-label={dark ? "Light mode" : "Dark mode"} onClick={toggle}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <details className="relative">
            <summary aria-label="Account menu" className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full bg-[#D97757] text-sm font-bold text-white">{name.trim().charAt(0).toUpperCase() || "?"}</summary>
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-(--sb-line) bg-(--sb-head) p-2 shadow-lg">
              <p className="m-0 truncate px-2 text-sm font-semibold">{name || "My account"}</p>
              <p className="m-0 px-2 pb-2 text-xs text-(--sb-muted)">{PORTAL[area]}</p>
              <AppLink href={roleHref(area, "profile")} onNavigate={(href) => { document.activeElement?.closest("details")?.removeAttribute("open"); go(href); }} className={`${ICON_BUTTON} w-full justify-start no-underline`}><User size={16} />Profile</AppLink>
              <button type="button" className={`${ICON_BUTTON} w-full justify-start`} onClick={signOut}><LogOut size={16} />Sign out</button>
            </div>
          </details>
        </header>
        <main className="min-w-0 flex-1 pb-16"><ImRoot>{children}</ImRoot></main>
      </div>
    </div>
  );
}
