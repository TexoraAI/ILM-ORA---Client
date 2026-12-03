"use client";

// Invite links tab: paged list (20 per page), Revoke on ACTIVE rows, Create link dialog.
// Link addresses (joinUrl) are never part of this list: they only live in CreateInviteLinkDialog.
import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { listInviteLinks, revokeInviteLink } from "@/members/membersApi";
import ConfirmDialog, { Pager, RoleChip, StatusChip, describeError, formatDate } from "./ConfirmDialog";
import CreateInviteLinkDialog from "./CreateInviteLinkDialog";
import styles from "./members.module.css";

const PAGE_SIZE = 20;

function readPage(data) {
  const items = Array.isArray(data) ? data : data && Array.isArray(data.content) ? data.content : [];
  const clean = items.filter((x) => x && typeof x === "object" && x.id !== undefined && x.id !== null);
  const totalPages = data && Number.isFinite(Number(data.totalPages)) ? Number(data.totalPages) : 1;
  const totalElements =
    data && Number.isFinite(Number(data.totalElements)) ? Number(data.totalElements) : clean.length;
  return { items: clean, totalPages, totalElements };
}

function usesText(link) {
  const used = Number.isFinite(Number(link.usedCount)) && link.usedCount !== null ? Number(link.usedCount) : 0;
  const max = link.maxUses !== null && link.maxUses !== undefined && Number.isFinite(Number(link.maxUses)) ? Number(link.maxUses) : null;
  return `${used} / ${max === null ? "—" : max}`;
}

export default function InviteLinksTab({ onChanged }) {
  const [page, setPage] = useState(0);
  const [load, setLoad] = useState({ status: "loading", items: [], totalPages: 1, totalElements: 0, message: "" });
  const [notice, setNotice] = useState("");
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const reqId = useRef(0);
  const busyRef = useRef(false);
  const mounted = useRef(true);

  const fetchList = useCallback(() => {
    const id = ++reqId.current;
    setLoad((s) => ({ ...s, status: "loading", message: "" }));
    listInviteLinks({ page, size: PAGE_SIZE })
      .then((data) => {
        if (id !== reqId.current) return; // stale answer
        const p = readPage(data);
        if (p.items.length === 0 && page > 0 && page >= p.totalPages) {
          setPage(Math.max(0, p.totalPages - 1));
          return;
        }
        setLoad({ status: "ready", ...p, message: "" });
      })
      .catch((err) => {
        if (id !== reqId.current) return;
        setLoad({ status: "error", items: [], totalPages: 1, totalElements: 0, message: describeError(err, "list").message });
      });
  }, [page]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      reqId.current += 1;
    };
  }, []);

  async function confirmRevoke() {
    if (!revoking || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setDialogError("");
    try {
      await revokeInviteLink(revoking.id);
      if (!mounted.current) return;
      setRevoking(null);
      setNotice("Invite link revoked.");
      fetchList();
      if (onChanged) onChanged();
    } catch (err) {
      if (!mounted.current) return;
      setDialogError(describeError(err, "revoke").message);
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  function closeRevoke() {
    if (busyRef.current) return;
    setRevoking(null);
    setDialogError("");
  }

  return (
    <div>
      {notice ? (
        <div className={styles.notice} role="status">
          <p className={styles.noticeText}>{notice}</p>
          <button type="button" className={styles.noticeClose} onClick={() => setNotice("")} aria-label="Dismiss message">
            ×
          </button>
        </div>
      ) : null}

      <div className={styles.toolbar}>
        <button type="button" className={`${styles.btn} ${styles.btnPrimary}`} onClick={() => setCreating(true)}>
          <Plus size={16} aria-hidden="true" /> Create link
        </button>
      </div>

      {load.status === "loading" ? (
        <div className={styles.card} aria-busy="true" aria-label="Loading invite links">
          <div className={styles.skel} />
          <div className={styles.skel} />
          <div className={`${styles.skel} ${styles.skelShort}`} />
        </div>
      ) : null}

      {load.status === "error" ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>{load.message}</p>
          <button type="button" className={`${styles.btn} ${styles.btnSecondary} ${styles.btnSmall}`} onClick={fetchList}>
            Retry
          </button>
        </div>
      ) : null}

      {load.status === "ready" && load.items.length === 0 ? <div className={styles.empty}>No invite links yet</div> : null}

      {load.status === "ready" && load.items.length > 0 ? (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Label</th>
                  <th scope="col">Role</th>
                  <th scope="col">Batch</th>
                  <th scope="col">Status</th>
                  <th scope="col">Uses</th>
                  <th scope="col">Expires</th>
                  <th scope="col">Created by</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {load.items.map((link) => (
                  <tr key={String(link.id)}>
                    <td data-label="Label">{typeof link.label === "string" && link.label ? link.label : "—"}</td>
                    <td data-label="Role">
                      <RoleChip role={link.role} />
                    </td>
                    <td data-label="Batch">{typeof link.batchRef === "string" && link.batchRef ? link.batchRef : "—"}</td>
                    <td data-label="Status">
                      <StatusChip status={link.status} />
                    </td>
                    <td data-label="Uses">{usesText(link)}</td>
                    <td data-label="Expires">{formatDate(link.expiresAt)}</td>
                    <td data-label="Created by">
                      {typeof link.createdByName === "string" && link.createdByName ? link.createdByName : "—"}
                    </td>
                    <td data-label="Actions" className={styles.cellActions}>
                      {String(link.status).toUpperCase() === "ACTIVE" ? (
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnOutlineDanger} ${styles.btnSmall}`}
                          onClick={() => {
                            setNotice("");
                            setDialogError("");
                            setRevoking(link);
                          }}
                        >
                          Revoke
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager
            page={page}
            totalPages={load.totalPages}
            totalElements={load.totalElements}
            disabled={false}
            onPage={(p) => setPage(Math.max(0, p))}
          />
        </>
      ) : null}

      {creating ? (
        <CreateInviteLinkDialog
          onClose={() => setCreating(false)}
          onCreated={() => {
            fetchList();
            if (onChanged) onChanged();
          }}
        />
      ) : null}

      {revoking ? (
        <ConfirmDialog
          title="Revoke this invite link?"
          text="The link will stop working. People who already joined with it stay members."
          confirmLabel="Revoke link"
          cancelLabel="Keep it"
          danger
          busy={busy}
          error={dialogError}
          onConfirm={confirmRevoke}
          onCancel={closeRevoke}
        />
      ) : null}
    </div>
  );
}
