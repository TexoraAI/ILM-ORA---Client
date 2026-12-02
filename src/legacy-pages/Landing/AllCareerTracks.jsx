"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@/lib/routerCompat";
import { Search, X, ChevronRight, ChevronLeft, Activity, BookOpen, User, Compass, ClipboardCheck, Scale, Brain, Sparkles, Lightbulb } from "lucide-react";
import PublicLayout from "../Landing/components/PublicLayout";
// Single source of truth: same data the platform page uses -> nothing can go missing or get duplicated.
import { platformData, ROLES, getProgramRoles } from "./platforms";

// Display names must match the Navbar mega menu exactly (data file is NOT touched).
const PLATFORM_LABEL = {
  dev: "Development Engineering Platform",
  ai: "AI – Agent AI",
  cx: "ToraCX – Agentic CX",
};

// Other Career Tracks menu groups. Titles + routes are copied from Navbar CAREER_TRACK_ITEMS.
const OTHER_GROUPS = [
  { id: "personal-growth", name: "Personal Growth", Icon: User, items: [
    { id: "personality-development", name: "Personality Development", route: "/personality-development", Icon: User },
  ]},
  { id: "life-skills", name: "Life Skills", Icon: Compass, items: [
    { id: "life-skills-ai", name: "Learn with an AI Coach", route: "/life-skills/ai", Icon: Sparkles },
    { id: "life-skills-own", name: "Learn on Your Own", route: "/life-skills", Icon: Compass },
    { id: "life-skills-storyline", name: "Storyline", route: "/storyline", Icon: BookOpen },
    { id: "life-skills-futurism", name: "Futurism", route: "/futurism", Icon: Lightbulb },
  ]},
  { id: "assessments", name: "Assessments", Icon: ClipboardCheck, items: [
    { id: "iq-test", name: "IQ Test", route: "/iq-test", Icon: Brain },
  ]},
  { id: "legal", name: "Legal", Icon: Scale, items: [
    { id: "law", name: "Law – Training & Consulting", route: "/ilmoralaw", Icon: Scale },
  ]},
];
const OTHER_COUNT = OTHER_GROUPS.reduce((n, g) => n + g.items.length, 0);

const STYLE_ID = "ilmora-all-tracks-styles";
const css = `
.ilm-act{--bg:#f8fafc;--surface:#fff;--surface2:#f8fafc;--dark:#0f172a;--mid:#475569;--muted:#64748b;--border:#e2e8f0;--orange:#f97316;--orange-d:#ea6c0a;--orange-lt:#fff7ed;--orange-md:#fed7aa;--glow:rgba(249,115,22,.16);--grid:rgba(100,116,139,.11);--r:10px;--t:.2s cubic-bezier(.4,0,.2,1);
font-family:'Segoe UI',system-ui,-apple-system,sans-serif;color:var(--dark);width:100%;overflow-x:hidden;line-height:1.55;font-size:14px;
background-color:var(--bg);
background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);
background-size:30px 30px}
.ilm-act[data-theme="dark"]{--bg:#0b0d12;--surface:#14171f;--surface2:#10131a;--dark:#f1f5f9;--mid:#cbd5e1;--muted:#94a3b8;--border:#262c3a;--orange-lt:#1c1208;--orange-md:#7c3d12;--grid:rgba(255,255,255,.05)}
.ilm-act,.ilm-act *{box-sizing:border-box}
.ilm-act button{font-family:inherit;cursor:pointer;touch-action:manipulation}
.ilm-act h1,.ilm-act h2,.ilm-act h3,.ilm-act p{margin-top:0;font-weight:400}
.ilm-act button:focus-visible,.ilm-act input:focus-visible,.ilm-act article:focus-visible{outline:2px solid var(--orange);outline-offset:2px}
.act-wrap{max-width:1280px;margin:0 auto;padding:0 32px}
.act-hero{padding:28px 0 22px;background:var(--surface);border-top:1px solid var(--border);border-bottom:1px solid var(--border)}
.act-hero h1{font-size:clamp(1.2rem,2vw,1.45rem);font-weight:400;letter-spacing:-.2px;line-height:1.25;margin-bottom:6px;overflow-wrap:anywhere}
.act-hero p{color:var(--muted);font-size:.82rem;font-weight:400;max-width:560px;margin-bottom:18px}
.act-stats{display:flex;gap:14px;flex-wrap:wrap}
.act-stat{display:flex;align-items:baseline;gap:7px;padding:7px 14px;background:var(--surface);border:1px solid var(--border);border-radius:999px}
.act-stat b{font-size:1rem;font-weight:500}
.act-stat span{font-size:.76rem;color:var(--muted)}
.act-bar{position:sticky;top:0;z-index:5;padding:12px 0 10px;background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid var(--border)}
.act-search{position:relative;max-width:480px;margin-bottom:8px}
.act-search svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--muted);pointer-events:none}
.act-search input{width:100%;min-height:40px;padding:8px 12px 8px 36px;font-size:16px;font-weight:400;border:1px solid var(--border);border-radius:9px;background:var(--surface);color:var(--dark);outline:none;transition:border-color var(--t),box-shadow var(--t)}
.act-search input:focus{border-color:var(--orange);box-shadow:0 0 0 3px var(--glow)}
.act-chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px}
.act-chips-label{font-size:.74rem;font-weight:400;color:var(--muted);min-width:58px}
.act-chip{display:inline-flex;align-items:center;gap:5px;min-height:32px;padding:4px 12px;border-radius:999px;font-size:.76rem;font-weight:400;background:var(--surface);color:var(--mid);border:1px solid var(--border);transition:all var(--t);white-space:nowrap}
.act-chip:hover{border-color:var(--orange-md);color:var(--dark)}
.act-chip.on{background:var(--orange);border-color:var(--orange);color:#fff}
.act-chip.clear{background:transparent;color:var(--orange);border-color:var(--orange)}
.act-count{font-size:.78rem;color:var(--muted);margin:14px 0 2px}
.act-section{padding:18px 0 6px}
.act-sec-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.act-sec-head h2{font-size:1.05rem;font-weight:500;margin:0}
.act-sec-link{background:none;border:none;color:var(--orange);font-weight:400;font-size:.78rem;display:inline-flex;align-items:center;gap:3px;min-height:36px}
.act-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(236px,100%),1fr));gap:12px}
.act-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r);padding:14px;display:flex;flex-direction:column;gap:8px;cursor:pointer;min-width:0;transition:border-color var(--t),box-shadow var(--t),transform var(--t)}
.act-card:hover{border-color:var(--orange-md);box-shadow:0 6px 20px rgba(15,23,42,.07);transform:translateY(-2px)}
.act-card-head{display:flex;align-items:center;gap:10px}
.act-ico{width:32px;height:32px;border-radius:8px;background:var(--orange-lt);border:1px solid var(--orange-md);color:var(--orange);display:flex;align-items:center;justify-content:center;flex-shrink:0}
.act-name{font-weight:500;font-size:.88rem;line-height:1.3;overflow-wrap:anywhere}
.act-desc{font-size:.76rem;color:var(--muted);flex:1;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.act-meta{display:flex;gap:5px;flex-wrap:wrap}
.act-badge{font-size:.66rem;font-weight:400;padding:1px 8px;border-radius:999px;border:1px solid var(--border);background:var(--surface2);color:var(--muted);display:inline-flex;align-items:center;gap:4px}
.act-skills{display:flex;gap:5px;flex-wrap:wrap}
.act-skill{font-size:.68rem;font-weight:400;padding:2px 8px;border-radius:6px;background:var(--surface2);border:1px solid var(--border);color:var(--mid)}
.act-go{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:34px;border:1px solid var(--orange);border-radius:8px;background:transparent;color:var(--orange);font-weight:400;font-size:.76rem;transition:background var(--t),color var(--t)}
.act-card:hover .act-go,.act-go:hover{background:var(--orange);color:#fff}
.act-empty{text-align:center;padding:56px 20px}
.act-empty h3{font-size:1rem;font-weight:500;margin-bottom:6px}
.act-empty p{color:var(--muted);margin-bottom:14px}
.act-hero{text-align:center}
.act-hero p{margin-left:auto;margin-right:auto}
.act-stats{justify-content:center}
.act-hero h1 em,.act-title em{font-style:normal;color:var(--orange)}
.act-band{width:100vw;margin:0 0 16px calc(50% - 50vw);background:var(--surface);border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:14px 16px}
.act-head{text-align:center}
.act-title{font-size:clamp(1.2rem,2vw,1.45rem);font-weight:400;letter-spacing:-.2px;line-height:1.25;margin:0 0 4px;overflow-wrap:anywhere}
.act-sub{font-size:.82rem;color:var(--muted);font-weight:400;margin:0 auto;max-width:640px}
.act-head .act-sec-link{margin-top:2px}
.act-section{padding:20px 0 6px}
.act-rowwrap{position:relative}
.act-row{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding:4px 2px 8px}
.act-row::-webkit-scrollbar{display:none}
.act-row>.act-card{flex:0 0 clamp(210px,23%,264px);scroll-snap-align:start}
.act-arrow{position:absolute;top:50%;transform:translateY(-50%);z-index:2;width:34px;height:34px;border-radius:50%;border:1px solid var(--border);background:var(--surface);color:var(--dark);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(15,23,42,.12);transition:border-color var(--t),color var(--t)}
.act-arrow:hover{border-color:var(--orange);color:var(--orange)}
.act-arrow.left{left:-8px}.act-arrow.right{right:-8px}
.act-bar{position:static;z-index:5;padding:14px 0 0;background:var(--surface);backdrop-filter:none;-webkit-backdrop-filter:none;border-top:1px solid var(--border);border-bottom:1px solid var(--border)}
@media(min-width:1024px){.act-bar{position:sticky;top:68px}}
.act-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.act-toolbar .act-search{flex:1 1 320px;max-width:420px;margin:0}
.act-search input{background:var(--bg);padding-right:34px}
.act-search-x{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:26px;height:26px;border:none;border-radius:50%;background:transparent;color:var(--muted);display:flex;align-items:center;justify-content:center}
.act-search-x:hover{background:var(--border);color:var(--dark)}
.act-search .act-search-x svg{position:static;transform:none;color:inherit}
.act-toolbar-right{display:flex;align-items:center;gap:14px;margin-left:auto}
.act-count{font-size:.78rem;color:var(--muted);margin:0}
.act-count b{font-weight:500;color:var(--dark)}
.act-clear{display:inline-flex;align-items:center;gap:4px;border:none;background:none;color:var(--orange);font-size:.78rem;font-weight:400;min-height:32px;padding:0 4px}
.act-clear:hover{text-decoration:underline}
.act-tabs{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;margin-top:10px}
.act-tabs::-webkit-scrollbar{display:none}
.act-tab{flex-shrink:0;display:inline-flex;align-items:center;gap:7px;padding:10px 14px;min-height:42px;border:none;background:none;border-bottom:2px solid transparent;color:var(--muted);font-size:.82rem;font-weight:400;white-space:nowrap;transition:color var(--t),border-color var(--t)}
.act-tab:hover{color:var(--dark)}
.act-tab.on{color:var(--dark);font-weight:500;border-bottom-color:var(--orange)}
.act-tab i{font-style:normal;font-size:.68rem;min-width:20px;height:18px;padding:0 6px;border-radius:999px;background:var(--bg);border:1px solid var(--border);color:var(--muted);display:inline-flex;align-items:center;justify-content:center}
.act-tab.on i{background:var(--orange-lt);border-color:var(--orange-md);color:var(--orange)}
.act-roles{display:flex;align-items:center;gap:6px;overflow-x:auto;scrollbar-width:none;padding:10px 0 12px;border-top:1px solid var(--border)}
.act-roles::-webkit-scrollbar{display:none}
.act-roles-label{flex-shrink:0;font-size:.74rem;color:var(--muted);margin-right:4px}
.act-role{flex-shrink:0;display:inline-flex;align-items:center;gap:5px;min-height:30px;padding:3px 11px;border-radius:8px;border:1px solid var(--border);background:var(--surface);color:var(--mid);font-size:.74rem;font-weight:400;white-space:nowrap;transition:all var(--t)}
.act-role:hover{border-color:var(--orange-md);color:var(--dark)}
.act-role.on{background:var(--orange-lt);border-color:var(--orange);color:var(--orange)}
@media(max-width:640px){.act-toolbar .act-search{flex:1 1 100%;max-width:none}.act-toolbar-right{width:100%;justify-content:space-between;margin-left:0}}
.act-hero{margin-bottom:20px}
.act-bottom{height:48px}
@media(min-width:1600px){.act-wrap{max-width:1480px}.ilm-act{font-size:15px}.act-row>.act-card{flex-basis:clamp(230px,20%,290px)}.act-grid{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}}
@media(max-width:1024px){.act-row>.act-card{flex-basis:clamp(210px,31%,260px)}}
@media(max-width:820px){.act-row>.act-card{flex-basis:clamp(210px,44%,260px)}}
@media(max-width:640px){.act-row>.act-card{flex-basis:78%}.act-arrow{display:none}.act-section{padding:16px 0 4px}}
@media(max-width:1024px){.act-wrap{padding:0 24px}}
@media(max-width:640px){.act-wrap{padding:0 14px}.act-hero{padding:22px 0 18px}.act-grid{grid-template-columns:minmax(0,1fr)}.act-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.act-chips::-webkit-scrollbar{display:none}.act-chips-label,.act-chip{flex-shrink:0}}
@media(hover:none){.act-card:hover{transform:none}}
/* FULL-WIDTH card rows: break out of .act-wrap to the whole screen */
.act-rowwrap,.act-grid{width:100vw;margin-left:calc(50% - 50vw)}
.act-row{padding:4px 52px 10px}
.act-grid{padding:4px 52px 10px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
.act-arrow.left{left:10px}.act-arrow.right{right:10px}
.act-row>.act-card{flex:1 0 clamp(220px,calc((100% - 48px)/5),360px)}
@media(min-width:1600px){.act-row>.act-card{flex-basis:clamp(240px,calc((100% - 60px)/6),360px)}}
@media(max-width:1280px){.act-row>.act-card{flex-basis:clamp(220px,calc((100% - 36px)/4),360px)}}
@media(max-width:1024px){.act-row,.act-grid{padding-left:24px;padding-right:24px}.act-row>.act-card{flex-basis:clamp(210px,calc((100% - 24px)/3),360px)}}
@media(max-width:820px){.act-arrow{display:none}.act-row>.act-card{flex-basis:clamp(200px,calc((100% - 12px)/2),360px)}}
@media(max-width:640px){.act-row,.act-grid{padding-left:14px;padding-right:14px}.act-row>.act-card{flex:0 0 78%}.act-grid{grid-template-columns:minmax(0,1fr)}}
@media(prefers-reduced-motion:reduce){.ilm-act *{transition-duration:.01ms!important}}
`;

function useStyles() {
  useEffect(() => {
    let el = document.getElementById(STYLE_ID);
    if (!el) { el = document.createElement("style"); el.id = STYLE_ID; document.head.appendChild(el); }
    el.textContent = css;
    return () => document.getElementById(STYLE_ID)?.remove();
  }, []);
}

function SectionHead({ before = "Explore", accent, sub, onMore }) {
  return (
    <div className="act-band">
      <header className="act-head">
        <h2 className="act-title">{before} <em>{accent}</em></h2>
        {sub && <p className="act-sub">{sub}</p>}
        {onMore && (
          <button className="act-sec-link" onClick={onMore}>
            View platform <ChevronRight size={14} />
          </button>
        )}
      </header>
    </div>
  );
}

// 4+ cards -> auto-sliding row (pauses on hover/focus/touch, swipe + arrows work). Fewer -> normal grid.
function TrackRow({ count, children }) {
  const ref = useRef(null);
  const paused = useRef(false);
  const [overflow, setOverflow] = useState(false);
  const slider = count >= 4;

  useEffect(() => {
    const el = ref.current;
    if (!el || !slider) return;
    el.scrollLeft = 0;
    const check = () => setOverflow(el.scrollWidth > el.clientWidth + 4);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [count, slider]);

  const step = () => (ref.current?.firstElementChild?.offsetWidth || 230) + 12;
  const move = (dir) => {
    const el = ref.current;
    if (!el) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    if (dir > 0 && atEnd) el.scrollTo({ left: 0, behavior: "smooth" });
    else el.scrollBy({ left: dir * step(), behavior: "smooth" });
  };

  useEffect(() => {
    if (!slider || !overflow) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => { if (!paused.current) move(1); }, 3200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slider, overflow, count]);

  if (!slider) return <div className="act-grid">{children}</div>;
  const pause = () => { paused.current = true; };
  const resume = () => { paused.current = false; };
  return (
    <div className="act-rowwrap" onPointerEnter={pause} onPointerLeave={resume} onFocusCapture={pause} onBlurCapture={resume}>
      {overflow && (
        <button className="act-arrow left" aria-label="Previous" onClick={() => move(-1)}><ChevronLeft size={16} /></button>
      )}
      <div className="act-row" ref={ref}>{children}</div>
      {overflow && (
        <button className="act-arrow right" aria-label="Next" onClick={() => move(1)}><ChevronRight size={16} /></button>
      )}
    </div>
  );
}

// Dark mode ko page/<html> se padhta hai, prop na aaye tab bhi chalta hai
const readDomDark = () => {
  for (const el of [document.documentElement, document.body]) {
    if (!el) continue;
    const a = (el.getAttribute("data-theme") || el.getAttribute("data-mode") || "").toLowerCase();
    if (a === "dark") return true;
    if (a === "light") return false;
    if (el.classList.contains("dark")) return true;
    if (el.classList.contains("light")) return false;
  }
  return null;
};
const readStoredDark = () => {
  try {
    const v = localStorage.getItem("theme");
    if (v === "dark" || v === "light") return v === "dark";
  } catch (e) { /* ignore */ }
  return null;
};
function useIsDark(themeProp) {
  const [dom, setDom] = useState(null);
  const [stored, setStored] = useState(null);
  useEffect(() => {
    const sync = () => { setDom(readDomDark()); setStored(readStoredDark()); };
    sync();
    const mo = new MutationObserver(sync);
    const opts = { attributes: true, attributeFilter: ["class", "data-theme", "data-mode"] };
    mo.observe(document.documentElement, opts);
    if (document.body) mo.observe(document.body, opts);
    window.addEventListener("storage", sync);
    return () => { mo.disconnect(); window.removeEventListener("storage", sync); };
  }, []);
  if (dom !== null) return dom;
  if (themeProp === "dark") return true;
  if (themeProp === "light") return false;
  return stored === true;
}

export default function AllCareerTracks({ theme, toggleTheme, setShowLoginModal, scrollToSection }) {
  useStyles();
  const dark = useIsDark(theme);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [platformId, setPlatformId] = useState("all");
  const [roleId, setRoleId] = useState("all");

  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, []);

  // Flat list built straight from the real data: no manual copy of tracks.
  const all = useMemo(
    () => platformData.flatMap((pl) => pl.programs.map((p) => ({ ...p, platformId: pl.id }))),
    []
  );

  const q = query.trim().toLowerCase();
  const isGroupFilter = OTHER_GROUPS.some((g) => g.id === platformId);
  const filtered = all.filter((p) => {
    if (isGroupFilter) return false;
    if (platformId !== "all" && p.platformId !== platformId) return false;
    if (roleId !== "all" && !getProgramRoles(p.id).some((r) => r.id === roleId)) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.tools.some((t) => t.toLowerCase().includes(q)) ||
      p.careerOutcome.toLowerCase().includes(q)
    );
  });

  // Other groups: searchable by name; hidden when a role filter is on (they have no role data).
  const otherFiltered = OTHER_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) =>
      (platformId === "all" || platformId === g.id) &&
      roleId === "all" &&
      (!q || i.name.toLowerCase().includes(q) || g.name.toLowerCase().includes(q))
    ),
  })).filter((g) => g.items.length);
  const otherShown = otherFiltered.reduce((n, g) => n + g.items.length, 0);
  const shownTotal = filtered.length + otherShown;

  const filtersActive = q || platformId !== "all" || roleId !== "all";
  const clear = () => { setQuery(""); setPlatformId("all"); setRoleId("all"); };

  // Deep link: opens the platform page, which opens + scrolls to this track.
  const open = (p) => navigate(`/career?platform=${p.platformId}&track=${p.id}`);

  return (
        <PublicLayout theme={dark ? "dark" : "light"} toggleTheme={toggleTheme} setShowLoginModal={setShowLoginModal} scrollToSection={scrollToSection}>
      <div className="ilm-act" data-theme={dark ? "dark" : "light"}>
        <section className="act-hero">
          <div className="act-wrap">
            <h1>All <em>Career Tracks</em></h1>
            <p>Every track across our three platforms in one place. Search by name or skill, filter by platform or role, and open any track to see its full syllabus.</p>
            <div className="act-stats">
              <div className="act-stat"><b>{platformData.length}</b><span>Platforms</span></div>
              <div className="act-stat"><b>{all.length}</b><span>Career tracks</span></div>
              <div className="act-stat"><b>{OTHER_COUNT}</b><span>More learning paths</span></div>
            </div>
          </div>
        </section>

        <div className="act-bar">
          <div className="act-wrap">
            <div className="act-toolbar">
              <div className="act-search">
                <Search size={16} />
                <input
                  type="text" value={query} autoComplete="off"
                  placeholder="Search tracks, tools, skills"
                  aria-label="Search career tracks"
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button className="act-search-x" aria-label="Clear search" onClick={() => setQuery("")}><X size={14} /></button>
                )}
              </div>
              <div className="act-toolbar-right">
                <span className="act-count" aria-live="polite">
                  Showing <b>{shownTotal}</b> of {all.length + OTHER_COUNT}
                </span>
                {filtersActive && (
                  <button className="act-clear" onClick={clear}><X size={13} /> Clear filters</button>
                )}
              </div>
            </div>

            <div className="act-tabs" role="tablist" aria-label="Filter by platform">
              <button role="tab" aria-selected={platformId === "all"} className={`act-tab ${platformId === "all" ? "on" : ""}`} onClick={() => setPlatformId("all")}>
                All <i>{all.length + OTHER_COUNT}</i>
              </button>
              {platformData.map((pl) => (
                <button key={pl.id} role="tab" aria-selected={platformId === pl.id} className={`act-tab ${platformId === pl.id ? "on" : ""}`} onClick={() => setPlatformId(pl.id)}>
                  {PLATFORM_LABEL[pl.id] || pl.name} <i>{pl.programs.length}</i>
                </button>
              ))}
              {OTHER_GROUPS.map((g) => (
                <button key={g.id} role="tab" aria-selected={platformId === g.id} className={`act-tab ${platformId === g.id ? "on" : ""}`} onClick={() => setPlatformId(g.id)}>
                  {g.name} <i>{g.items.length}</i>
                </button>
              ))}
            </div>

            <div className="act-roles" role="group" aria-label="Filter by role">
              <span className="act-roles-label">Role</span>
              <button className={`act-role ${roleId === "all" ? "on" : ""}`} onClick={() => setRoleId("all")}>All roles</button>
              {ROLES.map((r) => (
                <button key={r.id} className={`act-role ${roleId === r.id ? "on" : ""}`} onClick={() => setRoleId(r.id)}>
                  <r.Icon size={12} /> {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="act-wrap">

          {shownTotal === 0 ? (
            <div className="act-empty">
              <h3>No tracks match your search</h3>
              <p>Try a different keyword, or clear the filters to see all {all.length + OTHER_COUNT} tracks.</p>
              <button className="act-chip clear" onClick={clear}><X size={13} /> Clear filters</button>
            </div>
          ) : (
            platformData.map((pl) => {
              const items = filtered.filter((p) => p.platformId === pl.id);
              if (!items.length) return null;
              return (
                <section className="act-section" key={pl.id} aria-label={PLATFORM_LABEL[pl.id] || pl.name}>
                  <SectionHead
                    accent={PLATFORM_LABEL[pl.id] || pl.name}
                    sub={`${items.length} career track${items.length > 1 ? "s" : ""} · ${pl.shortDesc}`}
                    onMore={() => navigate(`/career?platform=${pl.id}`)}
                  />
                  <TrackRow count={items.length}>
                    {items.map((p) => {
                      const Icon = p.Icon;
                      return (
                        <article
                          key={p.id} className="act-card" tabIndex={0}
                          onClick={() => open(p)}
                          onKeyDown={(e) => { if (e.key === "Enter") open(p); }}
                        >
                          <div className="act-card-head">
                            <span className="act-ico"><Icon size={18} /></span>
                            <h3 className="act-name" style={{ margin: 0 }}>{p.name}</h3>
                          </div>
                          <p className="act-desc" style={{ margin: 0 }}>{p.description}</p>
                          <div className="act-meta">
                            <span className="act-badge">{p.difficulty}</span>
                            <span className="act-badge"><Activity size={10} /> {p.duration}</span>
                          </div>
                          <div className="act-skills">
                            {p.tools.slice(0, 4).map((t) => <span key={t} className="act-skill">{t}</span>)}
                            {p.tools.length > 4 && <span className="act-skill">+{p.tools.length - 4}</span>}
                          </div>
                          <button className="act-go" onClick={(e) => { e.stopPropagation(); open(p); }}>
                            <BookOpen size={14} /> Explore career track
                          </button>
                        </article>
                      );
                    })}
                  </TrackRow>
                </section>
              );
            })
          )}

          {otherShown > 0 && (
            <section className="act-section" aria-label="More learning paths">
              <SectionHead
                before="Explore more"
                accent="Learning Paths"
                sub="Personal growth, life skills, assessments and legal in one place"
              />
              <TrackRow count={otherShown}>
                {otherFiltered.flatMap((g) =>
                  g.items.map((i) => {
                    const Icon = i.Icon;
                    return (
                      <article
                        key={i.id} className="act-card" tabIndex={0}
                        onClick={() => navigate(i.route)}
                        onKeyDown={(e) => { if (e.key === "Enter") navigate(i.route); }}
                      >
                        <div className="act-card-head">
                          <span className="act-ico"><Icon size={18} /></span>
                          <h3 className="act-name" style={{ margin: 0 }}>{i.name}</h3>
                        </div>
                        <div className="act-meta"><span className="act-badge">{g.name}</span></div>
                        <button className="act-go" onClick={(e) => { e.stopPropagation(); navigate(i.route); }}>
                          <BookOpen size={14} /> Explore
                        </button>
                      </article>
                    );
                  })
                )}
              </TrackRow>
            </section>
          )}
        </div>
        <div className="act-bottom" />
      </div>
    </PublicLayout>
  );
}