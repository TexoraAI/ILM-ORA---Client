"use client";

// import React, { useState } from "react";
// import { PenSquare, Search, Filter, Mail as MailIcon } from "lucide-react";
// import PageHead from "../../components/PageHead";
// import { emails, emailStats } from "../../data/mockData";
// import { useToast } from "../../components/Toast";
// import { useWorkspaceModal } from "../../components/modals/ModalProvider";

// const TABS = ["Inbox", "Sent", "Drafts", "Scheduled"];

// export default function Email() {
//   const [tab, setTab] = useState("Inbox");
//   const [query, setQuery] = useState("");
//   const [openId, setOpenId] = useState(null);
//   const showToast = useToast();
//   const { openEmailComposer } = useWorkspaceModal();

//   const list = emails.filter((e) => e.subject.toLowerCase().includes(query.toLowerCase()));

//   return (
//     <div className="ws-content">
//       <PageHead
//         title="Email"
//         subtitle="Compose and manage your emails."
//         actions={
//           <button className="btn-primary" onClick={() => openEmailComposer()}>
//             <PenSquare size={15} /> Compose Email
//           </button>
//         }
//       />

//       <section className="stat-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
//         <div className="stat-card tone-pink">
//           <div className="stat-icon">
//             <MailIcon size={18} />
//           </div>
//           <div className="stat-value">{emailStats.unread}</div>
//           <div className="stat-label">Unread</div>
//         </div>
//         <div className="stat-card tone-brand">
//           <div className="stat-icon">
//             <MailIcon size={18} />
//           </div>
//           <div className="stat-value">{emailStats.sent}</div>
//           <div className="stat-label">Sent</div>
//         </div>
//         <div className="stat-card tone-accent">
//           <div className="stat-icon">
//             <MailIcon size={18} />
//           </div>
//           <div className="stat-value">{emailStats.drafts}</div>
//           <div className="stat-label">Drafts</div>
//         </div>
//         <div className="stat-card tone-info">
//           <div className="stat-icon">
//             <MailIcon size={18} />
//           </div>
//           <div className="stat-value">{emailStats.scheduled}</div>
//           <div className="stat-label">Scheduled</div>
//         </div>
//       </section>

//       <div className="tab-strip">
//         {TABS.map((t) => (
//           <button key={t} className={`tab ${tab === t ? "is-active" : ""}`} onClick={() => setTab(t)}>
//             {t}
//           </button>
//         ))}
//       </div>

//       <div className="toolbar-row">
//         <div className="search-box">
//           <Search size={14} />
//           <input placeholder="Search emails..." value={query} onChange={(e) => setQuery(e.target.value)} />
//         </div>
//         <button className="btn-ghost btn-sm" onClick={() => showToast("Filters panel opened")}>
//           <Filter size={13} /> Filters
//         </button>
//       </div>

//       <section className="section-card">
//         {tab !== "Inbox" ? (
//           <div className="empty-state">
//             <MailIcon size={30} />
//             <h3>No {tab.toLowerCase()} emails</h3>
//             <p>Emails you {tab.toLowerCase()} will appear here.</p>
//           </div>
//         ) : (
//           list.map((e) => (
//             <div
//               className="list-row"
//               key={e.id}
//               style={{ cursor: "pointer", opacity: e.unread ? 1 : 0.75 }}
//               onClick={() => setOpenId(openId === e.id ? null : e.id)}
//             >
//               <div className="list-row-main">
//                 <div className="title">
//                   {e.unread && (
//                     <span
//                       style={{
//                         display: "inline-block",
//                         width: 6,
//                         height: 6,
//                         borderRadius: 999,
//                         background: "var(--brand)",
//                         marginRight: 7,
//                       }}
//                     />
//                   )}
//                   {e.from} — {e.subject}
//                 </div>
//                 <div className="meta">{openId === e.id ? e.preview : e.preview.slice(0, 60) + "..."}</div>
//               </div>
//               <span className="badge muted">{e.time}</span>
//             </div>
//           ))
//         )}
//       </section>
//     </div>
//   );
// }
import React, { useEffect, useRef, useState } from "react";
import { PenSquare, Search, Filter, Mail as MailIcon } from "lucide-react";
import PageHead from "../../components/PageHead";
import { useWorkspaceModal } from "../../components/modals/ModalProvider";
import {
  getMyEmails,
  getEmailStats,
} from "../../../../../services/emailService";

const TABS = ["Inbox", "Sent", "Drafts"];
const TAB_TO_STATUS = { Sent: "SENT", Drafts: "DRAFT" };
const NO_FILTERS = { person: "", from: "", to: "" };

const pad2 = (n) => String(n).padStart(2, "0");
const localYmd = (value) => {
  const d = new Date(value);
  return isNaN(d.getTime())
    ? ""
    : `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

export default function Email() {
  const [tab, setTab] = useState("Inbox");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(null);
  const [emails, setEmails] = useState([]);
  const [stats, setStats] = useState({ unread: 0, sent: 0, drafts: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState(NO_FILTERS);
  const filterRef = useRef(null);
  const { openEmailComposer } = useWorkspaceModal();

  const loadStats = () => {
    getEmailStats()
      .then((res) => setStats(res.data || { unread: 0, sent: 0, drafts: 0 }))
      .catch((err) => console.error("Failed to load email stats:", err));
  };

  const loadEmails = () => {
    setLoading(true);
    setError(null);
    const status = TAB_TO_STATUS[tab]; // undefined for "Inbox" -> all
    getMyEmails(status)
      .then((res) => setEmails(res.data || []))
      .catch((err) => {
        console.error("Failed to load emails:", err);
        setError("Could not load emails. Please try again.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    loadEmails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // Close the Filters panel on outside click / Escape
  useEffect(() => {
    if (!filtersOpen) return undefined;
    const onDown = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target))
        setFiltersOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setFiltersOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [filtersOpen]);

  const rangeInvalid =
    Boolean(filters.from) && Boolean(filters.to) && filters.from > filters.to;
  const activeFilterCount =
    (filters.person.trim() ? 1 : 0) +
    (filters.from ? 1 : 0) +
    (filters.to ? 1 : 0);
  const hasQuery = query.trim().length > 0;

  const list = emails.filter((e) => {
    if (hasQuery && !(e.subject || "").toLowerCase().includes(query.trim().toLowerCase()))
      return false;
    const person = filters.person.trim().toLowerCase();
    if (person) {
      const haystack = `${e.fromEmail || ""} ${(e.toEmails || []).join(" ")}`.toLowerCase();
      if (!haystack.includes(person)) return false;
    }
    if (!rangeInvalid && (filters.from || filters.to)) {
      const day = localYmd(e.sentAt || e.createdAt);
      if (filters.from && day < filters.from) return false;
      if (filters.to && day > filters.to) return false;
    }
    return true;
  });

  const handleComposed = () => {
    loadEmails();
    loadStats();
  };

  return (
    <div className="ws-content">
      <PageHead
        title="Email"
        subtitle="Compose and manage your emails."
        actions={
          <button
            className="btn-primary"
            onClick={() => openEmailComposer(handleComposed)}
          >
            <PenSquare size={15} /> Compose Email
          </button>
        }
      />

      <section
        className="stat-grid"
        style={{ gridTemplateColumns: "repeat(3, 1fr)" }}
      >
        <div className="stat-card tone-pink">
          <div className="stat-icon">
            <MailIcon size={18} />
          </div>
          <div className="stat-value">{stats.unread}</div>
          <div className="stat-label">Unread</div>
        </div>
        <div className="stat-card tone-brand">
          <div className="stat-icon">
            <MailIcon size={18} />
          </div>
          <div className="stat-value">{stats.sent}</div>
          <div className="stat-label">Sent</div>
        </div>
        <div className="stat-card tone-accent">
          <div className="stat-icon">
            <MailIcon size={18} />
          </div>
          <div className="stat-value">{stats.drafts}</div>
          <div className="stat-label">Drafts</div>
        </div>
      </section>

      <div className="tab-strip">
        {TABS.map((t) => (
          <button
            key={t}
            className={`tab ${tab === t ? "is-active" : ""}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="toolbar-row">
        <div className="search-box">
          <Search size={14} />
          <input
            placeholder="Search emails..."
            maxLength={100}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="ev-filter-wrap" ref={filterRef}>
          <button
            type="button"
            className="btn-ghost btn-sm"
            aria-haspopup="dialog"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((o) => !o)}
          >
            <Filter size={13} /> Filters
            {activeFilterCount > 0 && (
              <span className="ev-filter-count">{activeFilterCount}</span>
            )}
          </button>
          {filtersOpen && (
            <div className="ev-filter-panel" role="dialog" aria-label="Filter emails">
              <div className="ev-filter-group">
                <div className="ev-filter-label">Sender / recipient</div>
                <input
                  className="wm-input"
                  placeholder="Email address contains…"
                  maxLength={100}
                  value={filters.person}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, person: e.target.value }))
                  }
                />
              </div>
              <div className="ev-filter-group">
                <div className="ev-filter-label">Date range</div>
                <div className="ev-filter-dates">
                  <label>
                    <span>From</span>
                    <input
                      type="date"
                      className="wm-input"
                      value={filters.from}
                      max={filters.to || undefined}
                      onChange={(e) =>
                        setFilters((p) => ({ ...p, from: e.target.value }))
                      }
                    />
                  </label>
                  <label>
                    <span>To</span>
                    <input
                      type="date"
                      className="wm-input"
                      value={filters.to}
                      min={filters.from || undefined}
                      onChange={(e) =>
                        setFilters((p) => ({ ...p, to: e.target.value }))
                      }
                    />
                  </label>
                </div>
                {rangeInvalid && (
                  <p className="wm-field-error" role="alert">
                    "From" date must be on or before the "To" date.
                  </p>
                )}
              </div>
              <div className="ev-filter-actions">
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  disabled={activeFilterCount === 0}
                  onClick={() => setFilters(NO_FILTERS)}
                >
                  Clear all
                </button>
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => setFiltersOpen(false)}
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <section className="section-card">
        {loading ? (
          <div className="empty-state">
            <p>Loading emails...</p>
          </div>
        ) : error ? (
          <div className="empty-state">
            <MailIcon size={30} />
            <h3>Something went wrong</h3>
            <p>{error}</p>
            <button className="btn-ghost btn-sm" onClick={loadEmails}>
              Retry
            </button>
          </div>
        ) : list.length === 0 && (hasQuery || activeFilterCount > 0) ? (
          <div className="empty-state">
            <Search size={30} />
            <h3>No matching emails found</h3>
            <p>Try a different keyword or clear the search and filters.</p>
            <button
              type="button"
              className="btn-ghost btn-sm"
              style={{ marginTop: 12 }}
              onClick={() => {
                setQuery("");
                setFilters(NO_FILTERS);
              }}
            >
              Clear search &amp; filters
            </button>
          </div>
        ) : list.length === 0 ? (
          <div className="empty-state">
            <MailIcon size={30} />
            <h3>No {tab.toLowerCase()} emails</h3>
            <p>Emails here will appear once available.</p>
          </div>
        ) : (
          list.map((e) => (
            <div
              className="list-row"
              key={e.id}
              style={{ cursor: "pointer" }}
              onClick={() => setOpenId(openId === e.id ? null : e.id)}
            >
              <div className="list-row-main">
                <div className="title">
                  {e.fromEmail} → {(e.toEmails || []).join(", ")} — {e.subject}
                </div>
                <div className="meta">
                  {openId === e.id
                    ? e.body
                    : (e.body || "").slice(0, 60) + "..."}
                </div>
              </div>
              <span className="badge muted">
                {e.sentAt
                  ? new Date(e.sentAt).toLocaleString()
                  : new Date(e.createdAt).toLocaleString()}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
