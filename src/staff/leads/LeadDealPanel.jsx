"use client";

// Quotes, payment link and start-trial panel of the lead detail screen (task F5).
// Props (unchanged contract): lead (the loaded lead detail), canWrite (the user may edit this lead and it is not
// archived), isManager (SUPER_ADMIN or SALES_MANAGER), onChanged() (reloads the lead).
// The server decides what is allowed; the panel only hides actions that are clearly not allowed. After every
// action the quote list is loaded again and onChanged() is called (nothing is patched locally). A request counter
// makes sure a slow old answer never replaces a newer one. The browser never marks anything paid or won: when the
// customer pays, the server does it and this panel only shows the result after the next reload.
// Backend rules used (backend_ref): create a quote in DEMO/PROPOSAL/NEGOTIATION; edit only a DRAFT; send in
// PROPOSAL/NEGOTIATION; withdraw a DRAFT or SENT quote; payment link for a SENT quote in PROPOSAL/NEGOTIATION;
// start trial only for managers on a DEMO lead. Quote create/edit/send/withdraw/link need quotes:create.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Ban, Check, Link2, Pencil, Plus, Rocket, Send, X } from "lucide-react";
import { useStaff } from "@/staff/StaffContext";
import { normalizeContact } from "./ContactsPanel";
import { listLeadQuotes, withdrawQuote, approveQuote, dealErrorMessage, getErrorStatus } from "../deal/quotesApi";
import {
  PAYMENT_LINK_STAGES,
  QUOTE_CREATE_STAGES,
  QUOTE_SEND_STAGES,
  TRIAL_STAGE,
  formatDateOnly,
  formatWhenIst,
  isPastIst,
  paiseToDisplay,
  planLabel,
  provisionStatusLabel,
  quoteStatusLabel,
  quoteStatusTone,
} from "../deal/quoteConstants";
import QuoteDialog from "../deal/QuoteDialog";
import SendQuoteDialog from "../deal/SendQuoteDialog";
import PaymentLinkDialog from "../deal/PaymentLinkDialog";
import StartTrialDialog from "../deal/StartTrialDialog";
import RejectQuoteDialog from "../deal/RejectQuoteDialog";
import { useCrmFlags } from "../data/crmFlags";
import shared from "./leads.module.css";
import styles from "../deal/deal.module.css";

const NOTICE_MS = 8000;

function normalizeQuotes(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .filter((q) => q && typeof q === "object" && q.id !== undefined && q.id !== null)
    .map((q, index) => ({ q, index }))
    .sort((a, b) => {
      const x = typeof a.q.createdAt === "string" ? a.q.createdAt : "";
      const y = typeof b.q.createdAt === "string" ? b.q.createdAt : "";
      if (x === y) return a.index - b.index; // keep the server order (already newest first)
      return x < y ? 1 : -1;
    })
    .map((item) => item.q);
}

function hasLiveLink(q) {
  return (
    typeof q.paymentLinkUrl === "string" &&
    q.paymentLinkUrl !== "" &&
    Boolean(q.paymentLinkExpiresAt) &&
    !isPastIst(q.paymentLinkExpiresAt)
  );
}

function amountText(q) {
  if (typeof q.amountDisplay === "string" && q.amountDisplay.trim()) return q.amountDisplay.trim();
  return paiseToDisplay(q.amountPaise);
}

function trialMessage(result) {
  const status = result && typeof result.status === "string" ? result.status : "";
  let text;
  if (status === "NEEDS_REVIEW" || status === "FAILED") {
    text = `Trial started and the lead is now Won, but the organization setup needs attention (status: ${provisionStatusLabel(status)}). A manager should check the setup job.`;
  } else if (status === "DONE") {
    text = "Trial started. The lead is now Won and the organization has been created.";
  } else {
    text = "Trial started. The lead is now Won and the organization is being set up.";
  }
  return `${text} The chosen contact will receive an email to set a password.`;
}

function QuoteItem({ q, stage, mayQuote, busyId, onEdit, onSend, onLink, onWithdraw, mayApprove, onApprove, onReject, settled }) {
  const status = typeof q.status === "string" ? q.status : "";
  const live = hasLiveLink(q);
  const hasLinkData = typeof q.paymentLinkUrl === "string" && q.paymentLinkUrl !== "";
  const rejected = status === "DRAFT" && Number(q.discountPercent) > 0 && !q.approvedAt;
  const rejectReason = q.rejectReason || q.rejectionReason || q.rejectedReason || "";
  const sendStageOk = QUOTE_SEND_STAGES.includes(stage) && !rejected;
  const linkStageOk = PAYMENT_LINK_STAGES.includes(stage);
  const busy = busyId !== "";
  const thisBusy = busyId === String(q.id);

  const meta = [
    { label: "Plan", value: planLabel(q.planCode) },
    { label: "Seats", value: q.seats === null || q.seats === undefined ? "-" : String(q.seats) },
    { label: "Valid until", value: formatDateOnly(q.validUntil) },
  ];
  if (q.sentAt) meta.push({ label: "Sent", value: formatWhenIst(q.sentAt) });

  const paidAmount = typeof q.paidAmountPaise === "number" ? paiseToDisplay(q.paidAmountPaise) : amountText(q);

  return (
    <li className={styles.quoteItem}>
      <div className={styles.quoteTop}>
        <span className={styles.quoteNumber}>{q.quoteNumber || "Quote"}</span>
        <span className={`${shared.badge} ${shared[`tone_${quoteStatusTone(status)}`] || ""}`}>
          {quoteStatusLabel(status)}
        </span>
        <span className={styles.quoteAmount}>{amountText(q)}</span>
      </div>

      <dl className={styles.quoteMeta}>
        {meta.map((m) => (
          <div key={m.label}>
            <dt>{m.label}</dt>
            <dd>{m.value}</dd>
          </div>
        ))}
      </dl>

      {typeof q.notes === "string" && q.notes.trim() ? <p className={styles.quoteNotes}>{q.notes}</p> : null}

      {Number(q.discountPercent) > 0 ? (
        <p className={styles.quoteNotes}>
          Discount {Number(q.discountPercent)}% on {paiseToDisplay(q.listPricePaise)}
          {q.approvedAt ? `. Approved ${formatWhenIst(q.approvedAt)}` : ""}
          {rejected ? ". Not approved. Change the price, discount, plan or seats to ask again." : ""}
        </p>
      ) : null}

      {rejected && rejectReason ? <p className={styles.quoteNotes}>Discount rejected: {rejectReason}</p> : null}

      {status === "PENDING_APPROVAL" && (mayApprove || mayQuote) ? (
        <div className={styles.quoteActions}>
          {mayApprove ? (
            <>
              <button type="button" className={styles.linkBtn} onClick={() => onApprove(q)} disabled={busy}>Approve discount</button>
              <button type="button" className={`${styles.linkBtn} ${styles.linkBtnDanger}`} onClick={() => onReject(q)} disabled={busy}>Reject</button>
            </>
          ) : null}
          {mayQuote ? (
            <button type="button" className={`${styles.linkBtn} ${styles.linkBtnDanger}`} onClick={() => onWithdraw(q)} disabled={busy}>Withdraw</button>
          ) : null}
        </div>
      ) : null}

      {status === "PAID" ? (
        <p className={styles.paidLine}>
          {q.paidAt ? `Paid on ${formatWhenIst(q.paidAt)}` : "Paid"} &middot; {paidAmount}
        </p>
      ) : null}

      {status === "SENT" ? (
        <p className={`${styles.linkLine} ${hasLinkData && !live ? styles.linkLineOld : ""}`}>
          {live
            ? `Payment link active. Expires ${formatWhenIst(q.paymentLinkExpiresAt)}`
            : hasLinkData
              ? `Payment link expired ${formatWhenIst(q.paymentLinkExpiresAt)}`
              : "No payment link yet"}
        </p>
      ) : null}

      {mayQuote && status === "DRAFT" && !settled ? (
        <>
          <div className={styles.quoteActions}>
            <button type="button" className={styles.linkBtn} onClick={() => onEdit(q)} disabled={busy}>
              <Pencil size={14} aria-hidden="true" />
              Edit
            </button>
            {sendStageOk ? (
              <button type="button" className={styles.linkBtn} onClick={() => onSend(q)} disabled={busy}>
                <Send size={14} aria-hidden="true" />
                Send
              </button>
            ) : null}
            <button
              type="button"
              className={`${styles.linkBtn} ${styles.linkBtnDanger}`}
              onClick={() => onWithdraw(q)}
              disabled={busy}
            >
              <Ban size={14} aria-hidden="true" />
              {thisBusy ? "Working…" : "Withdraw"}
            </button>
          </div>
          {!sendStageOk && !rejected ? <p className={styles.hint}>The lead must be in Proposal or Negotiation to send this quote.</p> : null}
        </>
      ) : null}

      {mayQuote && status === "SENT" ? (
        <div className={styles.quoteActions}>
          {live || linkStageOk ? (
            <button type="button" className={styles.linkBtn} onClick={() => onLink(q)} disabled={busy}>
              <Link2 size={14} aria-hidden="true" />
              {live ? "Show payment link" : "Payment link"}
            </button>
          ) : null}
          <button
            type="button"
            className={`${styles.linkBtn} ${styles.linkBtnDanger}`}
            onClick={() => onWithdraw(q)}
            disabled={busy}
          >
            <Ban size={14} aria-hidden="true" />
            {thisBusy ? "Working…" : "Withdraw"}
          </button>
        </div>
      ) : null}
    </li>
  );
}

export default function LeadDealPanel({ lead, canWrite, isManager, onChanged }) {
  const titleId = useId();
  const { can } = useStaff();
  const flags = useCrmFlags();

  const leadId = lead && lead.id !== undefined && lead.id !== null ? String(lead.id) : "";
  const stage = lead && typeof lead.stage === "string" ? lead.stage : "";
  const archived = Boolean(lead && lead.archived === true);
  const writable = Boolean(canWrite) && !archived;
  const mayQuote = writable && can("quotes:create");
  const isWon = stage === "WON";
  const isClosed = stage === "WON" || stage === "LOST" || stage === "DISQUALIFIED";
  const canNew = mayQuote && QUOTE_CREATE_STAGES.includes(stage);
  const canTrial = Boolean(isManager) && writable && stage === TRIAL_STAGE;

  const contacts = useMemo(
    () =>
      (lead && Array.isArray(lead.contacts) ? lead.contacts : [])
        .map(normalizeContact)
        .filter((c) => c.id !== undefined && c.id !== null),
    [lead],
  );

  const [quotes, setQuotes] = useState(null); // null until the first answer
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [loadStatus, setLoadStatus] = useState(0);
  const [dialog, setDialog] = useState(null); // null | { type: new|edit|send|link|trial, quote? }
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState("");
  const requestRef = useRef(0);
  const mountedRef = useRef(true);
  const busyRef = useRef(false);
  const loadedLeadRef = useRef("");
  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!leadId) return;
      const id = ++requestRef.current;
      if (!silent) setLoading(true);
      try {
        const raw = await listLeadQuotes(leadId);
        if (id !== requestRef.current || !mountedRef.current) return;
        setQuotes(normalizeQuotes(raw));
        setLoadError("");
        setLoadStatus(0);
      } catch (err) {
        if (id !== requestRef.current || !mountedRef.current) return;
        setLoadStatus(getErrorStatus(err));
        setLoadError(dealErrorMessage(err));
      } finally {
        if (id === requestRef.current && mountedRef.current) setLoading(false);
      }
    },
    [leadId],
  );

  // Load on a new lead, and again (quietly) when the lead itself changed: its stage moves, for example after the
  // customer paid, or after any action in another card.
  const refreshKey = lead ? `${stage}|${lead.version ?? ""}|${lead.updatedAt ?? ""}` : "";
  useEffect(() => {
    if (!leadId) return undefined;
    const sameLead = loadedLeadRef.current === leadId;
    loadedLeadRef.current = leadId;
    if (!sameLead) {
      setQuotes(null);
      setLoadError("");
      setLoadStatus(0);
      setLoading(true);
      setDialog(null);
      setNotice("");
      setActionError("");
    }
    load({ silent: sameLead });
    return () => {
      requestRef.current += 1; // leaving or reloading: an answer still on the way is ignored
    };
  }, [leadId, refreshKey, load]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  // After any change: load the quotes again and let the screen reload the lead (stage, timeline).
  const refreshAfter = useCallback(() => {
    load({ silent: true });
    if (typeof onChangedRef.current === "function") onChangedRef.current();
  }, [load]);

  const closeDialog = () => setDialog(null);

  const approve = async (q) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(String(q.id));
    setActionError("");
    try {
      await approveQuote(q.id);
      if (!mountedRef.current) return;
      setNotice(`Discount on ${q.quoteNumber || "the quote"} approved.`);
      refreshAfter();
    } catch (err) {
      if (!mountedRef.current) return;
      setActionError(dealErrorMessage(err));
      if (getErrorStatus(err) === 409) load({ silent: true });
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusyId("");
    }
  };

  const withdraw = async (q) => {
    if (busyRef.current) return;
    const number = q.quoteNumber || "this quote";
    const extra =
      q.status === "SENT"
        ? "\n\nIf the customer already has a payment link, tell them not to use it."
        : "";
    if (!window.confirm(`Withdraw ${number}? A withdrawn quote cannot be sent or changed again.${extra}`)) return;
    busyRef.current = true;
    setBusyId(String(q.id));
    setActionError("");
    try {
      await withdrawQuote(q.id);
      if (!mountedRef.current) return;
      setNotice(`Quote ${q.quoteNumber ? `${q.quoteNumber} ` : ""}withdrawn.`);
      refreshAfter();
    } catch (err) {
      if (!mountedRef.current) return;
      setActionError(dealErrorMessage(err));
      const status = getErrorStatus(err);
      if (status === 404 || status === 409) refreshAfter();
    } finally {
      busyRef.current = false;
      if (mountedRef.current) setBusyId("");
    }
  };

  const onQuoteSaved = (saved, mode) => {
    const number = saved && saved.quoteNumber ? saved.quoteNumber : "";
    setDialog(null);
    setNotice(mode === "created" ? `Draft quote ${number} created.` : `Quote ${number} updated.`);
    refreshAfter();
  };

  const onQuoteSent = (result) => {
    const sent = result && result.quote ? result.quote : null;
    const number = sent && sent.quoteNumber ? sent.quoteNumber : "";
    const testMode = result && result.emailStatus === "DRY_RUN";
    setDialog(null);
    setNotice(
      `Quote ${number} is now sent.${testMode ? " The email system is in test mode, so no real email was delivered." : ""}`,
    );
    refreshAfter();
  };

  const onTrialStarted = (result) => {
    setDialog(null);
    setNotice(trialMessage(result));
    refreshAfter();
  };

  if (!leadId) return null;

  const list = quotes || [];
  const showSkeleton = loading && quotes === null;
  const showHardError = loadError && quotes === null && !loading;
  const showHintNoCreate = mayQuote && !isClosed && !QUOTE_CREATE_STAGES.includes(stage);

  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <div className={styles.cardHead}>
        <h2 id={titleId} className={styles.cardTitle}>
          Quotes and payment
        </h2>
        {canNew || canTrial ? (
          <div className={styles.headActions}>
            {canNew ? (
              <button type="button" className={shared.btnPrimary} onClick={() => setDialog({ type: "new" })}>
                <Plus size={16} aria-hidden="true" />
                New quote
              </button>
            ) : null}
            {canTrial ? (
              <button type="button" className={shared.btnGhost} onClick={() => setDialog({ type: "trial" })}>
                <Rocket size={16} aria-hidden="true" />
                Start trial
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className={styles.stack}>
        {isWon ? (
          <div className={styles.wonLine} role="status">
            <Check size={16} aria-hidden="true" />
            <span>This lead is won</span>
          </div>
        ) : null}

        {notice ? (
          <div className={shared.notice} role="status">
            <Check size={16} aria-hidden="true" />
            <span className={shared.noticeText}>{notice}</span>
            <button type="button" className={shared.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {actionError ? (
          <div className={styles.inlineError} role="alert">
            <span>{actionError}</span>
            <button type="button" className={shared.btnGhost} onClick={() => setActionError("")}>
              Dismiss
            </button>
          </div>
        ) : null}

        {showHintNoCreate ? (
          <p className={styles.hint}>Quotes can be created while the lead is in Demo, Proposal or Negotiation.</p>
        ) : null}

        {showSkeleton ? (
          <div aria-busy="true" aria-label="Loading quotes">
            <div aria-hidden="true">
              {[0, 1].map((i) => (
                <div key={i} className={shared.skelRow}>
                  <div className={shared.skelLine} style={{ width: "30%" }} />
                  <div className={shared.skelLine} style={{ width: "20%" }} />
                  <div className={shared.skelLine} style={{ width: "25%" }} />
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {showHardError ? (
          <div className={shared.errorBox} role="alert">
            <p className={shared.errorText}>{loadError}</p>
            {loadStatus !== 403 ? (
              <button type="button" className={shared.btnGhost} onClick={() => load()}>
                Retry
              </button>
            ) : null}
          </div>
        ) : null}

        {loadError && quotes !== null ? (
          <div className={styles.inlineError} role="alert">
            <span>{loadError}</span>
            <button type="button" className={shared.btnGhost} onClick={() => load({ silent: true })}>
              Reload
            </button>
          </div>
        ) : null}

        {quotes !== null && list.length === 0 ? <p className={styles.emptyText}>No quotes yet</p> : null}

        {list.length > 0 ? (
          <ul className={styles.quoteList}>
            {list.map((q) => (
              <QuoteItem
                key={String(q.id)}
                q={q}
                stage={stage}
                settled={isWon || list.some((item) => item.status === "PAID")}
                mayQuote={mayQuote}
                busyId={busyId}
                onEdit={(quote) => setDialog({ type: "edit", quote })}
                onSend={(quote) => setDialog({ type: "send", quote })}
                onLink={(quote) => setDialog({ type: "link", quote })}
                onWithdraw={withdraw}
                mayApprove={flags.discount && Boolean(isManager) && !archived && can("quotes:edit")}
                onApprove={approve}
                onReject={(quote) => setDialog({ type: "reject", quote })}
              />
            ))}
          </ul>
        ) : null}
      </div>

      {dialog && dialog.type === "new" && canNew ? (
        <QuoteDialog discountOn={flags.discount} lead={lead} quote={null} onClose={closeDialog} onDone={onQuoteSaved} onStale={refreshAfter} />
      ) : null}
      {dialog && dialog.type === "edit" && mayQuote ? (
        <QuoteDialog discountOn={flags.discount} lead={lead} quote={dialog.quote} onClose={closeDialog} onDone={onQuoteSaved} onStale={refreshAfter} />
      ) : null}
      {dialog && dialog.type === "reject" ? (
        <RejectQuoteDialog
          quote={dialog.quote}
          onClose={closeDialog}
          onDone={() => {
            setDialog(null);
            setNotice("Discount rejected.");
            refreshAfter();
          }}
          onStale={refreshAfter}
        />
      ) : null}
      {dialog && dialog.type === "send" && mayQuote ? (
        <SendQuoteDialog
          quote={dialog.quote}
          contacts={contacts}
          onClose={closeDialog}
          onDone={onQuoteSent}
          onStale={refreshAfter}
        />
      ) : null}
      {dialog && dialog.type === "link" && mayQuote ? (
        <PaymentLinkDialog quote={dialog.quote} contacts={contacts} onClose={closeDialog} onChanged={refreshAfter} />
      ) : null}
      {dialog && dialog.type === "trial" && canTrial ? (
        <StartTrialDialog
          lead={lead}
          contacts={contacts}
          onClose={closeDialog}
          onDone={onTrialStarted}
          onStale={refreshAfter}
        />
      ) : null}
    </section>
  );
}
