// Scoped styles (nt- prefix). Only layout, breakpoints and animations live here —
// every colour, font and radius comes from the design system via style objects
// (the only colour used here is the design-system accent, for focus rings).
// Same idea as MR_CSS in MeetingReports.jsx; workspace-styles.css stays untouched.
import { BREAKPOINTS, GRID_GAP, CLAUDE_ACCENT } from "@/design-system";
import { NT_GAP } from "./ntUtils";

// Above the workspace sidebar drawer (z-index 220), below the toast stack (9999).
export const NT_Z_MODAL = 5000;

// Primary buttons (New note, New task, New workflow, Create note, Upload ...) come
// from the design-system <Button> and are painted with the accent colour as an
// inline style. They are recoloured to the Workspace purple (same as the
// "Add Schedule" button) by matching that inline colour — CSS only, no logic.
const BTN_PURPLE = "#7c3aed";
const BTN_PURPLE_HOVER = "#6d28d9";
const accentRgb = (c) => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || "").trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((x) => x + x).join("");
  const n = parseInt(h, 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};
const ACCENT_FORMS = [CLAUDE_ACCENT, accentRgb(CLAUDE_ACCENT)].filter(Boolean);
const ACCENT_BTN = ACCENT_FORMS.flatMap((c) => [
  `button[style*="background: ${c}"]`,
  `button[style*="background-color: ${c}"]`,
  `button[style*="background:${c}"]`,
]);
const PURPLE_BTN_CSS = `
${ACCENT_BTN.join(",")}{background:${BTN_PURPLE} !important;border-color:${BTN_PURPLE} !important}
${ACCENT_BTN.map((x) => `${x}:hover:not(:disabled)`).join(",")}{background:${BTN_PURPLE_HOVER} !important;border-color:${BTN_PURPLE_HOVER} !important}
`;

export const NT_CSS = `
.nt-two-col{display:grid;grid-template-columns:340px minmax(0,1fr);gap:${GRID_GAP.dashRowGrid}px;align-items:start}
.nt-stack{display:flex;flex-direction:column;gap:${GRID_GAP.dashRowGrid}px;min-width:0}
.nt-thread{min-height:240px;max-height:max(320px,calc(100vh - 420px));overflow-y:auto}
.nt-composer-row{display:flex;gap:${GRID_GAP.dashRowGrid}px;align-items:flex-end}

.nt-toolbar{display:flex;flex-wrap:wrap;align-items:flex-end;gap:${NT_GAP.md}px}
.nt-toolbar-grow{flex:1 1 auto;min-width:0}
.nt-filter{display:flex;flex-direction:column;gap:${NT_GAP.xs}px;min-width:160px;max-width:100%}
.nt-card-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:${GRID_GAP.coursesGrid}px}
.nt-form-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:${NT_GAP.md}px}
.nt-form-stack{display:flex;flex-direction:column;gap:${NT_GAP.md}px}
.nt-row-actions{display:flex;flex-wrap:wrap;align-items:center;gap:${NT_GAP.sm}px}
.nt-note-actions>*{flex:1 1 0;min-width:84px;justify-content:center}
.nt-table-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}
.nt-table{width:100%;border-collapse:collapse;min-width:680px}
.nt-runs-split{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:${GRID_GAP.dashRowGrid}px;align-items:start}
.nt-node-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:${NT_GAP.md}px}

.nt-overlay{position:fixed;top:var(--nt-top,0px);right:0;bottom:0;left:0;z-index:${NT_Z_MODAL};display:flex;align-items:stretch;justify-content:flex-end;box-sizing:border-box}
.nt-modal{position:relative;display:flex;flex-direction:column;width:var(--nt-width,560px);max-width:100vw;height:100%;box-sizing:border-box;overflow:hidden;animation:nt-slide-in .18s ease-out;container-type:inline-size}
.nt-modal--dragging{animation:none}
.nt-overlay--docked{pointer-events:none}
.nt-overlay--docked .nt-modal{pointer-events:auto}
.nt-modal-body{overflow-y:auto;overflow-x:hidden;min-height:0;flex:1 1 auto}
@keyframes nt-slide-in{from{transform:translateX(24px);opacity:0}to{transform:translateX(0);opacity:1}}
@container (max-width:520px){.nt-form-row,.nt-node-grid{grid-template-columns:1fr}}

.nt-input:focus-visible,.nt-focus:focus-visible,.nt-modal button:focus-visible,.nt-modal a:focus-visible,.ws-content select:focus-visible,.ws-content textarea:focus-visible{outline:2px solid ${CLAUDE_ACCENT};outline-offset:2px}

@media (max-width:${BREAKPOINTS.tablet}px){
  .nt-two-col{grid-template-columns:1fr}
  .nt-runs-split{grid-template-columns:1fr}
  .nt-thread{max-height:60vh}
  .nt-form-row,.nt-node-grid{grid-template-columns:1fr}
}
@media (max-width:${BREAKPOINTS.mobile}px){
  .nt-composer-row{flex-direction:column;align-items:stretch}
  .nt-card-grid{grid-template-columns:1fr}
  .nt-overlay{align-items:flex-end;justify-content:center}
  .nt-modal{width:100% !important;height:auto;max-height:92vh;max-height:92dvh;border-left:0 !important;border-radius:14px 14px 0 0;animation:none}
  .nt-modal > .wm-resize-handle{display:none}
  .nt-filter{min-width:100%}
}
@keyframes nt-pulse{0%,100%{opacity:1}50%{opacity:.45}}
.nt-skel{animation:nt-pulse 1.4s ease-in-out infinite}
@keyframes nt-blink{0%,100%{opacity:1}50%{opacity:.15}}
.nt-dot{animation:nt-blink 1.4s ease infinite}
.nt-dot:nth-child(2){animation-delay:.2s}
.nt-dot:nth-child(3){animation-delay:.4s}
@keyframes nt-spin{to{transform:rotate(360deg)}}
.nt-spin{animation:nt-spin 1s linear infinite}
@media (prefers-reduced-motion:reduce){.nt-skel,.nt-dot,.nt-spin,.nt-modal{animation:none}}
${PURPLE_BTN_CSS}
`;

export default NT_CSS;
