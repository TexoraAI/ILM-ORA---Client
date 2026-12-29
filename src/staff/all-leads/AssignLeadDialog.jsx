"use client";
// Super admin: assign or reassign one lead.
// Choices: GET /auth/sales/all-leads/{id}/assignable. Save: POST /auth/sales/leads/{id}/assign { ownerId }.
import { useCallback, useEffect, useRef, useState } from "react";
import apiClient, { getApiErrorMessage } from "@/services/apiClient";
import { formatRoleCode } from "@/staff/StaffContext";
import { assignLead, getErrorStatus, getServerMessage } from "../leads/leadsApi";
import { DialogShell } from "../leads/StageDialog";
import { TEACHING_INTEREST } from "../leads/leadConstants";
import shared from "../leads/leads.module.css";
import detail from "../leads/leadDetail.module.css";
import styles from "./assignLead.module.css";

const listAssignable = async (leadId) =>
  (await apiClient.get(`/auth/sales/all-leads/${encodeURIComponent(String(leadId))}/assignable`)).data;

const has = (v) => v !== null && v !== undefined && v !== "";

// { leadId, currentOwnerId, people: [{ id, name, role, openLeads }] }
// An answer in another shape is an error, not an empty list.
function readPeople(data) {
  const people = data?.people;
  if (!Array.isArray(people) || people.some((p) => !p || !has(p.id))) {
    throw new Error("unexpected answer");
  }
  return people;
}

const roleWords = (person) => formatRoleCode(person.role) || "Role not shown";

const countWords = (count) => {
  if (!has(count)) return "Open lead count not available";
  return `${count} open ${Number(count) === 1 ? "lead" : "leads"}`;
};

// The server's own message first; these sentences are for when it sends none.
function problemText(error, saving) {
  const status = getErrorStatus(error);
  const server = getServerMessage(error);
  if (saving && (!status || status >= 500)) {
    return `${server || "The server did not confirm the change."} It may or may not have been saved. Reload the lead and check the owner before trying again.`;
  }
  // The only message that names a field; plain words would turn it into "Please enter the owner".
  if (error?.response?.data?.message === "ownerId is required") return "Choose who should get this lead.";
  if (server) return server;
  if (status === 400) return "This person cannot take this lead. Refresh the list and choose again.";
  if (status === 401) return "Your sign-in has ended. Sign in again.";
  if (status === 403) return "Only the super admin can do this.";
  if (status === 404) return "The lead or the person was not found. It may have been removed or merged.";
  if (status === 409) return "This lead was changed by someone else. Reload the lead and try again.";
  if (error?.message === "unexpected answer") return "The server sent a list this screen cannot read.";
  return getApiErrorMessage(error);
}

// onSaved(person): the change worked. onReload(): close and load the lead again.
export default function AssignLeadDialog({ lead, onClose, onSaved, onReload }) {
  const hasOwner = has(lead.ownerId);
  const verb = hasOwner ? "Reassign" : "Assign";
  const [people, setPeople] = useState({ loading: true });
  const [chosen, setChosen] = useState("");
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false); // blocks a second click before the button redraws as disabled
  const requestRef = useRef(0);

  const load = useCallback(() => {
    const request = ++requestRef.current;
    setPeople({ loading: true });
    setChosen("");
    setProblem("");
    listAssignable(lead.id).then(readPeople).then(
      (list) => request === requestRef.current && setPeople({ list }),
      (error) => request === requestRef.current && setPeople({ error: problemText(error) }),
    );
  }, [lead.id]);

  useEffect(() => {
    load();
    return () => { requestRef.current += 1; };
  }, [load]);

  const list = people.list || [];
  const isCurrent = (p) => hasOwner && String(p.id) === String(lead.ownerId);
  const person = list.find((p) => String(p.id) === chosen && !isCurrent(p));
  const nameOf = (p) => p.name || `User ${p.id}`;

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current || !person) return;
    sendingRef.current = true;
    setSending(true);
    setProblem("");
    try {
      await assignLead(lead.id, person.id);
      onSaved(nameOf(person)); // stays locked: the dialog closes now
    } catch (error) {
      setProblem(problemText(error, true));
      sendingRef.current = false;
      setSending(false);
    }
  };

  return (
    <DialogShell
      title={`${verb} lead`}
      onClose={onClose}
      busy={sending}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>Cancel</button>
          <button type="submit" className={shared.btnPrimary} disabled={sending || !person}>
            {sending ? "Saving…" : person ? `${verb} to ${nameOf(person)}` : verb}
          </button>
        </>
      }
    >
      {problem ? (
        <div className={shared.dialogError} role="alert">
          <p className={detail.alertText}>{problem}</p>
          <div className={styles.fixes}>
            <button type="button" className={shared.btnGhost} onClick={onReload} disabled={sending}>Reload lead</button>
            <button type="button" className={shared.btnGhost} onClick={load} disabled={sending}>Refresh list</button>
          </div>
        </div>
      ) : null}

      <p className={detail.dialogLead}>
        Current owner: <strong>{hasOwner ? lead.ownerName || `User ${lead.ownerId}` : "Unassigned"}</strong>
      </p>
      <p className={detail.dialogLead}>
        {hasOwner ? "The current owner’s open follow-up tasks on this lead will move to the new owner. " : ""}
        Demos will stay with the demo person.
      </p>

      {people.loading ? <p className={shared.muted} role="status">Loading people…</p> : null}
      {people.error ? (
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>The list of people did not load. {people.error}</p>
          <button type="button" className={shared.btnGhost} onClick={load}>Try again</button>
        </div>
      ) : null}
      {people.list && !list.some((p) => !isCurrent(p)) ? (
        <p className={shared.emptyBox} role="status">
          {list.length ? "There is nobody else who can take this lead." : "There is nobody who can take this lead right now."}
          {lead.interest === TEACHING_INTEREST ? " A teaching request can only go to a trainer reviewer." : ""}
        </p>
      ) : null}

      {list.length ? (
        <fieldset className={styles.list} disabled={sending}>
          <legend className={shared.label}>New owner</legend>
          {list.map((p) => (
            <label key={String(p.id)} className={styles.person}>
              <input type="radio" name="newOwner" value={String(p.id)} checked={chosen === String(p.id)}
                disabled={isCurrent(p)} onChange={(e) => { setChosen(e.target.value); setProblem(""); }} />
              <span className={styles.who}>
                <span className={styles.name}>{nameOf(p)}</span>
                <span className={styles.meta}>{roleWords(p)}</span>
                <span className={styles.meta}>{countWords(p.openLeads)}</span>
              </span>
              {isCurrent(p) ? <span className={styles.current}>Current owner</span> : null}
            </label>
          ))}
        </fieldset>
      ) : null}
    </DialogShell>
  );
}
