"use client";
// Staff version of the public form (same fields, no captcha). Demo form() and submit().
import { useState } from "react";
import { IND, INT, PI, fieldsFor, listPeople, submitLead } from "../data/staffApi";
import { useActor, useData } from "../shared/actor";
import LeadDrawer from "../shared/LeadDrawer";
import PageHead from "./PageHead";
import s from "../leads/leads.module.css";

const VIA = ["Phone call", "Email", "WhatsApp", "Walk-in", "Referral"];

export default function NewLeadPage() {
  const actor = useActor();
  const [f, setF] = useState({});
  const [result, setResult] = useState(null);
  const [openId, setOpenId] = useState(null);
  const { data: people } = useData(listPeople, []);

  const set = (key) => (e) => setF({ ...f, [key]: e.target.value });
  const wrap = (label, control) => <label key={label} className={s.field}><span className={s.label}>{label}</span>{control}</label>;
  const input = (key, label, type = "text") => wrap(label, <input className={s.input} type={type} value={f[key] || ""} onChange={set(key)} />);
  const select = (key, label, options, onChange = set(key)) => wrap(label,
    <select className={s.select} value={f[key] || ""} onChange={onChange}>
      <option value="">Select</option>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>);

  // Changing the interest drops the answers that belonged to the old one.
  const pickInterest = (e) => {
    const { name, email, phone, org, industry, industryOther, via } = f;
    setF({ name, email, phone, org, industry, industryOther, via, interest: e.target.value });
  };

  const extra = ([label, options, many]) => {
    if (many) {
      const chosen = f[label] || [];
      return (
        <fieldset key={label} className={s.fieldFull}>
          <legend className={s.label}>{label}</legend>
          {options.split("|").map((o) => (
            <label key={o} className={s.toggle}>
              <input type="checkbox" checked={chosen.includes(o)} onChange={(e) => setF({ ...f, [label]: e.target.checked ? [...chosen, o] : chosen.filter((x) => x !== o) })} />{o}
            </label>
          ))}
        </fieldset>
      );
    }
    if (!options) return input(label, label);
    return [select(label, label, [...options.split("|"), "Custom"]), f[label] === "Custom" ? input(`${label}*`, `${label}: your answer`) : null];
  };

  const submit = async () => {
    const values = { ...f };
    fieldsFor(f.interest).forEach(([key]) => { if (values[key] === "Custom") values[key] = values[`${key}*`]; });
    const r = await submitLead(actor, values);
    setResult(r);
    if (r.ok) setF({});
  };

  const owners = (people || []).filter((p) => p.team === "sales" && !p.blocked && p.prods.includes(f.interest)).map((p) => p.name);

  return (
    <LeadDrawer leadId={openId} onClose={() => setOpenId(null)}>
      <div className={s.page}>
        <PageHead title="New lead" description={PI["New lead"]} />
        {result ? (
          <p className={s.notice} role="status">
            {result.message}{" "}
            {result.id ? <button type="button" className={s.companyLink} onClick={() => setOpenId(result.id)}>Open the lead</button> : null}
          </p>
        ) : null}
        <div className={s.formGrid}>
          {input("name", "Full name *")}
          {input("email", "Email *", "email")}
          {input("phone", "Phone", "tel")}
          {input("org", "Organisation name *")}
          {select("industry", "Industry *", IND)}
          {f.industry === "Other" ? input("industryOther", "Your industry") : null}
          {select("interest", "Choose your interest *", INT.filter((x) => x !== "Request for Teaching"), pickInterest)}
          {f.interest === "Custom" ? input("other", "Tell us what you need *") : null}
          {fieldsFor(f.interest).map(extra)}
          {select("via", "How did they contact you?", VIA)}
          {actor.team === "sm" ? select("owner", "Assign to (empty = by turn)", owners) : null}
          <button type="button" className={`${s.btnPrimary} ${s.fieldFull}`} onClick={submit}>Create lead</button>
        </div>
      </div>
    </LeadDrawer>
  );
}
