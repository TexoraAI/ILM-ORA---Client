"use client";

// "Add new skill" at the bottom of the SkillPicker (organization admins only).
// Not a <form>: the picker often sits inside one.
import { useEffect, useRef, useState } from "react";
import { createSkillTag, skillServerMessage } from "@/members/skillsApi";
import { describeError } from "./ConfirmDialog";
import isTenantAdminAccount from "./isTenantAdmin";
import styles from "./members.module.css";

const button = `${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`;

// The new tag's key: from the answer of the create call, else found by name and skill group.
function keyOf(created, tags, name, parentId) {
  if (created?.id !== undefined && created?.id !== null) return `ORG:${created.id}`;
  const found = tags.find(
    (t) => String(t.name).toLowerCase() === name.toLowerCase() && String(t.parentId || "") === String(parentId || ""),
  );
  return found ? `ORG:${found.id}` : "";
}

// catalog: from useSkillCatalog ({ tags, refresh }). full: the picker's limit is reached.
export default function PickerAddSkill({ id, catalog, full, onCreated }) {
  const [allowed, setAllowed] = useState(false);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [groupId, setGroupId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const busyRef = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    setAllowed(isTenantAdminAccount());
    return () => {
      mounted.current = false;
    };
  }, []);

  if (!allowed) return null;
  const groups = catalog.tags.filter((t) => t.active !== false && !t.parentId);

  async function add() {
    if (busyRef.current || full) return;
    const clean = name.trim();
    if (!clean) return setError("Please enter a name.");
    const parent = groups.find((t) => String(t.id) === groupId);
    busyRef.current = true;
    setBusy(true);
    setError("");
    let created;
    try {
      created = await createSkillTag(parent ? { name: clean, parentId: parent.id } : { name: clean });
    } catch (err) {
      if (mounted.current) setError(skillServerMessage(err) || describeError(err, "list").message);
      busyRef.current = false;
      if (mounted.current) setBusy(false);
      return;
    }
    try {
      const data = await catalog.refresh();
      const key = keyOf(created, data.tags, clean, parent?.id);
      if (!mounted.current) return;
      if (key) onCreated(key);
      setOpen(false);
      setName("");
      setGroupId("");
    } catch (_) {
      if (mounted.current) {
        setError("The skill was added, but the list could not be refreshed. Close this window and open it again.");
      }
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  const onEnter = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault(); // do not submit the surrounding form
    add();
  };

  if (!open) {
    return (
      <div className={styles.pickerAdd}>
        <button type="button" className={button} disabled={full} onClick={() => setOpen(true)}>
          Add new skill
        </button>
      </div>
    );
  }

  return (
    <div className={styles.pickerAdd} role="group" aria-label="Add new skill">
      {error ? (
        <p className={styles.inlineErr} role="alert">
          {error}
        </p>
      ) : null}
      <input
        id={`${id}-new-name`}
        type="text"
        className={styles.input}
        placeholder="New skill name"
        aria-label="New skill name"
        autoFocus
        value={name}
        disabled={busy}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={onEnter}
      />
      <select
        className={`${styles.select} ${styles.selectFull}`}
        aria-label="Skill group (optional)"
        value={groupId}
        disabled={busy}
        onChange={(e) => setGroupId(e.target.value)}
      >
        <option value="">No skill group</option>
        {groups.map((t) => (
          <option key={t.id} value={String(t.id)}>
            {t.name}
          </option>
        ))}
      </select>
      <div className={styles.pickerAddActions}>
        <button type="button" className={button} disabled={busy || full} onClick={add}>
          {busy ? "Saving…" : "Add skill"}
        </button>
        <button
          type="button"
          className={button}
          disabled={busy}
          onClick={() => {
            setOpen(false);
            setError("");
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
