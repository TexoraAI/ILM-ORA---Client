"use client";

/**
 * CrmLeadFields
 * Industry, "Choose your interest" and the per-interest questions.
 * Rendered by DemoRequestForm only when NEXT_PUBLIC_CRM_LEAD_FORM is "true".
 * Renders grid items, so it must sit inside the form's two-column grid.
 */

import {
  INDUSTRIES,
  INDUSTRY_OTHER,
  INTERESTS,
  INTEREST_QUESTIONS,
  ANSWER_CUSTOM,
  CRM_LIMITS,
  CUSTOM,
  isTeaching,
} from "./crmLeadConfig";

export default function CrmLeadFields({ styles, crm, setCrm, errors, clearError, interests = INTERESTS }) {
  const questions = INTEREST_QUESTIONS[crm.interest] || [];

  function patch(next, errorKeys = []) {
    setCrm((c) => ({ ...c, ...next }));
    errorKeys.forEach(clearError);
  }

  function onInterest(e) {
    // each interest has its own questions, so earlier answers are dropped
    patch({ interest: e.target.value, answers: {}, answerOther: {} }, ["interest", "industry", "customNeed", "needSummary"]);
  }

  function setAnswer(key, value) {
    setCrm((c) => ({ ...c, answers: { ...c.answers, [key]: value } }));
    clearError("needSummary");
  }

  function setAnswerOther(key, value) {
    setCrm((c) => ({ ...c, answerOther: { ...c.answerOther, [key]: value } }));
    clearError("needSummary");
  }

  function toggleChip(key, option, checked) {
    setCrm((c) => {
      const cur = Array.isArray(c.answers[key]) ? c.answers[key] : [];
      const next = checked ? [...cur, option] : cur.filter((v) => v !== option);
      return { ...c, answers: { ...c.answers, [key]: next } };
    });
    clearError("needSummary");
  }

  function fieldError(name, id) {
    return errors[name] ? (
      <p id={`${id}-err`} className={styles.fieldError} role="alert">
        {errors[name]}
      </p>
    ) : null;
  }

  const selectCls = (name) => `${styles.select}${errors[name] ? ` ${styles.inputError}` : ""}`;
  const inputCls = (name) => `${styles.input}${errors[name] ? ` ${styles.inputError}` : ""}`;

  return (
    <>
      {/* Choose your interest */}
      <div className={styles.field}>
        <label htmlFor="demo-crm-interest" className={styles.label}>
          Choose your interest <span className={styles.required} aria-hidden="true">*</span>
        </label>
        <div className={styles.selectWrap}>
          <select
            id="demo-crm-interest"
            name="interest"
            value={crm.interest}
            onChange={onInterest}
            aria-required="true"
            aria-describedby={errors.interest ? "demo-crm-interest-err" : undefined}
            aria-invalid={errors.interest ? "true" : undefined}
            className={selectCls("interest")}
          >
            <option value="">Select interest…</option>
            {interests.map((i) => (
              <option key={i.code} value={i.code}>{i.label}</option>
            ))}
          </select>
        </div>
        {fieldError("interest", "demo-crm-interest")}
      </div>

      {/* Industry: not asked for a teaching request */}
      {!isTeaching(crm) && (
        <div className={styles.field}>
          <label htmlFor="demo-crm-industry" className={styles.label}>
            Industry <span className={styles.required} aria-hidden="true">*</span>
          </label>
          <div className={styles.selectWrap}>
            <select
              id="demo-crm-industry"
              name="crmIndustry"
              value={crm.industry}
              onChange={(e) => patch({ industry: e.target.value }, ["industry"])}
              aria-required="true"
              aria-describedby={errors.industry ? "demo-crm-industry-err" : undefined}
              aria-invalid={errors.industry ? "true" : undefined}
              className={selectCls("industry")}
            >
              <option value="">Select industry…</option>
              {INDUSTRIES.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </div>
          {fieldError("industry", "demo-crm-industry")}
        </div>
      )}

      {!isTeaching(crm) && crm.industry === INDUSTRY_OTHER && (
        <div className={styles.field}>
          <label htmlFor="demo-crm-industryOther" className={styles.label}>Your industry</label>
          <input
            id="demo-crm-industryOther"
            name="crmIndustryOther"
            type="text"
            value={crm.industryOther}
            maxLength={CRM_LIMITS.industry}
            onChange={(e) => patch({ industryOther: e.target.value }, ["industryOther"])}
            aria-describedby={errors.industryOther ? "demo-crm-industryOther-err" : undefined}
            aria-invalid={errors.industryOther ? "true" : undefined}
            className={inputCls("industryOther")}
          />
          {fieldError("industryOther", "demo-crm-industryOther")}
        </div>
      )}

      {/* Custom: what do they need */}
      {crm.interest === CUSTOM && (
        <div className={`${styles.field} ${styles.spanFull}`}>
          <label htmlFor="demo-crm-customNeed" className={styles.label}>
            Tell us what you need <span className={styles.required} aria-hidden="true">*</span>
          </label>
          <textarea
            id="demo-crm-customNeed"
            name="crmCustomNeed"
            rows={3}
            value={crm.customNeed}
            maxLength={CRM_LIMITS.needSummary}
            onChange={(e) => patch({ customNeed: e.target.value }, ["customNeed", "needSummary"])}
            aria-required="true"
            aria-describedby={errors.customNeed ? "demo-crm-customNeed-err" : undefined}
            aria-invalid={errors.customNeed ? "true" : undefined}
            className={`${styles.textarea}${errors.customNeed ? ` ${styles.inputError}` : ""}`}
          />
          {fieldError("customNeed", "demo-crm-customNeed")}
        </div>
      )}

      {/* Per-interest questions (all optional) */}
      {questions.map((q) => {
        const id = `demo-crm-q-${q.key}`;
        if (q.type === "chips") {
          const chosen = Array.isArray(crm.answers[q.key]) ? crm.answers[q.key] : [];
          return (
            <fieldset key={`${crm.interest}-${q.key}`} className={`${styles.chipGroup} ${styles.spanFull}`}>
              <legend className={styles.label}>{q.label}</legend>
              <div className={styles.chipRow}>
                {q.options.map((o, i) => (
                  <label key={o} htmlFor={`${id}-${i}`} className={styles.chip}>
                    <input
                      id={`${id}-${i}`}
                      type="checkbox"
                      checked={chosen.includes(o)}
                      onChange={(e) => toggleChip(q.key, o, e.target.checked)}
                    />
                    {o}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        }
        if (q.type === "select") {
          const value = typeof crm.answers[q.key] === "string" ? crm.answers[q.key] : "";
          return (
            <div key={`${crm.interest}-${q.key}`} className={styles.field}>
              <label htmlFor={id} className={styles.label}>{q.label}</label>
              <div className={styles.selectWrap}>
                <select
                  id={id}
                  value={value}
                  onChange={(e) => setAnswer(q.key, e.target.value)}
                  className={styles.select}
                >
                  <option value="">Select…</option>
                  {[...q.options, ANSWER_CUSTOM].map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
              {value === ANSWER_CUSTOM && (
                <input
                  type="text"
                  aria-label={`${q.label}: your answer`}
                  placeholder="Your answer"
                  maxLength={CRM_LIMITS.answerOther}
                  value={crm.answerOther[q.key] || ""}
                  onChange={(e) => setAnswerOther(q.key, e.target.value)}
                  className={styles.input}
                />
              )}
            </div>
          );
        }
        return (
          <div key={`${crm.interest}-${q.key}`} className={styles.field}>
            <label htmlFor={id} className={styles.label}>{q.label}</label>
            <input
              id={id}
              type="text"
              maxLength={CRM_LIMITS.answerOther}
              value={typeof crm.answers[q.key] === "string" ? crm.answers[q.key] : ""}
              onChange={(e) => setAnswer(q.key, e.target.value)}
              className={styles.input}
            />
          </div>
        );
      })}
    </>
  );
}
