// src/SuperAdmin/audit-monitoring/amTheme.js
// Shared design tokens + scoped CSS so every Audit & Monitoring tab looks
// exactly like AnalyticsDashboard / SuperAdminDashboard (same palette, Inter,
// font weight 400, 13/11/10px type scale, 12px radius panels).

export const FONT =
  "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

// Same tokens as getTokens() in the dashboards, plus a few extras for charts.
export const getTokens = (dark) => ({
  cardBg:       dark ? "rgba(255,255,255,0.03)"           : "#ffffff",
  cardBorder:   dark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #eef0f3",
  innerCardBg:  dark ? "rgba(255,255,255,0.03)"           : "#f8fafc",
  innerBorder:  dark ? "1px solid rgba(255,255,255,0.05)" : "1px solid #eef0f3",
  textPrimary:  dark ? "#e5e7eb" : "#1e293b",
  textSecond:   dark ? "#94a3b8" : "#64748b",
  textMuted:    dark ? "#64748b" : "#94a3b8",
  cardShadow:   dark ? "0 6px 20px rgba(0,0,0,0.25)" : "0 6px 20px rgba(15,23,42,0.06)",
  heroBg: dark
    ? "linear-gradient(120deg, rgba(139,92,246,0.14) 0%, rgba(56,189,248,0.08) 100%)"
    : "linear-gradient(120deg, #f5f3ff 0%, #f0f9ff 100%)",
  heroBorder:   dark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #ece9fb",
});

// Hue palette: [light bg, light fg, light border] / [dark bg, dark fg, dark border]
const HUES = {
  green:  { c: ["green", "emerald"], l: ["rgba(5,150,105,.10)",  "#047857", "rgba(5,150,105,.25)"],  d: ["rgba(52,211,153,.12)",  "#6ee7b7", "rgba(52,211,153,.25)"] },
  red:    { c: ["red", "rose"],      l: ["rgba(239,68,68,.10)",  "#b91c1c", "rgba(239,68,68,.25)"],  d: ["rgba(248,113,113,.12)", "#fca5a5", "rgba(248,113,113,.25)"] },
  amber:  { c: ["amber", "yellow"],  l: ["rgba(217,119,6,.10)",  "#b45309", "rgba(217,119,6,.28)"],  d: ["rgba(251,191,36,.12)",  "#fcd34d", "rgba(251,191,36,.25)"] },
  blue:   { c: ["blue", "sky"],      l: ["rgba(14,165,233,.10)", "#0369a1", "rgba(14,165,233,.25)"], d: ["rgba(56,189,248,.12)",  "#7dd3fc", "rgba(56,189,248,.25)"] },
  violet: { c: ["purple", "violet", "indigo"], l: ["rgba(124,58,237,.09)", "#6d28d9", "rgba(124,58,237,.25)"], d: ["rgba(167,139,250,.12)", "#c4b5fd", "rgba(167,139,250,.25)"] },
  cyan:   { c: ["teal", "cyan"],     l: ["rgba(8,145,178,.09)",  "#0e7490", "rgba(8,145,178,.25)"],  d: ["rgba(34,211,238,.12)",  "#67e8f9", "rgba(34,211,238,.25)"] },
  pink:   { c: ["pink"],             l: ["rgba(219,39,119,.09)", "#be185d", "rgba(219,39,119,.25)"], d: ["rgba(244,114,182,.12)", "#f9a8d4", "rgba(244,114,182,.25)"] },
  orange: { c: ["orange"],           l: ["rgba(234,88,12,.10)",  "#c2410c", "rgba(234,88,12,.25)"],  d: ["rgba(251,146,60,.12)",  "#fdba74", "rgba(251,146,60,.25)"] },
};

// CSS custom properties for the .am-root element (set via inline style).
export const amVars = (dark) => {
  const v = {
    "--am-card":    dark ? "rgba(255,255,255,0.03)" : "#ffffff",
    "--am-border":  dark ? "rgba(255,255,255,0.08)" : "#eef0f3",
    "--am-inner":   dark ? "rgba(255,255,255,0.03)" : "#f8fafc",
    "--am-hover":   dark ? "rgba(255,255,255,0.06)" : "#f1f5f9",
    "--am-track":   dark ? "rgba(255,255,255,0.06)" : "#e5e7eb",
    "--am-divider": dark ? "rgba(255,255,255,0.05)" : "#f1f5f9",
    "--am-text":    dark ? "#e5e7eb" : "#1e293b",
    "--am-text2":   dark ? "#94a3b8" : "#64748b",
    "--am-muted":   dark ? "#64748b" : "#94a3b8",
    "--am-grid":    dark ? "rgba(255,255,255,0.07)" : "#eef0f3",
    "--am-axis":    dark ? "#64748b" : "#94a3b8",
    "--am-accent":  dark ? "#c4b5fd" : "#7c3aed",
    "--am-accent-bg": dark ? "rgba(167,139,250,0.12)" : "rgba(124,58,237,0.09)",
  };
  Object.entries(HUES).forEach(([h, p]) => {
    const [bg, fg, bd] = dark ? p.d : p.l;
    v[`--am-${h}-bg`] = bg;
    v[`--am-${h}-fg`] = fg;
    v[`--am-${h}-bd`] = bd;
  });
  // short aliases used by inline styles in the pages
  v["--am-red"] = v["--am-red-fg"];
  v["--am-green"] = v["--am-green-fg"];
  v["--am-blue"] = v["--am-blue-fg"];
  v["--am-amber"] = v["--am-amber-fg"];
  return v;
};

// Scoped CSS: maps the Tailwind utilities used by the audit pages onto the
// dashboard design system (works for light + dark via the variables above).
const hueRules = () => {
  let css = "";
  Object.entries(HUES).forEach(([h, p]) => {
    p.c.forEach((c) => {
      [50, 100, 200].forEach((s) => {
        css += `.am-root .bg-${c}-${s}{background-color:var(--am-${h}-bg)}\n`;
        css += `.am-root .hover\\:bg-${c}-${s}:hover{background-color:var(--am-${h}-bg)}\n`;
      });
      [600, 700, 800, 900].forEach((s) => {
        css += `.am-root .text-${c}-${s}{color:var(--am-${h}-fg)}\n`;
      });
      [200, 400].forEach((s) => {
        css += `.am-root .border-${c}-${s}{border-color:var(--am-${h}-bd)}\n`;
      });
    });
  });
  return css;
};

export const AM_CSS = `
.am-root{font-family:${FONT};width:100%;max-width:1600px;margin:0 auto;box-sizing:border-box;display:flex;flex-direction:column;gap:16px;color:var(--am-text)}
.am-root *,.am-root *::before,.am-root *::after{box-sizing:border-box}
.am-root h1,.am-root h2,.am-root h3,.am-root p,.am-root span,.am-root button,.am-root th,.am-root td,.am-root label,.am-root input,.am-root select{font-family:inherit}
.am-root h1,.am-root h2,.am-root h3,.am-root p,.am-root span,.am-root button,.am-root th{font-weight:400}

/* surfaces */
.am-root .bg-white,.am-root .bg-white\\/95,.am-root .bg-white\\/70{background-color:var(--am-card)}
.am-root .bg-slate-50,.am-root .bg-slate-50\\/70{background-color:var(--am-inner)}
.am-root .bg-slate-100{background-color:var(--am-track)}
.am-root .bg-slate-200{background-color:var(--am-track)}
.am-root .hover\\:bg-slate-50:hover,.am-root .hover\\:bg-slate-100:hover,.am-root .hover\\:bg-white\\/70:hover{background-color:var(--am-hover)}
.am-root .border-slate-100,.am-root .border-slate-200,.am-root .border-slate-300{border-color:var(--am-border)}
.am-root .divide-slate-200>:not([hidden])~:not([hidden]){border-color:var(--am-border)}
.am-root .ring-slate-200{--tw-ring-color:var(--am-border)}
.am-root .ring-white{--tw-ring-color:var(--am-card)}
.am-root .shadow-sm,.am-root .shadow-md{--tw-shadow:0 0 #0000;--tw-shadow-colored:0 0 #0000}

/* text */
.am-root .text-slate-900,.am-root .text-slate-800{color:var(--am-text)}
.am-root .text-slate-700,.am-root .text-slate-600{color:var(--am-text2)}
.am-root .text-slate-500,.am-root .text-slate-400,.am-root .placeholder\\:text-slate-400::placeholder{color:var(--am-muted)}
.am-root .hover\\:text-slate-800:hover{color:var(--am-text)}
.am-root .text-orange-600{color:var(--am-accent)}
.am-root .border-orange-500{border-color:var(--am-accent)}

/* type scale = dashboards (13 / 11 / 10, values 18) */
.am-root .text-base,.am-root .text-sm,.am-root .text-\\[14px\\]{font-size:13px;line-height:1.45}
.am-root .text-lg{font-size:15px}
.am-root .text-xl,.am-root .text-2xl,.am-root .text-3xl{font-size:18px;line-height:1.25}
.am-root .text-xs{font-size:11px}
.am-root .font-medium,.am-root .font-semibold,.am-root .font-bold,.am-root .font-extrabold,.am-root .font-black{font-weight:400}
.am-root .am-val{font-weight:500!important}
.am-root .tracking-tight{letter-spacing:-0.01em}

/* radius = dashboards */
.am-root .rounded-2xl{border-radius:12px}
.am-root .rounded-xl{border-radius:10px}
.am-root .rounded-lg{border-radius:8px}
.am-root .p-5{padding:16px}

/* page sub-header */
.am-root .am-h1{font-size:15px;font-weight:400;margin:0;color:var(--am-text);letter-spacing:-0.01em;line-height:1.3}
.am-root .am-h1+p{font-size:12px;margin:2px 0 0;color:var(--am-muted)}

/* focus = violet instead of orange */
.am-root .focus\\:border-orange-400:focus{border-color:#7c3aed}
.am-root .focus\\:ring-orange-100:focus,.am-root .focus\\:ring-orange-200:focus,.am-root .focus\\:ring-orange-300:focus,
.am-root .focus-visible\\:ring-orange-300:focus-visible,.am-root .ring-orange-300{--tw-ring-color:rgba(124,58,237,.28)}
.am-root input,.am-root select,.am-root textarea{background-color:var(--am-card);color:var(--am-text);border-color:var(--am-border)}
.am-root select option{background:var(--am-card);color:var(--am-text)}
.am-root table th{color:var(--am-muted)}
.am-root .recharts-legend-item-text{color:var(--am-text2)!important}

.am-root .am-stat{transition:transform .2s,box-shadow .2s}
.am-root .am-stat:hover{transform:translateY(-2px);box-shadow:var(--am-shadow)}
@media (hover:none){.am-root .am-stat:hover{transform:none;box-shadow:none}}

.am-root .am-tabs{display:flex;align-items:center;gap:2px;padding:3px;border-radius:10px;background:var(--am-inner);border:1px solid var(--am-border);overflow-x:auto;max-width:100%;scrollbar-width:none}
.am-root .am-tabs::-webkit-scrollbar{display:none}
.am-root .am-tab{display:flex;align-items:center;gap:6px;white-space:nowrap;font-size:11px;font-weight:400;padding:5px 12px;border-radius:8px;border:none;cursor:pointer;background:transparent;color:var(--am-text2);transition:all .2s}
.am-root .am-tab:hover{color:var(--am-text)}
.am-root .am-tab.is-active{background:#7c3aed;color:#fff}
.am-dark.am-root .am-tab.is-active{background:rgba(167,139,250,.2);color:#c4b5fd}
.am-root .am-tab:focus-visible{outline:2px solid #7c3aed;outline-offset:1px}

@media (max-width:768px){.am-root .am-hero{padding:14px 16px!important}}
@media (max-width:520px){.am-root{gap:12px}}
@media (min-width:1920px){.am-root{max-width:1800px;gap:20px}}

${hueRules()}
`;
