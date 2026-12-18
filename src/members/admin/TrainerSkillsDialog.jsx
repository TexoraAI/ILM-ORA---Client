"use client";

// Edit one trainer's skills. Save replaces the whole list, so it stays disabled
// until the current list has been read.
import { useCallback, useEffect, useRef, useState } from "react";
import { getMemberSkills, saveMemberSkills, skillServerMessage } from "@/members/skillsApi";
import { ModalShell, describeError } from "./ConfirmDialog";
import { displayName } from "./memberText";
import SkillsField from "./SkillsField";
import useSkillCatalog from "./useSkillCatalog";
import styles from "./members.module.css";

const textOf = (err) => skillServerMessage(err) || describeError(err, "list").message;

export default function TrainerSkillsDialog({ member, onClose, onSaved }) {
  const catalog = useSkillCatalog();
  const [current, setCurrent] = useState({ status: "loading", message: "" });
  const [skills, setSkills] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(true);

  const loadCurrent = useCallback(() => {
    setCurrent({ status: "loading", message: "" });
    getMemberSkills(member.id)
      .then((keys) => {
        if (!mounted.current) return;
        setSkills(keys);
        setCurrent({ status: "ready", message: "" });
      })
      .catch((err) => {
        if (mounted.current) setCurrent({ status: "error", message: textOf(err) });
      });
  }, [member.id]);

  useEffect(() => {
    mounted.current = true;
    loadCurrent();
    return () => {
      mounted.current = false;
    };
  }, [loadCurrent]);

  async function save() {
    setBusy(true);
    setError("");
    try {
      await saveMemberSkills(member.id, skills);
      if (mounted.current) onSaved();
    } catch (err) {
      if (!mounted.current) return;
      setError(textOf(err));
      setBusy(false);
    }
  }

  // The field shows one combined state for the catalog and the trainer's list.
  let field = catalog;
  if (current.status === "error") field = { ...current, reload: loadCurrent };
  else if (current.status === "loading") field = current;

  return (
    <ModalShell labelledBy="members-skills-title" onEscape={busy ? undefined : onClose}>
      <h2 id="members-skills-title" className={styles.dialogTitle}>
        Skills of {displayName(member)}
      </h2>
      {error ? (
        <p className={styles.inlineErr} role="alert">
          {error}
        </p>
      ) : null}
      <SkillsField id="members-skills-picker" label="Skills" catalog={field} value={skills} onChange={setSkills} disabled={busy} />
      <div className={styles.dialogActions}>
        <button type="button" className={`${styles.btn} ${styles.btnSecondary}`} onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary}`}
          onClick={save}
          disabled={busy || current.status !== "ready" || catalog.status !== "ready"}
        >
          {busy ? "Saving…" : "Save skills"}
        </button>
      </div>
    </ModalShell>
  );
}
