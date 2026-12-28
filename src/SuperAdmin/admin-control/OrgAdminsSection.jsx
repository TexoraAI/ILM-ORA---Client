// "use client";

// // Super admin → Organization details → "Admins" section.
// // Shows the Primary admin first, then the secondary admins, with Block/Unblock,
// // Delete and Make Primary. After every action the list is read again from the server.
// import React, { useCallback, useEffect, useRef, useState } from "react";
// import { listOrgAdmins, setOrgAdminBlocked, deleteOrgAdmin, setOrgPrimaryAdmin } from "./orgAdminsApi";
// import { adminActionErrorMessage, deleteUserErrorMessage } from "./adminErrors";

// export const MAX_SECONDARY_ADMINS = 3;
// export const CLOSED_HINT = "Organization is closed. Restore it first.";
// export const PRIMARY_DELETE_HINT = "Make another admin Primary first";

// const displayName = (a) => a?.name || a?.email || "this admin";

// // Primary first, then the others in the order the server sent them.
// const sortAdmins = (items) => [
//   ...items.filter((a) => a.primary === true),
//   ...items.filter((a) => a.primary !== true),
// ];

// const Badge = ({ text, bg, color }) => (
//   <span
//     style={{
//       display: "inline-block",
//       padding: "2px 9px",
//       borderRadius: 999,
//       fontSize: 11,
//       fontWeight: 700,
//       background: bg,
//       color,
//       whiteSpace: "nowrap",
//     }}
//   >
//     {text}
//   </span>
// );

// function Confirm({ dark, title, text, confirmLabel, danger, busy, error, onConfirm, onCancel }) {
//   const card = dark ? "#14141a" : "#ffffff";
//   const bdr = dark ? "rgba(255,255,255,0.08)" : "#e2e8f0";
//   const main = dark ? "#f1f5f9" : "#0f172a";
//   const sub = dark ? "#94a3b8" : "#64748b";
//   return (
//     <div
//       onClick={() => !busy && onCancel()}
//       style={{
//         position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.5)",
//         display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
//       }}
//     >
//       <div
//         role="dialog"
//         aria-modal="true"
//         aria-labelledby="org-admins-confirm-title"
//         onClick={(e) => e.stopPropagation()}
//         style={{
//           background: card, border: `1px solid ${bdr}`, borderRadius: 14,
//           padding: "28px 32px", width: "100%", maxWidth: 400,
//         }}
//       >
//         <div id="org-admins-confirm-title" style={{ fontSize: 16, fontWeight: 800, color: main, marginBottom: 6, textAlign: "center" }}>
//           {title}
//         </div>
//         <div style={{ fontSize: 13, color: sub, lineHeight: 1.5, textAlign: "center" }}>{text}</div>
//         {error ? (
//           <div
//             role="alert"
//             style={{
//               marginTop: 12, fontSize: 12, color: "#dc2626",
//               background: dark ? "rgba(220,38,38,0.12)" : "#fef2f2",
//               border: "1px solid #fecaca", borderRadius: 8, padding: "8px 10px",
//             }}
//           >
//             {error}
//           </div>
//         ) : null}
//         <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
//           <button
//             type="button"
//             onClick={onCancel}
//             disabled={busy}
//             style={{
//               flex: 1, padding: "9px 0", borderRadius: 8, fontSize: 13, fontWeight: 600,
//               background: dark ? "rgba(255,255,255,0.05)" : "#f8fafc", color: main,
//               border: `1px solid ${bdr}`, cursor: busy ? "not-allowed" : "pointer",
//             }}
//           >
//             Cancel
//           </button>
//           <button
//             type="button"
//             onClick={onConfirm}
//             disabled={busy}
//             style={{
//               flex: 1, padding: "9px 0", borderRadius: 8, fontSize: 13, fontWeight: 700,
//               background: danger ? "#dc2626" : "#6366f1", color: "#fff", border: "none",
//               cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.6 : 1,
//             }}
//           >
//             {busy ? "Working…" : confirmLabel}
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default function OrgAdminsSection({ orgId, closed = false, demo = false, dark = false }) {
//   const [state, setState] = useState({ status: "loading", items: [], message: "" });
//   const [dialog, setDialog] = useState(null); // { kind: "delete" | "primary", admin }
//   const [busyId, setBusyId] = useState(null);
//   const [dialogError, setDialogError] = useState("");
//   const [notice, setNotice] = useState(null); // { text, error }
//   const busyRef = useRef(false);
//   const reqId = useRef(0);

//   const txtMain = dark ? "#f1f5f9" : "#0f172a";
//   const txtSub = dark ? "#94a3b8" : "#64748b";
//   const rowBdr = dark ? "rgba(255,255,255,0.06)" : "#f1f5f9";

//   // Read the list from the server. Resolves true on success.
//   const fetchList = useCallback(
//     async ({ quiet = false } = {}) => {
//       const id = ++reqId.current;
//       if (!quiet) setState({ status: "loading", items: [], message: "" });
//       try {
//         const data = await listOrgAdmins(orgId);
//         if (id !== reqId.current) return false;
//         if (!Array.isArray(data)) {
//           setState({ status: "error", items: [], message: "The admin list could not be read." });
//           return false;
//         }
//         setState({ status: "ready", items: sortAdmins(data.filter(Boolean)), message: "" });
//         return true;
//       } catch (err) {
//         if (id !== reqId.current) return false;
//         setState({ status: "error", items: [], message: adminActionErrorMessage(err) });
//         return false;
//       }
//     },
//     [orgId],
//   );

//   useEffect(() => {
//     if (!orgId || demo) {
//       setState({ status: "ready", items: [], message: "" });
//       return undefined;
//     }
//     fetchList();
//     return () => {
//       reqId.current += 1;
//     };
//   }, [orgId, demo, fetchList]);

//   const secondaryCount = state.items.filter((a) => a.primary !== true).length;

//   // Runs one action, then always reads the list again from the server.
//   async function run(admin, call, okText, errorText, { fromDialog = false } = {}) {
//     if (busyRef.current || closed) return;
//     busyRef.current = true;
//     setBusyId(admin.id);
//     setNotice(null);
//     setDialogError("");
//     try {
//       await call();
//       setNotice({ text: okText });
//       setDialog(null);
//     } catch (err) {
//       const msg = errorText(err);
//       if (fromDialog) setDialogError(msg);
//       else setNotice({ text: msg, error: true });
//     } finally {
//       busyRef.current = false;
//       setBusyId(null);
//     }
//     // After success AND after a failure: the server is the truth.
//     await fetchList({ quiet: true });
//   }

//   const toggleBlock = (a) =>
//     run(
//       a,
//       () => setOrgAdminBlocked(a.id, !a.blocked),
//       `${displayName(a)} was ${a.blocked ? "unblocked" : "blocked"}.`,
//       adminActionErrorMessage,
//     );

//   const confirmDelete = () =>
//     run(dialog.admin, () => deleteOrgAdmin(dialog.admin.id), `${displayName(dialog.admin)} was deleted.`, deleteUserErrorMessage, { fromDialog: true });

//   const confirmPrimary = () =>
//     run(
//       dialog.admin,
//       () => setOrgPrimaryAdmin(orgId, dialog.admin.id),
//       `${displayName(dialog.admin)} is now the Primary admin.`,
//       adminActionErrorMessage,
//       { fromDialog: true },
//     );

//   const smallBtn = (kind, disabled) => {
//     const palette = {
//       neutral: { bg: dark ? "rgba(255,255,255,0.05)" : "#f8fafc", color: txtMain, bdr: dark ? "rgba(255,255,255,0.12)" : "#e2e8f0" },
//       danger: { bg: "transparent", color: "#dc2626", bdr: "#fecaca" },
//       primary: { bg: "#6366f1", color: "#fff", bdr: "#6366f1" },
//     }[kind];
//     return {
//       padding: "6px 12px", borderRadius: 8, fontSize: 12, fontWeight: 600,
//       background: palette.bg, color: palette.color, border: `1px solid ${palette.bdr}`,
//       cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1,
//     };
//   };

//   const renderRow = (a) => {
//     const isPrimary = a.primary === true;
//     const rowBusy = busyId === a.id;
//     const locked = closed || busyId !== null; // all actions off while closed or while one runs
//     const deleteDisabled = locked || isPrimary;
//     const deleteHint = closed ? CLOSED_HINT : isPrimary ? PRIMARY_DELETE_HINT : undefined;
//     return (
//       <div
//         key={a.id}
//         style={{
//           display: "flex", alignItems: "center", justifyContent: "space-between",
//           gap: 12, flexWrap: "wrap", padding: "12px 18px", borderTop: `1px solid ${rowBdr}`,
//         }}
//       >
//         <div style={{ minWidth: 0 }}>
//           <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
//             <span style={{ fontSize: 13, fontWeight: 700, color: txtMain }}>{a.name || "—"}</span>
//             {isPrimary ? (
//               <Badge text="Primary" bg="rgba(99,102,241,0.14)" color="#4f46e5" />
//             ) : (
//               <Badge text="Secondary" bg={dark ? "rgba(255,255,255,0.08)" : "#f1f5f9"} color={txtSub} />
//             )}
//             {a.blocked ? <Badge text="Blocked" bg="#fee2e2" color="#b91c1c" /> : null}
//           </div>
//           <div style={{ fontSize: 12, color: txtSub, marginTop: 2, wordBreak: "break-all" }}>{a.email || "—"}</div>
//         </div>
//         <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
//           {!isPrimary && !a.blocked ? (
//             <button
//               type="button"
//               style={smallBtn("primary", locked)}
//               disabled={locked}
//               title={closed ? CLOSED_HINT : undefined}
//               onClick={() => { setDialogError(""); setDialog({ kind: "primary", admin: a }); }}
//             >
//               Make Primary
//             </button>
//           ) : null}
//           <button
//             type="button"
//             style={smallBtn("neutral", locked)}
//             disabled={locked}
//             title={closed ? CLOSED_HINT : undefined}
//             onClick={() => toggleBlock(a)}
//           >
//             {rowBusy && !dialog ? "Working…" : a.blocked ? "Unblock" : "Block"}
//           </button>
//           <button
//             type="button"
//             style={smallBtn("danger", deleteDisabled)}
//             disabled={deleteDisabled}
//             title={deleteHint}
//             onClick={() => { setDialogError(""); setDialog({ kind: "delete", admin: a }); }}
//           >
//             Delete
//           </button>
//         </div>
//         {isPrimary && !closed ? (
//           <div style={{ flexBasis: "100%", fontSize: 11, color: txtSub }}>{PRIMARY_DELETE_HINT}.</div>
//         ) : null}
//       </div>
//     );
//   };

//   return (
//     <div>
//       <div style={{ padding: "14px 18px", display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
//         <div style={{ fontSize: 15, fontWeight: 800, color: txtMain }}>Admins</div>
//         <div style={{ fontSize: 12, color: txtSub }}>
//           {secondaryCount} of {MAX_SECONDARY_ADMINS} secondary admins
//         </div>
//       </div>

//       {closed ? (
//         <div role="status" style={{ margin: "0 18px 10px", fontSize: 12, color: "#92400e", background: "#fef3c7", border: "1px solid #fde68a", borderRadius: 8, padding: "8px 10px" }}>
//           {CLOSED_HINT}
//         </div>
//       ) : null}

//       {notice ? (
//         <div
//           role={notice.error ? "alert" : "status"}
//           style={{
//             margin: "0 18px 10px", fontSize: 12, borderRadius: 8, padding: "8px 10px",
//             color: notice.error ? "#dc2626" : "#065f46",
//             background: notice.error ? (dark ? "rgba(220,38,38,0.12)" : "#fef2f2") : "#d1fae5",
//             border: `1px solid ${notice.error ? "#fecaca" : "#a7f3d0"}`,
//           }}
//         >
//           {notice.text}
//         </div>
//       ) : null}

//       {state.status === "loading" ? (
//         <div style={{ padding: "28px 18px", fontSize: 13, color: txtSub }}>Loading admins…</div>
//       ) : null}

//       {state.status === "error" ? (
//         <div style={{ padding: "18px" }}>
//           <div role="alert" style={{ fontSize: 13, color: "#dc2626", marginBottom: 10 }}>{state.message}</div>
//           <button type="button" style={smallBtn("neutral", false)} onClick={() => fetchList()}>Retry</button>
//         </div>
//       ) : null}

//       {state.status === "ready" && state.items.length === 0 ? (
//         <div style={{ padding: "28px 18px", fontSize: 13, color: txtSub }}>
//           {demo ? "Admins are not available for demo organizations." : "No admins found for this organization."}
//         </div>
//       ) : null}

//       {state.status === "ready" ? state.items.map(renderRow) : null}

//       {dialog && dialog.kind === "delete" ? (
//         <Confirm
//           dark={dark}
//           title={`Delete ${displayName(dialog.admin)}?`}
//           text="This admin account will be deleted. This cannot be undone."
//           confirmLabel="Delete"
//           danger
//           busy={busyId === dialog.admin.id}
//           error={dialogError}
//           onConfirm={confirmDelete}
//           onCancel={() => setDialog(null)}
//         />
//       ) : null}
//       {dialog && dialog.kind === "primary" ? (
//         <Confirm
//           dark={dark}
//           title={`Make ${displayName(dialog.admin)} the Primary admin?`}
//           text="The current Primary admin becomes a secondary admin."
//           confirmLabel="Make Primary"
//           busy={busyId === dialog.admin.id}
//           error={dialogError}
//           onConfirm={confirmPrimary}
//           onCancel={() => setDialog(null)}
//         />
//       ) : null}
//     </div>
//   );
// }


























"use client";

// Super admin → Organization details → "Admins" section.
// Shows the Primary admin first, then the secondary admins, with Block/Unblock,
// Delete and Make Primary. After every action the list is read again from the server.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { listOrgAdmins, setOrgAdminBlocked, deleteOrgAdmin, setOrgPrimaryAdmin } from "./orgAdminsApi";
import { adminActionErrorMessage, deleteUserErrorMessage } from "./adminErrors";

export const MAX_SECONDARY_ADMINS = 3;
export const CLOSED_HINT = "Organization is closed. Restore it first.";
export const PRIMARY_DELETE_HINT = "Make another admin Primary first";

const displayName = (a) => a?.name || a?.email || "this admin";

// Primary first, then the others in the order the server sent them.
const sortAdmins = (items) => [
  ...items.filter((a) => a.primary === true),
  ...items.filter((a) => a.primary !== true),
];

const Badge = ({ text, bg, color }) => (
  <span
    style={{
      display: "inline-block",
      padding: "2px 9px",
      borderRadius: 999,
      fontSize: 11,
      fontWeight: 700,
      background: bg,
      color,
      whiteSpace: "nowrap",
    }}
  >
    {text}
  </span>
);

function Confirm({ dark, title, text, confirmLabel, danger, busy, error, onConfirm, onCancel }) {
  const card = dark ? "#14141a" : "#ffffff";
  const bdr = dark ? "rgba(255,255,255,0.08)" : "#e2e8f0";
  const main = dark ? "#f1f5f9" : "#0f172a";
  const sub = dark ? "#94a3b8" : "#64748b";
  return (
    <div
      onClick={() => !busy && onCancel()}
      style={{
        position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.5)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="org-admins-confirm-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: card, border: `1px solid ${bdr}`, borderRadius: 14,
          padding: "28px 32px", width: "100%", maxWidth: 400,
        }}
      >
        <div id="org-admins-confirm-title" style={{ fontSize: 16, fontWeight: 800, color: main, marginBottom: 6, textAlign: "center" }}>
          {title}
        </div>
        <div style={{ fontSize: 13, color: sub, lineHeight: 1.5, textAlign: "center" }}>{text}</div>
        {error ? (
          <div
            role="alert"
            style={{
              marginTop: 12, fontSize: 12, color: "#dc2626",
              background: dark ? "rgba(220,38,38,0.12)" : "#fef2f2",
              border: "1px solid #fecaca", borderRadius: 8, padding: "8px 10px",
            }}
          >
            {error}
          </div>
        ) : null}
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            style={{
              flex: 1, padding: "9px 0", borderRadius: 8, fontSize: 13, fontWeight: 600,
              background: dark ? "rgba(255,255,255,0.05)" : "#f8fafc", color: main,
              border: `1px solid ${bdr}`, cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            style={{
              flex: 1, padding: "9px 0", borderRadius: 8, fontSize: 13, fontWeight: 700,
              background: danger ? "#dc2626" : "#6366f1", color: "#fff", border: "none",
              cursor: busy ? "not-allowed" : "pointer", opacity: busy ? 0.6 : 1,
            }}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OrgAdminsSection({ orgId, closed = false, demo = false, dark = false, onChanged }) {
  const [state, setState] = useState({ status: "loading", items: [], message: "" });
  const [dialog, setDialog] = useState(null); // { kind: "delete" | "primary", admin }
  const [busyId, setBusyId] = useState(null);
  const [dialogError, setDialogError] = useState("");
  const [notice, setNotice] = useState(null); // { text, error }
  const busyRef = useRef(false);
  const reqId = useRef(0);

  const txtMain = dark ? "#f1f5f9" : "#0f172a";
  const txtSub = dark ? "#94a3b8" : "#64748b";
  const rowBdr = dark ? "rgba(255,255,255,0.06)" : "#f1f5f9";

  // Read the list from the server. Resolves true on success.
  const fetchList = useCallback(
    async ({ quiet = false } = {}) => {
      const id = ++reqId.current;
      if (!quiet) setState({ status: "loading", items: [], message: "" });
      try {
        const data = await listOrgAdmins(orgId);
        if (id !== reqId.current) return false;
        if (!Array.isArray(data)) {
          setState({ status: "error", items: [], message: "The admin list could not be read." });
          return false;
        }
        setState({ status: "ready", items: sortAdmins(data.filter(Boolean)), message: "" });
        return true;
      } catch (err) {
        if (id !== reqId.current) return false;
        setState({ status: "error", items: [], message: adminActionErrorMessage(err) });
        return false;
      }
    },
    [orgId],
  );

  useEffect(() => {
    if (!orgId || demo) {
      setState({ status: "ready", items: [], message: "" });
      return undefined;
    }
    fetchList();
    return () => {
      reqId.current += 1;
    };
  }, [orgId, demo, fetchList]);

  const secondaryCount = state.items.filter((a) => a.primary !== true).length;

  // Runs one action, then always reads the list again from the server.
  async function run(admin, call, okText, errorText, { fromDialog = false } = {}) {
    if (busyRef.current || closed) return;
    busyRef.current = true;
    setBusyId(admin.id);
    setNotice(null);
    setDialogError("");
    try {
      await call();
      setNotice({ text: okText });
      setDialog(null);
    } catch (err) {
      const msg = errorText(err);
      if (fromDialog) setDialogError(msg);
      else setNotice({ text: msg, error: true });
    } finally {
      busyRef.current = false;
      setBusyId(null);
    }
    // After success AND after a failure: the server is the truth.
    await fetchList({ quiet: true });
    onChanged?.(); // keep Total Users and tab counts current
  }

  const toggleBlock = (a) =>
    run(
      a,
      () => setOrgAdminBlocked(a.id, !a.blocked),
      `${displayName(a)} was ${a.blocked ? "unblocked" : "blocked"}.`,
      adminActionErrorMessage,
    );

  const confirmDelete = () =>
    run(dialog.admin, () => deleteOrgAdmin(dialog.admin.id), `${displayName(dialog.admin)} was deleted.`, deleteUserErrorMessage, { fromDialog: true });

  const confirmPrimary = () =>
    run(
      dialog.admin,
      () => setOrgPrimaryAdmin(orgId, dialog.admin.id),
      `${displayName(dialog.admin)} is now the Primary admin.`,
      adminActionErrorMessage,
      { fromDialog: true },
    );

  const smallBtn = (kind, disabled) => {
    const palette = {
      neutral: { bg: dark ? "rgba(255,255,255,0.05)" : "#f8fafc", color: txtMain, bdr: dark ? "rgba(255,255,255,0.12)" : "#e2e8f0" },
      danger: { bg: "transparent", color: "#dc2626", bdr: "#fecaca" },
      primary: { bg: "#6366f1", color: "#fff", bdr: "#6366f1" },
    }[kind];
    return {
      padding: "6px 12px", borderRadius: 8, fontSize: 12, fontWeight: 600,
      background: palette.bg, color: palette.color, border: `1px solid ${palette.bdr}`,
      cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1,
    };
  };

  const renderRow = (a) => {
    const isPrimary = a.primary === true;
    const rowBusy = busyId === a.id;
    const locked = closed || busyId !== null; // all actions off while closed or while one runs
    const deleteDisabled = locked || isPrimary;
    const deleteHint = closed ? CLOSED_HINT : isPrimary ? PRIMARY_DELETE_HINT : undefined;
    return (
      <div
        key={a.id}
        style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          gap: 12, flexWrap: "wrap", padding: "12px 18px", borderTop: `1px solid ${rowBdr}`,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: txtMain }}>{a.name || "—"}</span>
            {isPrimary ? (
              <Badge text="Primary" bg="rgba(99,102,241,0.14)" color="#4f46e5" />
            ) : (
              <Badge text="Secondary" bg={dark ? "rgba(255,255,255,0.08)" : "#f1f5f9"} color={txtSub} />
            )}
            {a.blocked ? <Badge text="Blocked" bg="#fee2e2" color="#b91c1c" /> : null}
          </div>
          <div style={{ fontSize: 12, color: txtSub, marginTop: 2, wordBreak: "break-all" }}>{a.email || "—"}</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {!isPrimary && !a.blocked ? (
            <button
              type="button"
              style={smallBtn("primary", locked)}
              disabled={locked}
              title={closed ? CLOSED_HINT : undefined}
              onClick={() => { setDialogError(""); setDialog({ kind: "primary", admin: a }); }}
            >
              Make Primary
            </button>
          ) : null}
          <button
            type="button"
            style={smallBtn("neutral", locked)}
            disabled={locked}
            title={closed ? CLOSED_HINT : undefined}
            onClick={() => toggleBlock(a)}
          >
            {rowBusy && !dialog ? "Working…" : a.blocked ? "Unblock" : "Block"}
          </button>
          <button
            type="button"
            style={smallBtn("danger", deleteDisabled)}
            disabled={deleteDisabled}
            title={deleteHint}
            onClick={() => { setDialogError(""); setDialog({ kind: "delete", admin: a }); }}
          >
            Delete
          </button>
        </div>
        {isPrimary && !closed ? (
          <div style={{ flexBasis: "100%", fontSize: 11, color: txtSub }}>{PRIMARY_DELETE_HINT}.</div>
        ) : null}
      </div>
    );
  };

  return (
    <div>
      <div style={{ padding: "14px 18px", display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ fontSize: 15, fontWeight: 800, color: txtMain }}>Admins</div>
        <div style={{ fontSize: 12, color: txtSub }}>
          {secondaryCount} of {MAX_SECONDARY_ADMINS} secondary admins
        </div>
      </div>

      {closed ? (
        <div role="status" style={{ margin: "0 18px 10px", fontSize: 12, color: "#92400e", background: "#fef3c7", border: "1px solid #fde68a", borderRadius: 8, padding: "8px 10px" }}>
          {CLOSED_HINT}
        </div>
      ) : null}

      {notice ? (
        <div
          role={notice.error ? "alert" : "status"}
          style={{
            margin: "0 18px 10px", fontSize: 12, borderRadius: 8, padding: "8px 10px",
            color: notice.error ? "#dc2626" : "#065f46",
            background: notice.error ? (dark ? "rgba(220,38,38,0.12)" : "#fef2f2") : "#d1fae5",
            border: `1px solid ${notice.error ? "#fecaca" : "#a7f3d0"}`,
          }}
        >
          {notice.text}
        </div>
      ) : null}

      {state.status === "loading" ? (
        <div style={{ padding: "28px 18px", fontSize: 13, color: txtSub }}>Loading admins…</div>
      ) : null}

      {state.status === "error" ? (
        <div style={{ padding: "18px" }}>
          <div role="alert" style={{ fontSize: 13, color: "#dc2626", marginBottom: 10 }}>{state.message}</div>
          <button type="button" style={smallBtn("neutral", false)} onClick={() => fetchList()}>Retry</button>
        </div>
      ) : null}

      {state.status === "ready" && state.items.length === 0 ? (
        <div style={{ padding: "28px 18px", fontSize: 13, color: txtSub }}>
          {demo ? "Admins are not available for demo organizations." : "No admins found for this organization."}
        </div>
      ) : null}

      {state.status === "ready" ? state.items.map(renderRow) : null}

      {dialog && dialog.kind === "delete" ? (
        <Confirm
          dark={dark}
          title={`Delete ${displayName(dialog.admin)}?`}
          text="This admin account will be deleted. This cannot be undone."
          confirmLabel="Delete"
          danger
          busy={busyId === dialog.admin.id}
          error={dialogError}
          onConfirm={confirmDelete}
          onCancel={() => setDialog(null)}
        />
      ) : null}
      {dialog && dialog.kind === "primary" ? (
        <Confirm
          dark={dark}
          title={`Make ${displayName(dialog.admin)} the Primary admin?`}
          text="The current Primary admin becomes a secondary admin."
          confirmLabel="Make Primary"
          busy={busyId === dialog.admin.id}
          error={dialogError}
          onConfirm={confirmPrimary}
          onCancel={() => setDialog(null)}
        />
      ) : null}
    </div>
  );
}