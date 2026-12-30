"use client";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { areaForRole, canAccess, internHomeFor } from "../roles";
import { useLoad, useStoredRole } from "../hooks";
import { internPages, roleHref } from "../routes";
import { getAccount, getMenuCounts } from "../api/internApi";
import Dashboard from "../dashboards/Dashboard";
import ReviewContent from "../manager/ReviewContent";
import Roadmaps from "../manager/Roadmaps";
import AssignWork from "../manager/AssignWork";
import Tasks from "../manager/Tasks";
import MyInterns from "../manager/MyInterns";
import Observers from "../manager/Observers";
import CheckIns from "../manager/CheckIns";
import InternCheckIn from "../intern/CheckIn";
import MyCourses from "../intern/MyCourses";
import EntryTest from "../intern/EntryTest";
import MyTasks from "../intern/MyTasks";
import MyActivity from "../intern/MyActivity";
import ObserverMyInterns from "../observer/MyInterns";
import ObserverActivity from "../observer/Activity";
import ObserverCheckIns from "../observer/CheckIns";
import ObserverTasks from "../observer/Tasks";
import ObserverReports from "../observer/Reports";
import MyRequests from "../manager/Requests";
import Library from "../library/Library";
import Reports from "../reports/Reports";
import History from "../reports/History";
import WeeklyKra from "../kra/WeeklyKra";
import MyKra from "../kra/MyKra";
import Certificate, { MyCertificate } from "../intern/Certificate";
import InternShell from "./InternShell";
import Profile from "./Profile";
import ImRoot from "../ui/ImRoot";
import { Deactivated, Empty, ErrorState, Loading, NoAccess } from "../ui/states";

const ManagerLibrary = () => <Library area="manager" />;
const ManagerReports = ({ onNavigate }) => <Reports area="manager" onNavigate={onNavigate} />;
const ManagerHistory = () => <History area="manager" />;

// One component per "area/slug".
const PAGES = { "manager/my-certificate": MyCertificate, "manager/library": ManagerLibrary, "manager/reports": ManagerReports, "manager/history": ManagerHistory, "manager/weekly-kra": WeeklyKra, "intern/my-kra": MyKra, "intern/certificate": Certificate, "observer/activity": ObserverActivity, "observer/check-ins": ObserverCheckIns, "observer/tasks": ObserverTasks, "observer/reports": ObserverReports, "intern/my-activity": MyActivity, "observer/my-interns": ObserverMyInterns, "intern/my-tasks": MyTasks, "intern/entry-test": EntryTest, "intern/my-courses": MyCourses, "intern/check-in": InternCheckIn, "manager/requests": MyRequests, "manager/observers": Observers, "manager/check-ins": CheckIns, "manager/my-interns": MyInterns, "manager/tasks": Tasks, "manager/assign-work": AssignWork, "manager/roadmaps": Roadmaps, "manager/review-content": ReviewContent };

const plain = (node) => <ImRoot>{node}</ImRoot>;

function Allowed({ area, slug }) {
  const router = useRouter();
  const account = useLoad(() => getAccount(area), `account-${area}`);
  const ready = account.status === "ready" && account.data;
  const blocked = ready && account.data.deactivated === true;
  const open = ready && !blocked;
  // Counts are asked for only after the account is known to be active.
  const counts = useLoad(() => (open ? getMenuCounts(area) : {}), `counts-${area}-${open}`);
  const { reload: recount } = counts;
  useEffect(() => {
    window.addEventListener("im:changed", recount);
    return () => window.removeEventListener("im:changed", recount);
  }, [recount]);
  const pages = ready && !blocked ? internPages(area, account.data) : [];
  // An intern who is still locked is sent to Entry Test.
  const locked = pages.length === 1 && pages[0].slug === "entry-test";
  const redirect = locked && slug !== "entry-test" && slug !== "profile" ? roleHref(area, "entry-test") : null;
  useEffect(() => { if (redirect) router.replace(redirect); }, [redirect, router]);

  if (account.status === "error") return plain(<ErrorState onRetry={account.retry} error={account.error} />);
  if (!ready) return plain(<Loading />);
  if (blocked) return plain(<Deactivated />);
  if (redirect) return plain(<Loading />);

  const page = pages.find((p) => p.slug === slug);
  const go = (href) => router.push(href);
  const Page = PAGES[`${area}/${slug}`];
  let body;
  // Profile is for every role, also for a locked intern. It is opened from the account menu.
  if (slug === "profile") body = <Profile />;
  else if (!page) body = <Empty title="Page not found" />;
  else if (Page) body = <Page onNavigate={go} />;
  else if (!slug) body = <Dashboard area={area} onNavigate={go} />;
  else body = <Empty title="Page not found" />;
  return <InternShell area={area} pages={pages} slug={slug} counts={counts.data || {}} onNavigate={go}>{body}</InternShell>;
}

export default function InternPage() {
  const router = useRouter();
  const [area = "", ...rest] = useParams().path || [];
  const role = useStoredRole();
  // Signed out goes to login. "/interns" alone goes to the role's own home.
  const redirect = role === "" ? "/login" : !area && role ? internHomeFor(role) : null;
  useEffect(() => { if (redirect) router.replace(redirect); }, [redirect, router]);

  if (role === null || redirect) return plain(<Loading />);
  if (!canAccess(area, role) || areaForRole(role) !== area) return plain(<NoAccess />);
  return <Allowed key={area} area={area} slug={rest.join("/")} />;
}
