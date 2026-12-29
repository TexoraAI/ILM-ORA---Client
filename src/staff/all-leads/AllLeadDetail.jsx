"use client";
// Super admin: one lead. Loads GET /sales/all-leads/{id} and hands it to the display-only view.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "@/lib/routerCompat";
import shared from "../leads/leads.module.css";
import styles from "../leads/leadDetail.module.css";
import { getAnyLead, errorText } from "./common";
import AllLeadView from "./AllLeadView";
import AssignLeadDialog from "./AssignLeadDialog";
import own from "./assignLead.module.css";

export default function AllLeadDetail() {
  const { id } = useParams();
  const [state, setState] = useState({});
  const [attempt, setAttempt] = useState(0);
  const [assigning, setAssigning] = useState(false);
  const [saved, setSaved] = useState("");

  // Another lead: forget the open dialog and the last "Saved" message.
  useEffect(() => {
    setAssigning(false);
    setSaved("");
  }, [id]);

  const reload = () => {
    setAssigning(false);
    setState({}); // hides the old owner and the button until the new answer arrives
    setAttempt((n) => n + 1);
  };
  const lead = state.data?.lead;

  useEffect(() => {
    let live = true;
    setState({});
    getAnyLead(id).then(
      (data) => live && setState({ data }),
      (error) => live && setState({ error }),
    );
    return () => { live = false; };
  }, [id, attempt]);

  return (
    <div className={styles.page}>
      <div className={styles.topBar}><Link className={shared.backLink} href="/staff/sales/all-leads">Back to all leads</Link>
        {lead ? (
          <button type="button" className={`${shared.btnPrimary} ${own.open}`} onClick={() => { setSaved(""); setAssigning(true); }}>
            {lead.ownerId === null || lead.ownerId === undefined ? "Assign" : "Reassign"}
          </button>
        ) : null}
      </div>
      <p className={shared.muted} role="status">{saved}</p>
      {assigning && lead ? (
        <AssignLeadDialog
          lead={lead}
          onClose={() => setAssigning(false)}
          onReload={reload}
          onSaved={(name) => { setSaved(`Saved. ${name} is now the owner of this lead.`); reload(); }}
        />
      ) : null}
      {state.data ? <AllLeadView data={state.data} /> : null}
      {state.error ? (
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>The lead did not load. {errorText(state.error)}</p>
          <button type="button" className={shared.btnGhost} onClick={() => setAttempt((n) => n + 1)}>Try again</button>
        </div>
      ) : null}
      {!state.data && !state.error ? <p className={shared.emptyBox} role="status">Loading lead…</p> : null}
    </div>
  );
}
