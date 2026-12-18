"use client";

// Organization skill tags (organization admins). Opened from Members with the "Skills" button.
import { Fragment, useCallback, useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { createSkillTag, getTagTrainers, skillServerMessage, updateSkillTag } from "@/members/skillsApi";
import { ModalShell, describeError } from "./ConfirmDialog";
import useSkillCatalog from "./useSkillCatalog";
import SkillChips from "./SkillChips";
import TrainerSkillsDialog from "./TrainerSkillsDialog";
import { displayName } from "./memberText";
import styles from "./members.module.css";

const btn = (...kinds) => [styles.btn, ...kinds.map((k) => styles[k])].join(" ");
const textOf = (err) => skillServerMessage(err) || describeError(err, "list").message;

export default function SkillsPage() {
  const { status, tags, message, reload, refresh } = useSkillCatalog();
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [renaming, setRenaming] = useState(null); // { id, name }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const busyRef = useRef(false);
  const [openIds, setOpenIds] = useState([]); // expanded rows
  const [lists, setLists] = useState({}); // tag id -> { status, trainers, message }
  const [skillsFor, setSkillsFor] = useState(null); // trainer whose skills are being edited
  const [notice, setNotice] = useState("");
  const seq = useRef({});

  const loadTrainers = useCallback((id) => {
    const n = (seq.current[id] || 0) + 1;
    seq.current[id] = n;
    const put = (entry) => {
      if (seq.current[id] === n) setLists((s) => ({ ...s, [id]: entry }));
    };
    put({ status: "loading", trainers: [], message: "" });
    getTagTrainers(id)
      .then((trainers) => put({ status: "ready", trainers, message: "" }))
      .catch((err) => put({ status: "error", trainers: [], message: textOf(err) }));
  }, []);

  function toggleRow(id) {
    if (openIds.includes(id)) {
      setOpenIds(openIds.filter((x) => x !== id));
      return;
    }
    setOpenIds([...openIds, id]);
    // Loaded on first open; a failed load is tried again.
    if (!lists[id] || lists[id].status === "error") loadTrainers(id);
  }

  // After a change: forget what was loaded and read the open rows again.
  function reloadTrainers() {
    Object.keys(seq.current).forEach((id) => {
      seq.current[id] += 1;
    });
    setLists({});
    openIds.forEach(loadTrainers);
  }

  const parents = tags.filter((t) => t.active !== false && !t.parentId);

  async function run(call, done) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      await call();
      done?.();
      reload();
      reloadTrainers();
    } catch (err) {
      setError(textOf(err));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function add(e) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return setError("Please enter a name.");
    const parent = parents.find((t) => String(t.id) === parentId);
    return run(
      () => createSkillTag(parent ? { name: clean, parentId: parent.id } : { name: clean }),
      () => {
        setName("");
        setParentId("");
      },
    );
  }

  function rename(e) {
    e.preventDefault();
    const clean = renaming.name.trim();
    if (!clean) return setError("Please enter a name.");
    return run(() => updateSkillTag(renaming.id, { name: clean }), () => setRenaming(null));
  }

  function closeRename() {
    if (busyRef.current) return;
    setRenaming(null);
    setError("");
  }

  const errorLine = error ? (
    <p className={styles.inlineErr} role="alert">
      {error}
    </p>
  ) : null;

  return (
    <div className={`${styles.themed} ${styles.hub}`}>
      <h1 className={styles.title}>Skills</h1>
      <p className={styles.intro}>
        Add your organization’s own skills for trainers. Platform skills are already available when you choose a
        trainer’s skills.
      </p>

      {notice ? (
        <div className={styles.notice} role="status">
          <p className={styles.noticeText}>{notice}</p>
          <button type="button" className={styles.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
            ×
          </button>
        </div>
      ) : null}

      {renaming ? null : errorLine}

      <form className={styles.toolbar} onSubmit={add} noValidate>
        <input
          type="text"
          className={`${styles.input} ${styles.toolbarGrow} ${styles.skillName}`}
          placeholder={parentId ? "New skill name" : "New skill group name"}
          aria-label={parentId ? "New skill name" : "New skill group name"}
          value={name}
          disabled={busy}
          onChange={(e) => setName(e.target.value)}
        />
        <select
          className={styles.select}
          aria-label="Skill group (optional)"
          value={parentId}
          disabled={busy || status !== "ready"}
          onChange={(e) => setParentId(e.target.value)}
        >
          <option value="">No skill group</option>
          {parents.map((t) => (
            <option key={t.id} value={String(t.id)}>
              {t.name}
            </option>
          ))}
        </select>
        <button type="submit" className={btn("btnPrimary")} disabled={busy || status !== "ready"}>
          {parentId ? "Add skill" : "Add skill group"}
        </button>
      </form>

      {status === "loading" ? (
        <div className={styles.card} aria-busy="true" aria-label="Loading skills">
          <div className={styles.skel} />
          <div className={`${styles.skel} ${styles.skelShort}`} />
        </div>
      ) : null}
      {status === "error" ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>{message}</p>
          <button type="button" className={btn("btnSecondary", "btnSmall")} onClick={reload}>
            Retry
          </button>
        </div>
      ) : null}
      {status === "ready" && tags.length === 0 ? (
        <div className={styles.empty}>No organization skills yet. Add the first one above.</div>
      ) : null}

      {status === "ready" && tags.length > 0 ? (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                {["Skill", "Skill group", "Status", "Trainers", "Actions"].map((h) => (
                  <th key={h} scope="col">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tags.map((t) => {
                const active = t.active !== false;
                const open = openIds.includes(t.id);
                const list = lists[t.id];
                const detailId = `skill-trainers-${t.id}`;
                return (
                  <Fragment key={t.id}>
                    <tr>
                      <td data-label="Skill">
                        <span className={styles.nameCell}>
                          <button
                            type="button"
                            className={styles.expandBtn}
                            aria-expanded={open}
                            aria-controls={open ? detailId : undefined}
                            aria-label={`${open ? "Hide" : "Show"} trainers of ${t.name}`}
                            onClick={() => toggleRow(t.id)}
                          >
                            {open ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}
                          </button>
                          <span>{t.name}</span>
                          {t.parentId ? null : <span className={styles.chip}>Skill group</span>}
                        </span>
                      </td>
                      <td data-label="Skill group">{t.parentName || "—"}</td>
                      <td data-label="Status">
                        <span className={`${styles.chip} ${active ? styles.chipOk : ""}`}>
                          {active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td data-label="Trainers">{t.trainerCount ?? 0}</td>
                      <td data-label="Actions" className={styles.cellActions}>
                        <button
                          type="button"
                          className={btn("btnSecondary", "btnSmall")}
                          disabled={busy}
                          onClick={() => {
                            setError("");
                            setRenaming({ id: t.id, name: t.name, kind: t.parentId ? "skill" : "skill group" });
                          }}
                        >
                          Rename
                        </button>{" "}
                        <button
                          type="button"
                          className={btn("btnSecondary", "btnSmall")}
                          disabled={busy}
                          onClick={() => run(() => updateSkillTag(t.id, { active: !active }))}
                        >
                          {active ? "Make inactive" : "Make active"}
                        </button>
                      </td>
                    </tr>
                    {open ? (
                      <tr id={detailId}>
                        <td colSpan={5} className={styles.cellDetail}>
                          {!list || list.status === "loading" ? (
                            <p className={styles.help} role="status">
                              Loading trainers…
                            </p>
                          ) : null}
                          {list?.status === "error" ? (
                            <div className={styles.errBox} role="alert">
                              <p className={styles.errText}>{list.message}</p>
                              <button type="button" className={btn("btnSecondary", "btnSmall")} onClick={() => loadTrainers(t.id)}>
                                Retry
                              </button>
                            </div>
                          ) : null}
                          {list?.status === "ready" && list.trainers.length === 0 ? (
                            <p className={styles.help}>No trainers yet</p>
                          ) : null}
                          {list?.status === "ready" && list.trainers.length > 0 ? (
                            <ul className={styles.trainerList}>
                              {list.trainers.map((tr) => (
                                <li key={tr.userId} className={styles.trainerItem}>
                                  <span className={styles.trainerHead}>
                                    <button
                                      type="button"
                                      className={styles.nameBtn}
                                      onClick={() => {
                                        setNotice("");
                                        setSkillsFor({ id: tr.userId, name: tr.name, email: tr.email });
                                      }}
                                    >
                                      {displayName(tr)}
                                    </button>
                                    {tr.email ? <span className={styles.cellMuted}>{tr.email}</span> : null}
                                    {tr.blocked ? <span className={`${styles.chip} ${styles.chipBad}`}>Blocked</span> : null}
                                  </span>
                                  <SkillChips skills={tr.skills} />
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {renaming ? (
        <ModalShell labelledBy="skills-rename-title" onEscape={closeRename}>
          <h2 id="skills-rename-title" className={styles.dialogTitle}>
            Rename {renaming.kind}
          </h2>
          <form onSubmit={rename} noValidate>
            {errorLine}
            <input
              type="text"
              data-autofocus
              className={styles.input}
              aria-label={renaming.kind === "skill" ? "Skill name" : "Skill group name"}
              value={renaming.name}
              disabled={busy}
              onChange={(e) => setRenaming({ ...renaming, name: e.target.value })}
            />
            <div className={styles.dialogActions}>
              <button type="button" className={btn("btnSecondary")} onClick={closeRename} disabled={busy}>
                Cancel
              </button>
              <button type="submit" className={btn("btnPrimary")} disabled={busy}>
                {busy ? "Saving…" : "Save name"}
              </button>
            </div>
          </form>
        </ModalShell>
      ) : null}

      {skillsFor ? (
        <TrainerSkillsDialog
          member={skillsFor}
          onClose={() => setSkillsFor(null)}
          onSaved={() => {
            setNotice(`Skills saved for ${displayName(skillsFor)}.`);
            setSkillsFor(null);
            refresh().catch(reload); // trainer counts
            reloadTrainers();
          }}
        />
      ) : null}
    </div>
  );
}
