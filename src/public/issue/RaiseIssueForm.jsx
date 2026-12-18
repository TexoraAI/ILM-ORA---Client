"use client";
// Public "Raise issue" form, styled like the public lead form. The server answers the same way whether or not
// the email is known, and so does this screen.
import { useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import { getRecaptchaToken, loadRecaptcha } from "../demo/demoRequestApi";
import { INTERESTS } from "../demo/crmLeadConfig";
import { submitIssue } from "./issueApi";
import styles from "../demo/demoRequest.module.css";

const SITE_KEY = (process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || "").trim();
const MAX_TEXT = 4000;
const EMPTY = { email: "", product: "", text: "" };
const FAILED = "Something went wrong. Please try again.";

function validate({ email, product, text }) {
  const errors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = "Enter a valid email address.";
  if (!product) errors.product = "Choose a product.";
  if (!text.trim()) errors.text = "Describe the issue.";
  return errors;
}

export default function RaiseIssueForm() {
  const [fields, setFields] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [failed, setFailed] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const faxRef = useRef(null);
  const lock = useRef(false);

  useEffect(() => {
    if (SITE_KEY) loadRecaptcha(SITE_KEY).catch(() => {});
  }, []);

  const change = (e) => {
    const { name, value } = e.target;
    setFields((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (lock.current) return;
    const found = validate(fields);
    setErrors(found);
    if (Object.keys(found).length) return;
    lock.current = true;
    setSending(true);
    setFailed("");
    try {
      const body = { email: fields.email.trim(), product: fields.product, text: fields.text.trim(), fax: faxRef.current?.value || "" };
      if (SITE_KEY) {
        try {
          body.captchaToken = await getRecaptchaToken(SITE_KEY, "raise_issue");
        } catch {
          setFailed(FAILED);
          return;
        }
      }
      await submitIssue(body);
      setSent(true);
      setFields(EMPTY);
    } catch (err) {
      setFailed(getApiErrorMessage(err));
    } finally {
      lock.current = false;
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className={styles.formWrap}>
        <div className={styles.successPanel} role="status" aria-live="polite">
          <h2 className={styles.successTitle}>Request received</h2>
          <p className={styles.successText}>If this email is registered with us, we have your request.</p>
          <button type="button" className={styles.resetBtn} onClick={() => setSent(false)}>Raise another issue</button>
        </div>
      </div>
    );
  }

  const props = (name) => ({
    id: `issue-${name}`,
    name,
    value: fields[name],
    onChange: change,
    required: true,
    "aria-invalid": errors[name] ? "true" : undefined,
    "aria-describedby": errors[name] ? `issue-${name}-err` : undefined,
  });
  const field = (name, label, control) => (
    <div className={`${styles.field} ${styles.spanFull}`}>
      <label htmlFor={`issue-${name}`} className={styles.label}>
        {label} <span className={styles.required} aria-hidden="true">*</span>
      </label>
      {control}
      {errors[name] ? <p id={`issue-${name}-err`} className={styles.fieldError} role="alert">{errors[name]}</p> : null}
    </div>
  );
  const cls = (base, name) => `${base}${errors[name] ? ` ${styles.inputError}` : ""}`;

  return (
    <div className={styles.formWrap}>
      <form onSubmit={submit} noValidate aria-label="Raise an issue">
        <div className={styles.honeypot} aria-hidden="true">
          <label htmlFor="issue-fax">Leave this empty</label>
          <input type="text" id="issue-fax" name="fax" ref={faxRef} tabIndex={-1} autoComplete="off" />
        </div>
        {failed ? <div className={styles.errorBanner} role="alert">{failed}</div> : null}
        <div className={styles.grid2}>
          {field("email", "Your account email", <input {...props("email")} type="email" autoComplete="email" maxLength={254} className={cls(styles.input, "email")} />)}
          {field("product", "Product", (
            <div className={styles.selectWrap}>
              <select {...props("product")} className={cls(styles.select, "product")}>
                <option value="">Choose a product</option>
                {INTERESTS.map((i) => <option key={i.code} value={i.code}>{i.label}</option>)}
              </select>
            </div>
          ))}
          {field("text", "What is the issue?", <textarea {...props("text")} rows={6} maxLength={MAX_TEXT} className={cls(styles.textarea, "text")} />)}
        </div>
        <button type="submit" className={styles.submitBtn} disabled={sending}>{sending ? "Sending…" : "Raise issue"}</button>
        <p className={styles.privacyNote}>We use your email only to find your account and handle this issue.</p>
        {SITE_KEY ? (
          <p className={styles.privacyNote}>
            This site is protected by reCAPTCHA and the Google{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>{" "}
            and{" "}
            <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">Terms of Service</a>{" "}
            apply.
          </p>
        ) : null}
      </form>
    </div>
  );
}
