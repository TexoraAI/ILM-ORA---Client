"use client";

// Lead detail screen: header with actions, details + contacts on the left, timeline on the right.
// The server decides what each person may see and do; the screen only hides actions that are clearly not
// allowed. After every successful action the lead is loaded again (nothing is patched locally). A request
// counter makes sure a slow old answer never replaces a newer one.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRightLeft,
  Check,
  ClipboardList,
  GitMerge,
  Mail,
  Pencil,
  Phone,
  Settings,
  StickyNote,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useParams } from "@/lib/routerCompat";
import { useStaff } from "@/staff/StaffContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { addActivity, getLead, getErrorStatus, getServerMessage, isStaleConflict } from "./leadsApi";
import {
  MANUAL_ACTIVITY_KINDS,
  TWO_WAY_ACTIVITY_KINDS,
  activityLabel,
  allowedStageTargets,
  interestLabel,
  isClosedStage,
  lossReasonLabel,
  priorityLabel,
  priorityTone,
  sourceLabel,
  stageLabel,
  stageTone,
} from "./leadConstants";
import ContactsPanel from "./ContactsPanel";
import LeadDealPanel from "./LeadDealPanel";
import LeadDemosPanel from "./LeadDemosPanel";
import CallDialog from "./CallDialog";
import { useCrmFlags } from "../data/crmFlags";
import LeadTasksPanel from "@/staff/work/LeadTasksPanel";
import EmailsPanel from "@/staff/work/EmailsPanel";
import StageDialog from "./StageDialog";
import EditLeadDialog from "./EditLeadDialog";
import AssignDialog from "./AssignDialog";
import MergeDialog from "./MergeDialog";
import shared from "./leads.module.css";
import styles from "./leadDetail.module.css";

const MAX_ACTIVITIES = 200; // the server sends the latest 200
const NOTICE_MS = 6000;
const ACTIVITY_BODY_MAX = 5000;
const DATE_ONLY = { day: "2-digit", month: "short", year: "numeric" };
const DATE_TIME = { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" };

const KIND_ICONS = {
  CALL: Phone,
  EMAIL: Mail,
  MEETING: Users,
  NOTE: StickyNote,
  STAGE_CHANGE: ArrowRightLeft,
  ASSIGNMENT: UserCheck,
  SYSTEM: Settings,
  FORM_SUBMISSION: ClipboardList,
};

// The server sends LocalDateTime without a zone ("2026-11-20T10:30:00"): shown as it is.
function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "-" : d.toLocaleDateString("en-IN", DATE_ONLY);
}

function formatDateTime(value) {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "-" : d.toLocaleString("en-IN", DATE_TIME);
}

function isEmpty(value) {
  return value === null || value === undefined || (typeof value === "string" && value.trim() === "");
}

// Public form answers arrive as "Label: value" lines. Returns { answers: [[label, value]], rest }.
function splitFormAnswers(text) {
  const answers = [];
  const rest = [];
  String(text || "")
    .split(/\r?\n/)
    .forEach((line) => {
      const match = line.trim().match(/^([A-Za-z][^:]{0,59}):\s+(\S.*)$/);
      if (!match) {
        if (line.trim()) rest.push(line);
        return;
      }
      // "startDate" -> "Start date"
      const words = match[1].replace(/([a-z])([A-Z])/g, (all, a, b) => `${a} ${b.toLowerCase()}`).replace(/_/g, " ");
      answers.push([words.charAt(0).toUpperCase() + words.slice(1), match[2]]);
    });
  return { answers, rest: rest.join("\n") };
}

function FormAnswers({ answers }) {
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0, overflowWrap: "anywhere" }}>
      {answers.map(([label, value], index) => (
        <li key={index}>
          <strong>{label}:</strong> {value}
        </li>
      ))}
    </ul>
  );
}

// The detail answer is the lead fields plus "contacts" and "activities". A nested { lead: {...} } is accepted too.
function normalizeLead(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Unexpected lead response");
  const base = raw.lead && typeof raw.lead === "object" ? { ...raw.lead, ...raw } : raw;
  if (base.id === undefined || base.id === null) throw new Error("Unexpected lead response");
  return {
    ...base,
    contacts: Array.isArray(base.contacts) ? base.contacts : [],
    activities: Array.isArray(base.activities) ? base.activities : [],
  };
}

function Badge({ tone, children }) {
  return <span className={`${shared.badge} ${shared[`tone_${tone}`] || ""}`}>{children}</span>;
}

function DetailSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Loading lead">
      <div className={shared.skelWrap} aria-hidden="true">
        <div className={shared.skelRow}>
          <div className={shared.skelLine} style={{ width: "34%", height: 22 }} />
          <div className={shared.skelLine} style={{ width: "12%" }} />
          <div className={shared.skelLine} style={{ width: "12%" }} />
        </div>
        <div className={shared.skelRow}>
          <div className={shared.skelLine} style={{ width: "50%" }} />
        </div>
      </div>
      <div className={styles.columns} aria-hidden="true">
        <div className={styles.column}>
          <div className={shared.skelWrap}>
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className={shared.skelRow}>
                <div className={shared.skelLine} style={{ width: "30%" }} />
                <div className={shared.skelLine} style={{ width: "40%" }} />
              </div>
            ))}
          </div>
        </div>
        <div className={styles.column}>
          <div className={shared.skelWrap}>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className={shared.skelRow}>
                <div className={shared.skelLine} style={{ width: "70%" }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, children, wide }) {
  return (
    <div className={`${styles.row} ${wide ? styles.rowWide : ""}`}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function ActivityForm({ leadId, onAdded, onReload }) {
  const [kind, setKind] = useState("NOTE");
  const [body, setBody] = useState("");
  const [twoWay, setTwoWay] = useState(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const canTwoWay = TWO_WAY_ACTIVITY_KINDS.includes(kind);

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const text = body.trim();
    if (kind === "NOTE" && !text) {
      setError("Write the note first");
      return;
    }
    if (text.length > ACTIVITY_BODY_MAX) {
      setError(`The text is too long (max ${ACTIVITY_BODY_MAX} characters)`);
      return;
    }
    const payload = { kind, twoWay: canTwoWay && twoWay };
    if (text) payload.body = text;

    sendingRef.current = true;
    setSending(true);
    setError("");
    setConflict(false);
    try {
      await addActivity(leadId, payload);
      if (!mountedRef.current) return;
      setBody("");
      setTwoWay(false);
      onAdded();
    } catch (err) {
      if (!mountedRef.current) return;
      setConflict(isStaleConflict(err));
      setError(getServerMessage(err) || getApiErrorMessage(err));
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  return (
    <form className={styles.activityForm} onSubmit={submit} noValidate>
      <div className={styles.activityFormTop}>
        <label htmlFor="lead-activity-kind" className={shared.srOnly}>
          Activity type
        </label>
        <select
          id="lead-activity-kind"
          className={shared.select}
          value={kind}
          onChange={(e) => {
            setKind(e.target.value);
            setError("");
          }}
        >
          {MANUAL_ACTIVITY_KINDS.map((k) => (
            <option key={k} value={k}>
              {activityLabel(k)}
            </option>
          ))}
        </select>
        {canTwoWay ? (
          <label className={styles.checkRow}>
            <input type="checkbox" checked={twoWay} onChange={(e) => setTwoWay(e.target.checked)} />
            <span>Two-way conversation</span>
          </label>
        ) : null}
      </div>
      <label htmlFor="lead-activity-body" className={shared.srOnly}>
        Activity details
      </label>
      <textarea
        id="lead-activity-body"
        className={`${shared.input} ${shared.textarea}`}
        value={body}
        onChange={(e) => {
          setBody(e.target.value);
          setError("");
        }}
        rows={3}
        maxLength={ACTIVITY_BODY_MAX}
        placeholder={kind === "NOTE" ? "Write a note" : "What happened? Add notes"}
      />
      {error ? (
        <div className={styles.inlineError} role="alert">
          <span>{error}</span>
          {conflict ? (
            <button type="button" className={shared.btnGhost} onClick={onReload}>
              Reload
            </button>
          ) : null}
        </div>
      ) : null}
      <div className={styles.activityFormFoot}>
        <button type="submit" className={shared.btnPrimary} disabled={sending}>
          {sending ? "Adding…" : "Add to timeline"}
        </button>
      </div>
    </form>
  );
}

const CALL_OUTCOME_LABELS = { CONNECTED: "Connected", NO_ANSWER: "No answer", WRONG_NUMBER: "Wrong number", NOT_INTERESTED: "Not interested" };

function ActivityItem({ activity }) {
  const kind = typeof activity.kind === "string" ? activity.kind : "";
  const Icon = KIND_ICONS[kind] || Settings;
  const author = activity.actorName || activity.authorName || "";
  const when = activity.occurredAt || activity.createdAt;
  const body = typeof activity.body === "string" ? activity.body : "";
  const outcome = activity.callOutcome ? CALL_OUTCOME_LABELS[activity.callOutcome] || activity.callOutcome : "";
  const unverified = kind === "EMAIL" && body.startsWith("UNVERIFIED SENDER");
  const form = kind === "FORM_SUBMISSION" ? splitFormAnswers(body) : null;
  const stageMove =
    kind === "STAGE_CHANGE" && (activity.fromStage || activity.toStage)
      ? `${activity.fromStage ? stageLabel(activity.fromStage) : "-"} → ${activity.toStage ? stageLabel(activity.toStage) : "-"}`
      : "";
  return (
    <li className={styles.activity}>
      <span className={`${styles.activityIcon} ${styles[`kind_${kind}`] || ""}`} aria-hidden="true">
        <Icon size={16} />
      </span>
      <div className={styles.activityMain}>
        <div className={styles.activityHead}>
          <span className={styles.activityKind}>{activityLabel(kind)}</span>
          {activity.twoWay ? <span className={`${shared.badge} ${shared.tone_teal}`}>Two-way</span> : null}
          {outcome ? <span className={`${shared.badge} ${shared.tone_gray}`}>{outcome}</span> : null}
          {unverified ? <span className={`${shared.badge} ${shared.tone_orange}`}>Unverified sender</span> : null}
          <span className={styles.activityMeta}>
            {author ? `${author} · ` : ""}
            {formatDateTime(when)}
          </span>
        </div>
        {stageMove ? <p className={styles.activityStage}>{stageMove}</p> : null}
        {/* Customer replies are plain text from outside: shown as text only, line breaks kept. */}
        {form?.answers.length ? (
          <div className={styles.activityBody}>
            <strong>Form answers</strong>
            <FormAnswers answers={form.answers} />
            {form.rest ? <p style={{ whiteSpace: "pre-wrap" }}>{form.rest}</p> : null}
          </div>
        ) : null}
        {body && !form?.answers.length ? <p className={styles.activityBody} style={kind === "EMAIL" || kind === "FORM_SUBMISSION" ? { whiteSpace: "pre-wrap", overflowWrap: "anywhere", ...(unverified ? { borderLeft: "3px solid #d97706", paddingLeft: 8 } : null) } : undefined}>{body}</p> : null}
      </div>
    </li>
  );
}

// embedded: shown inside the docked panel of the leads list (no back link). compact: panel is narrow.
export default function LeadDetail({ leadId: leadIdProp, embedded = false, compact = false, onOpenLead }) {
  const params = useParams();
  const rawId = params && params.id;
  const leadId = leadIdProp ?? (Array.isArray(rawId) ? rawId[0] : rawId);

  const { me, can, isManager, roleCodes } = useStaff();
  const flags = useCrmFlags();
  const [callSeq, setCallSeq] = useState(0); // remounts the tasks panel after a call

  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(""); // full-screen error (nothing loaded yet)
  const [refreshError, setRefreshError] = useState(""); // a reload after an action failed; old data stays
  const [dialog, setDialog] = useState(null); // null | edit | stage | assign | merge
  const [notice, setNotice] = useState("");
  const requestRef = useRef(0);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!leadId) return;
      const id = ++requestRef.current;
      if (!silent) {
        setLoading(true);
        setNotFound(false);
      }
      setError("");
      setRefreshError("");
      try {
        const raw = await getLead(leadId);
        if (id !== requestRef.current) return;
        setLead(normalizeLead(raw));
        setNotFound(false);
      } catch (err) {
        if (id !== requestRef.current) return;
        if (getErrorStatus(err) === 404) {
          setLead(null);
          setNotFound(true);
        } else if (silent) {
          setRefreshError(getServerMessage(err) || getApiErrorMessage(err));
        } else {
          setLead(null);
          setError(getServerMessage(err) || getApiErrorMessage(err));
        }
      } finally {
        if (id === requestRef.current) setLoading(false);
      }
    },
    [leadId],
  );

  // A new lead id (for example after a merge) starts clean.
  useEffect(() => {
    setLead(null);
    setDialog(null);
    setNotice("");
    load();
    return () => {
      requestRef.current += 1; // leaving: any answer still on the way is ignored
    };
  }, [load]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const afterAction = useCallback(
    (text) => {
      setDialog(null);
      if (text) setNotice(text);
      load({ silent: true });
    },
    [load],
  );

  const reloadAfterConflict = useCallback(() => {
    setDialog(null);
    setNotice("");
    load({ silent: true });
  }, [load]);

  // ----- what this person may do on this lead -----
  const stage = lead ? lead.stage : "";
  const closed = isClosedStage(stage);
  const financeOnly =
    roleCodes.includes("FINANCE") && !isManager && !roleCodes.includes("SALES_EXECUTIVE");
  // An executive moves only own leads. Hide actions when the lead clearly has another owner; an unassigned
  // lead keeps the buttons and the server decides.
  const ownedByOther = Boolean(
    lead &&
      !isManager &&
      lead.ownerId !== null &&
      lead.ownerId !== undefined &&
      me &&
      me.id !== null &&
      me.id !== undefined &&
      String(lead.ownerId) !== String(me.id),
  );
  // A merged lead (archived) is read only: no action button or form is shown for it.
  const archived = Boolean(lead && lead.archived === true);
  const hasMergeTarget = archived && lead.mergedIntoId !== null && lead.mergedIntoId !== undefined && lead.mergedIntoId !== "";
  const mayWrite = Boolean(lead) && !archived && can("leads:edit") && !financeOnly && !ownedByOther;
  const canEditDetails = mayWrite && !closed;
  const stageTargets = useMemo(() => allowedStageTargets(stage, { isManager }), [stage, isManager]);
  const canMove = mayWrite && stageTargets.length > 0;
  const canAssign = Boolean(lead) && !archived && isManager && !closed;
  const canMerge = Boolean(lead) && !archived && isManager && !closed;

  // ----- screen states -----
  if (!leadId) {
    return (
      <div className={styles.page}>
        <div className={styles.notFound}>
          <h1 className={styles.notFoundTitle}>This lead was not found, or you do not have access to it</h1>
          {!embedded && (
          <Link href="/staff/leads" className={shared.backLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            Back to leads
          </Link>
        )}
        </div>
      </div>
    );
  }

  if (loading && !lead) return <DetailSkeleton />;

  if (notFound) {
    return (
      <div className={styles.page}>
        <div className={styles.notFound} role="alert">
          <h1 className={styles.notFoundTitle}>This lead was not found, or you do not have access to it</h1>
          {!embedded && (
          <Link href="/staff/leads" className={shared.backLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            Back to leads
          </Link>
        )}
        </div>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className={styles.page}>
        {!embedded && (
          <Link href="/staff/leads" className={shared.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back to leads
        </Link>
        )}
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>{error || "Something went wrong, please try again"}</p>
          <button type="button" className={shared.btnGhost} onClick={() => load()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const activities = lead.activities.slice(0, MAX_ACTIVITIES);
  const website = typeof lead.website === "string" ? lead.website.trim() : "";
  const websiteIsLink = /^https?:\/\//i.test(website);
  const show = (value) => (isEmpty(value) ? "-" : value);
  const parsed = splitFormAnswers(lead.needSummary);
  // Only treat the text as form answers when it clearly is one; a single typed "Note: ..." line stays as it is.
  const fromForm =
    parsed.answers.length > 1 ||
    (parsed.answers.length === 1 && (/^WEBSITE_/.test(lead.source || "") || parsed.answers[0][0] === "How they contacted us"));
  const needText = fromForm ? parsed.rest : lead.needSummary;

  return (
    <div className={styles.page} data-compact={compact ? "true" : undefined}>
      {!embedded && (
        <div className={styles.topBar}>
        {!embedded && (
          <Link href="/staff/leads" className={shared.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back to leads
        </Link>
        )}
      </div>
      )}

      {archived ? (
        <div className={styles.mergedBanner} role="status">
          <GitMerge size={16} aria-hidden="true" />
          <span>This lead was merged into another lead</span>
          {hasMergeTarget ? (
            <Link
              href={`/staff/leads/${encodeURIComponent(String(lead.mergedIntoId))}`}
              className={styles.mergedLink}
              onClick={(e) => {
                if (embedded && onOpenLead) {
                  e.preventDefault();
                  onOpenLead(String(lead.mergedIntoId));
                }
              }}
            >
              Open the lead it was merged into
            </Link>
          ) : null}
        </div>
      ) : null}

      <header className={styles.head}>
        <div className={styles.headMain}>
          <h1 className={styles.headTitle}>{lead.companyName || "Untitled lead"}</h1>
          <div className={styles.headBadges}>
            <Badge tone={stageTone(lead.stage)}>{stageLabel(lead.stage)}</Badge>
            <Badge tone={priorityTone(lead.priority)}>{priorityLabel(lead.priority)} priority</Badge>
          </div>
          <p className={styles.headMeta}>
            <span>Source: {sourceLabel(lead.source)}</span>
            <span>Interest: {lead.interest ? interestLabel(lead.interest) : "-"}</span>
            <span>Contact attempts: {Number.isFinite(Number(lead.contactAttempts)) ? Number(lead.contactAttempts) : 0}</span>
            <span>
              Owner: {lead.ownerName ? lead.ownerName : <span className={shared.unassigned}>Unassigned</span>}
            </span>
            <span>Created: {formatDate(lead.createdAt)}</span>
          </p>
        </div>
        {flags.calls && canEditDetails && !["WON", "LOST", "DISQUALIFIED"].includes(lead.stage) ? (
          <div className={styles.headActions}>
            <button type="button" className={shared.btnPrimary} onClick={() => setDialog("call")}>Log call</button>
          </div>
        ) : null}
        {canEditDetails || canMove || canAssign || canMerge ? (
          <div className={styles.headActions}>
            {canEditDetails ? (
              <button type="button" className={shared.btnGhost} onClick={() => setDialog("edit")}>
                <Pencil size={16} aria-hidden="true" />
                Edit details
              </button>
            ) : null}
            {canMove ? (
              <button type="button" className={shared.btnPrimary} onClick={() => setDialog("stage")}>
                <ArrowRightLeft size={16} aria-hidden="true" />
                Move stage
              </button>
            ) : null}
            {canAssign ? (
              <button type="button" className={shared.btnGhost} onClick={() => setDialog("assign")}>
                <UserPlus size={16} aria-hidden="true" />
                Assign
              </button>
            ) : null}
            {canMerge ? (
              <button type="button" className={shared.btnGhost} onClick={() => setDialog("merge")}>
                <GitMerge size={16} aria-hidden="true" />
                Merge
              </button>
            ) : null}
          </div>
        ) : null}
      </header>

      {notice ? (
        <div className={shared.notice} role="status">
          <Check size={16} aria-hidden="true" />
          <span className={shared.noticeText}>{notice}</span>
          <button type="button" className={shared.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {refreshError ? (
        <div className={shared.errorBox} role="alert">
          <p className={shared.errorText}>{refreshError}</p>
          <button type="button" className={shared.btnGhost} onClick={() => load({ silent: true })}>
            Reload
          </button>
        </div>
      ) : null}

      <div className={styles.columns}>
        <div className={styles.column}>
          <section className={styles.card} aria-labelledby="lead-details-title">
            <div className={styles.cardHead}>
              <h2 id="lead-details-title" className={styles.cardTitle}>
                Details
              </h2>
            </div>
            <dl className={styles.rows}>
              <DetailRow label="Company">{show(lead.companyName)}</DetailRow>
              <DetailRow label="Website">
                {websiteIsLink ? (
                  <a href={website} target="_blank" rel="noopener noreferrer" className={styles.extLink}>
                    {website}
                  </a>
                ) : (
                  show(lead.website)
                )}
              </DetailRow>
              <DetailRow label="Interest">{lead.interest ? interestLabel(lead.interest) : "-"}</DetailRow>
              <DetailRow label="Contact attempts">{Number.isFinite(Number(lead.contactAttempts)) ? Number(lead.contactAttempts) : 0}</DetailRow>
              {lead.relatedLeadId ? (
                <DetailRow label="Related lead">
                  <Link href={`/staff/leads/${encodeURIComponent(String(lead.relatedLeadId))}`} className={styles.extLink}>
                    Open related lead
                  </Link>
                </DetailRow>
              ) : null}
              <DetailRow label="Industry">{show(lead.industry)}</DetailRow>
              <DetailRow label="Company size">{show(lead.companySize)}</DetailRow>
              <DetailRow label="Country">{show(lead.country)}</DetailRow>
              <DetailRow label="Learners">{show(lead.learnersCount)}</DetailRow>
              <DetailRow label="Trainers">{show(lead.trainersCount)}</DetailRow>
              <DetailRow label="Current tool">{show(lead.currentTool)}</DetailRow>
              <DetailRow label="Timeline">{show(lead.timeline)}</DetailRow>
              <DetailRow label="Budget range">{show(lead.budgetRange)}</DetailRow>
              <DetailRow label="Campaign">{show(lead.campaign)}</DetailRow>
              <DetailRow label="Referrer">{show(lead.referrerName)}</DetailRow>
              <DetailRow label="Priority">{lead.priority ? priorityLabel(lead.priority) : "-"}</DetailRow>
              <DetailRow label="Next follow-up">{formatDateTime(lead.nextFollowUpAt)}</DetailRow>
              <DetailRow label="Planned plan">{show(lead.plannedPlan)}</DetailRow>
              <DetailRow label="Planned seats">{show(lead.plannedSeats)}</DetailRow>
              {closed && lead.stage !== "WON" ? (
                <DetailRow label="Loss reason">
                  {lead.lossReason ? lossReasonLabel(lead.lossReason) : "-"}
                  {!isEmpty(lead.lossNote) ? <span className={styles.lossNote}> {lead.lossNote}</span> : null}
                </DetailRow>
              ) : null}
              <DetailRow label="Need summary" wide>
                {isEmpty(needText) ? "-" : <span className={styles.pre}>{needText}</span>}
              </DetailRow>
              {fromForm ? (
                <DetailRow label="Form answers" wide>
                  <FormAnswers answers={parsed.answers} />
                </DetailRow>
              ) : null}
            </dl>
          </section>

          <ContactsPanel
            leadId={lead.id}
            contacts={lead.contacts}
            canEdit={canEditDetails}
            onChanged={() => afterAction("")}
            onReload={reloadAfterConflict}
          />

          <LeadDealPanel lead={lead} canWrite={mayWrite} isManager={isManager} onChanged={() => afterAction("")} />
          {flags.demos ? (
            <LeadDemosPanel key={lead.id} lead={lead} canWrite={canEditDetails} isManager={isManager} onChanged={() => afterAction("")} />
          ) : null}
        </div>

        <div className={styles.column}>
          <LeadTasksPanel
            key={`tasks-${lead.id}-${callSeq}`}
            leadId={lead.id}
            canWrite={mayWrite}
            canAdd={canEditDetails}
            onChanged={() => afterAction("")}
          />
          {lead.contacts.some((c) => c && c.unsubscribed === true) ? (
            <p className={shared.notice} role="status">
              {lead.contacts.filter((c) => c && c.unsubscribed === true).map((c) => c.fullName || c.email).join(", ")} unsubscribed from emails. The server will not send to them.
            </p>
          ) : null}
          <EmailsPanel leadId={lead.id} contacts={lead.contacts} canWrite={canEditDetails} onChanged={() => afterAction("")} />

          <section className={styles.card} aria-labelledby="lead-timeline-title">
            <div className={styles.cardHead}>
              <h2 id="lead-timeline-title" className={styles.cardTitle}>
                Timeline
              </h2>
            </div>
            {canEditDetails ? (
              <ActivityForm leadId={lead.id} onAdded={() => afterAction("")} onReload={reloadAfterConflict} />
            ) : null}
            {activities.length === 0 ? (
              <p className={styles.emptyText}>No activity yet</p>
            ) : (
              <ul className={styles.timeline}>
                {activities.map((a, index) => (
                  <ActivityItem key={a.id ?? `a-${index}`} activity={a} />
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {dialog === "call" && flags.calls && canEditDetails ? (
        <CallDialog
          leadId={lead.id}
          canSendEmail={lead.contacts.some((c) => c && typeof c.email === "string" && c.email.trim() !== "")}
          onClose={() => setDialog(null)}
          onDone={(message) => {
            setCallSeq((n) => n + 1);
            afterAction(message);
          }}
        />
      ) : null}
      {dialog === "edit" && canEditDetails ? (
        <EditLeadDialog
          lead={lead}
          onClose={() => setDialog(null)}
          onDone={() => afterAction("Details saved.")}
          onReload={reloadAfterConflict}
        />
      ) : null}
      {dialog === "stage" && canMove ? (
        <StageDialog
          lead={lead}
          isManager={isManager}
          onClose={() => setDialog(null)}
          onDone={() => afterAction("Stage updated.")}
          onReload={reloadAfterConflict}
        />
      ) : null}
      {dialog === "assign" && canAssign ? (
        <AssignDialog
          lead={lead}
          onClose={() => setDialog(null)}
          onDone={() => afterAction("Owner updated.")}
          onReload={reloadAfterConflict}
        />
      ) : null}
      {dialog === "merge" && canMerge ? (
        <MergeDialog lead={lead} onClose={() => setDialog(null)} onReload={reloadAfterConflict} />
      ) : null}
    </div>
  );
}
