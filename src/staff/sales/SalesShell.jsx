"use client";
// Top of every sample page: who you are, the sample person picker and, on a role's first page, "Your job".
import { useState } from "react";
import { listPeople, setActingPerson } from "../data/staffApi";
import { useActor, useData } from "../shared/actor";
import WhoAmI from "../shared/WhoAmI";
import JobBox from "../shared/JobBox";
import s from "../leads/leads.module.css";

export default function SalesShell({ job = false, children }) {
  const { team, name } = useActor();
  const [, setPicked] = useState("");
  const { data: people } = useData(listPeople, []);
  const mine = (people || []).filter((p) => p.team === team);

  return (
    <div className={s.page}>
      <WhoAmI />
      {mine.length > 1 ? (
        <div className={s.filters}>
          <select className={s.select} aria-label="Sample person" value={name} onChange={(e) => { setActingPerson(team, e.target.value); setPicked(e.target.value); }}>
            {mine.map((p) => <option key={p.name}>{p.name}</option>)}
          </select>
        </div>
      ) : null}
      {job ? <JobBox /> : null}
      <div key={`${team}-${name}`}>{children}</div>
    </div>
  );
}
