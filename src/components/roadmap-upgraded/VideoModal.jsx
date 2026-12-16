"use client";

import { Check, Loader2 } from "lucide-react";
import RuModal from "./RuModal";

/**
 * YouTube video inline in a modal + explicit "Mark done".
 * Props: title, videoId (bare id = resource.sourceUrl), completed, pending, onComplete, onClose
 */
export default function VideoModal({ title, videoId, fileUrl, completed, pending, onComplete, onClose }) {
  // FIX: guard against odd characters in the id breaking the embed URL.
  const safeId = videoId ? encodeURIComponent(String(videoId).trim()) : "";

  const footer = safeId || fileUrl ? (
    completed ? (
      <span className="ru-res-check" style={{ padding: "8px 14px" }}><Check size={14} /> Done</span>
    ) : (
      <button type="button" className="ru-btn ru-btn-primary" disabled={pending} onClick={onComplete}>
        {pending ? <><Loader2 size={16} className="ru-spin" /> Saving…</> : <><Check size={16} /> Mark done</>}
      </button>
    )
  ) : null;

  return (
    <RuModal title={title} onClose={onClose} width={820} footer={footer}>
      {fileUrl && !safeId ? (
        <video controls style={{ width: "100%", maxHeight: "70vh", background: "#000", borderRadius: 12 }} src={fileUrl} />
      ) : !safeId ? (
        <div className="ru-mh-sub">This video couldn't be loaded. Try regenerating the roadmap.</div>
      ) : (
        <div className="ru-video-frame">
          <iframe
            src={`https://www.youtube.com/embed/${safeId}`}
            title={title || "Video"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}
    </RuModal>
  );
}
