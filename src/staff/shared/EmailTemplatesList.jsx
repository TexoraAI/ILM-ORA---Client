"use client";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import * as api from "../data/staffApi";
import { useActor, useData } from "./actor";
import s from "../leads/leads.module.css";

const AUTO = [
  ["Missed call", "Sales", "Sorry we missed you", "Automatic: call not answered"],
  ["Last attempt", "Sales", "Last attempt to reach you", `Automatic: missed call ${api.SETTINGS.callAttempts}`],
  ["Receipt", "Billing", "Payment received", "Automatic: payment"],
  ["Login and guide", "Onboarding", "Welcome to ILM ORA", "Automatic: agent clicks Hand over"],
  ["Issue received", "Service", "We received your issue", "Automatic: customer raises an issue"],
];

export default function EmailTemplatesList() {
  const actor = useActor();
  // The first visible lead is used as the example for {name}, {company} and so on.
  const { data, loading, error } = useData(async () => api.listTemplates(actor, (await api.listLeads(actor))[0]?.id), [actor.team, actor.name]);
  const auto = AUTO.filter((x) => actor.team === "super" || x[1] === api.DOF[actor.team] || x[1] === "Billing")
    .map(([name, team, subject, used]) => ({ name, team, subject, body: "(system text)", used, who: "Super admin" }));
  const rows = [...(data || []).map((t) => ({ ...t, used: "Person picks it", who: t.canEdit ? "You can change" : "Your manager" })), ...auto];

  return (
    <div className={s.page}>
      <h1 className={s.title}>Email templates</h1>
      <p className={s.subtitle}>{api.PI["Email templates"]}</p>
      {error ? <p className={s.errorBox} role="alert">{error}</p> : null}
      <ResponsiveTable rowKey="name" rows={loading ? [] : rows} empty={loading ? "Loading…" : "No templates."} columns={[
        { key: "name", label: "Template", primary: true },
        { key: "team", label: "Team" },
        { key: "subject", label: "Subject" },
        { key: "body", label: "Message" },
        { key: "used", label: "Used when" },
        { key: "who", label: "Who can change it" },
      ]} />
    </div>
  );
}
