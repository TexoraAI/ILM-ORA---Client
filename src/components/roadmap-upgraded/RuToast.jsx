"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Minimal toast used across the roadmap-upgraded screens.
 * FIX: timer is now cleared on unmount (previously could setState after
 * the page was left), and the toast is announced to screen readers.
 */
export function useRuToast() {
  const [msg, setMsg] = useState(null);
  const timerRef = useRef(null);

  const showToast = useCallback((text) => {
    setMsg(text);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setMsg(null), 2600);
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const ToastEl = (
    <div className={`ru-toast${msg ? " show" : ""}`} role="status" aria-live="polite">
      <span className="ru-tdot" />
      <span>{msg}</span>
    </div>
  );

  return { showToast, ToastEl };
}

// Applies a role's accent color as CSS variables on the .ru-scope wrapper.
export function ruAccentStyle(roleConfig) {
  if (!roleConfig) return undefined;
  return {
    "--ru-accent": roleConfig.accent,
    "--ru-accent-soft": roleConfig.accentSoft,
    "--ru-accent-glow": roleConfig.accentGlow,
  };
}

/* ── Dark mode ────────────────────────────────────────────────────────
 * The app's theme toggle lives outside these files, so this detects dark
 * mode the way the user sees it and adds/removes `ru-dark` on .ru-scope:
 *   1) a dark marker on <html>, <body> or ANY ancestor wrapper
 *      (class dark / dark-mode / theme-dark / dark-theme, or
 *       data-theme / data-mode / data-color-mode / data-bs-theme = "dark"), else
 *   2) the real background colour behind the page.
 *
 * FIX (v3): detection order is now markers/color-scheme → inherited text
 * colour → painted background (multi-point). Text colour is the most
 * reliable signal, so dark mode no longer depends on one background sample.
 * FIX (v2): the first version only understood rgb()/rgba(). Tailwind v4 and
 * many design systems output oklch()/lab()/color() — those were treated as
 * "transparent", so dark mode was never detected. Colours are now converted
 * through a 1×1 canvas, which understands every CSS colour format.
 * It also re-checks on any ancestor change, on <head> style changes, and
 * every 1.5s as a safety net. Inspect .ru-scope → data-ru-theme to debug.
 */
const DARK_ATTRS = ["class", "style", "data-theme", "data-mode", "data-color-mode", "data-bs-theme"];

// token is "dark" / "light" on its own, or joined with - or _  (sa-dark, theme-dark, dark_mode …)
const DARK_TOKEN = /(^|[-_])dark($|[-_])/i;
const LIGHT_TOKEN = /(^|[-_])light($|[-_])/i;

// Returns "dark" | "light" | null for one element (nearest ancestor wins).
function markerOf(el) {
  if (!el || !el.getAttribute) return null;
  let sawLight = false;
  // class tokens
  const cls = typeof el.className === "string" ? el.className.split(/\s+/) : [];
  for (const c of cls) {
    if (DARK_TOKEN.test(c)) return "dark";
    if (LIGHT_TOKEN.test(c)) sawLight = true;
  }
  // ANY attribute whose name looks theme-ish: data-theme, data-sa-theme, data-mode, data-color-scheme …
  for (const attr of Array.from(el.attributes || [])) {
    if (!/theme|mode|scheme/i.test(attr.name)) continue;
    const v = (attr.value || "").toLowerCase().trim();
    if (v === "dark" || DARK_TOKEN.test(v)) return "dark";
    if (v === "light" || LIGHT_TOKEN.test(v)) sawLight = true;
  }
  return sawLight ? "light" : null;
}

let _ctx = null;
function toRgba(color) {
  if (!color || color === "transparent") return null;
  const m = /^rgba?\(([^)]+)\)$/.exec(color.trim());
  if (m) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
  }
  // oklch(), lab(), color(srgb …), hsl(), color-mix() etc. → let the browser convert it
  try {
    if (!_ctx) {
      const c = document.createElement("canvas");
      c.width = c.height = 1;
      _ctx = c.getContext("2d", { willReadFrequently: true });
    }
    if (!_ctx) return null;
    _ctx.clearRect(0, 0, 1, 1);
    _ctx.fillStyle = "rgba(0,0,0,0)";
    _ctx.fillStyle = color;
    _ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = _ctx.getImageData(0, 0, 1, 1).data;
    return { r, g, b, a: a / 255 };
  } catch {
    return null;
  }
}

function luminance({ r, g, b }) {
  const f = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function bgOf(el) {
  const cs = window.getComputedStyle(el);
  let rgba = toRgba(cs.backgroundColor);
  if (rgba && rgba.a > 0.5) return rgba;
  // gradient backgrounds: use the first colour stop
  const img = cs.backgroundImage || "";
  if (img.includes("gradient")) {
    const m = /(rgba?\([^)]*\)|oklch\([^)]*\)|oklab\([^)]*\)|lab\([^)]*\)|lch\([^)]*\)|hsla?\([^)]*\)|color\([^)]*\)|#[0-9a-f]{3,8})/i.exec(img);
    rgba = m ? toRgba(m[1]) : null;
    if (rgba && rgba.a > 0.5) return rgba;
  }
  return null;
}

const describe = (el) =>
  el === document.documentElement ? "html" : `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""}`;

// Returns { dark, src } — src explains the decision (shown as data-ru-theme-src).
function detectDark(node) {
  if (typeof window === "undefined" || !node) return { dark: false, src: "ssr" };

  // 1) explicit markers / color-scheme on any ancestor (nearest decisive one wins)
  for (let el = node.parentElement; el; el = el.parentElement) {
    const mk = markerOf(el);
    if (mk) return { dark: mk === "dark", src: `marker:${describe(el)}` };
    try {
      if (window.getComputedStyle(el).colorScheme === "dark") return { dark: true, src: `scheme:${describe(el)}` };
    } catch {
      /* ignore */
    }
  }

  // 2) text colour the page inherits — dark themes always use light text and
  //    vice-versa. Not affected by transparent / gradient / pseudo backgrounds.
  try {
    const parent = node.parentElement || document.body;
    const t = toRgba(window.getComputedStyle(parent).color);
    if (t && t.a > 0.5) {
      const L = luminance(t);
      if (L > 0.5) return { dark: true, src: `text:${describe(parent)}` };
      if (L < 0.25) return { dark: false, src: `text:${describe(parent)}` };
    }
  } catch {
    /* ignore */
  }

  // 3) what is actually painted behind the page — sample a few points around it
  try {
    const r = node.getBoundingClientRect();
    const W = window.innerWidth;
    const H = window.innerHeight;
    const clamp = (v, max) => Math.min(Math.max(v, 1), max - 2);
    const pts = [
      [r.left + 6, r.top + 6],
      [r.left - 6, r.top + 40],
      [r.left + r.width / 2, r.top - 6],
      [r.left + 6, r.bottom + 6],
      [W / 2, H / 2],
    ];
    let dark = 0;
    let light = 0;
    let first = "";
    for (const [px, py] of pts) {
      for (const el of document.elementsFromPoint(clamp(px, W), clamp(py, H))) {
        if (node.contains(el)) continue;
        const rgba = bgOf(el);
        if (rgba) {
          if (luminance(rgba) < 0.2) dark++;
          else light++;
          if (!first) first = describe(el);
          break;
        }
      }
    }
    if (dark + light > 0) return { dark: dark > light, src: `point:${first}` };
  } catch {
    /* ignore */
  }

  // 4) nearest painted ancestor
  for (let el = node.parentElement; el; el = el.parentElement) {
    const rgba = bgOf(el);
    if (rgba) return { dark: luminance(rgba) < 0.2, src: `ancestor:${describe(el)}` };
  }
  return { dark: false, src: "default" };
}

/**
 * @param {boolean} [forcedDark] Optional. Pass the app's own theme flag
 *   (e.g. `isDark` from your ThemeContext) and detection is skipped entirely.
 */
export function useRuDarkRef(forcedDark) {
  // FIX (v4): the node lives in state and the observers are set up inside a
  // normal effect with its own cleanup. The old version cleaned up from a
  // mount-only effect, so React StrictMode (dev) killed the observers right
  // after mount and the theme was never re-checked after the toggle.
  const [node, setNode] = useState(null);
  const forcedRef = useRef(forcedDark);
  forcedRef.current = forcedDark;
  const applyRef = useRef(null);

  useEffect(() => {
    if (!node || typeof window === "undefined") return undefined;

    let t1;
    let t2;
    const apply = () => {
      const forced = forcedRef.current;
      const res = typeof forced === "boolean" ? { dark: forced, src: "prop:isDark" } : detectDark(node);
      node.classList.toggle("ru-dark", res.dark);
      node.setAttribute("data-ru-theme", res.dark ? "dark" : "light");
      node.setAttribute("data-ru-theme-src", res.src);
    };
    applyRef.current = apply;
    const applySoon = () => {
      apply();
      clearTimeout(t1);
      clearTimeout(t2);
      t1 = setTimeout(apply, 120); // themes often animate the background
      t2 = setTimeout(apply, 450);
    };
    apply();
    const raf = requestAnimationFrame(applySoon);

    const mo = new MutationObserver(applySoon);
    const opts = { attributes: true, attributeFilter: DARK_ATTRS };
    for (let el = node.parentElement; el; el = el.parentElement) mo.observe(el, opts);
    if (document.head) mo.observe(document.head, { childList: true, subtree: true, characterData: true });
    const iv = setInterval(apply, 1000); // safety net for theme systems we can't observe

    // the sun/moon button may not change any DOM attribute we observe
    // until after its click handler — re-check right after any click.
    const onClick = () => setTimeout(applySoon, 0);
    document.addEventListener("click", onClick, true);

    return () => {
      document.removeEventListener("click", onClick, true);
      applyRef.current = null;
      mo.disconnect();
      cancelAnimationFrame(raf);
      clearInterval(iv);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [node]);

  // re-apply immediately when the forced flag changes
  useEffect(() => {
    applyRef.current?.();
  }, [forcedDark, node]);

  return setNode;
}