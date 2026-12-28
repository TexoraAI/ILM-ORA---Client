"use client";
import { useSearchParams } from "next/navigation";
import { ADMIN_PAGES, peopleHref } from "../routes";
import { PageHeader, Tabs } from "../ui/parts";
import Managers from "./Managers";
import Teams from "./Teams";
import Observers from "./Observers";
import Interns from "./Interns";
import InternProfile from "./InternProfile";

const VIEWS = { managers: Managers, teams: Teams, observers: Observers, interns: Interns };

// Rendered only inside AdminInternSection, which checks the role first.
export default function People({ go }) {
  const params = useSearchParams();
  const page = ADMIN_PAGES.find((p) => p.slug === "people");
  const tab = page.tabs.find((t) => t.id === params.get("tab"))?.id || "managers";
  const internId = params.get("intern");
  if (tab === "interns" && internId) return <InternProfile key={internId} internId={internId} go={go} />;
  const View = VIEWS[tab];
  return (
    <>
      <PageHeader title={page.label} />
      <Tabs label={page.label} tabs={page.tabs} value={tab} onChange={(id) => go(peopleHref(id))} />
      <View go={go} />
    </>
  );
}
