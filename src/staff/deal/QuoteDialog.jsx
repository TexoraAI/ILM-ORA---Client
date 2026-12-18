"use client";

// Create a quote, or change a DRAFT quote. Money is typed in rupees and converted to integer paise with string
// arithmetic (quoteConstants.parseRupees). Limits (confirmed in QuoteService): seats 1 to 100000, amount 1 to
// 10,000,000,000 paise, valid until from today up to +90 days (India date), notes up to 1000 characters.
// When a draft is changed only the fields that differ are sent, so an unchanged (maybe old) date is never
// re-checked by the server.
// onDone(quote, mode): the quote was saved (mode is "created" or "updated"); the panel reloads everything.
// onStale(): a 404/409 answer means the quote or lead changed under us; the panel reloads in the background.
import { useEffect, useId, useRef, useState } from "react";
import { DialogShell } from "../leads/StageDialog";
import { useCrmFlags } from "../data/crmFlags";
import { createQuote, updateQuote, dealErrorMessage, getErrorStatus } from "./quotesApi";
import {
  AMOUNT_MAX_PAISE,
  NOTES_MAX,
  PLAN_CODES,
  SEATS_MAX,
  SEATS_MIN,
  VALID_DAYS_MAX,
  addDaysIst,
  formatDateOnly,
  matchPlanCode,
  paiseToDisplay,
  paiseToRupees,
  parseRupees,
  planLabel,
  todayIst,
} from "./quoteConstants";
import shared from "../leads/leads.module.css";
import styles from "./deal.module.css";

const DEFAULT_VALID_DAYS = 14; // a new quote is pre-filled with a date 14 days ahead (the person can change it)
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function startValues(lead, quote, discountOn) {
  if (quote) {
    return {
      discount: discountOn && quote.discountPercent != null ? String(Number(quote.discountPercent)) : "",
      planCode: matchPlanCode(quote.planCode),
      seats: quote.seats === null || quote.seats === undefined ? "" : String(quote.seats),
      amount: paiseToRupees(discountOn && quote.listPricePaise != null ? quote.listPricePaise : quote.amountPaise),
      validUntil: typeof quote.validUntil === "string" ? quote.validUntil.slice(0, 10) : "",
      notes: typeof quote.notes === "string" ? quote.notes : "",
    };
  }
  const plannedSeats = Number(lead && lead.plannedSeats);
  const seatsOk = Number.isInteger(plannedSeats) && plannedSeats >= SEATS_MIN && plannedSeats <= SEATS_MAX;
  return {
    discount: "",
    planCode: matchPlanCode(lead && lead.plannedPlan),
    seats: seatsOk ? String(plannedSeats) : "",
    amount: "",
    validUntil: addDaysIst(DEFAULT_VALID_DAYS),
    notes: "",
  };
}

export default function QuoteDialog({ lead, quote, onClose, onDone, onStale, discountOn = false }) {
  const uid = useId();
  const editing = Boolean(quote);
  // Step 10C: a plan with a price in CRM settings sets the amount on the server, so no price is typed here.
  const flags = useCrmFlags();
  const original = useRef(startValues(lead, quote, discountOn));
  const bounds = useRef({ min: todayIst(), max: addDaysIst(VALID_DAYS_MAX) });
  const [values, setValues] = useState(original.current);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const planPrice = (flags.prices || {})[String(values.planCode || "").toUpperCase()];
  const priced = Boolean(planPrice && planPrice.paise > 0 && planPrice.basis);

  const dirty = Object.keys(original.current).some((k) => values[k] !== original.current[k]);
  const setValue = (key, value) => {
    setValues((c) => ({ ...c, [key]: value }));
    setErrors((c) => ({ ...c, [key]: undefined }));
    setMessage("");
  };

  const check = () => {
    const found = {};
    const parsed = {};

    if (!PLAN_CODES.includes(values.planCode)) found.planCode = "Choose a plan";
    else parsed.planCode = values.planCode;

    const seatsText = values.seats.trim();
    if (!seatsText) found.seats = "Enter the number of seats";
    else if (!/^\d+$/.test(seatsText)) found.seats = "Seats must be a whole number";
    else {
      const n = seatsText.length > 7 ? Number.POSITIVE_INFINITY : Number(seatsText);
      if (n < SEATS_MIN) found.seats = "Seats must be at least 1";
      else if (n > SEATS_MAX) found.seats = `Seats cannot be more than ${SEATS_MAX.toLocaleString("en-IN")}`;
      else parsed.seats = n;
    }

    if (!priced) {
      const money = parseRupees(values.amount);
      if (money.error) found.amount = money.error;
      else if (money.paise > AMOUNT_MAX_PAISE) found.amount = "The amount is too large";
      else parsed.amountPaise = money.paise;
    }

    if (discountOn) {
      const d = values.discount.trim() || "0";
      if (!/^\d{1,3}(\.\d{1,2})?$/.test(d) || Number(d) > 100) found.discount = "Enter a percentage from 0 to 100";
      else parsed.discountPercent = Number(d);
    }

    const date = values.validUntil.trim();
    const dateChanged = !editing || date !== original.current.validUntil;
    if (!date) found.validUntil = "Choose the valid until date";
    else if (!DATE_RE.test(date)) found.validUntil = "Enter the date like 2026-12-31";
    else if (dateChanged && date < bounds.current.min) found.validUntil = "The date cannot be in the past";
    else if (dateChanged && date > bounds.current.max) {
      found.validUntil = `The date is too far ahead (at most ${VALID_DAYS_MAX} days from today, ${formatDateOnly(bounds.current.max)})`;
    } else parsed.validUntil = date;

    if (values.notes.trim().length > NOTES_MAX) found.notes = `Notes are too long (max ${NOTES_MAX} characters)`;

    return { found, parsed };
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sendingRef.current) return;
    const { found, parsed } = check();
    setErrors(found);
    setMessage("");
    const firstKey = ["planCode", "seats", "amount", "discount", "validUntil", "notes"].find((k) => found[k]);
    if (firstKey) {
      const el = document.getElementById(`${uid}-${firstKey}`);
      if (el) el.focus();
      return;
    }

    const notes = values.notes.trim();
    let body;
    if (editing) {
      body = {};
      if (parsed.planCode !== original.current.planCode) body.planCode = parsed.planCode;
      if (parsed.seats !== Number(original.current.seats)) body.seats = parsed.seats;
      if (discountOn) {
        if (priced) {
          if (values.discount !== original.current.discount) body.discountPercent = parsed.discountPercent;
        } else if (values.amount !== original.current.amount || values.discount !== original.current.discount) {
          body.listPricePaise = parsed.amountPaise;
          body.discountPercent = parsed.discountPercent;
        }
      } else if (!priced && parsed.amountPaise !== quote.amountPaise) body.amountPaise = parsed.amountPaise;
      if (parsed.validUntil !== original.current.validUntil) body.validUntil = parsed.validUntil;
      if (notes !== original.current.notes.trim()) body.notes = notes === "" ? null : notes;
      if (Object.keys(body).length === 0) {
        setMessage("Nothing was changed");
        return;
      }
    } else {
      body = {
        planCode: parsed.planCode,
        seats: parsed.seats,
        ...(discountOn
          ? { ...(priced ? {} : { listPricePaise: parsed.amountPaise }), discountPercent: parsed.discountPercent }
          : priced ? {} : { amountPaise: parsed.amountPaise }),
        validUntil: parsed.validUntil,
      };
      if (notes) body.notes = notes;
    }

    sendingRef.current = true;
    setSending(true);
    try {
      const saved = editing ? await updateQuote(quote.id, body) : await createQuote(lead.id, body);
      if (!mountedRef.current) return;
      onDone(saved, editing ? "updated" : "created");
    } catch (err) {
      if (!mountedRef.current) return;
      setMessage(dealErrorMessage(err));
      const status = getErrorStatus(err);
      if (status === 404 || status === 409) onStale();
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  };

  const amountPreview = (() => {
    const money = parseRupees(values.amount);
    return money.error ? "" : paiseToDisplay(money.paise);
  })();

  return (
    <DialogShell
      title={editing ? `Edit quote ${quote.quoteNumber || ""}`.trim() : "New quote"}
      onClose={onClose}
      busy={sending}
      dirty={dirty}
      onSubmit={submit}
      footer={
        <>
          <button type="button" className={shared.btnGhost} onClick={onClose} disabled={sending}>
            Cancel
          </button>
          <button type="submit" className={shared.btnPrimary} disabled={sending}>
            {sending ? "Saving…" : editing ? "Save changes" : "Create draft quote"}
          </button>
        </>
      }
    >
      {message ? (
        <div className={shared.dialogError} role="alert">
          {message}
        </div>
      ) : null}

      <p className={styles.dialogLead}>
        {editing
          ? "Only a draft quote can be changed."
          : "The quote is saved as a draft first. You can send it to the customer from the quote list."}
      </p>

      <div className={styles.formGrid}>
        <div className={shared.field}>
          <label htmlFor={`${uid}-planCode`} className={shared.label}>
            Plan <span className={shared.req}>*</span>
          </label>
          <select
            id={`${uid}-planCode`}
            className={`${shared.input} ${errors.planCode ? shared.inputError : ""}`}
            value={values.planCode}
            onChange={(e) => setValue("planCode", e.target.value)}
            aria-required="true"
            aria-invalid={errors.planCode ? "true" : undefined}
          >
            <option value="">Choose a plan</option>
            {PLAN_CODES.map((code) => (
              <option key={code} value={code}>
                {planLabel(code)}
              </option>
            ))}
          </select>
          {errors.planCode ? (
            <p className={shared.fieldError} role="alert">
              {errors.planCode}
            </p>
          ) : null}
        </div>

        <div className={shared.field}>
          <label htmlFor={`${uid}-seats`} className={shared.label}>
            Seats <span className={shared.req}>*</span>
          </label>
          <input
            id={`${uid}-seats`}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            className={`${shared.input} ${errors.seats ? shared.inputError : ""}`}
            value={values.seats}
            onChange={(e) => setValue("seats", e.target.value)}
            aria-required="true"
            aria-invalid={errors.seats ? "true" : undefined}
          />
          {errors.seats ? (
            <p className={shared.fieldError} role="alert">
              {errors.seats}
            </p>
          ) : (
            <p className={styles.fieldHint}>From {SEATS_MIN} to {SEATS_MAX.toLocaleString("en-IN")}</p>
          )}
        </div>

        {priced ? (
          <div className={shared.field}>
            <span className={shared.label}>Price</span>
            <p className={styles.fieldHint}>
              {`The price comes from the plan: ${paiseToDisplay(planPrice.paise)} ${planPrice.basis === "PER_SEAT" ? "per seat" : "per plan"} for 12 months. The amount is worked out when you save.`}
            </p>
          </div>
        ) : (
        <div className={shared.field}>
          <label htmlFor={`${uid}-amount`} className={shared.label}>
            {discountOn ? "List price in rupees" : "Amount in rupees"} <span className={shared.req}>*</span>
          </label>
          <input
            id={`${uid}-amount`}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="For example 149900 or 1499.50"
            className={`${shared.input} ${errors.amount ? shared.inputError : ""}`}
            value={values.amount}
            onChange={(e) => setValue("amount", e.target.value)}
            aria-required="true"
            aria-invalid={errors.amount ? "true" : undefined}
          />
          {errors.amount ? (
            <p className={shared.fieldError} role="alert">
              {errors.amount}
            </p>
          ) : (
            <p className={styles.fieldHint}>
              {amountPreview ? `Will be saved as ${amountPreview}` : "At most 2 decimal places"}
            </p>
          )}
        </div>
        )}

        {discountOn ? (
          <div className={shared.field}>
            <label htmlFor={`${uid}-discount`} className={shared.label}>Discount %</label>
            <input id={`${uid}-discount`} type="text" inputMode="decimal" autoComplete="off"
              className={`${shared.input} ${errors.discount ? shared.inputError : ""}`}
              value={values.discount} onChange={(e) => setValue("discount", e.target.value)} />
            {errors.discount ? <p className={shared.fieldError} role="alert">{errors.discount}</p> : null}
          </div>
        ) : null}

        <div className={shared.field}>
          <label htmlFor={`${uid}-validUntil`} className={shared.label}>
            Valid until <span className={shared.req}>*</span>
          </label>
          <input
            id={`${uid}-validUntil`}
            type="date"
            className={`${shared.input} ${errors.validUntil ? shared.inputError : ""}`}
            value={values.validUntil}
            min={bounds.current.min}
            max={bounds.current.max}
            onChange={(e) => setValue("validUntil", e.target.value)}
            aria-required="true"
            aria-invalid={errors.validUntil ? "true" : undefined}
          />
          {errors.validUntil ? (
            <p className={shared.fieldError} role="alert">
              {errors.validUntil}
            </p>
          ) : (
            <p className={styles.fieldHint}>
              Today up to {formatDateOnly(bounds.current.max)} (India date)
            </p>
          )}
        </div>

        <div className={`${shared.field} ${styles.fieldFull}`}>
          <label htmlFor={`${uid}-notes`} className={shared.label}>
            Notes <span className={styles.optional}>(optional)</span>
          </label>
          <textarea
            id={`${uid}-notes`}
            className={`${shared.input} ${shared.textarea} ${errors.notes ? shared.inputError : ""}`}
            value={values.notes}
            onChange={(e) => setValue("notes", e.target.value)}
            rows={3}
            maxLength={NOTES_MAX}
            aria-invalid={errors.notes ? "true" : undefined}
          />
          {errors.notes ? (
            <p className={shared.fieldError} role="alert">
              {errors.notes}
            </p>
          ) : null}
        </div>
      </div>
    </DialogShell>
  );
}
