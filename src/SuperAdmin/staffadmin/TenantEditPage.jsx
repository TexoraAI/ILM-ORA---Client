"use client";

// Super admin: edit the tenant (slug + branding) of one organization.
// GET/PATCH /organizations/{orgId}/tenant, GET /organizations/slug-available.
// Server rules (TenantService): slug 3-40 chars, a-z 0-9 and "-", no leading/trailing "-",
// no "--", not reserved, not taken. displayName max 150, logoUrl max 500, colors #RRGGBB or empty.
//
// TenantEditForm is used in two places:
//   - embedded in the docked side panel of TenantsPage (embedded=true)
//   - as the standalone page for the route /superadmin/tenants/:orgId (default export)
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, X, Maximize2, Minimize2 } from "lucide-react";
import { useNavigate, useParams } from "@/lib/routerCompat";
import { useTheme } from "../context/ThemeContext";
import { getApiErrorMessage } from "@/services/apiClient";
import { getTenant, updateTenant, checkSlugAvailable } from "./staffAdminApi";
import styles from "./staffadmin.module.css";

// Copy of the backend ReservedSlugs list (the server stays the final judge).
const RESERVED = new Set([
  "www", "api", "admin", "app", "mail", "smtp", "imap", "pop", "ftp", "ns1", "ns2",
  "dev", "staging", "test", "demo", "static", "assets", "cdn", "status", "support",
  "help", "docs", "blog", "auth", "login", "sso", "dashboard", "billing", "payments",
  "livekit", "turn", "grafana", "kafka", "redis", "root", "ilmora", "texora",
  "internal", "staff", "sales",
]);

const COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const CHANGED_PREFIX = "This record was changed by someone else";

// Same order of checks and same wording as TenantService.validateSlug. Returns "" when valid.
export function slugProblem(slug) {
  if (!slug) return "Slug is required";
  if (slug.length < 3 || slug.length > 40) return "Slug must be 3 to 40 characters long";
  if (!/^[a-z0-9-]+$/.test(slug)) return "Slug may only contain lowercase letters, digits and hyphens";
  if (slug.startsWith("-") || slug.endsWith("-")) return "Slug must not start or end with a hyphen";
  if (slug.includes("--")) return "Slug must not contain two hyphens in a row";
  if (RESERVED.has(slug) || slug.startsWith("xn--")) return "This slug is reserved";
  return "";
}

// Optional env var, e.g. https://{slug}.example.com . The real template lives on the server
// (app.tenant-url-template) and is NOT returned by the API, so this is only a preview aid.
const URL_TEMPLATE = process.env.NEXT_PUBLIC_TENANT_URL_TEMPLATE || "";
const tenantUrl = (slug) =>
  URL_TEMPLATE.includes("{slug}") && slug ? URL_TEMPLATE.replace("{slug}", slug) : "";

const fromServer = (t) => ({
  slug: t?.slug || "",
  displayName: t?.displayName || "",
  logoUrl: t?.logoUrl || "",
  primaryColor: t?.primaryColor || "",
  secondaryColor: t?.secondaryColor || "",
});

export function TenantEditForm({ orgId, embedded = false, onClose, expanded = false, onToggleExpand, onDirtyChange }) {
  const navigate = useNavigate();

  const [tenant, setTenant] = useState(null);
  const [form, setForm] = useState(fromServer(null));
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showReload, setShowReload] = useState(false);
  const [success, setSuccess] = useState("");
  const [check, setCheck] = useState({ state: "idle", message: "" }); // idle | checking | ok | bad
  const busy = useRef(false);
  const loadSeq = useRef(0);

  const load = useCallback(async () => {
    if (!orgId) return;
    const seq = ++loadSeq.current; // ignore late responses of an older call / another org
    setLoading(true);
    setLoadError("");
    try {
      const t = await getTenant(orgId);
      if (seq !== loadSeq.current) return;
      setTenant(t);
      setForm(fromServer(t));
    } catch (err) {
      if (seq === loadSeq.current) setLoadError(getApiErrorMessage(err));
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    load();
  }, [load]);

  const original = useMemo(() => fromServer(tenant), [tenant]);
  const set = (key) => (e) => {
    setSuccess("");
    setSaveError("");
    setShowReload(false);
    const v = e.target.value;
    setForm((f) => ({ ...f, [key]: key === "slug" ? v.toLowerCase() : v }));
  };

  // live client validation
  const slug = form.slug.trim();
  const slugErr = slugProblem(slug);
  const displayErr = form.displayName.trim().length > 150 ? "At most 150 characters" : "";
  const logoVal = form.logoUrl.trim();
  const logoErr = logoVal.length > 500 ? "At most 500 characters" : logoVal && !/^https?:\/\/\S+$/i.test(logoVal) ? "Use a full link starting with http:// or https://" : "";
  const c1 = form.primaryColor.trim();
  const c2 = form.secondaryColor.trim();
  const c1Err = c1 && !COLOR_RE.test(c1) ? "Use a color like #1A2B3C" : "";
  const c2Err = c2 && !COLOR_RE.test(c2) ? "Use a color like #1A2B3C" : "";
  const invalid = Boolean(slugErr || displayErr || logoErr || c1Err || c2Err);

  // server check for "taken" (debounced). Skipped for the current slug, which the server would call taken.
  useEffect(() => {
    if (!tenant || slugErr || slug === original.slug) {
      setCheck({ state: "idle", message: "" });
      return undefined;
    }
    let cancelled = false;
    setCheck({ state: "checking", message: "" });
    const timer = setTimeout(async () => {
      try {
        const res = await checkSlugAvailable(slug);
        if (cancelled) return;
        setCheck(res?.available ? { state: "ok", message: "Slug is available" } : { state: "bad", message: res?.reason || "Slug is not available" });
      } catch {
        // A failed check must not block saving: the PATCH repeats every rule on the server.
        if (!cancelled) setCheck({ state: "idle", message: "" });
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [slug, slugErr, tenant, original.slug]);

  // only send what changed (PATCH touches only the keys present)
  const changes = useMemo(() => {
    const body = {};
    if (slug !== original.slug) body.slug = slug;
    if (form.displayName.trim() !== original.displayName) body.displayName = form.displayName.trim() || null;
    if (form.logoUrl.trim() !== original.logoUrl) body.logoUrl = form.logoUrl.trim() || null;
    if (c1 !== original.primaryColor) body.primaryColor = c1 || null;
    if (c2 !== original.secondaryColor) body.secondaryColor = c2 || null;
    return body;
  }, [form, slug, c1, c2, original]);
  const dirty = Object.keys(changes).length > 0;

  // tell the parent (so it can ask before closing / switching) and warn on tab close
  useEffect(() => {
    onDirtyChange?.(dirty);
    return () => onDirtyChange?.(false);
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const reset = () => {
    setForm(fromServer(tenant));
    setSaveError("");
    setShowReload(false);
    setSuccess("");
  };

  const save = async (e) => {
    e.preventDefault();
    if (busy.current || !dirty || invalid || check.state === "bad" || check.state === "checking") return;
    if (
      changes.slug &&
      !window.confirm(`Change the sign-in address of this organization to "${slug}"? The old address stops working.`)
    ) {
      return;
    }
    busy.current = true;
    setSaving(true);
    setSaveError("");
    setShowReload(false);
    setSuccess("");
    try {
      const t = await updateTenant(orgId, changes);
      setTenant(t);
      setForm(fromServer(t));
      setSuccess("Saved.");
    } catch (err) {
      const msg = getApiErrorMessage(err);
      setSaveError(msg); // 400 rule messages and 409 "Slug is already taken" shown as they come
      if (msg.startsWith(CHANGED_PREFIX)) setShowReload(true);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  const url = tenantUrl(slug);
  const secStyle = embedded ? { padding: 0, border: "none" } : undefined;
  const orgTitle = tenant?.organizationName || "Organization";

  const banners = (
    <>
      {success && <div className={`${styles.banner} ${styles.bannerOk}`} role="status" style={{ margin: 0 }}><span>{success}</span></div>}
      {saveError && (
        <div className={`${styles.banner} ${styles.bannerBad}`} role="alert" style={{ margin: 0 }}>
          <span>{saveError}</span>
          {showReload && <button type="button" className={styles.linkBtn} onClick={load}>Reload</button>}
        </div>
      )}
    </>
  );

  const sections = tenant && (
    <>
      <div className={styles.section} style={secStyle}>
        <h2 className={styles.sectionTitle}>Sign-in address</h2>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="t-slug">Slug</label>
          <input
            id="t-slug"
            className={`${styles.input} ${slugErr || check.state === "bad" ? styles.inputBad : ""}`}
            value={form.slug}
            maxLength={60}
            onChange={set("slug")}
            disabled={saving}
            autoComplete="off"
            spellCheck={false}
          />
          {slugErr && <span className={styles.fieldError}>{slugErr}</span>}
          {!slugErr && check.state === "checking" && <span className={styles.hint}>Checking…</span>}
          {!slugErr && check.state === "bad" && <span className={styles.fieldError}>{check.message}</span>}
          {!slugErr && check.state === "ok" && <span className={styles.fieldOk}>{check.message}</span>}
          <span className={styles.hint}>3 to 40 characters: lowercase letters, digits and single hyphens, not at the start or end.</span>
        </div>
        <div className={styles.preview}>
          <span className={styles.sub}>Tenant URL</span>
          {url ? (
            <span className={styles.previewUrl}>{url}</span>
          ) : (
            <>
              <span className={styles.previewUrl}>{slug || "—"}</span>
              <span className={styles.hint}>The full address is built by the server; the API does not return it.</span>
            </>
          )}
        </div>
      </div>

      <div className={styles.section} style={secStyle}>
        <h2 className={styles.sectionTitle}>Branding</h2>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="t-display">Display name</label>
          <input id="t-display" className={`${styles.input} ${displayErr ? styles.inputBad : ""}`} value={form.displayName} maxLength={200} onChange={set("displayName")} disabled={saving} placeholder={tenant.organizationName || ""} />
          {displayErr && <span className={styles.fieldError}>{displayErr}</span>}
          <span className={styles.hint}>Leave empty to use the organization name.</span>
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="t-logo">Logo URL</label>
          <input id="t-logo" className={`${styles.input} ${logoErr ? styles.inputBad : ""}`} value={form.logoUrl} maxLength={600} onChange={set("logoUrl")} disabled={saving} placeholder="https://" />
          {logoErr && <span className={styles.fieldError}>{logoErr}</span>}
        </div>
        <div className={styles.grid2}>
          {[
            ["primaryColor", "Primary color", c1, c1Err],
            ["secondaryColor", "Secondary color", c2, c2Err],
          ].map(([key, label, val, err]) => (
            <div key={key} className={styles.field}>
              <label className={styles.label} htmlFor={`t-${key}`}>{label}</label>
              <div className={styles.colorRow}>
                <input
                  type="color"
                  className={styles.colorPick}
                  value={COLOR_RE.test(val) ? val : "#000000"}
                  onChange={set(key)}
                  disabled={saving}
                  aria-label={`${label} picker`}
                />
                <input id={`t-${key}`} className={`${styles.input} ${err ? styles.inputBad : ""}`} value={form[key]} maxLength={9} onChange={set(key)} disabled={saving} placeholder="#RRGGBB" />
              </div>
              {err && <span className={styles.fieldError}>{err}</span>}
            </div>
          ))}
        </div>
        <div
          className={styles.brandPreview}
          style={{ background: COLOR_RE.test(c1) ? c1 : "#7c3aed", borderBottom: `4px solid ${COLOR_RE.test(c2) ? c2 : "#a78bfa"}` }}
        >
          {logoVal && /^https?:\/\//i.test(logoVal) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.brandLogo} src={logoVal} alt="" onError={(ev) => { ev.currentTarget.style.display = "none"; }} />
          )}
          <strong>{form.displayName.trim() || tenant.organizationName || "Organization"}</strong>
        </div>
      </div>

      <div className={styles.section} style={secStyle}>
        <h2 className={styles.sectionTitle}>Read only</h2>
        <dl className={styles.facts}>
          <dt>Organization</dt><dd>{tenant.organizationName || "—"}</dd>
          <dt>Plan</dt><dd>{tenant.plan || "—"}</dd>
          <dt>Status</dt><dd>{tenant.status || "—"}</dd>
          <dt>Storage level</dt><dd>{tenant.storageLevel || "—"}</dd>
          <dt>Storage ref</dt><dd>{tenant.storageRef || "—"}</dd>
          <dt>Created</dt><dd>{tenant.createdAt ? new Date(tenant.createdAt).toLocaleString() : "—"}</dd>
        </dl>
      </div>
    </>
  );

  const buttons = (
    <>
      <button type="button" className={styles.btn} onClick={reset} disabled={saving || !dirty}>Reset</button>
      <button type="submit" className={`${styles.btn} ${styles.btnGradient}`} disabled={saving || !dirty || invalid || check.state === "bad" || check.state === "checking"}>
        {saving ? "Saving…" : "Save changes"}
      </button>
    </>
  );

  const statusBlock = (
    <>
      {loading && <div className={styles.loading}>Loading…</div>}
      {!loading && loadError && (
        <div className={`${styles.banner} ${styles.bannerBad}`} role="alert">
          <span>{loadError}</span>
          <button type="button" className={styles.linkBtn} onClick={load}>Retry</button>
        </div>
      )}
    </>
  );

  // ---------- embedded: docked side panel ----------
  if (embedded) {
    return (
      <>
        <div className={styles.dockHead}>
          <div className={styles.dockHeadText}>
            <h2 className={styles.dockTitle}>{loading ? "Loading…" : orgTitle}</h2>
            <div className={styles.dockSub}>Slug and branding</div>
          </div>
          <div className={styles.dockActions}>
            <button type="button" className={styles.btn + " " + styles.btnSmall} onClick={() => navigate(`/superadmin/tenants/${orgId}/limits`)} style={{ marginRight: 6 }}>Limit overrides</button>
            <button type="button" className={`${styles.dockIconBtn} ${styles.dockExpandBtn}`} onClick={onToggleExpand} aria-label={expanded ? "Shrink panel" : "Expand panel"} title={expanded ? "Shrink" : "Expand"}>
              {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button type="button" className={styles.dockIconBtn} onClick={onClose} aria-label="Close panel" title="Close">
              <X size={18} />
            </button>
          </div>
        </div>
        {tenant ? (
          <form className={styles.dockForm} onSubmit={save} noValidate>
            <div className={styles.dockFormBody}>
              {banners}
              {sections}
            </div>
            <div className={styles.dockFormFoot}>{buttons}</div>
          </form>
        ) : (
          <div className={styles.dockSimple}>{statusBlock}</div>
        )}
      </>
    );
  }

  // ---------- standalone page ----------
  return (
    <>
      <button type="button" className={`${styles.btn} ${styles.btnSmall} ${styles.back}`} onClick={() => navigate("/superadmin/tenants")}>
        <ArrowLeft size={14} /> Tenants
      </button>
      {statusBlock}
      {!loading && tenant && (
        <form className={styles.card} onSubmit={save} noValidate>
          <div className={styles.section}>
            <div className={styles.hero}>
              <div>
                <h1 className={styles.title}>{orgTitle}</h1>
                <p className={styles.subtitle}>Slug and branding</p>
              </div>
              <button type="button" className={`${styles.btn} ${styles.btnSmall}`} onClick={() => navigate(`/superadmin/tenants/${orgId}/limits`)}>Limit overrides</button>
            </div>
            {banners}
          </div>
          {sections}
          <div className={styles.actions}>{buttons}</div>
        </form>
      )}
    </>
  );
}

export default function TenantEditPage() {
  const { dark } = useTheme();
  const params = useParams();
  return (
    <div className={`${styles.root} ${dark ? styles.dark : ""}`}>
      <div className={styles.page}>
        <TenantEditForm orgId={params?.orgId} />
      </div>
    </div>
  );
}