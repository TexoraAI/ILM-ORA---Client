"use client";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { canAccess } from "../roles";
import { useStoredRole } from "../hooks";
import { ADMIN_BASE, ADMIN_PAGES } from "../routes";
import Dashboard from "../dashboards/Dashboard";
import Competencies from "./Competencies";
import People from "./People";
import Requests from "./Requests";
import Tasks from "./Tasks";
import Permissions from "./Permissions";
import Courses from "./Courses";
import Settings from "./Settings";
import Library from "../library/Library";
import KraCertificates from "../kra/KraCertificates";
import ReportsHistory from "../reports/ReportsHistory";
import ImRoot from "../ui/ImRoot";
import { SrContext } from "../ui/data";
import { Loading, NoAccess, Empty } from "../ui/states";

// The shell reads the address, so pushState is enough (same as the shell's own menu).
const go = (href) => window.history.pushState(null, "", href);

const AdminLibrary = () => <Library area="admin" />;

// One component per slug. It gets go(href) and reads ?tab= itself.
const PAGES = { competencies: Competencies, people: People, requests: Requests, tasks: Tasks, library: AdminLibrary, kra: KraCertificates, reports: ReportsHistory, permissions: Permissions, courses: Courses, settings: Settings };

function Section() {
  const role = useStoredRole();
  const pathname = usePathname() || "";
  if (role === null) return <Loading />;
  if (!canAccess("admin", role)) return <NoAccess />;

  // ASSUMPTION: usePathname shows the typed address (not "/onboarding") under the rewrite.
  // window.location is the fallback if it does not.
  const path = pathname.startsWith(ADMIN_BASE) ? pathname : window.location.pathname;
  const slug = path.slice(ADMIN_BASE.length).replace(/^\/|\/$/g, "");
  if (!ADMIN_PAGES.some((p) => p.slug === slug)) return <Empty title="Page not found" />;
  if (!slug) return <Dashboard area="admin" onNavigate={go} />;
  const Page = PAGES[slug];
  return Page ? <Page go={go} /> : <Empty title="Page not found" />;
}

export default function AdminInternSection() {
  return (
    <ImRoot>
      <SrContext.Provider value>
        <Suspense fallback={<Loading />}><Section /></Suspense>
      </SrContext.Provider>
    </ImRoot>
  );
}
