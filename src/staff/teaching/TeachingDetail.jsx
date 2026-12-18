"use client";

// One teaching request, read only (GET /auth/sales/teaching-leads/{id}). No edit, stage, assign, task or email
// controls: the reviewer cannot change a teaching lead. 404 = not switched on, or not a teaching request.
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useParams } from "@/lib/routerCompat";
import { getApiErrorMessage } from "@/services/apiClient";
import { getErrorStatus, getServerMessage } from "@/staff/leads/leadsApi";
import { activityLabel, interestLabel, priorityLabel, sourceLabel, stageLabel, stageTone } from "@/staff/leads/leadConstants";
import { getTeachingLead } from "./teachingApi";
import { NOT_SWITCHED_ON } from "./TeachingRequests";
import shared from "@/staff/leads/leads.module.css";
import styles from "@/staff/leads/leadDetail.module.css";

const fmt = (value, withTime) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return withTime
    ? d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};
const show = (v) => (v === null || v === undefined || String(v).trim() === "" ? "-" : String(v));

function Row({ label, children, wide }) {
  return (
    <div className={`${styles.row} ${wide ? styles.rowWide : ""}`}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Back() {
  return (
    <Link href="/staff/teaching-requests" className={shared.backLink}>
      <ArrowLeft size={16} aria-hidden="true" />
      Back to teaching requests
    </Link>
  );
}

export default function TeachingDetail() {
  const params = useParams();
  const raw = params && params.id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState(""); // "" | off | missing | error
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return undefined;
    let stale = false;
    setLoading(true);
    setState("");
    setError("");
    getTeachingLead(id)
      .then((data) => {
        if (stale) return;
        if (!data || typeof data !== "object" || data.id === undefined) throw new Error("Unexpected response");
        setLead({
          ...data,
          contacts: Array.isArray(data.contacts) ? data.contacts : [],
          activities: Array.isArray(data.activities) ? data.activities : [],
        });
      })
      .catch((err) => {
        if (stale) return;
        setLead(null);
        if (getErrorStatus(err) === 404) {
          // The server uses 404 for both cases; the list screen tells "not switched on" apart.
          setState("off");
        } else {
          setState("error");
          setError(getServerMessage(err) || getApiErrorMessage(err));
        }
      })
      .finally(() => {
        if (!stale) setLoading(false);
      });
    return () => {
      stale = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className={styles.page} aria-busy="true">
        <div className={shared.skelWrap} aria-hidden="true">
          <div className={shared.skelRow}><div className={shared.skelLine} style={{ width: "40%", height: 22 }} /></div>
          <div className={shared.skelRow}><div className={shared.skelLine} style={{ width: "60%" }} /></div>
        </div>
      </div>
    );
  }
  if (state === "off") {
    return (
      <div className={styles.page}>
        <div className={styles.notFound}>
          <h1 className={styles.notFoundTitle}>{NOT_SWITCHED_ON}</h1>
          <p className={shared.subtitle}>It can also mean this request does not exist or is not a teaching request.</p>
          <Back />
        </div>
      </div>
    );
  }
  if (state === "error" || !lead) {
    return (
      <div className={styles.page}>
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>{error || "Could not load this request."}</p>
        </div>
        <Back />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Back />
      <header className={styles.head}>
        <div className={styles.headMain}>
          <h1 className={styles.headTitle}>{lead.companyName || "Untitled request"}</h1>
          <div className={styles.headBadges}>
            <span className={`${shared.badge} ${shared[`tone_${stageTone(lead.stage)}`] || ""}`}>{stageLabel(lead.stage)}</span>
          </div>
          <p className={styles.headMeta}>
            <span>Interest: {lead.interest ? interestLabel(lead.interest) : "-"}</span>
            <span>Contact attempts: {Number.isFinite(Number(lead.contactAttempts)) ? Number(lead.contactAttempts) : 0}</span>
            <span>Owner: {lead.ownerName ? lead.ownerName : <span className={shared.unassigned}>Unassigned</span>}</span>
            <span>Created: {fmt(lead.createdAt)}</span>
          </p>
        </div>
      </header>

      <div className={styles.columns}>
        <div className={styles.column}>
          <section className={styles.card} aria-labelledby="teach-details">
            <div className={styles.cardHead}><h2 id="teach-details" className={styles.cardTitle}>Details</h2></div>
            <dl className={styles.rows}>
              <Row label="Company">{show(lead.companyName)}</Row>
              <Row label="Website">{show(lead.website)}</Row>
              <Row label="Industry">{show(lead.industry)}</Row>
              <Row label="Company size">{show(lead.companySize)}</Row>
              <Row label="Country">{show(lead.country)}</Row>
              <Row label="Trainers">{show(lead.trainersCount)}</Row>
              <Row label="Learners">{show(lead.learnersCount)}</Row>
              <Row label="Timeline">{show(lead.timeline)}</Row>
              <Row label="Budget range">{show(lead.budgetRange)}</Row>
              <Row label="Source">{lead.source ? sourceLabel(lead.source) : "-"}</Row>
              <Row label="Priority">{lead.priority ? priorityLabel(lead.priority) : "-"}</Row>
              <Row label="Need summary" wide>
                {show(lead.needSummary) === "-" ? "-" : <span className={styles.pre}>{lead.needSummary}</span>}
              </Row>
            </dl>
          </section>

          <section className={styles.card} aria-labelledby="teach-contacts">
            <div className={styles.cardHead}><h2 id="teach-contacts" className={styles.cardTitle}>Contacts</h2></div>
            {lead.contacts.length === 0 ? (
              <p className={styles.emptyText}>No contacts</p>
            ) : (
              <dl className={styles.rows}>
                {lead.contacts.map((c, i) => (
                  <Row key={c.id ?? i} label={c.fullName || "Contact"}>
                    {[c.roleTitle, c.email, c.phone].filter(Boolean).join(" · ") || "-"}
                    {c.isPrimary ? " (primary)" : ""}
                  </Row>
                ))}
              </dl>
            )}
          </section>
        </div>

        <div className={styles.column}>
          <section className={styles.card} aria-labelledby="teach-timeline">
            <div className={styles.cardHead}><h2 id="teach-timeline" className={styles.cardTitle}>Timeline</h2></div>
            {lead.activities.length === 0 ? (
              <p className={styles.emptyText}>No activity yet</p>
            ) : (
              <ul className={styles.timeline}>
                {lead.activities.map((a, i) => (
                  <li key={a.id ?? i} className={styles.activity}>
                    <div className={styles.activityMain}>
                      <div className={styles.activityHead}>
                        <span className={styles.activityKind}>{activityLabel(a.kind)}</span>
                        <span className={styles.activityMeta}>
                          {a.actorName ? `${a.actorName} · ` : ""}
                          {fmt(a.occurredAt, true)}
                        </span>
                      </div>
                      {a.body ? <p className={styles.activityBody}>{a.body}</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
