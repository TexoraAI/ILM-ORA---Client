"use client";

import { useMemo, useState } from "react";
import {
  Lock,
  Check,
  ChevronDown,
  ChevronRight,
  PlayCircle,
  FileText,
  BookOpen,
  ListChecks,
  ExternalLink,
  Loader2,
  Circle,
} from "lucide-react";
import { RESOURCE_ICON, clampPct } from "./constants";
import QuizModal from "./QuizModal";
import VideoModal from "./VideoModal";
import ArticleModal from "./ArticleModal";
import PdfModal from "./PdfModal";

const TYPE_META = {
  VIDEO: { Icon: PlayCircle, tone: "pink" },
  ARTICLE: { Icon: FileText, tone: "blue" },
  PDF: { Icon: BookOpen, tone: "orange" },
  QUIZ: { Icon: ListChecks, tone: "green" },
};

/**
 * Renders modules[] -> topics[] -> resources[] from a
 * RoadmapUpgradedResponseDto. How each resource opens/completes is
 * unchanged; only the presentation and the bugs listed below changed.
 *
 * Props:
 *   modules            - RoadmapUpgradedModuleDto[]
 *   onCompleteResource - (resourceId, quizScoreOrNull) => Promise<boolean?>
 *   onLockedClick      - (moduleTitle) => void
 */
export default function ModuleTree({ modules, onCompleteResource, onLockedClick }) {
  const [openIndex, setOpenIndex] = useState(() => {
    const firstUnlocked = (modules || []).findIndex((m) => !m.locked);
    return firstUnlocked === -1 ? 0 : firstUnlocked;
  });
  const [openTopics, setOpenTopics] = useState(() => new Set());
  const [pendingId, setPendingId] = useState(null);
  // FIX: store only the id of the open resource and read the resource from
  // the latest `modules`. Previously the modal kept a stale snapshot, so
  // after "Mark done" the modal still showed the button (and allowed a
  // second complete call) instead of "Done".
  const [active, setActive] = useState(null); // { kind: "quiz"|"video"|"article"|"pdf", id }

  const resourceById = useMemo(() => {
    const map = new Map();
    (modules || []).forEach((m) =>
      (m.topics || []).forEach((t) => (t.resources || []).forEach((r) => map.set(r.id, r))),
    );
    return map;
  }, [modules]);

  const activeRes = active ? resourceById.get(active.id) : null;

  if (!modules || modules.length === 0) {
    return <div className="ru-empty-state">No modules yet.</div>;
  }

  async function complete(resourceId, quizScore = null) {
    // FIX: ignore repeat clicks while a save is already in flight.
    if (pendingId != null) return false;
    setPendingId(resourceId);
    try {
      const ok = await onCompleteResource(resourceId, quizScore);
      return ok !== false;
    } finally {
      setPendingId(null);
    }
  }

  function toggleTopic(key) {
    setOpenTopics((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const open = (kind, r) => setActive({ kind, id: r.id });

  function renderResourceRow(r) {
    const isDone = !!r.completed;
    const isQuiz = r.type === "QUIZ";
    const isVideo = r.type === "VIDEO";
    const isPlayableVideo = isVideo && !!r.sourceUrl;
    const isArticle = r.type === "ARTICLE";
    const isReadableArticle = isArticle && !!r.contentBody;
    const isPdf = r.type === "PDF";
    const isReadablePdf = isPdf && !!r.hasPdf;
    const isPending = pendingId === r.id;
    const meta = TYPE_META[r.type];

    let titleContent;
    if (isQuiz && !isDone) {
      titleContent = r.title;
    } else if (isPlayableVideo) {
      titleContent = <button type="button" className="ru-link-btn" onClick={() => open("video", r)}>{r.title}</button>;
    } else if (isReadableArticle) {
      titleContent = <button type="button" className="ru-link-btn" onClick={() => open("article", r)}>{r.title}</button>;
    } else if (isReadablePdf) {
      titleContent = <button type="button" className="ru-link-btn" onClick={() => open("pdf", r)}>{r.title}</button>;
    } else if (!isVideo && !isArticle && !isPdf && r.sourceUrl) {
      titleContent = (
        <a className="ru-link-btn" href={r.sourceUrl} target="_blank" rel="noopener noreferrer">
          {r.title} <ExternalLink size={12} style={{ verticalAlign: "-1px" }} />
        </a>
      );
    } else if (isVideo) {
      titleContent = (
        <span style={{ color: "var(--ru-muted)" }}>
          {r.title} <em style={{ fontSize: ".78rem" }}>(video unavailable)</em>
        </span>
      );
    } else {
      titleContent = r.title;
    }

    const spinner = <Loader2 size={14} className="ru-spin" />;
    let actionContent;
    if (isDone) {
      actionContent = (
        <>
          <span className="ru-res-check"><Check size={12} /> Done</span>
          {(isPlayableVideo || isReadableArticle || isReadablePdf) && (
            <button
              type="button"
              className="ru-tool-btn"
              onClick={() => open(isPlayableVideo ? "video" : isReadableArticle ? "article" : "pdf", r)}
            >
              {isPlayableVideo ? "Watch again" : isReadableArticle ? "Read again" : "View again"}
            </button>
          )}
        </>
      );
    } else if (isQuiz) {
      actionContent = (
        <button
          type="button"
          className="ru-tool-btn"
          disabled={isPending || !r.quizContentJson}
          onClick={() => open("quiz", r)}
          title={!r.quizContentJson ? "Quiz content unavailable for this resource" : undefined}
        >
          {isPending ? <>{spinner} Saving…</> : "Take Quiz"}
        </button>
      );
    } else if (isPlayableVideo || isReadableArticle || isReadablePdf) {
      const kind = isPlayableVideo ? "video" : isReadableArticle ? "article" : "pdf";
      actionContent = (
        <button type="button" className="ru-tool-btn" disabled={isPending} onClick={() => open(kind, r)}>
          {isPending ? <>{spinner} Saving…</> : isPlayableVideo ? "Watch" : isReadableArticle ? "Read" : "View"}
        </button>
      );
    } else {
      actionContent = (
        <button type="button" className="ru-tool-btn" disabled={isPending} onClick={() => complete(r.id)}>
          {isPending ? <>{spinner} Saving…</> : <><Circle size={13} /> Mark done</>}
        </button>
      );
    }

    return (
      <div key={r.id} className={`ru-res-row${isDone ? " done" : ""}`}>
        <div className="ru-res-main">
          <span className={`ru-tile sm ru-tone-${meta?.tone || "gray"} ru-res-icon`}>
            {meta ? <meta.Icon size={16} /> : RESOURCE_ICON[r.type] || "•"}
          </span>
          <div className="ru-res-info">
            <div className="ru-res-title">{titleContent}</div>
            <div className="ru-res-meta">
              <span className="ru-res-type">{r.type?.toLowerCase() || "resource"}</span>
              {r.durationOrLength && <span>{r.durationOrLength}</span>}
              {isQuiz && isDone && r.quizScore != null && <span className="ru-res-score">Score: {r.quizScore}%</span>}
            </div>
          </div>
        </div>
        <div className="ru-res-actions">{actionContent}</div>
      </div>
    );
  }

  return (
    <div>
      {modules.map((m, i) => {
        const isOpen = openIndex === i && !m.locked;
        const isLocked = !!m.locked;
        const progress = clampPct(m.progressPercent);
        const topics = m.topics || [];
        const bodyId = `ru-mod-body-${m.id ?? i}`;

        return (
          <div key={m.id ?? i} className={`ru-module${isOpen ? " open" : ""}`}>
            <button
              type="button"
              className={`ru-module-head${isLocked ? " locked" : ""}`}
              aria-expanded={isLocked ? undefined : isOpen}
              aria-controls={isLocked ? undefined : bodyId}
              aria-disabled={isLocked || undefined}
              onClick={() => (isLocked ? onLockedClick?.(m.title) : setOpenIndex(isOpen ? -1 : i))}
            >
              <div className="ru-mh-left">
                <div className={`ru-m-num${isLocked ? " locked" : progress >= 100 ? " done" : ""}`}>
                  {isLocked ? <Lock size={15} /> : progress >= 100 ? <Check size={16} /> : (m.orderIndex ?? i) + 1}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div className="ru-mh-title">{m.title}</div>
                  <div className="ru-mh-sub">
                    {isLocked
                      ? `Unlocks after Module ${m.orderIndex ?? i}`
                      : `${topics.length} topic${topics.length === 1 ? "" : "s"}`}
                  </div>
                </div>
              </div>
              <div className="ru-mh-right">
                <div className="ru-progress-bar" aria-hidden="true">
                  <div className={`ru-progress-fill${progress >= 100 ? " full" : ""}`} style={{ width: `${progress}%` }} />
                </div>
                <span className="ru-pct">{progress}%</span>
                {isLocked ? <Lock size={16} color="var(--ru-muted)" /> : <ChevronDown size={18} className="ru-chevron" />}
              </div>
            </button>

            {isOpen && (
              <div className="ru-module-body" id={bodyId}>
                {topics.map((t, ti) => {
                  const topicKey = `${m.id ?? i}-${t.id ?? ti}`;
                  const topicOpen = openTopics.has(topicKey);
                  const topicProgress = clampPct(t.progressPercent);
                  const resources = t.resources || [];
                  const topicBodyId = `ru-topic-${topicKey}`;

                  return (
                    <div key={t.id ?? ti} className={`ru-topic${topicOpen ? " open" : ""}`}>
                      <button
                        type="button"
                        className="ru-topic-head"
                        aria-expanded={topicOpen}
                        aria-controls={topicBodyId}
                        onClick={() => toggleTopic(topicKey)}
                      >
                        <div className="ru-topic-left">
                          <span className="ru-topic-caret"><ChevronRight size={16} /></span>
                          <span className="ru-topic-title">{t.title}</span>
                          <span className="ru-topic-count">
                            {resources.length} resource{resources.length === 1 ? "" : "s"}
                          </span>
                        </div>
                        <div className="ru-progress-bar" style={{ width: 60 }} aria-hidden="true">
                          <div className={`ru-progress-fill${topicProgress >= 100 ? " full" : ""}`} style={{ width: `${topicProgress}%` }} />
                        </div>
                      </button>

                      {topicOpen && (
                        <div className="ru-topic-body" id={topicBodyId}>
                          {resources.map((r) => renderResourceRow(r))}
                          {resources.length === 0 && (
                            <div className="ru-mh-sub" style={{ padding: "10px 0" }}>No resources in this topic.</div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
                {topics.length === 0 && (
                  <div className="ru-mh-sub" style={{ padding: "12px 0" }}>No topics in this module.</div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {active?.kind === "quiz" && activeRes && (
        <QuizModal
          title={activeRes.title}
          quizContentJson={activeRes.quizContentJson}
          pending={pendingId === activeRes.id}
          onClose={() => setActive(null)}
          // FIX: the modal used to be closed right after saving, so the
          // learner never saw the score screen. It now stays open on the
          // result; on a failed save the quiz unlocks so they can retry.
          onSubmit={(score) => complete(activeRes.id, score)}
        />
      )}

      {active?.kind === "video" && activeRes && (
        <VideoModal
          title={activeRes.title}
          videoId={activeRes.sourceUrl}
          completed={!!activeRes.completed}
          pending={pendingId === activeRes.id}
          onComplete={() => complete(activeRes.id)}
          onClose={() => setActive(null)}
        />
      )}

      {active?.kind === "article" && activeRes && (
        <ArticleModal
          title={activeRes.title}
          contentBody={activeRes.contentBody}
          completed={!!activeRes.completed}
          pending={pendingId === activeRes.id}
          onComplete={() => complete(activeRes.id)}
          onClose={() => setActive(null)}
        />
      )}

      {active?.kind === "pdf" && activeRes && (
        <PdfModal
          resourceId={activeRes.id}
          title={activeRes.title}
          completed={!!activeRes.completed}
          pending={pendingId === activeRes.id}
          onComplete={() => complete(activeRes.id)}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  );
}
