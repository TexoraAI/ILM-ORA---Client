"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import {
  Plus,
  X,
  Search,
  SlidersHorizontal,
  Eye,
  Edit2,
  Trash2,
  GripVertical,
  Upload,
  Link as LinkIcon,
  FileVideo,
  Image as ImageIcon,
  Quote,
  CheckCircle,
  FileEdit,
  Rocket,
  Loader,
  ListVideo,
  ExternalLink,
  Heart,
  RefreshCw,
  Crop,
  Check,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import videoService from "../../../services/videoService";
// ⚠️ Adjust this import path to match where ThemeContext actually lives
// relative to this file (same context used elsewhere in Super Admin).
import { useTheme } from "../../context/ThemeContext";

/* ============================================================
   THEME TOKENS
   ============================================================ */
const getTokens = (dark) => ({
  pageBg: dark ? "#0f1115" : "#f1f3f9",
  surface: dark ? "#1a1d27" : "#ffffff",
  surfaceBorder: dark
    ? "1px solid rgba(255,255,255,0.08)"
    : "1px solid #e5e7eb",
  innerBg: dark ? "rgba(255,255,255,0.04)" : "#f9fafb",
  innerBorder: dark ? "1px solid rgba(255,255,255,0.08)" : "1px solid #e5e7eb",
  textPrimary: dark ? "#f1f5f9" : "#111827",
  textSecondary: dark ? "#cbd5e1" : "#374151",
  textMuted: dark ? "#94a3b8" : "#6b7280",
  textFaint: dark ? "#64748b" : "#9ca3af",
  inputBg: dark ? "rgba(255,255,255,0.05)" : "#ffffff",
  inputBorder: dark ? "1px solid rgba(255,255,255,0.14)" : "1px solid #d1d5db",
  dashedBorder: dark ? "rgba(255,255,255,0.18)" : "#d1d5db",
  dragActiveBg: dark ? "rgba(124,58,237,0.15)" : "#f3f0ff",
  hoverBg: dark ? "rgba(255,255,255,0.04)" : "#fafafa",
  shadow: dark ? "0 1px 6px rgba(0,0,0,0.3)" : "0 1px 6px rgba(0,0,0,0.05)",
  shadowLg: dark
    ? "0 8px 30px rgba(0,0,0,0.45)"
    : "0 8px 30px rgba(0,0,0,0.12)",
  accent: "#7c3aed",
  accentSoft: dark ? "rgba(124,58,237,0.15)" : "#f3f0ff",
});

const getInputStyle = (t) => ({
  width: "100%",
  padding: "9px 12px",
  borderRadius: 8,
  border: t.inputBorder,
  background: t.inputBg,
  color: t.textPrimary,
  fontSize: 13,
  fontFamily: "Inter,sans-serif",
  outline: "none",
  boxSizing: "border-box",
});

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

/* Same detection pattern used on the public WatchNow card —
   kept small/local here just for the admin preview modal. */
function parseVideoUrl(rawUrl) {
  if (!rawUrl) return null;
  const url = rawUrl.trim();
  const ytMatch = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([\w-]{11})/,
  );
  if (ytMatch)
    return {
      type: "iframe",
      url: `https://www.youtube.com/embed/${ytMatch[1]}`,
    };
  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch)
    return {
      type: "iframe",
      url: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  if (/\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(url))
    return { type: "video", url };
  return { type: "iframe", url };
}

/* ✅ NEW — same YouTube detection used elsewhere, reused to decide whether
   the manual thumbnail upload is required/shown at all. */
function isYouTubeUrl(rawUrl) {
  if (!rawUrl) return false;
  return /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([\w-]{11})/.test(
    rawUrl.trim(),
  );
}

/* ✅ NEW — the backend now sometimes returns a full YouTube thumbnail URL
   directly (already public, no need to hit our stream endpoint), and
   sometimes returns just a filename for manually-uploaded thumbnails
   (needs our stream endpoint to resolve to a signed S3 link). */
async function getThumbnailDisplayUrl(thumbnail) {
  if (!thumbnail) return null;
  return thumbnail.startsWith("http")
    ? thumbnail
    : await videoService.getWatchNowStreamUrl(thumbnail);
}

/* ✅ NEW — small wrapper component that resolves the (now async)
   thumbnail URL and renders an <img>. Used anywhere we previously did
   <img src={getThumbnailDisplayUrl(x)} /> synchronously — that broke
   because getThumbnailDisplayUrl now returns a Promise, not a string. */
/* YouTube's Shorts image has side bars built into it. Zoom into the centre
   strip so it fills the 16:9 box (top and bottom get cropped). */
const SHORTS_ZOOM = { transform: "scale(2.4)", clipPath: "inset(29.17%)" };
const isShortsUrl = (url) => /youtube\.com\/shorts\//.test(url || "");

/* Sharp image for Shorts: try YouTube's large vertical frame first
   (undocumented, so fall back to the zoomed hqdefault when it is missing). */
function ShortsThumb({ url, alt = "", style, className, onError }) {
  const id = (url || "").match(/shorts\/([\w-]{11})/)?.[1];
  const [failedId, setFailedId] = useState(null);
  const fallback = failedId === id;
  return (
    <img
      key={fallback ? "hq" : "oar"}
      src={`https://i.ytimg.com/vi/${id}/${fallback ? "hqdefault" : "oardefault"}.jpg`}
      alt={alt}
      className={className}
      style={{ ...style, objectFit: "cover", ...(fallback ? SHORTS_ZOOM : {}) }}
      onError={() => (fallback ? onError?.() : setFailedId(id))}
      onLoad={(e) => {
        // YouTube's "missing" placeholder is 120px wide
        if (!fallback && e.currentTarget.naturalWidth <= 120) setFailedId(id);
      }}
    />
  );
}

function AdminThumb({ thumbnail, alt = "", style, className }) {
  const [src, setSrc] = useState(null);

  useEffect(() => {
    let active = true;
    setSrc(null);
    getThumbnailDisplayUrl(thumbnail)
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch((err) => console.error("Thumbnail resolve failed:", err));
    return () => {
      active = false;
    };
  }, [thumbnail]);

  if (!src) {
    return (
      <div className={className} style={{ ...style, background: "#e5e7eb" }} />
    );
  }
  return <img src={src} alt={alt} className={className} style={style} />;
}

const DEFAULT_CATEGORY_OPTIONS = [
  "Career Stories",
  "Interview Prep",
  "Resume & Portfolio",
  "Platform Guides",
  "Product Demos",
  "Live Sessions",
  "Hands-on Projects",
];
const DEFAULT_AUDIENCE_OPTIONS = [
  "Students",
  "Professionals",
  "Trainers",
  "Organizations",
];

/* Custom options are remembered in the browser so they survive reloads. */
const loadCustomOptions = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};
const saveCustomOptions = (key, arr) => {
  try {
    localStorage.setItem(key, JSON.stringify(arr));
  } catch {
    /* ignore */
  }
};

const ADD_NEW_VALUE = "__add_new__";

/* ============================================================
   VALIDATION / LIMITS / SMALL HELPERS
   ============================================================ */
const FIELD_RULES = {
  quote: { label: "Quote", min: 10, max: 300, kind: "text", words: 3 },
  personName: { label: "Person name", min: 2, max: 50, kind: "name" },
  personRole: { label: "Person role", min: 2, max: 80, kind: "text" },
  title: { label: "Video title", min: 3, max: 100, kind: "text" },
};
const DURATION_MAX = 8;
const DURATION_RE = /^\d{1,2}(:[0-5]\d){1,2}$/;
// Keep in sync with the backend multipart limit (spring.servlet.multipart.max-file-size)
const MAX_VIDEO_MB = 500;
const MAX_THUMB_MB = 5;

const looksRandom = (v) => {
  const t = v.toLowerCase().replace(/\s+/g, "");
  if (/(.)\1{3,}/.test(t)) return true; // qqqq, aaaaa
  if (/(qwert|asdfg|zxcvb|12345|qazws)/.test(t)) return true; // keyboard mash
  return v
    .toLowerCase()
    .split(/\s+/)
    .some((w) => /^[a-z]{5,}$/.test(w) && !/[aeiouy]/.test(w));
};

/* Returns "" when valid, otherwise the message to show. */
const fieldProblem = (key, raw, { required = true } = {}) => {
  const { label, min, max, kind, words } = FIELD_RULES[key];
  const v = (raw || "").trim();
  if (!v) return required ? `${label} is required` : "";
  if (v.length < min) return `${label} must be at least ${min} characters`;
  if (v.length > max) return `${label} must be at most ${max} characters`;
  if (kind === "name") {
    if (!/^[\p{L}][\p{L}\s.'’-]*$/u.test(v))
      return `${label} can only contain letters, spaces and . ' -`;
  } else if (!/\p{L}/u.test(v)) {
    return `${label} must contain letters`;
  }
  if (looksRandom(v)) return `Please enter a valid ${label.toLowerCase()}`;
  if (words && v.split(/\s+/).length < words)
    return `${label} must be at least ${words} words`;
  return "";
};

const formatSize = (bytes) => {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
};

const youTubeId = (rawUrl) => {
  if (!rawUrl) return null;
  const m = rawUrl
    .trim()
    .match(
      /(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([\w-]{11})/,
    );
  return m ? m[1] : null;
};

const isHttpUrl = (v) => {
  try {
    const u = new URL(v.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
};

function StatusBadge({ status, dark }) {
  const isPublished = status === "published";
  const cfg = isPublished
    ? dark
      ? {
          bg: "rgba(34,197,94,0.15)",
          color: "#4ade80",
          border: "rgba(74,222,128,0.35)",
        }
      : { bg: "#f0fdf4", color: "#16a34a", border: "#bbf7d0" }
    : dark
      ? {
          bg: "rgba(217,119,6,0.15)",
          color: "#fbbf24",
          border: "rgba(251,191,36,0.35)",
        }
      : { bg: "#fffbeb", color: "#d97706", border: "#fde68a" };
  return (
    <span
      style={{
        fontSize: 10,
        fontWeight: 700,
        padding: "3px 10px",
        borderRadius: 999,
        background: cfg.bg,
        color: cfg.color,
        border: `1px solid ${cfg.border}`,
        fontFamily: "Inter,sans-serif",
        whiteSpace: "nowrap",
      }}
    >
      {isPublished ? "Published" : "Draft"}
    </span>
  );
}

/* ============================================================
   STAT CARDS — same visual pattern as Featured Programs
   (Total / Active / Inactive / Categories), adapted to stories.
   ============================================================ */
function StatsBar({
  t,
  stats,
  loading,
  statusFilter,
  setStatusFilter,
  cardView,
  setCardView,
  totalViews = 0,
  totalLikes = 0,
}) {
  const cards = [
    {
      key: "",
      label: "Total Stories",
      value: stats.totalStories,
      gradient: "linear-gradient(135deg, #3b82f6, #2563eb)",
      icon: ListVideo,
    },
    {
      key: "published",
      label: "Published",
      value: stats.publishedStories,
      gradient: "linear-gradient(135deg, #22c55e, #15803d)",
      icon: CheckCircle,
    },
    {
      key: "draft",
      label: "Draft",
      value: stats.draftStories,
      gradient: "linear-gradient(135deg, #f59e0b, #d97706)",
      icon: FileEdit,
    },
    {
      key: "",
      label: "External Links",
      value: stats.externalVideos,
      gradient: "linear-gradient(135deg, #8b5cf6, #6d28d9)",
      icon: ExternalLink,
      view: "external",
    },
    {
      key: "",
      label: "Total Views",
      value: Number(totalViews).toLocaleString("en-IN"),
      gradient: "linear-gradient(135deg, #0ea5e9, #0369a1)",
      icon: Eye,
      view: "views",
    },
    {
      key: "",
      label: "Total Likes",
      value: Number(totalLikes).toLocaleString("en-IN"),
      gradient: "linear-gradient(135deg, #f43f5e, #be123c)",
      icon: Heart,
      view: "likes",
    },
  ];
  return (
    <div className="wn-stats">
      {cards.map((c) => {
        const isActive = c.view
          ? cardView === c.view
          : !cardView && statusFilter === c.key;
        return (
          <button
            key={c.label}
            type="button"
            aria-pressed={isActive}
            onClick={() => {
              setCardView(c.view && cardView !== c.view ? c.view : "");
              setStatusFilter(c.view || isActive ? "" : c.key);
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              textAlign: "left",
              padding: "12px",
              minWidth: 0,
              borderRadius: 14,
              background: t.surface,
              border: isActive ? `1px solid ${t.accent}` : t.surfaceBorder,
              boxShadow: isActive ? `0 0 0 2px ${t.accentSoft}` : t.shadow,
              cursor: "pointer",
              fontFamily: "Inter,sans-serif",
            }}
          >
            <span
              style={{
                width: 36,
                height: 36,
                flexShrink: 0,
                borderRadius: 10,
                background: t.accentSoft,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <c.icon size={18} color={t.accent} />
            </span>
            <span style={{ display: "block", minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 20, lineHeight: "24px", fontWeight: 700, color: t.textPrimary }}>
                {loading ? 0 : c.value ?? 0}
              </span>
              <span style={{ display: "block", fontSize: 13, lineHeight: "18px", whiteSpace: "nowrap", color: t.textSecondary }}>
                {c.label}
              </span>
              <span style={{ display: "block", fontSize: 11, lineHeight: "16px", whiteSpace: "nowrap", color: t.accent }}>
                {c.view === "external"
                  ? "Show external"
                  : c.view === "views"
                    ? "Most viewed"
                    : c.view === "likes"
                      ? "Most liked"
                      : c.key
                        ? `Filter ${c.key}`
                        : "Show all"}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================
   CROPPER — drag to move, slider to zoom (used for thumbnails)
   ============================================================ */
function RectCropper({
  t,
  src,
  viewW = 320,
  viewH = 180,
  outW = 1280,
  outH = 720,
  title = "Crop image",
  onCancel,
  onApply,
}) {
  const [nat, setNat] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [err, setErr] = useState("");
  const imgRef = useRef(null);
  const drag = useRef(null);

  const base = nat ? Math.max(viewW / nat.w, viewH / nat.h) : 1;
  const scale = base * zoom;

  const clamp = (p, sc) => {
    if (!nat) return p;
    const mx = Math.max(0, (nat.w * sc - viewW) / 2);
    const my = Math.max(0, (nat.h * sc - viewH) / 2);
    return {
      x: Math.min(mx, Math.max(-mx, p.x)),
      y: Math.min(my, Math.max(-my, p.y)),
    };
  };

  const down = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, p: pos };
  };
  const move = (e) => {
    if (!drag.current) return;
    setPos(
      clamp(
        {
          x: drag.current.p.x + (e.clientX - drag.current.x),
          y: drag.current.p.y + (e.clientY - drag.current.y),
        },
        scale,
      ),
    );
  };
  const up = () => {
    drag.current = null;
  };

  const apply = () => {
    if (!nat || !imgRef.current) return;
    try {
      const w = nat.w * scale;
      const h = nat.h * scale;
      const left = viewW / 2 + pos.x - w / 2;
      const top = viewH / 2 + pos.y - h / 2;
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      canvas
        .getContext("2d")
        .drawImage(
          imgRef.current,
          -left / scale,
          -top / scale,
          viewW / scale,
          viewH / scale,
          0,
          0,
          outW,
          outH,
        );
      canvas.toBlob(
        (blob) => {
          if (blob)
            onApply(new File([blob], "thumbnail.jpg", { type: "image/jpeg" }));
          else setErr("Could not crop this image. Please upload a new one.");
        },
        "image/jpeg",
        0.9,
      );
    } catch {
      setErr(
        "This image can't be cropped here (blocked by the browser). Please upload a new thumbnail.",
      );
    }
  };

  const left = nat ? viewW / 2 + pos.x - (nat.w * scale) / 2 : 0;
  const top = nat ? viewH / 2 + pos.y - (nat.h * scale) / 2 : 0;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1100,
        background: "rgba(0,0,0,0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          width: "min(400px, 100%)",
          background: t.surface,
          border: t.surfaceBorder,
          borderRadius: 14,
          padding: 20,
          boxShadow: t.shadowLg,
          fontFamily: "Inter,sans-serif",
        }}
      >
        <h3 style={{ margin: "0 0 4px", fontSize: 15, color: t.textPrimary }}>
          {title}
        </h3>
        <p style={{ margin: "0 0 14px", fontSize: 12, color: t.textMuted }}>
          Drag to reposition, use the slider to zoom.
        </p>
        <div
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          style={{
            position: "relative",
            width: viewW,
            maxWidth: "100%",
            height: viewH,
            margin: "0 auto",
            overflow: "hidden",
            background: "#000",
            cursor: "move",
            touchAction: "none",
            userSelect: "none",
            borderRadius: 8,
          }}
        >
          <img
            ref={imgRef}
            src={src}
            alt="Crop"
            draggable={false}
            crossOrigin={src.startsWith("http") ? "anonymous" : undefined}
            onLoad={(e) =>
              setNat({ w: e.target.naturalWidth, h: e.target.naturalHeight })
            }
            onError={() =>
              setErr(
                "This image can't be loaded for cropping. Please upload a new thumbnail.",
              )
            }
            style={{
              position: "absolute",
              maxWidth: "none",
              left,
              top,
              width: nat ? nat.w * scale : "auto",
              height: nat ? nat.h * scale : "auto",
              visibility: nat ? "visible" : "hidden",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              border: "2px solid rgba(255,255,255,0.9)",
              pointerEvents: "none",
              borderRadius: 8,
            }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 14 }}>
          <span style={{ fontSize: 12, color: t.textMuted }}>Zoom</span>
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={zoom}
            aria-label="Zoom"
            onChange={(e) => {
              const z = Number(e.target.value);
              setZoom(z);
              setPos((p) => clamp(p, base * z));
            }}
            style={{ flex: 1 }}
          />
        </div>
        {err && (
          <p style={{ fontSize: 12, color: "#dc2626", margin: "10px 0 0" }}>{err}</p>
        )}
        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button
            type="button"
            onClick={onCancel}
            style={{
              flex: 1,
              padding: "9px 12px",
              borderRadius: 8,
              border: t.inputBorder,
              background: t.inputBg,
              color: t.textSecondary,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={apply}
            disabled={!nat}
            style={{
              flex: 1,
              padding: "9px 12px",
              borderRadius: 8,
              border: "none",
              background: "linear-gradient(135deg,#7c3aed,#6d28d9)",
              color: "#fff",
              fontSize: 12.5,
              fontWeight: 700,
              cursor: nat ? "pointer" : "default",
              opacity: nat ? 1 : 0.6,
            }}
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   CONFIRM MODAL — used for delete
   ============================================================ */
function ConfirmModal({ t, title, message, confirmLabel, busy, onConfirm, onCancel }) {
  return (
    <div
      onClick={(e) => e.target === e.currentTarget && !busy && onCancel()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(0,0,0,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        style={{
          width: "min(380px, 100%)",
          background: t.surface,
          border: t.surfaceBorder,
          borderRadius: 14,
          padding: 22,
          boxShadow: t.shadowLg,
          fontFamily: "Inter,sans-serif",
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: "rgba(239,68,68,0.12)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 12,
          }}
        >
          <AlertTriangle size={20} color="#dc2626" />
        </div>
        <h3 style={{ margin: "0 0 6px", fontSize: 15, color: t.textPrimary }}>{title}</h3>
        <p style={{ margin: "0 0 18px", fontSize: 12.5, color: t.textMuted, lineHeight: 1.5 }}>
          {message}
        </p>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            style={{
              flex: 1,
              padding: "9px 12px",
              borderRadius: 8,
              border: t.inputBorder,
              background: t.inputBg,
              color: t.textSecondary,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            style={{
              flex: 1,
              padding: "9px 12px",
              borderRadius: 8,
              border: "none",
              background: "#dc2626",
              color: "#fff",
              fontSize: 12.5,
              fontWeight: 700,
              cursor: "pointer",
              opacity: busy ? 0.7 : 1,
            }}
          >
            {busy ? "Deleting…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   VIDEO SOURCE FIELD — Upload File / Paste URL (modes are isolated)
   ============================================================ */
function VideoSourceField({
  mode,
  onModeChange,
  videoFile,
  onPickFile,
  onClearFile,
  existingVideoName,
  externalUrl,
  onUrlChange,
  hasError,
  disabled,
  t,
}) {
  const inputRef = useRef(null);
  const errBorder = hasError ? "1px solid #dc2626" : t.inputBorder;
  const smallBtn = {
    padding: "4px 10px",
    borderRadius: 6,
    border: t.inputBorder,
    background: t.inputBg,
    color: t.textSecondary,
    fontSize: 11.5,
    fontWeight: 600,
    cursor: "pointer",
    fontFamily: "Inter,sans-serif",
    whiteSpace: "nowrap",
  };
  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        {["file", "url"].map((m) => (
          <button
            key={m}
            type="button"
            disabled={disabled}
            onClick={() => onModeChange(m)}
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              padding: "8px 10px",
              borderRadius: 8,
              border: mode === m ? "none" : t.inputBorder,
              background: mode === m ? t.accent : t.inputBg,
              color: mode === m ? "#fff" : t.textSecondary,
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "Inter,sans-serif",
            }}
          >
            {m === "file" ? <FileVideo size={13} /> : <LinkIcon size={13} />}
            {m === "file" ? "Upload Video File" : "Paste Video URL"}
          </button>
        ))}
      </div>

      {mode === "file" ? (
        <>
          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            style={{ display: "none" }}
            onChange={(e) => {
              onPickFile(e.target.files[0] || null);
              e.target.value = "";
            }}
          />
          {videoFile || existingVideoName ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 12px",
                borderRadius: 8,
                border: errBorder,
                background: t.inputBg,
              }}
            >
              <FileVideo size={15} color={t.accent} style={{ flexShrink: 0 }} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: t.textPrimary,
                    fontFamily: "Inter,sans-serif",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={videoFile?.name || existingVideoName}
                >
                  {videoFile?.name || existingVideoName}
                </p>
                <p style={{ margin: "1px 0 0", fontSize: 11, color: t.textMuted }}>
                  {videoFile ? formatSize(videoFile.size) : "Current video (upload a new file to replace it)"}
                </p>
              </div>
              <button
                type="button"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
                style={smallBtn}
              >
                Change
              </button>
              {videoFile && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onClearFile}
                  style={{ ...smallBtn, color: "#dc2626", borderColor: "#fecaca" }}
                >
                  Remove
                </button>
              )}
            </div>
          ) : (
            <div
              onClick={() => inputRef.current?.click()}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "9px 12px",
                borderRadius: 8,
                cursor: "pointer",
                border: errBorder,
                background: t.inputBg,
              }}
            >
              <Upload size={14} color={t.textMuted} />
              <span
                style={{
                  fontSize: 12,
                  color: t.textFaint,
                  fontFamily: "Inter,sans-serif",
                }}
              >
                Upload video file (MP4, WebM, MOV)
              </span>
            </div>
          )}
          <p style={{ margin: "5px 0 0", fontSize: 11, color: t.textFaint }}>
            Maximum file size: {MAX_VIDEO_MB} MB
          </p>
        </>
      ) : (
        <div style={{ position: "relative" }}>
          <input
            type="text"
            value={externalUrl}
            onChange={(e) => onUrlChange(e.target.value)}
            placeholder="https://youtube.com/watch?v=… or https://vimeo.com/…"
            maxLength={500}
            style={{
              ...getInputStyle(t),
              border: errBorder,
              paddingRight: externalUrl ? 34 : 12,
            }}
          />
          {externalUrl && (
            <button
              type="button"
              onClick={() => onUrlChange("")}
              title="Clear URL"
              style={{
                position: "absolute",
                right: 8,
                top: "50%",
                transform: "translateY(-50%)",
                width: 20,
                height: 20,
                borderRadius: "50%",
                border: "none",
                background: "transparent",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={13} color={t.textMuted} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ThumbnailField({ preview, onChange, onCrop, hasError, t }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const handleFile = (file) => {
    if (file) onChange(file);
  };
  const overlayBtn = {
    width: 24,
    height: 24,
    borderRadius: "50%",
    border: "none",
    background: "rgba(0,0,0,0.65)",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
  };
  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => {
          handleFile(e.target.files[0]);
          e.target.value = "";
        }}
      />
      <div
        onClick={() => !preview && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFile(e.dataTransfer.files[0]);
        }}
        style={{
          position: "relative",
          aspectRatio: "16 / 9",
          borderRadius: 10,
          cursor: preview ? "default" : "pointer",
          border: `1.5px dashed ${hasError ? "#dc2626" : dragOver ? "#7c3aed" : t.dashedBorder}`,
          background: dragOver ? t.dragActiveBg : t.innerBg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {preview ? (
          <>
            <img
              src={preview}
              alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
            <div
              style={{
                position: "absolute",
                top: 6,
                right: 6,
                display: "flex",
                gap: 6,
              }}
            >
              <button
                type="button"
                title="Change thumbnail"
                onClick={(e) => {
                  e.stopPropagation();
                  inputRef.current?.click();
                }}
                style={overlayBtn}
              >
                <Upload size={12} />
              </button>
              <button
                type="button"
                title="Crop thumbnail"
                onClick={(e) => {
                  e.stopPropagation();
                  onCrop();
                }}
                style={overlayBtn}
              >
                <Crop size={12} />
              </button>
              <button
                type="button"
                title="Remove thumbnail"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(null);
                }}
                style={overlayBtn}
              >
                <X size={12} />
              </button>
            </div>
          </>
        ) : (
          <div style={{ textAlign: "center", padding: 12 }}>
            <ImageIcon
              size={20}
              color={t.textFaint}
              style={{ margin: "0 auto 6px" }}
            />
            <p
              style={{
                fontSize: 11,
                color: t.textMuted,
                margin: 0,
                fontFamily: "Inter,sans-serif",
              }}
            >
              Click or drag a thumbnail image
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, required, children, t, error, counter }) {
  return (
    <div>
      <label
        style={{
          display: "block",
          fontSize: 11,
          fontWeight: 600,
          letterSpacing: "0.05em",
          textTransform: "uppercase",
          color: t.textMuted,
          fontFamily: "Inter,sans-serif",
          marginBottom: 6,
        }}
      >
        {label} {required && <span style={{ color: "#7c3aed" }}>*</span>}
      </label>
      {children}
      {(error || counter) && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 8,
            marginTop: 4,
          }}
        >
          <span style={{ fontSize: 11.5, color: "#dc2626", fontFamily: "Inter,sans-serif" }}>
            {error || ""}
          </span>
          {counter && (
            <span
              style={{
                fontSize: 11,
                color: t.textFaint,
                fontFamily: "Inter,sans-serif",
                flexShrink: 0,
              }}
            >
              {counter}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   STORY EDITOR — create / edit form (matches the "New Story" card)
   ============================================================ */
function StoryEditor({ t, initial, onCancel, onSaved }) {
  const isEdit = !!initial?.id;
  const [quote, setQuote] = useState(initial?.quote || "");
  const [personName, setPersonName] = useState(initial?.personName || "");
  const [personRole, setPersonRole] = useState(initial?.personRole || "");
  const [title, setTitle] = useState(initial?.title || "");
  const [category, setCategory] = useState(initial?.category || "");
  const [audience, setAudience] = useState(initial?.audience || "");
  const [duration, setDuration] = useState(initial?.duration || "");
  // "" = Auto (decided by duration), "LONG", "SHORT"
  const [videoType, setVideoType] = useState(initial?.videoType || "");
  const [mode, setMode] = useState(initial?.externalVideoUrl ? "url" : "file");
  const [videoFile, setVideoFile] = useState(null);
  const [externalUrl, setExternalUrl] = useState(initial?.externalVideoUrl || "");
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [thumbnailRemoved, setThumbnailRemoved] = useState(false);
  const ytThumbInputRef = useRef(null);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(null); // 0-100 | null (unknown)
  const [cropSrc, setCropSrc] = useState("");
  const [ytFailed, setYtFailed] = useState(false);

  const clearErr = (k) => setErrors((p) => (p[k] ? { ...p, [k]: "" } : p));

  // Custom (admin-added) dropdown options
  const [customCategories, setCustomCategories] = useState(() =>
    loadCustomOptions("watchnow_custom_categories"),
  );
  const [customAudiences, setCustomAudiences] = useState(() =>
    loadCustomOptions("watchnow_custom_audiences"),
  );
  const [addingField, setAddingField] = useState(null); // "category" | "audience" | null
  const [newOptionText, setNewOptionText] = useState("");

  const categoryOptions = useMemo(() => {
    const all = [...DEFAULT_CATEGORY_OPTIONS, ...customCategories];
    if (category && !all.includes(category)) all.push(category);
    return all;
  }, [customCategories, category]);

  const audienceOptions = useMemo(() => {
    const all = [...DEFAULT_AUDIENCE_OPTIONS, ...customAudiences];
    if (audience && !all.includes(audience)) all.push(audience);
    return all;
  }, [customAudiences, audience]);

  const confirmAddOption = () => {
    const val = newOptionText.trim();
    if (!val || val.length > 40 || !/\p{L}/u.test(val) || looksRandom(val)) {
      setErrors((p) => ({ ...p, newOption: "Enter a valid name (max 40 characters)." }));
      return;
    }
    clearErr("newOption");
    if (addingField === "category") {
      if (!categoryOptions.includes(val)) {
        const next = [...customCategories, val];
        setCustomCategories(next);
        saveCustomOptions("watchnow_custom_categories", next);
      }
      setCategory(val);
    } else if (addingField === "audience") {
      if (!audienceOptions.includes(val)) {
        const next = [...customAudiences, val];
        setCustomAudiences(next);
        saveCustomOptions("watchnow_custom_audiences", next);
      }
      setAudience(val);
    }
    setAddingField(null);
    setNewOptionText("");
  };

  const cancelAddOption = () => {
    setAddingField(null);
    setNewOptionText("");
    clearErr("newOption");
  };

  // Resolve the initial (edit-mode) thumbnail asynchronously.
  useEffect(() => {
    if (!initial?.thumbnail) return;
    let active = true;
    getThumbnailDisplayUrl(initial.thumbnail)
      .then((url) => {
        if (active) setThumbnailPreview(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initial?.thumbnail]);

  // Warn before a refresh / tab close while a save or upload is running.
  useEffect(() => {
    if (!saving) return;
    const h = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [saving]);

  const ytId = mode === "url" ? youTubeId(externalUrl) : null;
  const isYouTube = !!ytId;
  const ytThumb = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null;
  useEffect(() => {
    setYtFailed(false);
  }, [ytId]);
  // A stored YouTube image is not a custom thumbnail
  const hasCustomThumb =
    !!thumbnailPreview && !/ytimg\.com|img\.youtube\.com/.test(thumbnailPreview);

  const changeMode = (m) => {
    if (m === mode) return;
    setMode(m);
    // the two sources are isolated: switching never carries the other one along
    if (m === "url") setVideoFile(null);
    else setExternalUrl("");
    clearErr("video");
  };

  const pickVideo = (file) => {
    if (!file) return;
    if (!file.type?.startsWith("video/")) {
      setErrors((p) => ({ ...p, video: "Please choose a valid video file (MP4, WebM or MOV)." }));
      return;
    }
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setErrors((p) => ({
        ...p,
        video: `This video is ${formatSize(file.size)}. The maximum allowed size is ${MAX_VIDEO_MB} MB.`,
      }));
      return;
    }
    setVideoFile(file);
    clearErr("video");
  };

  const handleThumbnailChange = (file) => {
    if (!file) {
      setThumbnailRemoved(true);
      clearErr("thumbnail");
      setThumbnailFile(null);
      setThumbnailPreview(null);
      return;
    }
    if (!file.type?.startsWith("image/")) {
      setErrors((p) => ({ ...p, thumbnail: "Please choose an image file (JPG, PNG or WebP)." }));
      return;
    }
    if (file.size > MAX_THUMB_MB * 1024 * 1024) {
      setErrors((p) => ({ ...p, thumbnail: `Thumbnail must be under ${MAX_THUMB_MB} MB.` }));
      return;
    }
    clearErr("thumbnail");
    setThumbnailRemoved(false);
    setThumbnailFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setThumbnailPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const buildFormData = (status) => {
    const fd = new FormData();
    fd.append("quote", quote.trim());
    fd.append("personName", personName.trim());
    fd.append("personRole", personRole.trim());
    fd.append("status", status);
    fd.append("sortOrder", initial?.sortOrder ?? 0);
    // empty string = clear the field (backend applyMeta handles it)
    fd.append("title", title.trim());
    fd.append("category", category);
    fd.append("audience", audience);
    fd.append("duration", duration.trim());
    // empty string = clear (Auto), same as other meta fields
    fd.append("videoType", videoType);
    if (mode === "url") {
      fd.append("externalVideoUrl", externalUrl.trim());
    } else if (videoFile) {
      fd.append("video", videoFile);
    }
    if (thumbnailFile) fd.append("thumbnail", thumbnailFile);
    // Backend must handle this flag to delete the saved custom thumbnail
    else if (isEdit && thumbnailRemoved) fd.append("removeThumbnail", "true");
    return fd;
  };

  const validate = () => {
    const e = {};
    const q = fieldProblem("quote", quote);
    if (q) e.quote = q;
    const pn = fieldProblem("personName", personName);
    if (pn) e.personName = pn;
    const pr = fieldProblem("personRole", personRole);
    if (pr) e.personRole = pr;
    const ti = fieldProblem("title", title, { required: false });
    if (ti) e.title = ti;
    if (duration.trim() && !DURATION_RE.test(duration.trim()))
      e.duration = "Use mm:ss or h:mm:ss (e.g. 4:32)";

    if (mode === "url") {
      if (!externalUrl.trim()) e.video = "Paste a video URL, or switch to Upload Video File.";
      else if (!isHttpUrl(externalUrl))
        e.video = "Enter a valid URL starting with http:// or https://";
    } else if (!isEdit && !videoFile) {
      e.video = "Upload a video file, or switch to Paste Video URL.";
    } else if (isEdit && !videoFile && !initial?.videoFileName && !initial?.externalVideoUrl) {
      e.video = "Upload a video file, or switch to Paste Video URL.";
    }
    if (!isYouTube && !thumbnailPreview && !thumbnailFile)
      e.thumbnail = "Thumbnail is required.";
    return e;
  };

  const submit = async (status) => {
    const found = validate();
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      setServerError("");
      return;
    }
    setServerError("");
    setProgress(null);
    setSaving(status === "published" ? "publish" : "draft");
    // videoService already converts axios progress to a 0-100 number
    const cfg = (pct) => setProgress(Math.min(100, pct));
    try {
      const fd = buildFormData(status);
      if (isEdit) {
        await videoService.updateWatchNow(initial.id, fd, cfg);
      } else {
        await videoService.uploadWatchNow(fd, cfg);
      }
      onSaved();
    } catch (e) {
      setServerError(
        e?.response?.data?.message || "Something went wrong saving this story.",
      );
    } finally {
      setSaving(false);
    }
  };

  const uploadingVideo = !!saving && mode === "file" && !!videoFile;
  const showBar = !!saving;
  const barPct = uploadingVideo ? progress : null;
  const inputErr = (k) => (errors[k] ? { border: "1px solid #dc2626" } : null);

  return (
    <div
      style={{
        border: t.surfaceBorder,
        borderRadius: 14,
        background: t.surface,
        padding: 20,
        marginBottom: 18,
        boxShadow: t.shadowLg,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 16,
        }}
      >
        <h3
          style={{
            display: "flex",
            alignItems: "center",
            gap: 7,
            fontSize: 14,
            fontWeight: 700,
            color: t.textPrimary,
            margin: 0,
            fontFamily: "Inter,sans-serif",
          }}
        >
          <Quote size={15} color="#7c3aed" /> {isEdit ? "Edit Story" : "New Story"}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          disabled={!!saving}
          title={saving ? "Please wait until the upload finishes" : "Close"}
          style={{
            width: 26,
            height: 26,
            borderRadius: 7,
            border: t.inputBorder,
            background: t.inputBg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: saving ? "not-allowed" : "pointer",
            opacity: saving ? 0.5 : 1,
          }}
        >
          <X size={13} color={t.textMuted} />
        </button>
      </div>

      <div className="wn-editor" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Field
            label="Quote"
            required
            t={t}
            error={errors.quote}
            counter={`${quote.length}/${FIELD_RULES.quote.max}`}
          >
            <textarea
              value={quote}
              maxLength={FIELD_RULES.quote.max}
              onChange={(e) => {
                setQuote(e.target.value);
                clearErr("quote");
              }}
              placeholder="What did they say about their experience?"
              rows={4}
              style={{
                ...getInputStyle(t),
                ...inputErr("quote"),
                resize: "vertical",
                fontFamily: "Inter,sans-serif",
              }}
            />
          </Field>
          <div className="wn-pair" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field
              label="Person Name"
              required
              t={t}
              error={errors.personName}
              counter={`${personName.length}/${FIELD_RULES.personName.max}`}
            >
              <input
                value={personName}
                maxLength={FIELD_RULES.personName.max}
                onChange={(e) => {
                  setPersonName(e.target.value);
                  clearErr("personName");
                }}
                placeholder="e.g. Priya Nair"
                style={{ ...getInputStyle(t), ...inputErr("personName") }}
              />
            </Field>
            <Field
              label="Person Role"
              required
              t={t}
              error={errors.personRole}
              counter={`${personRole.length}/${FIELD_RULES.personRole.max}`}
            >
              <input
                value={personRole}
                maxLength={FIELD_RULES.personRole.max}
                onChange={(e) => {
                  setPersonRole(e.target.value);
                  clearErr("personRole");
                }}
                placeholder="e.g. Software Engineer @ Acme"
                style={{ ...getInputStyle(t), ...inputErr("personRole") }}
              />
            </Field>
          </div>

          <Field
            label="Video Title"
            t={t}
            error={errors.title}
            counter={`${title.length}/${FIELD_RULES.title.max}`}
          >
            <input
              value={title}
              maxLength={FIELD_RULES.title.max}
              onChange={(e) => {
                setTitle(e.target.value);
                clearErr("title");
              }}
              placeholder="e.g. My Journey at Texora AI"
              style={{ ...getInputStyle(t), ...inputErr("title") }}
            />
          </Field>
          <div className="wn-pair" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Category" t={t}>
              <select
                value={category}
                onChange={(e) => {
                  if (e.target.value === ADD_NEW_VALUE) {
                    setAddingField("category");
                    setNewOptionText("");
                  } else {
                    setCategory(e.target.value);
                  }
                }}
                style={{ ...getInputStyle(t), cursor: "pointer" }}
              >
                <option value="">Select category</option>
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value={ADD_NEW_VALUE}>＋ Add new category…</option>
              </select>
            </Field>
            <Field label="Audience" t={t}>
              <select
                value={audience}
                onChange={(e) => {
                  if (e.target.value === ADD_NEW_VALUE) {
                    setAddingField("audience");
                    setNewOptionText("");
                  } else {
                    setAudience(e.target.value);
                  }
                }}
                style={{ ...getInputStyle(t), cursor: "pointer" }}
              >
                <option value="">Select audience</option>
                {audienceOptions.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
                <option value={ADD_NEW_VALUE}>＋ Add new audience…</option>
              </select>
            </Field>
          </div>
          {addingField && (
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: 10,
                  borderRadius: 10,
                  border: `1px solid ${t.accent}`,
                  background: t.accentSoft,
                }}
              >
                <input
                  autoFocus
                  value={newOptionText}
                  maxLength={40}
                  onChange={(e) => {
                    setNewOptionText(e.target.value);
                    clearErr("newOption");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      confirmAddOption();
                    }
                    if (e.key === "Escape") cancelAddOption();
                  }}
                  placeholder={
                    addingField === "category"
                      ? "Type new category name"
                      : "Type new audience name"
                  }
                  style={{ ...getInputStyle(t), flex: 1 }}
                />
                <button
                  type="button"
                  onClick={confirmAddOption}
                  style={{
                    padding: "9px 14px",
                    borderRadius: 8,
                    border: "none",
                    background: t.accent,
                    color: "#fff",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    fontFamily: "Inter,sans-serif",
                  }}
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={cancelAddOption}
                  style={{
                    padding: "9px 12px",
                    borderRadius: 8,
                    border: t.inputBorder,
                    background: t.inputBg,
                    color: t.textSecondary,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "Inter,sans-serif",
                  }}
                >
                  Cancel
                </button>
              </div>
              {errors.newOption && (
                <p style={{ fontSize: 11.5, color: "#dc2626", margin: "4px 0 0" }}>
                  {errors.newOption}
                </p>
              )}
            </div>
          )}
          <div className="wn-pair" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field
              label="Duration"
              t={t}
              error={errors.duration}
              counter={`${duration.length}/${DURATION_MAX}`}
            >
              <input
                value={duration}
                maxLength={DURATION_MAX}
                onChange={(e) => {
                  setDuration(e.target.value);
                  clearErr("duration");
                }}
                placeholder="e.g. 4:32"
                style={{ ...getInputStyle(t), ...inputErr("duration") }}
              />
            </Field>
            <Field label="Video Type" t={t}>
              <select
                value={videoType}
                onChange={(e) => setVideoType(e.target.value)}
                style={{ ...getInputStyle(t), cursor: "pointer" }}
              >
                <option value="">Auto (by duration)</option>
                <option value="LONG">Long Video</option>
                <option value="SHORT">Short</option>
              </select>
            </Field>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Field label="Video Source" required t={t} error={errors.video}>
            <VideoSourceField
              mode={mode}
              onModeChange={changeMode}
              videoFile={videoFile}
              onPickFile={pickVideo}
              onClearFile={() => setVideoFile(null)}
              existingVideoName={mode === "file" ? initial?.videoFileName : null}
              externalUrl={externalUrl}
              onUrlChange={(v) => {
                setExternalUrl(v);
                clearErr("video");
                clearErr("thumbnail");
              }}
              hasError={!!errors.video}
              disabled={!!saving}
              t={t}
            />
          </Field>
          {isYouTube && !hasCustomThumb ? (
            <Field label="Thumbnail" t={t} error={errors.thumbnail}>
              <div
                style={{
                  position: "relative",
                  aspectRatio: "16 / 9",
                  borderRadius: 10,
                  border: t.inputBorder,
                  background: t.innerBg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                }}
              >
                {!ytFailed ? (
                  <>
                    {isShortsUrl(externalUrl) ? (
                      <ShortsThumb
                        url={externalUrl}
                        alt="YouTube thumbnail"
                        onError={() => setYtFailed(true)}
                        style={{ width: "100%", height: "100%" }}
                      />
                    ) : (
                      <img
                        src={ytThumb}
                        alt="YouTube thumbnail"
                        onError={() => setYtFailed(true)}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    )}
                    <span
                      style={{
                        position: "absolute",
                        left: 8,
                        bottom: 8,
                        fontSize: 10.5,
                        fontWeight: 600,
                        padding: "3px 8px",
                        borderRadius: 999,
                        background: "rgba(0,0,0,0.65)",
                        color: "#fff",
                        fontFamily: "Inter,sans-serif",
                      }}
                    >
                      Auto-fetched from YouTube
                    </span>
                  </>
                ) : (
                  <p
                    style={{
                      fontSize: 11.5,
                      color: "#dc2626",
                      margin: 0,
                      textAlign: "center",
                      padding: 12,
                      fontFamily: "Inter,sans-serif",
                    }}
                  >
                    Could not load the YouTube thumbnail. Check that the video URL is correct and
                    public.
                  </p>
                )}
              </div>
              <input
                ref={ytThumbInputRef}
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) handleThumbnailChange(file);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={!!saving}
                onClick={() => ytThumbInputRef.current?.click()}
                style={{
                  ...getInputStyle(t),
                  marginTop: 8,
                  cursor: "pointer",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <Upload size={13} /> Upload custom thumbnail
              </button>
            </Field>
          ) : (
            <Field label="Thumbnail" required={!isYouTube} t={t} error={errors.thumbnail}>
              <ThumbnailField
                preview={thumbnailPreview}
                onChange={handleThumbnailChange}
                onCrop={() => thumbnailPreview && setCropSrc(thumbnailPreview)}
                hasError={!!errors.thumbnail}
                t={t}
              />
            </Field>
          )}
        </div>
      </div>

      {showBar && (
        <div style={{ marginTop: 16 }} role="status" aria-live="polite">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 12,
              color: t.textSecondary,
              fontFamily: "Inter,sans-serif",
              marginBottom: 5,
            }}
          >
            <span>
              {uploadingVideo
                ? barPct === 100
                  ? "Processing video…"
                  : "Uploading video…"
                : saving === "publish"
                  ? "Publishing…"
                  : "Saving…"}
            </span>
            {uploadingVideo && barPct !== null && <strong>{barPct}%</strong>}
          </div>
          <div
            style={{
              height: 8,
              borderRadius: 999,
              background: t.innerBg,
              border: t.innerBorder,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: barPct === null ? "40%" : `${barPct}%`,
                borderRadius: 999,
                background: "linear-gradient(90deg,#7c3aed,#a78bfa)",
                transition: "width .2s ease",
                animation: barPct === null ? "wnIndeterminate 1.2s ease-in-out infinite" : "none",
              }}
            />
          </div>
          <p style={{ margin: "6px 0 0", fontSize: 11, color: t.textFaint }}>
            Please keep this page open until the upload finishes.
          </p>
        </div>
      )}

      {serverError && (
        <p
          style={{
            fontSize: 12,
            color: "#dc2626",
            marginTop: 14,
            fontFamily: "Inter,sans-serif",
          }}
        >
          {serverError}
        </p>
      )}
      {Object.values(errors).some(Boolean) && !serverError && (
        <p
          style={{
            fontSize: 12,
            color: "#dc2626",
            marginTop: 14,
            fontFamily: "Inter,sans-serif",
          }}
        >
          Please fix the highlighted fields above.
        </p>
      )}

      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <button
          type="button"
          disabled={!!saving}
          onClick={() => submit("draft")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "9px 16px",
            borderRadius: 8,
            border: "none",
            background: t.accentSoft,
            color: t.accent,
            fontSize: 12.5,
            fontWeight: 700,
            cursor: saving ? "default" : "pointer",
            opacity: saving ? 0.7 : 1,
            fontFamily: "Inter,sans-serif",
            whiteSpace: "nowrap",
          }}
        >
          <FileEdit size={13} /> {saving === "draft" ? "Saving…" : "Save as Draft"}
        </button>
        <button
          type="button"
          disabled={!!saving}
          onClick={() => submit("published")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "9px 16px",
            borderRadius: 8,
            border: "none",
            background: "linear-gradient(135deg,#7c3aed,#6d28d9)",
            color: "#fff",
            fontSize: 12.5,
            fontWeight: 700,
            cursor: saving ? "default" : "pointer",
            opacity: saving ? 0.7 : 1,
            fontFamily: "Inter,sans-serif",
            whiteSpace: "nowrap",
          }}
        >
          <Rocket size={13} /> {saving === "publish" ? "Publishing…" : "Publish"}
        </button>
      </div>

      {cropSrc && (
        <RectCropper
          t={t}
          src={cropSrc}
          title="Crop thumbnail"
          onCancel={() => setCropSrc("")}
          onApply={(file) => {
            setCropSrc("");
            handleThumbnailChange(file);
          }}
        />
      )}
    </div>
  );
}

/* ============================================================
   PREVIEW MODAL — Eye icon opens this
   ============================================================ */
function PreviewModal({ t, item, onClose }) {
  const [rawUrl, setRawUrl] = useState(null);

  useEffect(() => {
    if (!item) return;
    if (item.videoFileName) {
      let active = true;
      videoService.getWatchNowStreamUrl(item.videoFileName).then((url) => {
        if (active) setRawUrl(url);
      });
      return () => {
        active = false;
      };
    } else {
      setRawUrl(item.externalVideoUrl);
    }
  }, [item]);

  if (!item) return null;

  const parsed = !rawUrl
    ? null
    : item.videoFileName
      ? { type: "video", url: rawUrl }
      : parseVideoUrl(rawUrl);

  const rows = [
    ["Title", item.title],
    ["Person Name", item.personName],
    ["Person Role", item.personRole],
    ["Category", item.category],
    ["Audience", item.audience],
    ["Duration", item.duration],
    [
      "Video Type",
      item.videoType === "LONG" ? "Long Video" : item.videoType === "SHORT" ? "Short" : "Auto",
    ],
    ["Status", item.status === "published" ? "Published" : "Draft"],
  ];

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.6)",
        zIndex: 999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div
        style={{
          width: "min(640px, 100%)",
          maxHeight: "94vh",
          overflowY: "auto",
          background: t.surface,
          borderRadius: 16,
          overflowX: "hidden",
          boxShadow: t.shadowLg,
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            aspectRatio: "16/9",
            background: "#000",
          }}
        >
          {parsed?.type === "video" ? (
            <video
              src={parsed.url}
              controls
              autoPlay
              className="w-full h-full"
              style={{ width: "100%", height: "100%" }}
            />
          ) : parsed ? (
            <iframe
              src={`${parsed.url}${parsed.url.includes("?") ? "&" : "?"}autoplay=1`}
              title={item.personName}
              style={{ width: "100%", height: "100%", border: "none" }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : null}
        </div>
        <div style={{ padding: 18 }}>
          <p
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: t.textFaint,
              margin: "0 0 4px",
              fontFamily: "Inter,sans-serif",
            }}
          >
            Quote
          </p>
          <p
            style={{
              fontSize: 13,
              color: t.textSecondary,
              fontStyle: "italic",
              margin: "0 0 14px",
              fontFamily: "Inter,sans-serif",
              overflowWrap: "anywhere",
            }}
          >
            "{item.quote}"
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: "10px 16px",
              padding: 12,
              borderRadius: 10,
              border: t.innerBorder,
              background: t.innerBg,
            }}
          >
            {rows.map(([label, value]) => (
              <div key={label} style={{ minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: 10.5,
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: t.textFaint,
                    fontFamily: "Inter,sans-serif",
                  }}
                >
                  {label}
                </p>
                <p
                  style={{
                    margin: "2px 0 0",
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: value ? t.textPrimary : t.textFaint,
                    fontFamily: "Inter,sans-serif",
                    overflowWrap: "anywhere",
                  }}
                >
                  {value || "—"}
                </p>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
            <button
              onClick={onClose}
              style={{
                padding: "7px 14px",
                borderRadius: 8,
                border: t.inputBorder,
                background: t.inputBg,
                color: t.textSecondary,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "Inter,sans-serif",
              }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const pageBtn = (t, active, disabled) => ({
  minWidth: 30,
  height: 30,
  padding: "0 8px",
  borderRadius: 7,
  border: active ? "none" : t.inputBorder,
  background: active ? t.accent : t.inputBg,
  color: active ? "#fff" : t.textSecondary,
  fontSize: 12,
  fontWeight: 700,
  cursor: disabled ? "not-allowed" : "pointer",
  opacity: disabled ? 0.45 : 1,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
});

/* ============================================================
   MAIN
   ============================================================ */
export default function AdminWatchNowManagement() {
  const { dark } = useTheme();
  const t = getTokens(dark);

  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({
    totalStories: 0,
    publishedStories: 0,
    draftStories: 0,
    uploadedVideos: 0,
    externalVideos: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, {...} = edit
  const [previewItem, setPreviewItem] = useState(null);
  const [toast, setToast] = useState(null); // { msg, type } | null
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  // "" | "external" | "views" | "likes" (set by the last three stat cards)
  const [cardView, setCardView] = useState("");
  const [loadError, setLoadError] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({ source: "", type: "", category: "" });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const filterRef = useRef(null);
  const toastTimer = useRef(null);

  const dragIndexRef = useRef(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const h = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target))
        setFiltersOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  // real totals from the backend counters (views / likes per story)
  const totals = useMemo(
    () => ({
      views: items.reduce((n, v) => n + (Number(v.views) || 0), 0),
      likes: items.reduce((n, v) => n + (Number(v.likes) || 0), 0),
    }),
    [items],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setStatsLoading(true);
    try {
      const [{ data: list }, { data: statsData }] = await Promise.all([
        videoService.getWatchNowAll(),
        videoService.getWatchNowStats(),
      ]);
      setItems(
        Array.isArray(list)
          ? [...list].sort((a, b) => a.sortOrder - b.sortOrder)
          : [],
      );
      setStats(statsData || stats);
      setLoadError(false);
    } catch (e) {
      console.error("Failed to load WatchNow stories", e);
      setLoadError(true);
    } finally {
      setLoading(false);
      setStatsLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((v) => {
      if (cardView === "external" && !v.externalVideoUrl) return false;
      if ((cardView === "views" || cardView === "likes") && !(Number(v[cardView]) > 0))
        return false;
      const matchesSearch =
        !q ||
        v.quote?.toLowerCase().includes(q) ||
        v.personName?.toLowerCase().includes(q) ||
                v.personRole?.toLowerCase().includes(q) ||
        v.title?.toLowerCase().includes(q) ||
        v.category?.toLowerCase().includes(q);
      const matchesStatus = !statusFilter || v.status === statusFilter;
      const matchesSource =
        !filters.source ||
        (filters.source === "uploaded" ? !!v.videoFileName : !v.videoFileName);
      const matchesType = !filters.type || v.videoType === filters.type;
      const matchesCategory = !filters.category || v.category === filters.category;
      return (
        matchesSearch &&
        matchesStatus &&
        matchesSource &&
        matchesType &&
        matchesCategory
      );
    });
    // highest first for the Views / Likes cards
    if (cardView === "views" || cardView === "likes")
      list.sort((a, b) => Number(b[cardView]) - Number(a[cardView]));
    return list;
  }, [items, search, statusFilter, filters, cardView]);

  const categoriesInUse = useMemo(
    () => [...new Set(items.map((v) => v.category).filter(Boolean))].sort(),
    [items],
  );
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  // ── pagination (client-side over the filtered list) ──
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageOffset = (safePage - 1) * pageSize;
  const paged = filtered.slice(pageOffset, pageOffset + pageSize);
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, filters, pageSize, cardView]);

  const pageNumbers = useMemo(() => {
    const out = [];
    const start = Math.max(1, Math.min(safePage - 2, totalPages - 4));
    const end = Math.min(totalPages, start + 4);
    for (let i = start; i <= end; i++) out.push(i);
    return out;
  }, [safePage, totalPages]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await videoService.deleteWatchNow(deleteTarget.id);
      setItems((prev) => prev.filter((v) => v.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast("Story deleted successfully.");
      loadAll();
    } catch (e) {
      console.error("Delete failed", e);
      setDeleteTarget(null);
      showToast("Could not delete the story. Please try again.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const persistOrder = async (nextItems) => {
    setItems(nextItems);
    try {
      await videoService.reorderWatchNow(nextItems.map((v) => v.id));
    } catch (e) {
      console.error("Reorder failed", e);
      loadAll();
    }
  };

  const handleDrop = (targetIdx) => {
    const from = dragIndexRef.current;
    dragIndexRef.current = null;
    if (from == null || from === targetIdx) return;
    // a views/likes ranking is not the saved order, so don't reorder from it
    if (cardView === "views" || cardView === "likes") return;
    // idx comes from the *filtered* list -> convert to positions in the full list
    const fromId = filtered[from]?.id;
    const toId = filtered[targetIdx]?.id;
    const fromPos = items.findIndex((v) => v.id === fromId);
    const toPos = items.findIndex((v) => v.id === toId);
    if (fromPos < 0 || toPos < 0) return;
    const next = [...items];
    const [moved] = next.splice(fromPos, 1);
    next.splice(toPos, 0, moved);
    persistOrder(next);
  };

  const handleSaved = () => {
    setEditing(null);
    showToast("Story saved successfully.");
    loadAll();
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: dark ? t.pageBg : "#ffffff",
        fontFamily: "Inter,sans-serif",
      }}
    >
      <div
        style={{ width: "100%", boxSizing: "border-box", padding: "0 0 40px" }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 20,
            flexWrap: "wrap",
            gap: 12,
            padding: 24,
            borderRadius: 16,
            border: t.surfaceBorder,
            background: dark ? t.accentSoft : "linear-gradient(90deg,#eef2ff,#f5f3ff)",
          }}
        >
          <div>
            <p
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: t.accent,
                margin: "0 0 4px",
              }}
            >
              WatchNow › Stories
            </p>
            <h1
              style={{
                fontSize: 24,
                fontWeight: 700,
                color: t.textPrimary,
                margin: 0,
              }}
            >
              WatchNow Management
            </h1>
            <p
              style={{ fontSize: 14, color: t.textMuted, margin: "6px 0 0" }}
            >
              Manage video testimonial stories shown on the WatchNow page
            </p>
          </div>
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing({})}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "11px 20px",
                borderRadius: 12,
                border: "none",
                background: "linear-gradient(135deg,#7c3aed,#6d28d9)",
                color: "#fff",
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(124,58,237,0.35)",
              }}
            >
              <Plus size={14} /> Add Story
            </button>
          )}
        </div>

        {/* Stats */}
        <div style={{ marginBottom: 18 }}>
          <StatsBar
            t={t}
            stats={stats}
            loading={statsLoading || loadError}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            cardView={cardView}
            setCardView={setCardView}
            totalViews={totals.views}
            totalLikes={totals.likes}
          />
        </div>

        {editing && (
          <StoryEditor
            t={t}
            initial={editing}
            onCancel={() => setEditing(null)}
            onSaved={handleSaved}
          />
        )}

        {/* Search + filter row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 20,
            padding: 16,
            borderRadius: 16,
            border: t.surfaceBorder,
            background: t.surface,
          }}
        >
          <div
            style={{ position: "relative", flex: "1 1 220px", minWidth: 220 }}
          >
            <Search
              size={14}
              color={t.textFaint}
              style={{
                position: "absolute",
                left: 12,
                top: "50%",
                transform: "translateY(-50%)",
              }}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by quote, name, or role…"
              style={{ ...getInputStyle(t), paddingLeft: 36, height: 42, borderRadius: 999, fontSize: 14 }}
            />
          </div>
          <div ref={filterRef} style={{ position: "relative", flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-haspopup="dialog"
              aria-expanded={filtersOpen}
              title="Filter stories"
              style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                border: activeFilterCount ? `1px solid ${t.accent}` : t.inputBorder,
                background: activeFilterCount ? t.accentSoft : t.inputBg,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                position: "relative",
              }}
            >
              <SlidersHorizontal size={14} color={activeFilterCount ? t.accent : t.textMuted} />
              {activeFilterCount > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: -6,
                    right: -6,
                    minWidth: 16,
                    height: 16,
                    padding: "0 4px",
                    borderRadius: 999,
                    background: t.accent,
                    color: "#fff",
                    fontSize: 10,
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {activeFilterCount}
                </span>
              )}
            </button>
            {filtersOpen && (
              <div
                role="dialog"
                aria-label="Filter stories"
                style={{
                  position: "absolute",
                  top: "calc(100% + 8px)",
                  left: 0,
                  zIndex: 60,
                  width: 260,
                  padding: 14,
                  background: t.surface,
                  border: t.surfaceBorder,
                  borderRadius: 12,
                  boxShadow: t.shadowLg,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                {[
                  {
                    key: "source",
                    label: "Video Source",
                    options: [
                      ["", "All sources"],
                      ["uploaded", "Uploaded file"],
                      ["external", "External link"],
                    ],
                  },
                  {
                    key: "type",
                    label: "Video Type",
                    options: [
                      ["", "All types"],
                      ["LONG", "Long Video"],
                      ["SHORT", "Short"],
                    ],
                  },
                  {
                    key: "category",
                    label: "Category",
                    options: [["", "All categories"], ...categoriesInUse.map((c) => [c, c])],
                  },
                ].map((f) => (
                  <div key={f.key}>
                    <label
                      style={{
                        display: "block",
                        fontSize: 10.5,
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        color: t.textMuted,
                        marginBottom: 5,
                      }}
                    >
                      {f.label}
                    </label>
                    <select
                      value={filters[f.key]}
                      onChange={(e) => setFilters((p) => ({ ...p, [f.key]: e.target.value }))}
                      style={{ ...getInputStyle(t), cursor: "pointer" }}
                    >
                      {f.options.map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    disabled={!activeFilterCount}
                    onClick={() => setFilters({ source: "", type: "", category: "" })}
                    style={{
                      flex: 1,
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: t.inputBorder,
                      background: t.inputBg,
                      color: t.textSecondary,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: activeFilterCount ? "pointer" : "default",
                      opacity: activeFilterCount ? 1 : 0.5,
                    }}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    style={{
                      flex: 1,
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "none",
                      background: t.accent,
                      color: "#fff",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              ...getInputStyle(t),
              height: 38,
              width: 150,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <option value="">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: t.textFaint,
              whiteSpace: "nowrap",
            }}
          >
            {filtered.length} result{filtered.length === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            onClick={loadAll}
            title="Refresh views & likes"
            style={{
              width: 38,
              height: 38,
              borderRadius: 8,
              border: t.inputBorder,
              background: t.inputBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <RefreshCw size={14} color={t.textMuted} />
          </button>
        </div>

        {/* Table */}
        <div
          style={{
            background: t.surface,
            border: t.surfaceBorder,
            borderRadius: 16,
            overflow: "hidden",
          }}
        >
          {loading ? (
            <div
              style={{ display: "flex", justifyContent: "center", padding: 60 }}
            >
              <Loader
                size={18}
                color={t.textMuted}
                style={{ animation: "spin 1s linear infinite" }}
              />
            </div>
          ) : loadError ? (
            <div style={{ textAlign: "center", padding: "50px 16px" }}>
              <AlertTriangle size={22} color="#dc2626" style={{ margin: "0 auto 10px" }} />
              <p style={{ fontSize: 13, fontWeight: 700, color: t.textPrimary, margin: "0 0 3px" }}>
                Couldn't load stories
              </p>
              <p style={{ fontSize: 12, color: t.textMuted, margin: "0 0 14px" }}>
                Your stories are safe. Check your connection or sign in again, then retry.
              </p>
              <button
                type="button"
                onClick={loadAll}
                style={{
                  padding: "8px 16px",
                  borderRadius: 8,
                  border: "none",
                  background: t.accent,
                  color: "#fff",
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Retry
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: "center", padding: "50px 16px" }}>
              <Quote
                size={20}
                color={t.textFaint}
                style={{ margin: "0 auto 10px" }}
              />
              <p
                style={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: t.textPrimary,
                  margin: "0 0 3px",
                }}
              >
                {items.length === 0
                  ? "No stories yet"
                  : "No stories match your filters"}
              </p>
              <p style={{ fontSize: 11.5, color: t.textMuted, margin: 0 }}>
                {items.length === 0
                  ? 'Click "Add Story" to create your first WatchNow testimonial.'
                  : "Try clearing the search or status filter."}
              </p>
            </div>
          ) : (
            <>
              <div className="wn-scroll">
              <div className="wn-table">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "28px 44px 64px 2fr 1.2fr 100px 72px 72px 90px 140px 100px",
                  gap: 12,
                  padding: "10px 16px",
                  borderBottom: t.surfaceBorder,
                  background: t.innerBg,
                }}
              >
                {[
                  "",
                  "S.NO",
                  "THUMB",
                  "QUOTE",
                  "PERSON",
                  "SOURCE",
                  "VIEWS",
                  "LIKES",
                  "STATUS",
                  "CREATED",
                  "ACTIONS",
                ].map((h) => (
                  <span
                    key={h}
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      letterSpacing: "0.06em",
                      color: t.textFaint,
                      textTransform: "uppercase",
                    }}
                  >
                    {h}
                  </span>
                ))}
              </div>
              {paged.map((item, idx) => (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => (dragIndexRef.current = pageOffset + idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(pageOffset + idx)}
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "28px 44px 64px 2fr 1.2fr 100px 72px 72px 90px 140px 100px",
                    gap: 12,
                    alignItems: "center",
                    padding: "10px 16px",
                    borderBottom:
                      idx < paged.length - 1 ? t.surfaceBorder : "none",
                    cursor: "grab",
                  }}
                >
                  <GripVertical size={14} color={t.textFaint} />
                  <span
                    style={{ fontSize: 12.5, fontWeight: 600, color: t.textMuted }}
                  >
                    {pageOffset + idx + 1}
                  </span>
                  {isShortsUrl(item.externalVideoUrl) &&
                  /ytimg\.com|img\.youtube\.com/.test(item.thumbnail || "") ? (
                    <ShortsThumb
                      url={item.externalVideoUrl}
                      style={{
                        width: 64,
                        height: 36,
                        borderRadius: 6,
                        background: t.innerBg,
                      }}
                    />
                  ) : (
                    <AdminThumb
                      thumbnail={item.thumbnail}
                      style={{
                        width: 64,
                        height: 36,
                        borderRadius: 6,
                        objectFit: "cover",
                        background: t.innerBg,
                      }}
                    />
                  )}
                  <span
                    style={{
                      fontSize: 12.5,
                      color: t.textSecondary,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                    title={item.quote}
                  >
                    "{item.quote}"
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <p
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: t.textPrimary,
                        margin: 0,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {item.personName}
                    </p>
                    <p
                      style={{
                        fontSize: 11,
                        color: t.textMuted,
                        margin: "2px 0 0",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {item.personRole}
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      color: t.textMuted,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    {item.videoFileName ? (
                      <Upload size={11} />
                    ) : (
                      <LinkIcon size={11} />
                    )}
                    {item.videoFileName ? "Uploaded" : "External"}
                  </span>
                  <span
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: t.textSecondary,
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                    title="Total views"
                  >
                    <Eye size={12} color={t.textMuted} />
                    {(Number(item.views) || 0).toLocaleString("en-IN")}
                  </span>
                  <span
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: t.textSecondary,
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                    title="Total likes"
                  >
                    <Heart size={12} color="#ef4444" />
                    {(Number(item.likes) || 0).toLocaleString("en-IN")}
                  </span>
                  <StatusBadge status={item.status} dark={dark} />
                  <span style={{ fontSize: 11, color: t.textFaint }}>
                    {formatDate(item.createdAt)}
                  </span>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <button
                      onClick={() => setPreviewItem(item)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 6,
                        border: t.inputBorder,
                        background: t.inputBg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                      }}
                    >
                      <Eye size={12} color={t.textMuted} />
                    </button>
                    <button
                      onClick={() => setEditing(item)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 6,
                        border: t.inputBorder,
                        background: t.inputBg,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                      }}
                    >
                      <Edit2 size={12} color={t.textMuted} />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(item)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 6,
                        border: dark
                          ? "1px solid rgba(248,113,113,0.3)"
                          : "1px solid #fecaca",
                        background: dark ? "rgba(239,68,68,0.12)" : "#fef2f2",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                      }}
                    >
                      <Trash2 size={12} color={dark ? "#f87171" : "#dc2626"} />
                    </button>
                  </div>
                </div>
              ))}
              </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                  padding: "10px 16px",
                  borderTop: t.surfaceBorder,
                  background: t.innerBg,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 12, color: t.textMuted }}>
                    Showing{" "}
                    <strong style={{ color: t.textSecondary }}>
                      {pageOffset + 1}–{Math.min(pageOffset + pageSize, filtered.length)}
                    </strong>{" "}
                    of <strong style={{ color: t.textSecondary }}>{filtered.length}</strong>
                  </span>
                  <label style={{ fontSize: 12, color: t.textMuted, display: "flex", alignItems: "center", gap: 6 }}>
                    Rows per page
                    <select
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value))}
                      style={{ ...getInputStyle(t), width: 70, padding: "5px 8px", cursor: "pointer" }}
                    >
                      {[10, 20, 50].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {totalPages > 1 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <button
                      type="button"
                      onClick={() => setPage(safePage - 1)}
                      disabled={safePage === 1}
                      aria-label="Previous page"
                      style={pageBtn(t, false, safePage === 1)}
                    >
                      <ChevronLeft size={14} />
                    </button>
                    {pageNumbers.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPage(p)}
                        aria-current={p === safePage ? "page" : undefined}
                        style={pageBtn(t, p === safePage, false)}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPage(safePage + 1)}
                      disabled={safePage === totalPages}
                      aria-label="Next page"
                      style={pageBtn(t, false, safePage === totalPages)}
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: "fixed",
            right: 20,
            bottom: 20,
            zIndex: 1200,
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "11px 16px",
            borderRadius: 12,
            color: "#fff",
            background: toast.type === "error" ? "#dc2626" : "#16a34a",
            boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
            fontSize: 13,
            fontWeight: 600,
            fontFamily: "Inter,sans-serif",
            maxWidth: "calc(100vw - 40px)",
          }}
        >
          {toast.type === "error" ? <AlertTriangle size={15} /> : <CheckCircle size={15} />}
          {toast.msg}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss"
            style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", display: "flex", opacity: 0.8 }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {deleteTarget && (
        <ConfirmModal
          t={t}
          title="Delete this story?"
          message={`"${deleteTarget.personName || "This story"}" will be removed from the WatchNow page. This cannot be undone.`}
          confirmLabel="Yes, Delete"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {previewItem && (
        <PreviewModal
          t={t}
          item={previewItem}
          onClose={() => setPreviewItem(null)}
        />
      )}

      <style>{`
        .wn-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
        .wn-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .wn-table { min-width: 1040px; }
        @media (max-width: 1100px) { .wn-editor { grid-template-columns: minmax(0, 1fr) !important; } }
        @media (max-width: 600px) {
          .wn-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
          .wn-pair { grid-template-columns: minmax(0, 1fr) !important; }
        }
        @media (max-width: 360px) { .wn-stats { grid-template-columns: minmax(0, 1fr); } }
        /* stops iPhone zooming in when a field is focused */
        @media (max-width: 600px) { input, select, textarea { font-size: 16px !important; } }
      `}</style>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } @keyframes wnIndeterminate { 0% { margin-left: -40%; } 100% { margin-left: 100%; } }`}</style>
    </div>
  );
}