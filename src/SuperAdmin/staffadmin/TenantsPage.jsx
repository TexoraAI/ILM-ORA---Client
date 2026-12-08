"use client";

// Super admin: list of organizations with a link to each one's tenant (slug + branding) page.
// The backend has no "list tenants" endpoint, so this lists organizations (GET /organizations).
// The slug is shown on the edit page only: reading a tenant would create missing tenant rows.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, Pencil, Building2, CheckCircle2, PauseCircle, Layers } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { listOrganizations } from "./staffAdminApi";
import { TenantEditForm } from "./TenantEditPage";
import styles from "./staffadmin.module.css";

const PAGE_SIZE = 10;

export default function TenantsPage() {
  const { dark } = useTheme();
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  // docked side panel (same pattern as Featured Programs): select an org -> form opens on the right
  const [selected, setSelected] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [dockW, setDockW] = useState(520);
  const splitRef = useRef(null);
  const dirtyRef = useRef(false);
  const onDirtyChange = useCallback((d) => { dirtyRef.current = d; }, []);

  const confirmDiscard = () => !dirtyRef.current || window.confirm("You have unsaved changes. Discard them?");
  const openOrg = (id) => {
    if (id === selected) return;
    if (!confirmDiscard()) return;
    dirtyRef.current = false;
    setSelected(id);
  };
  const closeDock = useCallback(() => {
    if (dirtyRef.current && !window.confirm("You have unsaved changes. Discard them?")) return;
    dirtyRef.current = false;
    setSelected(null);
    setExpanded(false);
  }, []);

  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (e) => { if (e.key === "Escape") closeDock(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, closeDock]);

  const clampW = (w) => {
    const max = Math.max(380, (splitRef.current?.clientWidth || 1000) - 320);
    return Math.min(max, Math.max(380, w));
  };
  const startDrag = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = dockW;
    const move = (ev) => setDockW(clampW(startW + (startX - ev.clientX)));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.userSelect = "";
    };
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const onGripKey = (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); setDockW((w) => clampW(w + 24)); }
    if (e.key === "ArrowRight") { e.preventDefault(); setDockW((w) => clampW(w - 24)); }
  };

  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listOrganizations();
      if (alive.current) setOrgs(Array.isArray(data) ? data : []);
    } catch (err) {
      if (alive.current) setError(getApiErrorMessage(err));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const lc = (s) => (s || "").toLowerCase();
    const active = orgs.filter((o) => lc(o.status) === "active").length;
    const plans = new Set(orgs.map((o) => lc(o.plan)).filter(Boolean)).size;
    return { total: orgs.length, active, other: orgs.length - active, plans };
  }, [orgs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orgs;
    return orgs.filter(
      (o) =>
        (o.name || o.organizationName || "").toLowerCase().includes(q) ||
        (o.email || "").toLowerCase().includes(q) ||
        (o.status || "").toLowerCase().includes(q) ||
        (o.plan || "").toLowerCase().includes(q)
    );
  }, [orgs, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const statusClass = (s) =>
    (s || "").toLowerCase() === "active" ? styles.badgeOk : (s || "").toLowerCase() === "inactive" ? styles.badgeBad : styles.badgeWarn;

  return (
    <div className={`${styles.root} ${dark ? styles.dark : ""}`}>
      <div className={styles.hero}>
        <div>
          <h1 className={styles.title}>Tenants</h1>
          <p className={styles.subtitle}>
            {loading ? "Loading…" : `${stats.total} total · ${stats.active} active · `}Sign-in address (slug) and branding for each organization.
          </p>
        </div>
      </div>

      <div className={styles.stats}>
        {[
          [Building2, "Total", stats.total, "toneIndigo"],
          [CheckCircle2, "Active", stats.active, "toneGreen"],
          [PauseCircle, "Not active", stats.other, "toneRed"],
          [Layers, "Plans", stats.plans, "toneAmber"],
        ].map(([Icon, label, value, tone]) => (
          <div key={label} className={styles.stat}>
            <span className={`${styles.statIcon} ${styles[tone]}`}><Icon size={18} /></span>
            <div>
              <div className={styles.statValue}>{loading ? "–" : value}</div>
              <div className={styles.statLabel}>{label}</div>
            </div>
          </div>
        ))}
      </div>

      {error && (
        <div className={`${styles.banner} ${styles.bannerBad}`} role="alert">
          <span>{error}</span>
          <button type="button" className={styles.linkBtn} onClick={load}>Retry</button>
        </div>
      )}

      <div ref={splitRef} className={`${styles.split} ${selected && expanded ? styles.splitExpanded : ""}`} style={{ "--dock-w": `${dockW}px` }}>
      <div className={styles.listCol}>
      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Search size={15} className={styles.searchIcon} />
          <input
            className={styles.search}
            placeholder="Search organization, email, plan or status"
            aria-label="Search organizations"
            maxLength={100}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(0); }}
          />
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Organization</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={4} className={styles.loading}>Loading…</td></tr>}
              {!loading && !error && rows.length === 0 && (
                <tr><td colSpan={4} className={styles.empty}>{orgs.length === 0 ? "No organizations yet." : "No organization matches your search."}</td></tr>
              )}
              {!loading && rows.map((o) => (
                <tr key={o.id ?? `${o.name || o.organizationName}-${o.email}`} className={o.id === selected ? styles.rowSelected : ""}>
                  <td>
                    <div className={styles.name}>{o.name || o.organizationName || o.id}</div>
                    <div className={styles.sub}>{o.email || o.contactEmail || ""}</div>
                  </td>
                  <td>{o.plan || "—"}</td>
                  <td>
                    <span className={`${styles.badge} ${statusClass(o.status)}`}>{o.status || "—"}</span>
                  </td>
                  <td>
                    <button type="button" disabled={!o.id} className={`${styles.btn} ${styles.btnSmall}`} aria-label={`Edit slug and branding of ${o.name || o.organizationName || "organization"}`} onClick={() => openOrg(o.id)}>
                      <Pencil size={13} /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && filtered.length > PAGE_SIZE && (
          <div className={styles.pager}>
            <span>
              {safePage * PAGE_SIZE + 1}–{Math.min((safePage + 1) * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div className={styles.pagerBtns}>
              <button type="button" className={`${styles.btn} ${styles.btnSmall}`} disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>Previous</button>
              <button type="button" className={`${styles.btn} ${styles.btnSmall}`} disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      </div>
      {selected && (
        <aside className={`${styles.dock} ${expanded ? styles.dockExpanded : ""}`} aria-label="Tenant slug and branding">
          <div
            className={styles.dockGrip}
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize panel"
            tabIndex={0}
            onPointerDown={startDrag}
            onKeyDown={onGripKey}
          >
            <span className={styles.dockGripBar} />
          </div>
          <div className={styles.dockPanel}>
            <TenantEditForm
              key={selected}
              embedded
              orgId={selected}
              expanded={expanded}
              onToggleExpand={() => setExpanded((v) => !v)}
              onClose={closeDock}
              onDirtyChange={onDirtyChange}
            />
          </div>
        </aside>
      )}
      </div>
    </div>
  );
}