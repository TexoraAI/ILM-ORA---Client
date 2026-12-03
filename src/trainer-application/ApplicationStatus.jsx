"use client";

// Status page for PENDING and REJECTED. Read only: a rejected application is reopened by a reviewer,
// so there is no re-apply button. All text is shown as plain text (never as HTML).
import { useEffect, useMemo, useState } from "react";
import GettingStarted from "@/components/onboarding/GettingStarted";
import { listSkills, journeyToSteps, isHttpUrl } from "./trainerApplicationApi";
import styles from "./trainerApplication.module.css";

const EMAIL_SHAPE = /^[^\s@<>"']+@[^\s@<>"']+$/;

function SafeLink({ label, value }) {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) return null;
  return (
    <div className={styles.summaryRow}>
      <dt className={styles.summaryLabel}>{label}</dt>
      <dd className={styles.summaryValue}>
        {isHttpUrl(text) ? (
          <a href={text} target="_blank" rel="noopener noreferrer nofollow" className={styles.link}>
            {text}
          </a>
        ) : (
          <span className={styles.plain}>{text}</span>
        )}
      </dd>
    </div>
  );
}

function Summary({ application }) {
  const [names, setNames] = useState({});

  // Skill names are a nice extra; if they do not load the codes are shown.
  useEffect(() => {
    let cancelled = false;
    listSkills()
      .then((list) => {
        if (cancelled || !Array.isArray(list)) return;
        const map = {};
        list.forEach((s) => {
          if (s && typeof s.code === "string") map[s.code] = s.name || s.code;
        });
        setNames(map);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const skills = Array.isArray(application.skills) ? application.skills : [];
  const experience = typeof application.experience === "string" ? application.experience : "";

  return (
    <section className={styles.card} aria-label="What you submitted">
      <h2 className={styles.cardTitle}>What you submitted</h2>
      <dl className={styles.summaryList}>
        <div className={styles.summaryRow}>
          <dt className={styles.summaryLabel}>Skills</dt>
          <dd className={styles.summaryValue}>
            {skills.length === 0 ? (
              <span className={styles.muted}>None</span>
            ) : (
              <ul className={styles.chipList}>
                {skills.map((code) => (
                  <li key={code} className={styles.chipStatic}>
                    {names[code] || code}
                  </li>
                ))}
              </ul>
            )}
          </dd>
        </div>
        <div className={styles.summaryRow}>
          <dt className={styles.summaryLabel}>Experience</dt>
          <dd className={styles.summaryValue}>
            {experience.trim() ? <p className={styles.textBlock}>{experience}</p> : <span className={styles.muted}>None</span>}
          </dd>
        </div>
        <SafeLink label="Resume" value={application.resumeUrl} />
        <SafeLink label="LinkedIn" value={application.linkedinUrl} />
        <SafeLink label="Demo" value={application.demoUrl} />
      </dl>
    </section>
  );
}

export default function ApplicationStatus({ application }) {
  const steps = useMemo(() => journeyToSteps(application), [application]);
  const note = typeof application.reviewerNote === "string" ? application.reviewerNote.trim() : "";

  if (application.status === "REJECTED") {
    // Read at build time by Next. Shown only when set and shaped like an email address.
    const support = (process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "").trim();
    const supportOk = EMAIL_SHAPE.test(support);
    return (
      <div className={styles.pageStack}>
        <GettingStarted title="Your application was not approved." steps={steps}>
          {note ? (
            <div className={styles.noteBox}>
              <div className={styles.noteLabel}>Note from the reviewer</div>
              <p className={styles.textBlock}>{note}</p>
            </div>
          ) : null}
          {supportOk ? (
            <p className={styles.supportLine}>
              Questions? Contact <a href={`mailto:${support}`} className={styles.link}>{support}</a>
            </p>
          ) : null}
        </GettingStarted>
      </div>
    );
  }

  return (
    <div className={styles.pageStack}>
      <GettingStarted
        title="Your application is under review."
        subtitle="We will email you when there is an update."
        steps={steps}
      />
      <Summary application={application} />
    </div>
  );
}
