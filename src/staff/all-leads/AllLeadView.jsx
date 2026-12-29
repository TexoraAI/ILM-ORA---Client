// Display only: draws the one detail answer. No buttons, inputs or requests.
import shared from "../leads/leads.module.css";
import styles from "../leads/leadDetail.module.css";
import { activityLabel, stageLabel, sourceLabel, interestLabel, priorityLabel, lossReasonLabel } from "../leads/leadConstants";
import { when, words, StageBadge } from "./common";

const has = (v) => v !== null && v !== undefined && v !== "";
const yesNo = (v) => (v ? "Yes" : "No");
const money = (paise, currency) => (has(paise) ? `${currency || "INR"} ${(paise / 100).toLocaleString("en-IN")}` : null);

const Card = ({ title, children }) => (
  <section className={styles.card}>
    <div className={styles.cardHead}><h2 className={styles.cardTitle}>{title}</h2></div>
    {children}
  </section>
);

const Fields = ({ items }) => (
  <dl className={styles.rows}>
    {items.map(([label, value]) => (
      <div key={label} className={styles.row}>
        <dt>{label}</dt>
        <dd className={styles.pre}>{has(value) ? value : "-"}</dd>
      </div>
    ))}
  </dl>
);

// A list card; `lines` returns [heading, detail, detail...] for one record.
const List = ({ title, records, empty, lines }) => (
  <Card title={title}>
    {records?.length ? (
      <ul className={styles.contactList}>
        {records.map((record, i) => {
          const [head, ...rest] = lines(record).filter(Boolean);
          return (
            <li key={record.id || record.step || record.code || i} className={styles.contactItem}>
              <div className={styles.contactName}>{head}</div>
              {rest.map((text, n) => <div key={n} className={`${styles.contactMeta} ${styles.pre}`}>{text}</div>)}
            </li>
          );
        })}
      </ul>
    ) : <p className={styles.emptyText}>{empty}</p>}
  </Card>
);

const activityLines = (a) => [
  `${activityLabel(a.kind)}${a.callOutcome ? `: ${words(a.callOutcome)}` : ""}`,
  `${when(a.occurredAt)} by ${a.actorName || "Unknown"}`,
  a.fromStage || a.toStage ? `${a.fromStage ? stageLabel(a.fromStage) : "-"} to ${a.toStage ? stageLabel(a.toStage) : "-"}` : null,
  a.body,
];

export default function AllLeadView({ data }) {
  const lead = data.lead || {};
  const { provisioning: setup, onboarding, handover, quotes } = data;
  const utm = [lead.utmSource, lead.utmMedium, lead.utmCampaign, lead.utmTerm, lead.utmContent].filter(Boolean).join(", ");

  return (
    <>
      <div className={styles.head}>
        <div className={styles.headMain}>
          <h1 className={styles.headTitle}>{lead.companyName || "Lead"}</h1>
          <div className={styles.headBadges}><StageBadge stage={lead.stage} /></div>
        </div>
      </div>

      <div className={styles.columns}>
        <div className={styles.column}>
          <Card title="Form answers">
            <Fields items={[
              ["What they need", lead.needSummary], ["Interest", interestLabel(lead.interest)],
              ["Learners", lead.learnersCount], ["Trainers", lead.trainersCount], ["Current tool", lead.currentTool],
              ["Timeline wanted", lead.timeline], ["Budget", lead.budgetRange], ["Website", lead.website],
              ["Industry", lead.industry], ["Company size", lead.companySize], ["Country", lead.country],
              ["Source", sourceLabel(lead.source)], ["Campaign", lead.campaign], ["Tracking tags", utm],
              ["Referred by", lead.referrerName], ["Consent given", has(lead.consent) ? yesNo(lead.consent) : null],
            ]} />
          </Card>
          <List title="Form submissions" records={data.formSubmissions} empty="No form text was saved." lines={(a) => [when(a.occurredAt), a.actorName, a.body]} />
          <List title="Contacts" records={lead.contacts} empty="No contacts." lines={(c) => [
            `${c.fullName || "No name"}${c.isPrimary ? " (primary)" : ""}`,
            [c.roleTitle, c.email, c.phone].filter(Boolean).join(", "),
            c.isDecisionMaker ? "Decision maker" : null, c.unsubscribed ? "Unsubscribed from email" : null,
          ]} />
          <Card title="Stage and owner">
            <Fields items={[
              ["Stage", stageLabel(lead.stage)], ["In this stage since", when(lead.stageEnteredAt)],
              ["Priority", lead.priority ? priorityLabel(lead.priority) : null],
              ["Current owner", lead.ownerName || (lead.ownerId ? `User ${lead.ownerId}` : "Unassigned")],
              ["Assigned", when(lead.assignedAt)], ["Next follow-up", when(lead.nextFollowUpAt)],
              ["Created", when(lead.createdAt)],
              ...(lead.lossReason ? [["Loss reason", lossReasonLabel(lead.lossReason)], ["Loss note", lead.lossNote]] : []),
            ]} />
          </Card>
          <List title="Assignment history" records={data.assignmentHistory} empty="This lead has not been assigned yet." lines={(a) => [a.body || "Assignment", `${when(a.occurredAt)} by ${a.actorName || "Unknown"}`]} />
          <List title="Timeline (latest 200)" records={lead.activities} empty="Nothing has happened yet." lines={activityLines} />
        </div>

        <div className={styles.column}>
          <List title="Calls" records={data.calls} empty="No calls logged." lines={activityLines} />
          <List title="Emails" records={data.emails} empty="No emails." lines={(e) => [e.subject || "No subject", `${words(e.status)}, ${when(e.sentAt)}`, e.sentByName && `Sent by ${e.sentByName}`]} />
          <List title="Tasks" records={data.tasks} empty="No tasks." lines={(t) => [t.title || words(t.kind), `${words(t.status)}${t.overdue ? ", overdue" : ""}, due ${when(t.dueAt)}`, t.assigneeName && `For ${t.assigneeName}`, t.description]} />
          <List title="Demos" records={data.demos} empty="No demos." lines={(d) => [
            `${when(d.startsAt)} (${words(d.status)})`, `Given by ${d.demoUserName || "not set"}`,
            d.demoNeed && `Need: ${d.demoNeed}`, d.notes && `Notes: ${d.notes}`,
            d.interestLevel && `Interest level: ${words(d.interestLevel)}`,
            d.promisedFeatures && `Promised: ${d.promisedFeatures}`, d.meetingLink && `Meeting link: ${d.meetingLink}`,
          ]} />
          <List title="Quotes" records={quotes} empty="No quotes." lines={(q) => [
            `${q.quoteNumber || "Quote"} (${words(q.status)})`,
            `${q.planCode || "No plan"}, ${q.seats ?? "-"} seats, ${q.amountDisplay || money(q.amountPaise, q.currency) || "-"}`,
            q.discountPercent ? `Discount ${q.discountPercent}%, final ${money(q.finalAmountPaise, q.currency) || "-"}` : null,
            `Valid until ${when(q.validUntil)}, sent ${when(q.sentAt)}`,
            q.rejectReason && `Rejected: ${q.rejectReason}`, q.notes,
          ]} />
          <List title="Payment" records={quotes?.filter((q) => q.paymentLinkUrl || q.paidAt)} empty="No payment link or payment yet." lines={(q) => [
            `${q.quoteNumber || "Quote"}: ${q.paidAt ? `paid ${when(q.paidAt)}` : "not paid"}`,
            q.paymentLinkExpiresAt && `Link expires ${when(q.paymentLinkExpiresAt)}`, q.paymentLinkUrl,
          ]} />

          <Card title="Account setup">
            {setup ? <Fields items={[
              ["Type", words(setup.kind)], ["Status", words(setup.status)], ["Plan", setup.planCode], ["Seats", setup.seats],
              ["Attempts", setup.attempts], ["Last error", setup.lastError], ["Started", when(setup.createdAt)], ["Finished", when(setup.finishedAt)],
            ]} /> : <p className={styles.emptyText}>Account setup has not started.</p>}
          </Card>
          {setup?.steps?.length ? <List title="Setup steps" records={setup.steps} lines={(s) => [s.step, words(s.status), s.error]} /> : null}

          <Card title="Onboarding">
            {onboarding ? <Fields items={[
              ["Status", `${words(onboarding.status)}${onboarding.delayed ? " (delayed)" : ""}`], ["Owner", onboarding.agentName],
              ["Plan", onboarding.planCode], ["Seats", onboarding.seats], ["Due", when(onboarding.dueAt)], ["Completed", when(onboarding.completedAt)],
              ["Features chosen", onboarding.features?.filter((f) => f.selected).map((f) => f.label || f.code).join(", ")],
            ]} /> : <p className={styles.emptyText}>Onboarding has not started.</p>}
          </Card>
          {onboarding?.steps?.length ? <List title="Onboarding steps" records={onboarding.steps} lines={(s) => [s.title, s.done ? `Done ${when(s.doneAt)}` : "Not done"]} /> : null}

          <Card title="Handover">
            {handover ? <Fields items={[
              ["Admin", [handover.adminName, handover.adminEmail].filter(Boolean).join(", ")],
              ["Login on hold", yesNo(handover.held)], ["Held since", when(handover.heldAt)], ["Released", when(handover.releasedAt)],
              ["Handed over", when(handover.handedOverAt)], ["Term ends", when(handover.termEndsOn)],
              ["Invite sent", yesNo(handover.inviteSent)], ["Guide sent", yesNo(handover.guideSent)], ["Features sent", yesNo(handover.featuresSent)],
            ]} /> : <p className={styles.emptyText}>No handover information.</p>}
          </Card>
        </div>
      </div>
    </>
  );
}
