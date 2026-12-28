"use client";
import { useSearchParams } from "next/navigation";
import { ADMIN_PAGES, adminHref } from "../routes";
import { PageHeader, Tabs } from "../ui/parts";
import History from "./History";
import Reports from "./Reports";

// Admin page with two tabs.
export default function ReportsHistory({ go }) {
  const page = ADMIN_PAGES.find((p) => p.slug === "reports");
  const wanted = useSearchParams().get("tab");
  const tab = page.tabs.find((t) => t.id === wanted)?.id || page.tabs[0].id;
  return (
    <>
      <PageHeader title={page.label} />
      <Tabs label={page.label} tabs={page.tabs} value={tab} onChange={(t) => go(`${adminHref("reports")}?tab=${t}`)} />
      {tab === "history" ? <History area="admin" /> : <Reports area="admin" onNavigate={go} />}
    </>
  );
}
