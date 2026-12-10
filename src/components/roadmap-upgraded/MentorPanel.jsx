"use client";

import { useEffect, useRef, useState } from "react";
import { X, Send, Bot, Loader2, AlertCircle } from "lucide-react";
import roadmapService from "../../services/roadmapService";

const MAX_LEN = 2000;

/**
 * Slide-in AI mentor chat:
 *   GET  /api/roadmap-upgraded/mentor/{syllabusId}/history
 *   POST /api/roadmap-upgraded/mentor/ask   { syllabusId, message }
 *
 * Props: open, onClose, syllabusId, roadmapTitle, contextLabel
 */
export default function MentorPanel({ open, onClose, syllabusId, roadmapTitle, contextLabel }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const mountedRef = useRef(true);
  const sendingRef = useRef(false);
  // Parent passes an inline arrow; keep it in a ref so the open-effect
  // below doesn't re-run (and steal focus) on every parent re-render.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // FIX: messages from a different roadmap used to stay visible (and the
  // optimistic bubble was kept) if the history request failed.
  useEffect(() => {
    setMessages([]);
    setSuggestions([]);
  }, [syllabusId]);

  useEffect(() => {
    if (!open || !syllabusId) return;
    let cancelled = false;
    setLoadingHistory(true);
    setError("");
    roadmapService
      .getMentorHistory(syllabusId)
      .then((history) => !cancelled && setMessages(Array.isArray(history) ? history : []))
      .catch((err) => !cancelled && setError(err?.message || "Couldn't load mentor history."))
      .finally(() => !cancelled && setLoadingHistory(false));
    return () => {
      cancelled = true;
    };
  }, [open, syllabusId]);

  // Escape to close, background scroll lock, focus the input when opened.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onCloseRef.current?.();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 50);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      clearTimeout(t);
    };
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, sending, open]);

  async function send(text) {
    const trimmed = (text ?? input).trim();
    // FIX: ref guard — Enter + click in the same tick used to send twice.
    if (!trimmed || sendingRef.current || !syllabusId) return;
    if (trimmed.length > MAX_LEN) {
      setError(`Keep your message under ${MAX_LEN} characters.`);
      return;
    }
    sendingRef.current = true;
    setInput("");
    setSuggestions([]);
    setError("");
    const now = Date.now();
    setMessages((prev) => [...prev, { id: `tmp-${now}`, sender: "USER", messageText: trimmed }]);
    setSending(true);
    try {
      const res = await roadmapService.askMentor(syllabusId, trimmed);
      if (!mountedRef.current) return;
      setMessages((prev) => [
        ...prev,
        { id: `tmp-r-${Date.now()}`, sender: "MENTOR", messageText: res?.reply || "…" },
      ]);
      setSuggestions(Array.isArray(res?.suggestedFollowUps) ? res.suggestedFollowUps : []);
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err?.message || "The mentor couldn't respond just now.");
      // Put the text back so the learner doesn't have to retype it.
      setInput((cur) => cur || trimmed);
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  }

  if (!open) return null;

  return (
    <>
      <div className="ru-mentor-overlay" onClick={onClose} aria-hidden="true" />
      <aside className="ru-mentor-panel" role="dialog" aria-modal="true" aria-label="AI Mentor">
        <div className="ru-mentor-head">
          <div className="ru-mentor-head-left">
            <span className="ru-tile sm ru-tone-purple"><Bot size={18} /></span>
            <div style={{ minWidth: 0 }}>
              <div className="ru-mh-sub">AI Mentor</div>
              <h3>{roadmapTitle || "This roadmap"}</h3>
            </div>
          </div>
          <button type="button" className="ru-icon-btn" onClick={onClose} aria-label="Close mentor">
            <X size={18} />
          </button>
        </div>

        {contextLabel && <div className="ru-mentor-context">{contextLabel}</div>}

        <div className="ru-mentor-messages" ref={scrollRef} aria-live="polite">
          {loadingHistory && (
            <div className="ru-loading"><Loader2 size={16} className="ru-spin" /> Loading conversation…</div>
          )}
          {!loadingHistory && messages.length === 0 && (
            <div className="ru-mmsg bot">
              Ask me anything about this roadmap — a module, a resource, or what to do next.
            </div>
          )}
          {messages.map((m, i) => (
            <div key={m.id ?? i} className={`ru-mmsg ${m.sender === "USER" ? "user" : "bot"}`}>
              {m.messageText}
            </div>
          ))}
          {sending && (
            <div className="ru-mmsg bot typing" aria-label="Mentor is typing"><span /><span /><span /></div>
          )}
        </div>

        {error && (
          <div className="ru-error" role="alert" style={{ margin: "0 18px 12px" }}>
            <AlertCircle size={16} /> <span>{error}</span>
          </div>
        )}

        {suggestions.length > 0 && (
          <div className="ru-mentor-suggestions">
            {suggestions.map((s, i) => (
              <button type="button" key={i} className="ru-msug" onClick={() => send(s)} disabled={sending}>
                {s}
              </button>
            ))}
          </div>
        )}

        <form
          className="ru-mentor-input-row"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            ref={inputRef}
            className="ru-mentor-input"
            placeholder="Ask about a module, a resource, or what to do next…"
            value={input}
            maxLength={MAX_LEN}
            enterKeyHint="send"
            aria-label="Message the mentor"
            onChange={(e) => setInput(e.target.value)}
            disabled={sending || !syllabusId}
          />
          <button type="submit" className="ru-mentor-send" disabled={sending || !input.trim()} aria-label="Send">
            {sending ? <Loader2 size={18} className="ru-spin" /> : <Send size={18} />}
          </button>
        </form>
      </aside>
    </>
  );
}
