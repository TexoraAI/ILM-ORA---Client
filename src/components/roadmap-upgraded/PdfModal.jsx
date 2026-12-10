"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, ExternalLink } from "lucide-react";
import roadmapService from "../../services/roadmapService";
import RuModal from "./RuModal";

/**
 * Fetches the generated PDF (GET /resource/{id}/pdf) as a blob and shows it
 * inline, with an explicit "Mark done".
 * Props: resourceId, title, completed, pending, onComplete, onClose
 */
export default function PdfModal({ resourceId, title, completed, pending, onComplete, onClose }) {
  const [objectUrl, setObjectUrl] = useState(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let localUrl = null;
    setObjectUrl(null);

    async function load() {
      setLoading(true);
      setError(false);
      try {
        const blob = await roadmapService.getResourcePdfBlob(resourceId);
        if (cancelled) return;
        localUrl = URL.createObjectURL(blob);
        setObjectUrl(localUrl);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (resourceId != null) load();
    else {
      setError(true);
      setLoading(false);
    }
    return () => {
      cancelled = true;
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [resourceId]);

  const ready = !loading && !error && objectUrl;

  const footer = ready ? (
    <>
      {/* FIX: iOS Safari / many Android browsers can't render a PDF inside
          an iframe — this gives phones a way to actually read it. */}
      <a className="ru-btn ru-btn-ghost" href={objectUrl} target="_blank" rel="noopener noreferrer">
        <ExternalLink size={16} /> Open in new tab
      </a>
      {completed ? (
        <span className="ru-res-check" style={{ padding: "8px 14px" }}><Check size={14} /> Done</span>
      ) : (
        <button type="button" className="ru-btn ru-btn-primary" disabled={pending} onClick={onComplete}>
          {pending ? <><Loader2 size={16} className="ru-spin" /> Saving…</> : <><Check size={16} /> Mark done</>}
        </button>
      )}
    </>
  ) : null;

  return (
    <RuModal title={title} onClose={onClose} width={900} tall footer={footer}>
      {loading ? (
        <div className="ru-loading"><Loader2 size={18} className="ru-spin" /> Loading document…</div>
      ) : !ready ? (
        <div className="ru-mh-sub">This document couldn't be loaded. Try regenerating the roadmap.</div>
      ) : (
        <iframe className="ru-pdf-frame" src={objectUrl} title={title || "Document"} />
      )}
    </RuModal>
  );
}
