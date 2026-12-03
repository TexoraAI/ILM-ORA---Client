"use client";

// Reusable "Getting started" journey. It knows nothing about trainers or any API.
// steps: [{ key, label, description, state }]  state = DONE | CURRENT | LOCKED | BLOCKED
// action (optional): { label, onClick | href, disabled }  the ONE primary button
// children (optional): extra content shown under the steps
import { CheckCircle2, ArrowRightCircle, Lock, Ban } from "lucide-react";
import styles from "./GettingStarted.module.css";

const STATE_TEXT = {
  DONE: "Done",
  CURRENT: "Current step",
  LOCKED: "Locked",
  BLOCKED: "Not available",
};

function StateIcon({ state }) {
  const props = { size: 22, "aria-hidden": "true", focusable: "false" };
  if (state === "DONE") return <CheckCircle2 {...props} />;
  if (state === "CURRENT") return <ArrowRightCircle {...props} />;
  if (state === "BLOCKED") return <Ban {...props} />;
  return <Lock {...props} />;
}

export default function GettingStarted({ title, subtitle, steps, action, children }) {
  const list = Array.isArray(steps) ? steps : [];
  const total = list.length;

  return (
    <section className={styles.wrap} aria-label={typeof title === "string" ? title : "Getting started"}>
      <header className={styles.head}>
        {title ? <h1 className={styles.title}>{title}</h1> : null}
        {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
      </header>

      <ol className={styles.steps}>
        {list.map((step, index) => {
          const state = STATE_TEXT[step.state] ? step.state : "LOCKED";
          return (
            <li
              key={step.key || index}
              className={`${styles.step} ${styles[`state_${state}`]}`}
              aria-current={state === "CURRENT" ? "step" : undefined}
            >
              <span className={styles.icon}>
                <StateIcon state={state} />
              </span>
              <span className={styles.stepBody}>
                <span className={styles.stepLabel}>
                  <span className={styles.stepNo}>
                    Step {index + 1} of {total}
                  </span>
                  <span className={styles.stepName}>{step.label}</span>
                  <span className={styles.srOnly}> ({STATE_TEXT[state]})</span>
                </span>
                {step.description ? <span className={styles.stepDesc}>{step.description}</span> : null}
              </span>
            </li>
          );
        })}
      </ol>

      {children ? <div className={styles.extra}>{children}</div> : null}

      {action && action.label ? (
        <div className={styles.actionRow}>
          {action.href && !action.disabled ? (
            <a className={styles.primary} href={action.href}>
              {action.label}
            </a>
          ) : (
            <button
              type="button"
              className={styles.primary}
              onClick={action.onClick}
              disabled={Boolean(action.disabled)}
            >
              {action.label}
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
}
