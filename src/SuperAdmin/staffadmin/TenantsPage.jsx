"use client";

// Super admin: list of organizations with a link to each one's tenant (slug + branding) page.
// The backend has no "list tenants" endpoint, so this lists organizations (GET /organizations).
// The slug is shown on the edit page only: reading a tenant would create missing tenant rows.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Pencil } from "lucide-react";
import { useNavigate } from "@/lib/routerCompat";
import { useTheme } from "../context/ThemeContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { listOrganizations } from "./staffAdminApi";
import styles from "./staffadmin.module.css";

const PAGE_SIZE = 10;

export default function TenantsPage() {
  const { dark } = useTheme();
  const navigate = useNavigate();
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await listOrganizations();
      setOrgs(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Tenants</h1>
          <p className={styles.subtitle}>Sign-in address (slug) and branding for each organization.</p>
        </div>
      </div>

      {error && (
        <div className={`${styles.banner} ${styles.bannerBad}`} role="alert">
          <span>{error}</span>
          <button className={styles.linkBtn} onClick={load}>Retry</button>
        </div>
      )}

      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Search size={15} className={styles.searchIcon} />
          <input
            className={styles.search}
            placeholder="Search organization, email, plan or status"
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
              {!loading && rows.length === 0 && (
                <tr><td colSpan={4} className={styles.empty}>{orgs.length === 0 ? "No organizations yet." : "No organization matches your search."}</td></tr>
              )}
              {!loading && rows.map((o) => (
                <tr key={o.id}>
                  <td>
                    <div className={styles.name}>{o.name || o.organizationName || o.id}</div>
                    <div className={styles.sub}>{o.email || o.contactEmail || ""}</div>
                  </td>
                  <td>{o.plan || "—"}</td>
                  <td>
                    <span className={`${styles.badge} ${statusClass(o.status)}`}>{o.status || "—"}</span>
                  </td>
                  <td>
                    <button className={`${styles.btn} ${styles.btnSmall}`} onClick={() => navigate(`/superadmin/tenants/${o.id}`)}>
                      <Pencil size={13} /> Slug and branding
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
              <button className={`${styles.btn} ${styles.btnSmall}`} disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>Previous</button>
              <button className={`${styles.btn} ${styles.btnSmall}`} disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
