"use client";

// Organization admins (/admin/admins). Everyone sees the list; only the Primary gets actions.
import { useCallback, useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";
import ConfirmDialog, { ModalShell } from "@/members/admin/ConfirmDialog";
import shared from "@/members/admin/members.module.css";
import styles from "./admins.module.css";
import GroupManagersSection from "./GroupManagersSection";
import { deleteAdmin, inviteAdmin, listAdmins, setAdminBlocked, transferPrimary } from "./adminsApi";

const MAX_SECONDARY = 3;

const lower = (v) => String(v || "").trim().toLowerCase();
const btn = (...kinds) => [shared.btn, ...kinds.map((k) => shared[k])].join(" ");

function readOwnEmail() {
  try {
    return lower(JSON.parse(window.localStorage.getItem("lms_user"))?.email);
  } catch (_) {
    return "";
  }
}

function errorText(err) {
  if (err?.response?.status === 409 && !err.response.data?.message) {
    return "The request was refused. The organization may be closed.";
  }
  return getApiErrorMessage(err);
}

// Delete / transfer: a 409 without a message must not claim "organization closed".
function changeErrorText(err) {
  if (err?.response?.status === 409 && !err.response.data?.message) {
    return "This request was refused. Refresh the list and try again.";
  }
  return getApiErrorMessage(err);
}

// Mounted = open. The password lives only in this component, so closing it clears it.
function TransferDialog({ admin, busy, error, onSubmit, onClose }) {
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState("");

  function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (!password) {
      setLocalError("Enter your password to continue.");
      return;
    }
    onSubmit(password);
  }

  const shownError = localError || error;
  return (
    <ModalShell labelledBy="admins-transfer-title" onEscape={busy ? undefined : onClose}>
      <h2 id="admins-transfer-title" className={shared.dialogTitle}>
        Make {admin.name || admin.email} the Primary admin?
      </h2>
      <p className={shared.dialogText}>You will become a secondary admin.</p>
      <form onSubmit={submit} noValidate>
        {shownError ? <p className={shared.inlineErr} role="alert">{shownError}</p> : null}
        <div className={`${shared.field} ${styles.pwField}`}>
          <label className={shared.label} htmlFor="admins-transfer-password">Your password</label>
          <input id="admins-transfer-password" type="password" name="password" data-autofocus
            className={shared.input} value={password} autoComplete="current-password" disabled={busy}
            onChange={(e) => { setPassword(e.target.value); setLocalError(""); }} />
        </div>
        <div className={shared.dialogActions}>
          <button type="button" className={btn("btnSecondary")} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className={btn("btnPrimary")} disabled={busy}>
            {busy ? "Working…" : "Make Primary"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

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
      const result = await inviteAdmin(body);
      onInvited(body.email, result);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
      busyRef.current = false;
    }
  }

  const close = busy ? undefined : onClose;
  const field = (id, label, type, value, set, max, extra) => (
    <div className={shared.field}>
      <label className={shared.label} htmlFor={id}>{label}</label>
      <input id={id} type={type} className={shared.input} value={value} maxLength={max}
        autoComplete="off" disabled={busy} onChange={(e) => set(e.target.value)} {...extra} />
    </div>
  );

  return (
    <ModalShell labelledBy="admins-invite-title" onEscape={close}>
      <h2 id="admins-invite-title" className={shared.dialogTitle}>Invite admin</h2>
      <form onSubmit={submit} noValidate>
        {error ? <p className={shared.inlineErr} role="alert">{error}</p> : null}
        {field("admins-name", "Name", "text", name, setName, 150, { "data-autofocus": true })}
        {field("admins-email", "Email", "email", email, setEmail, 255)}
        <div className={shared.dialogActions}>
          <button type="button" className={btn("btnSecondary")} onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className={btn("btnPrimary")} disabled={busy}>
            {busy ? "Inviting…" : "Send invite"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export default function AdminsPage() {
  const [load, setLoad] = useState({ status: "loading", items: [], message: "" });
  const [ownEmail, setOwnEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [blocking, setBlocking] = useState(null); // admin awaiting block confirmation
  const [deleting, setDeleting] = useState(null); // admin awaiting delete confirmation
  const [transferring, setTransferring] = useState(null); // admin awaiting Make Primary
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState(null); // { text, warn }
  const busyRef = useRef(false);
  const reqId = useRef(0);

  const fetchList = useCallback(() => {
    const id = ++reqId.current;
    setLoad({ status: "loading", items: [], message: "" });
    listAdmins()
      .then((data) => {
        if (id !== reqId.current) return;
        if (!Array.isArray(data)) {
          setLoad({ status: "error", items: [], message: "The admin list could not be read." });
          return;
        }
        setLoad({ status: "ready", items: data.filter(Boolean), message: "" });
      })
      .catch((err) => {
        if (id === reqId.current) setLoad({ status: "error", items: [], message: errorText(err) });
      });
  }, []);

  useEffect(() => {
    setOwnEmail(readOwnEmail());
    fetchList();
    return () => {
      reqId.current += 1;
    };
  }, [fetchList]);

  const isPrimary =
    !!ownEmail && load.items.some((a) => a.primary === true && lower(a.email) === ownEmail);

  const secondaryCount = load.items.filter((a) => !a.primary).length;
  const atLimit = load.status === "ready" && secondaryCount >= MAX_SECONDARY;

  async function removeAdmin(admin) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(admin.id);
    setActionError("");
    setNotice(null);
    try {
      await deleteAdmin(admin.id);
      setNotice({ text: `${admin.name || admin.email} was deleted.` });
      setDeleting(null);
      fetchList();
    } catch (err) {
      setActionError(changeErrorText(err));
      if ([403, 404, 409].includes(err?.response?.status)) fetchList();
    } finally {
      busyRef.current = false;
      setBusyId(null);
    }
  }

  async function makePrimary(admin, password) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(admin.id);
    setActionError("");
    setNotice(null);
    try {
      await transferPrimary(admin.id, password);
      setNotice({ text: `${admin.name || admin.email} is now the Primary admin. You are now a secondary admin.` });
      setTransferring(null);
      fetchList();
    } catch (err) {
      setActionError(changeErrorText(err));
      if ([403, 404, 409].includes(err?.response?.status)) fetchList();
    } finally {
      busyRef.current = false;
      setBusyId(null);
    }
  }

  async function changeBlocked(admin, block) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyId(admin.id);
    setActionError("");
    setNotice(null);
    try {
      await setAdminBlocked(admin.id, block);
      setNotice({ text: `${admin.name || admin.email} was ${block ? "blocked" : "unblocked"}.` });
      setBlocking(null);
      fetchList();
    } catch (err) {
      setActionError(errorText(err));
      if ([403, 404, 409].includes(err?.response?.status)) fetchList();
    } finally {
      busyRef.current = false;
      setBusyId(null);
    }
  }

  function onInvited(email, result) {
    setInviting(false);
    setActionError("");
    setNotice(
      result?.inviteEmailSent === false
        ? { warn: true, text: `${email} was added, but the invite email could not be sent.` }
        : { text: `${email} was invited.` },
    );
    fetchList();
  }

  const chip = (text, kind) => <span className={`${shared.chip} ${kind ? shared[kind] : ""}`}>{text}</span>;

  return (
    <div className={`${shared.themed} ${shared.hub}`}>
      <div className={styles.head}>
        <div>
          <h1 className={shared.title}>Admins</h1>
          <p className={shared.intro}>People who administer your organization.</p>
        </div>
        {isPrimary ? (
          <button type="button" className={btn("btnPrimary")} disabled={busyId !== null || atLimit}
            title={atLimit ? `All ${MAX_SECONDARY} secondary admin seats are used.` : undefined}
            onClick={() => { setNotice(null); setActionError(""); setInviting(true); }}>
            Invite admin
          </button>
        ) : null}
      </div>

      {isPrimary && load.status === "ready" ? (
        <p className={styles.seatLine}>
          <span><strong>{secondaryCount} of {MAX_SECONDARY}</strong> secondary admins used</span>
          {atLimit ? <span className={styles.seatFull}>Delete a secondary admin to invite another.</span> : null}
        </p>
      ) : null}

      {notice ? (
        notice.warn ? (
          <p className={`${shared.onceWarn} ${styles.warning}`} role="alert">{notice.text}</p>
        ) : (
          <div className={shared.notice} role="status">{notice.text}</div>
        )
      ) : null}
      {actionError && !blocking && !deleting && !transferring ? (
        <p className={shared.inlineErr} role="alert">{actionError}</p>
      ) : null}

      {load.status === "loading" ? (
        <div className={shared.card} aria-busy="true" aria-label="Loading admins">
          <div className={shared.skel} />
          <div className={`${shared.skel} ${shared.skelShort}`} />
        </div>
      ) : null}

      {load.status === "error" ? (
        <div className={shared.errBox} role="alert">
          <p className={shared.errText}>{load.message}</p>
          <button type="button" className={btn("btnSecondary", "btnSmall")} onClick={fetchList}>Retry</button>
        </div>
      ) : null}

      {load.status === "ready" && load.items.length === 0 ? (
        <div className={shared.empty}>No admins found</div>
      ) : null}

      {load.status === "ready" && load.items.length > 0 ? (
        <div className={shared.tableWrap}>
          <table className={shared.table}>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Type</th>
                <th scope="col">Status</th>
                {isPrimary ? <th scope="col">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {load.items.map((a) => (
                <tr key={a.id}>
                  <td data-label="Name">{a.name || "—"}</td>
                  <td data-label="Email">{a.email || "—"}</td>
                  <td data-label="Type">
                    {a.primary ? chip("Primary", "chipAdmin") : chip("Secondary")}
                  </td>
                  <td data-label="Status">
                    {a.blocked ? chip("Blocked", "chipBad") : chip("Active", "chipOk")}
                  </td>
                  {isPrimary ? (
                    <td data-label="Actions" className={shared.cellActions}>
                      {!a.primary ? (
                        <div className={styles.rowActions}>
                          {!a.blocked ? (
                            <button type="button" disabled={busyId !== null} className={btn("btnSecondary", "btnSmall")}
                              onClick={() => { setNotice(null); setActionError(""); setTransferring(a); }}>
                              Make Primary
                            </button>
                          ) : null}
                          <button type="button" disabled={busyId !== null}
                            className={btn(a.blocked ? "btnSecondary" : "btnOutlineDanger", "btnSmall")}
                            onClick={() => {
                              if (a.blocked) return changeBlocked(a, false);
                              setNotice(null);
                              setActionError("");
                              setBlocking(a);
                            }}>
                            {busyId === a.id && !deleting && !transferring ? "Working…" : a.blocked ? "Unblock" : "Block"}
                          </button>
                          <button type="button" disabled={busyId !== null} className={btn("btnOutlineDanger", "btnSmall")}
                            onClick={() => { setNotice(null); setActionError(""); setDeleting(a); }}>
                            Delete
                          </button>
                        </div>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {inviting ? <InviteDialog onClose={() => setInviting(false)} onInvited={onInvited} /> : null}

      {blocking ? (
        <ConfirmDialog
          title={`Block ${blocking.name || blocking.email}?`}
          text="This admin will not be able to sign in until unblocked."
          confirmLabel="Block"
          danger
          busy={busyId !== null}
          error={actionError}
          onConfirm={() => changeBlocked(blocking, true)}
          onCancel={() => { setBlocking(null); setActionError(""); }}
        />
      ) : null}

      {deleting ? (
        <ConfirmDialog
          title={`Delete ${deleting.name || deleting.email}?`}
          text="This permanently deletes this admin. It cannot be undone."
          confirmLabel="Delete"
          danger
          busy={busyId !== null}
          error={actionError}
          onConfirm={() => removeAdmin(deleting)}
          onCancel={() => { setDeleting(null); setActionError(""); }}
        />
      ) : null}

      <GroupManagersSection isPrimary={isPrimary} />

      {transferring ? (
        <TransferDialog
          key={transferring.id}
          admin={transferring}
          busy={busyId !== null}
          error={actionError}
          onSubmit={(password) => makePrimary(transferring, password)}
          onClose={() => { setTransferring(null); setActionError(""); }}
        />
      ) : null}
    </div>
  );
}
