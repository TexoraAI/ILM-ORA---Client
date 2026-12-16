"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "@/lib/routerCompat";
import {
  ArrowLeft,
  Download,
  RefreshCw,
  Copy,
  MessageCircle,
  Layers,
  CalendarRange,
  TrendingUp,
  Info,
  AlertCircle,
  Loader2,
  Route,
  Pencil,
  Trash2,
  FileText,
} from "lucide-react";
import roadmapService from "../../services/roadmapService";
import { getRoleConfig, formatPathType, formatDuration, clampPct } from "./constants";
import RoadmapEditModal from "./RoadmapEditModal";
import { ConfirmModal } from "./RuDialogs";
import { ruAccentStyle, useRuToast, useRuDarkRef } from "./RuToast";
import StatCard from "./StatCard";
import ModuleTree from "./ModuleTree";
import MentorPanel from "./MentorPanel";
import "./roadmapUpgraded.css";

/**
 * GET /api/roadmap-upgraded/{id} + per-roadmap actions:
 *   complete resource, regenerate remaining, clone (trainer), export PDF,
 *   AI mentor.
 *
 * Props:
 *   role   - "student" | "trainer" | "admin" | "superadmin"
 *   isDark - optional boolean from the app theme; omit to auto-detect
 */
export default function RoadmapUpgradedDetail({ role, isDark }) {
  const cfg = getRoleConfig(role);
  const scopeRef = useRuDarkRef(isDark);
    const params = useParams();
  const navigate = useNavigate();
  // Inside the shell there is no route param: read the id from the URL.
  const id =
    params?.id ||
    (typeof window !== "undefined"
      ? window.location.pathname.split("/").filter(Boolean).pop()
      : undefined);
  const go = (path) =>
    role === "superadmin" ? navigate(path) : window.history.pushState(null, "", path);
  const { showToast, ToastEl } = useRuToast();

  const [roadmap, setRoadmap] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(""); // "" | "export" | "exportDoc" | "regenerate" | "clone" | "delete"
  const [mentorOpen, setMentorOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // FIX: a slow response for a previous :id could overwrite the current
  // one (e.g. right after "Clone" navigates to the new id).
  const load = useCallback(() => {
    let cancelled = false;
    roadmapService
      .getRoadmapById(id)
      .then((data) => !cancelled && setRoadmap(data))
      .catch((err) => !cancelled && setError(err?.message || "Couldn't load this roadmap."));
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    setRoadmap(null);
    setError("");
    setMentorOpen(false);
    return load();
  }, [load]);

  // Returns true on success so callers (e.g. the quiz) can react to failures.
  async function handleCompleteResource(resourceId, quizScore) {
    try {
      const updated = await roadmapService.markResourceComplete(resourceId, quizScore);
      if (!mountedRef.current) return true;
      if (updated) setRoadmap(updated);
      showToast("Marked complete");
      return true;
    } catch (err) {
      showToast(err?.message || "Couldn't update that resource.");
      return false;
    }
  }

  async function handleRegenerate() {
    if (busy) return;
    setBusy("regenerate");
    showToast("Re-ranking remaining modules…");
    try {
      const updated = await roadmapService.regenerateRemainingModules(id);
      if (!mountedRef.current) return;
      if (updated) setRoadmap(updated);
      showToast("Remaining modules regenerated");
    } catch (err) {
      showToast(err?.message || "Couldn't regenerate this roadmap.");
    } finally {
      if (mountedRef.current) setBusy("");
    }
  }

  async function handleClone() {
    if (busy) return;
    setBusy("clone");
    try {
      const clone = await roadmapService.cloneAsTemplate(id);
      showToast("Cloned — new template created in your dashboard");
          if (clone?.id != null) go(`${cfg.basePath}/${clone.id}`);
    } catch (err) {
      showToast(err?.message || "Couldn't clone this roadmap.");
    } finally {
      if (mountedRef.current) setBusy("");
    }
  }

  async function handleExport() {
    if (busy) return;
    setBusy("export");
    try {
      const blob = await roadmapService.exportRoadmapPdfBlob(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName = (roadmap?.targetRole || "roadmap").replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "") || "roadmap";
      a.download = `${safeName}.pdf`;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      // FIX: revoking synchronously cancels the download in Firefox/Safari.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      showToast("Roadmap PDF downloaded");
    } catch (err) {
      showToast(err?.message || "Couldn't export this roadmap.");
    } finally {
      if (mountedRef.current) setBusy("");
    }
  }

  async function handleExportDoc() {
    if (busy) return;
    setBusy("exportDoc");
    try {
      const blob = await roadmapService.exportRoadmapDocxBlob(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName = (roadmap?.targetRole || "roadmap").replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "") || "roadmap";
      a.download = `${safeName}.docx`;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      showToast("Roadmap document downloaded");
    } catch (err) {
      showToast(err?.message || "Couldn't export this roadmap as a document.");
    } finally {
      if (mountedRef.current) setBusy("");
    }
  }

  async function handleDelete() {
    if (busy) return;
    setBusy("delete");
    try {
      await roadmapService.deleteRoadmap(id);
      showToast("Roadmap deleted");
      go(cfg.basePath);
    } catch (err) {
      showToast(err?.message || "Couldn't delete this roadmap.");
      if (mountedRef.current) {
        setBusy("");
        setDeleteOpen(false);
      }
    }
  }

  // Any module/topic/resource edit returns the full updated roadmap; fall back to a reload.
  function handleRoadmapChanged(updated) {
    if (updated && updated.id != null) setRoadmap(updated);
    else load();
  }

  function handleLockedClick(moduleTitle) {
    showToast(`Locked — finish the module before "${moduleTitle}" first`);
  }

  const backBtn = (
        <button type="button" className="ru-btn ru-btn-ghost" onClick={() => go(cfg.basePath)}>
      <ArrowLeft size={16} /> Back to your roadmaps
    </button>
  );

  if (error) {
    return (
      <div className="ru-scope" ref={scopeRef} style={ruAccentStyle(cfg)}>
        <div className="ru-stage">
          <div className="ru-error" role="alert">
            <AlertCircle size={18} /> <span>{error}</span>
          </div>
          <div>{backBtn}</div>
        </div>
      </div>
    );
  }

  if (!roadmap) {
    return (
      <div className="ru-scope" ref={scopeRef} style={ruAccentStyle(cfg)}>
        <div className="ru-stage">
          <div className="ru-loading">
            <Loader2 size={18} className="ru-spin" /> Loading roadmap…
          </div>
        </div>
      </div>
    );
  }

  const modules = roadmap.modules || [];
  const totalModules = roadmap.totalModules ?? modules.length;
  const completion = clampPct(roadmap.completionPercent);
  const currentModule = modules.find((m) => (m.progressPercent ?? 0) < 100 && !m.locked);
  const contextLabel = currentModule
    ? `Currently on Module ${(currentModule.orderIndex ?? modules.indexOf(currentModule)) + 1} — ${currentModule.title}`
    : undefined;

  return (
    <div className="ru-scope" ref={scopeRef} style={ruAccentStyle(cfg)}>
      <div className="ru-stage">
        <div>
                    <button type="button" className="ru-link-btn" onClick={() => go(cfg.basePath)} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: ".86rem" }}>
            <ArrowLeft size={15} /> Your roadmaps
          </button>
        </div>

        <section className="ru-hero">
          <div className="ru-hero-main">
            <span className="ru-eyebrow"><Route size={13} /> Curated learning path · owned by you</span>
            <h1>{roadmap.targetRole || "Untitled roadmap"}</h1>
            <p className="ru-lede">
              {formatPathType(roadmap.pathType)}
              {roadmap.domain ? ` · ${roadmap.domain}` : ""} · {totalModules} modules · {formatDuration(roadmap)}
            </p>
          </div>
        </section>

        <div className="ru-stat-row">
          <StatCard icon={Layers} tone="purple" value={totalModules} label="Modules" />
          <StatCard icon={CalendarRange} tone="orange" value={roadmap.durationValue ?? roadmap.totalWeeks ?? "—"} label={roadmap.durationUnit ? String(roadmap.durationUnit).charAt(0) + String(roadmap.durationUnit).slice(1).toLowerCase() : "Weeks"} />
          <StatCard icon={TrendingUp} tone="green" value={`${completion}%`} label="Complete" hint={completion >= 100 ? "All done" : "Keep going"} />
        </div>

        <div className="ru-tool-row">
          {/* FIX: Export wasn't disabled while another action was running */}
          <button type="button" className="ru-tool-btn" disabled={!!busy} onClick={handleExport}>
            {busy === "export" ? <Loader2 size={15} className="ru-spin" /> : <Download size={15} />} Export as PDF
          </button>
          <button type="button" className="ru-tool-btn" disabled={!!busy} onClick={handleExportDoc}>
            {busy === "exportDoc" ? <Loader2 size={15} className="ru-spin" /> : <FileText size={15} />} Export as DOC
          </button>
          <button type="button" className="ru-tool-btn" disabled={!!busy} onClick={() => setEditOpen(true)}>
            <Pencil size={15} /> Edit roadmap
          </button>
          <button type="button" className="ru-tool-btn ru-tool-danger" disabled={!!busy} onClick={() => setDeleteOpen(true)}>
            <Trash2 size={15} /> Delete roadmap
          </button>
          <button type="button" className="ru-tool-btn" disabled={!!busy} onClick={handleRegenerate}>
            <RefreshCw size={15} className={busy === "regenerate" ? "ru-spin" : undefined} /> Regenerate remaining modules
          </button>
          {cfg.canClone && (
            <button type="button" className="ru-tool-btn" disabled={!!busy} onClick={handleClone}>
              {busy === "clone" ? <Loader2 size={15} className="ru-spin" /> : <Copy size={15} />} Clone as new batch template
            </button>
          )}
          <button type="button" className="ru-tool-btn primary" onClick={() => setMentorOpen(true)}>
            <MessageCircle size={15} /> Ask AI Mentor
          </button>
        </div>

        <div>
          {/* key forces a fresh tree (open module/topic state) per roadmap */}
          <ModuleTree
            key={roadmap.id}
            modules={modules}
            onCompleteResource={handleCompleteResource}
            onLockedClick={handleLockedClick}
            editable
            roadmapId={roadmap.id}
            onChanged={handleRoadmapChanged}
            showToast={showToast}
          />
        </div>

        <div className="ru-note">
          <Info size={18} />
          <div>
            <b>Adaptive:</b> completing resources unlocks the next module automatically once the current one hits 100%.
          </div>
        </div>
      </div>

      {editOpen && (
        <RoadmapEditModal
          roadmap={roadmap}
          showToast={showToast}
          onClose={() => setEditOpen(false)}
          onSaved={(updated) => {
            setEditOpen(false);
            setRoadmap((prev) => ({ ...prev, ...updated }));
          }}
        />
      )}
      {deleteOpen && (
        <ConfirmModal
          title="Delete roadmap?"
          message={`“${roadmap.targetRole || "Untitled roadmap"}” and all of its modules, topics and progress will be permanently deleted. This can't be undone.`}
          confirmLabel="Delete roadmap"
          busy={busy === "delete"}
          onConfirm={handleDelete}
          onClose={() => busy !== "delete" && setDeleteOpen(false)}
        />
      )}

      <MentorPanel
        open={mentorOpen}
        onClose={() => setMentorOpen(false)}
        syllabusId={roadmap.id}
        roadmapTitle={roadmap.targetRole}
        contextLabel={contextLabel}
      />
      {ToastEl}
    </div>
  );
}
