"use client";
import { useState } from "react";
import { useStaff } from "../StaffContext";
import * as api from "../data/staffApi";
import { ActorContext, useData } from "./actor";
import DashboardView from "./DashboardView";
import ListPage from "./ListPage";
import TeamMessagesPage from "./TeamMessagesPage";
import EmailsPage from "./EmailsPage";
import EmailTemplatesList from "./EmailTemplatesList";
import JobBox from "./JobBox";
import WhoAmI from "./WhoAmI";
import s from "../leads/leads.module.css";

const VIEWS = {
  Dashboard: <DashboardView />,
  "List page": <ListPage title="My leads" columns={["Company", "Contact", "Email", "Industry", "Interest", "Stage"]} />,
  "Team messages": <TeamMessagesPage />,
  Emails: <EmailsPage />,
  "Email templates": <EmailTemplatesList />,
};

export default function Preview() {
  const { isSuperAdmin, loading } = useStaff();
  const [role, setRole] = useState("");
  const [person, setPerson] = useState("");
  const [view, setView] = useState("Dashboard");
  const { data: people } = useData(api.listPeople, []);

  if (loading) return <p className={s.muted}>Loading…</p>;
  if (!isSuperAdmin) return <p className={s.errorBox} role="alert">Only the super admin can open this page. Set “View as” to “My account”.</p>;

  const actor = api.getActor(role, !role);
  const mine = (people || []).filter((p) => p.team === actor.team);

  return (
    <ActorContext.Provider value={actor}>
      <div className={s.page}>
        <div className={s.filters}>
          <select className={s.select} aria-label="Role" value={role} onChange={(e) => { setRole(e.target.value); setPerson(""); }}>
            <option value="">Super admin</option>
            {Object.entries(api.TEAM_OF_ROLE).map(([code, team]) => <option key={code} value={code}>{api.ROLES[team]}</option>)}
          </select>
          {role ? <select className={s.select} aria-label="Person" value={person || actor.name} onChange={(e) => { setPerson(e.target.value); api.setActingPerson(actor.team, e.target.value); }}>
            {mine.map((p) => <option key={p.name}>{p.name}</option>)}
          </select> : null}
          <button type="button" className={s.btnGhost} onClick={() => api.resetSample()}>Reset sample data</button>
        </div>
        <div className={s.tabs}>
          {Object.keys(VIEWS).map((v) => <button type="button" key={v} className={`${s.tab} ${view === v ? s.tabActive : ""}`} onClick={() => setView(v)}>{v}</button>)}
        </div>
        <WhoAmI />
        <JobBox />
        <div key={`${actor.team}-${actor.name}-${view}`}>{VIEWS[view]}</div>
      </div>
    </ActorContext.Provider>
  );
}
