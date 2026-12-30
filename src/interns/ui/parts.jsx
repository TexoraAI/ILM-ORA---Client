"use client";
import { useContext } from "react";
import { usePathname } from "next/navigation";
import { Badge, Panel } from "@/design-system";
import { iconFor } from "../shell/menu";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import ScrollTabs from "@/design-system/responsive/ScrollTabs";
import { Empty } from "./states";
import { SrContext, srColumn } from "./data";

// Small label, large coloured title, subtitle. The label comes from the address.
const STUDIO = { manager: "Manager studio", observer: "Observer studio", intern: "Intern studio" };
export function PageHeader({ title, subtitle }) {
  const path = usePathname() || "";
  const label = path.startsWith("/interns/") ? STUDIO[path.split("/")[2]] : "Admin studio";
  return (
    <header className="mb-5 min-w-0 break-words">
      <p className="m-0 text-[11px] font-bold tracking-wider text-(--im-sub) uppercase">{label}</p>
      <h1 className="m-0 mt-1 text-2xl font-extrabold text-(--im-accent) sm:text-3xl">{title}</h1>
      {subtitle && <p className="m-0 mt-1 text-sm text-(--im-sub)">{subtitle}</p>}
    </header>
  );
}

// Plain link click that stays in the app. Ctrl/middle click still opens a new tab.
export const AppLink = ({ href, onNavigate, className, children, ...rest }) => (
  <a href={href} className={className} {...rest} onClick={(e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(href);
  }}>{children}</a>
);

// The icon follows the page that the card opens.
const CardIcon = ({ link }) => {
  const Icon = iconFor(String(link).split("?")[0].split("/")[3] || "");
  return <span aria-hidden className="mb-2 flex h-9 w-9 items-center justify-center rounded-[10px] bg-(--im-text)/5"><Icon size={18} /></span>;
};

export const MetricCards = ({ cards, onNavigate }) => (
  <div className="stat-grid mb-4">
    {cards.map((c) => (
      <AppLink key={c.label} href={c.link} onNavigate={onNavigate} className="block min-w-0 rounded-[14px] border border-(--im-border) bg-(--im-card) p-4 text-(--im-text) no-underline hover:border-(--im-accent) focus-visible:outline-2 focus-visible:outline-(--im-accent)">
        <CardIcon link={c.link} />
        <span className="block text-2xl font-extrabold">{c.value}</span>
        <span className="mt-1 block text-sm text-(--im-sub)">{c.label}</span>
      </AppLink>
    ))}
  </div>
);

const cell = (value, onNavigate, name) => {
  if (value === null || typeof value !== "object") return value;
  if (value.link) return <AppLink href={value.link} onNavigate={onNavigate} aria-label={`${value.label} ${name}`} className="font-semibold text-(--im-accent)">{value.label}</AppLink>;
  return <Badge tone={value.tone}>{value.label}</Badge>;
};

export function DataBox({ title, columns, rows, onNavigate, empty, noSr }) {
  const sr = useContext(SrContext) && !noSr;
  const shown = columns.map((c) => ({ ...c, render: (r) => cell(r[c.key], onNavigate, r[columns[0].key]) }));
  return (
    <Panel title={title} style={{ marginBottom: 14 }}>
      {rows.length === 0 ? <Empty title={empty} /> : <ResponsiveTable rows={rows} columns={sr ? [srColumn(), ...shown] : shown} />}
    </Panel>
  );
}

export const Tabs = ({ tabs, value, onChange, label }) => (
  <ScrollTabs ariaLabel={label} tabs={tabs} value={value} onChange={onChange} style={{ marginBottom: 14 }} />
);
