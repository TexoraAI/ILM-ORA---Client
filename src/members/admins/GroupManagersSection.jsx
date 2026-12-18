"use client";

// "Group Managers" on the admins screen. Everyone sees the list; only the Primary Admin gets actions.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import ConfirmDialog, { ModalShell } from "@/members/admin/ConfirmDialog";
import shared from "@/members/admin/members.module.css";
import styles from "./admins.module.css";
import {
  deleteGroupManager, inviteGroupManager, listGroupManagers, listGroupOptions,
  saveGroupsFresh, setGroupManagerBlocked,
} from "./groupManagersApi";

const btn = (...kinds) => [shared.btn, ...kinds.map((k) => shared[k])].join(" ");
const who = (m) => m.name || m.email;

function InviteDialog({ onClose, onInvited }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const busyRef = useRef(false);

  async function submit(e) {
    e.preventDefault();
    if (busyRef.current) return;
    const body = { name: name.trim(), email: email.trim() };
    if (!body.name || !/^[^\s@]+@[^\s@]+$/.test(body.email)) {
      setError("Enter a name and a valid email address.");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await inviteGroupManager(body);
      onInvited(body.email, result);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setBusy(false);
      busyRef.current = false;
    }
  }

  return (
    <ModalShell labelledBy="gm-invite-title" onEscape={busy ? undefined : onClose}>
      <h2 id="gm-invite-title" className={shared.dialogTitle}>Invite Group Manager</h2>
      <form onSubmit={submit} noValidate>
        {error ? <p className={shared.inlineErr} role="alert">{error}</p> : null}
        <div className={shared.field}>
          <label className={shared.label} htmlFor="gm-name">Name</label>
          <input id="gm-name" data-autofocus className={shared.input} value={name} maxLength={150}
            autoComplete="off" disabled={busy} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className={shared.field}>
          <label className={shared.label} htmlFor="gm-email">Email</label>
          <input id="gm-email" type="email" className={shared.input} value={email} maxLength={255}
            autoComplete="off" disabled={busy} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className={shared.dialogActions}>
          <button type="button" className={btn("btnSecondary")} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className={btn("btnPrimary")} disabled={busy}>{busy ? "Inviting…" : "Send invite"}</button>
        </div>
      </form>
    </ModalShell>
  );
}

function GroupsDialog({ manager, options, optionsFailed, onClose, onSaved }) {
  const [selected, setSelected] = useState(() => new Set((manager.batchIds || []).map(String)));
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const busyRef = useRef(false);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => `${o.name} ${o.code}`.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const toggle = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(String(id)) ? next.delete(String(id)) : next.add(String(id));
      return next;
    });

  async function save() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    try {
      // Keep groups that are not in the picker (for example ended ones) exactly as the server has them.
      const known = new Set(options.map((o) => String(o.id)));
      await saveGroupsFresh(manager.id, (current) => {
        const kept = current.filter((id) => !known.has(String(id)));
        return [...kept, ...options.filter((o) => selected.has(String(o.id))).map((o) => o.id)];
      });
      onSaved();
    } catch (err) {
      setError(getApiErrorMessage(err));
      setBusy(false);
      busyRef.current = false;
    }
  }

  return (
    <ModalShell labelledBy="gm-groups-title" wide onEscape={busy ? undefined : onClose}>
      <h2 id="gm-groups-title" className={shared.dialogTitle}>Groups of {who(manager)}</h2>
      {error ? <p className={shared.inlineErr} role="alert">{error}</p> : null}
      {optionsFailed ? (
        <p className={shared.inlineErr} role="alert">The Group list could not be loaded.</p>
      ) : options.length === 0 ? (
        <p className={shared.dialogText}>No Groups yet.</p>
      ) : (
        <>
          <input type="search" data-autofocus className={shared.input} value={query} placeholder="Search Groups"
            aria-label="Search Groups" autoComplete="off" onChange={(e) => setQuery(e.target.value)} />
          <div className={styles.groupPick} role="group" aria-label="Groups">
            {shown.length === 0 ? <p className={shared.help} style={{ padding: "0 12px" }}>No Group matches your search.</p> : null}
            {shown.map((o) => (
              <label key={String(o.id)} className={styles.groupOpt}>
                <input type="checkbox" checked={selected.has(String(o.id))} disabled={busy} onChange={() => toggle(o.id)} />
                <span>{o.name}{o.code ? <span className={styles.groupCode}> ({o.code})</span> : null}</span>
              </label>
            ))}
          </div>
          <p className={shared.help}>{selected.size} selected</p>
        </>
      )}
      <div className={shared.dialogActions}>
        <button type="button" className={btn("btnSecondary")} onClick={onClose} disabled={busy}>Cancel</button>
        <button type="button" className={btn("btnPrimary")} onClick={save}
          disabled={busy || optionsFailed || options.length === 0}>
          {busy ? "Saving…" : "Save Groups"}
        </button>
      </div>
    </ModalShell>
  );
}

export default function GroupManagersSection({ isPrimary }) {
  const [load, setLoad] = useState({ status: "loading", items: [], message: "" });
  const [groups, setGroups] = useState({ options: [], failed: false });
  const [inviting, setInviting] = useState(false);
  const [blocking, setBlocking] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState(null);
  const busyRef = useRef(false);
  const reqId = useRef(0);

  const fetchList = useCallback(() => {
    const id = ++reqId.current;
    setLoad((l) => ({ ...l, status: "loading", message: "" }));
    listGroupManagers()
      .then((items) => {
        if (id !== reqId.current) return;
        setLoad(items ? { status: "ready", items, message: "" }
          : { status: "error", items: [], message: "The Group Manager list could not be read." });
      })
      .catch((err) => {
        if (id === reqId.current) setLoad({ status: "error", items: [], message: getApiErrorMessage(err) });
      });
  }, []);

  useEffect(() => {
    fetchList();
    let alive = true;
    listGroupOptions()
      .then((options) => alive && setGroups({ options, failed: false }))
      .catch(() => alive && setGroups({ options: [], failed: true }));
    return () => { alive = false; reqId.current += 1; };
  }, [fetchList]);

  const groupNames = useMemo(() => {
    const map = new Map(groups.options.map((o) => [String(o.id), o.name]));
    return (ids) => (ids || []).map((id) => map.get(String(id)) || `Group ${id}`);
  }, [groups.options]);

  async function run(manager, action, okText, done) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(manager.id);
    setActionError("");
    setNotice(null);
    try {
      await action();
      setNotice({ text: okText });
      done();
      fetchList();
    } catch (err) {
      setActionError(getApiErrorMessage(err));
      if ([403, 404, 409].includes(err?.response?.status)) fetchList();
    } finally {
      busyRef.current = false;
      setBusyId(null);
    }
  }

  const changeBlocked = (m, block) =>
    run(m, () => setGroupManagerBlocked(m.id, block), `${who(m)} was ${block ? "blocked" : "unblocked"}.`, () => setBlocking(null));
  const remove = (m) =>
    run(m, () => deleteGroupManager(m.id), `${who(m)} was deleted.`, () => setDeleting(null));

  function onInvited(email, result) {
    setInviting(false);
    setActionError("");
    setNotice(result?.inviteEmailSent === false
      ? { warn: true, text: `${email} was added, but the invite email could not be sent.` }
      : { text: `${email} was invited as a Group Manager.` });
    fetchList();
  }

  const chip = (text, kind) => <span className={`${shared.chip} ${kind ? shared[kind] : ""}`}>{text}</span>;
  const idle = busyId === null;

  return (
    <section className={styles.section} aria-labelledby="gm-title">
      <div className={styles.head}>
        <div>
          <h2 id="gm-title" className={styles.sectionTitle}>Group Managers</h2>
          <p className={shared.intro}>People who manage one or more Groups.</p>
        </div>
        {isPrimary ? (
          <button type="button" className={btn("btnPrimary")} disabled={!idle}
            onClick={() => { setNotice(null); setActionError(""); setInviting(true); }}>
            Invite Group Manager
          </button>
        ) : null}
      </div>

      {notice ? (
        notice.warn ? <p className={`${shared.onceWarn} ${styles.warning}`} role="alert">{notice.text}</p>
          : <div className={shared.notice} role="status">{notice.text}</div>
      ) : null}
      {actionError && !blocking && !deleting && !editing ? (
        <p className={shared.inlineErr} role="alert">{actionError}</p>
      ) : null}

      {load.status === "loading" && load.items.length === 0 ? (
        <div className={shared.card} aria-busy="true" aria-label="Loading Group Managers">
          <div className={shared.skel} />
        </div>
      ) : null}

      {load.status === "error" ? (
        <div className={shared.errBox} role="alert">
          <p className={shared.errText}>{load.message}</p>
          <button type="button" className={btn("btnSecondary", "btnSmall")} onClick={fetchList}>Retry</button>
        </div>
      ) : null}

      {load.status !== "error" && load.status !== "loading" && load.items.length === 0 ? (
        <div className={shared.empty}>No Group Managers yet</div>
      ) : null}

      {load.items.length > 0 && load.status !== "error" ? (
        <div className={shared.tableWrap}>
          <table className={shared.table}>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Status</th>
                <th scope="col">Groups</th>
                {isPrimary ? <th scope="col">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {load.items.map((m) => {
                const names = groupNames(m.batchIds);
                return (
                  <tr key={m.id}>
                    <td data-label="Name">{m.name || "—"}</td>
                    <td data-label="Email">{m.email || "—"}</td>
                    <td data-label="Status">{m.blocked ? chip("Blocked", "chipBad") : chip("Active", "chipOk")}</td>
                    <td data-label="Groups">
                      {names.length === 0 ? "No Groups" : <span className={styles.groupNames}>{names.join(", ")}</span>}
                    </td>
                    {isPrimary ? (
                      <td data-label="Actions" className={shared.cellActions}>
                        <div className={styles.rowActions}>
                          <button type="button" disabled={!idle} className={btn("btnSecondary", "btnSmall")}
                            onClick={() => { setNotice(null); setActionError(""); setEditing(m); }}>Groups</button>
                          <button type="button" disabled={!idle}
                            className={btn(m.blocked ? "btnSecondary" : "btnOutlineDanger", "btnSmall")}
                            onClick={() => {
                              if (m.blocked) return changeBlocked(m, false);
                              setNotice(null); setActionError(""); setBlocking(m);
                            }}>
                            {busyId === m.id && !deleting ? "Working…" : m.blocked ? "Unblock" : "Block"}
                          </button>
                          <button type="button" disabled={!idle} className={btn("btnOutlineDanger", "btnSmall")}
                            onClick={() => { setNotice(null); setActionError(""); setDeleting(m); }}>Delete</button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {inviting ? <InviteDialog onClose={() => setInviting(false)} onInvited={onInvited} /> : null}

      {blocking ? (
        <ConfirmDialog title={`Block ${who(blocking)}?`} text="This Group Manager will not be able to sign in until unblocked."
          confirmLabel="Block" danger busy={!idle} error={actionError}
          onConfirm={() => changeBlocked(blocking, true)}
          onCancel={() => { setBlocking(null); setActionError(""); }} />
      ) : null}

      {deleting ? (
        <ConfirmDialog title={`Delete ${who(deleting)}?`} text="This permanently deletes this Group Manager. It cannot be undone."
          confirmLabel="Delete" danger busy={!idle} error={actionError}
          onConfirm={() => remove(deleting)}
          onCancel={() => { setDeleting(null); setActionError(""); }} />
      ) : null}

      {editing ? (
        <GroupsDialog key={editing.id} manager={editing} options={groups.options} optionsFailed={groups.failed}
          onClose={() => setEditing(null)}
          onSaved={() => { setNotice({ text: `Groups of ${who(editing)} were saved.` }); setEditing(null); fetchList(); }} />
      ) : null}
    </section>
  );
}
