"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COMPLETION_EVENT, fetchMyCompletions } from "../services/courseCompletionService";

const MIN_GAP_MS = 1500; // focus + visibilitychange often fire together: one request is enough

// Loads my-completions once per course id, then refreshes when the student comes back to the page
// (visibilitychange -> visible, window focus, bfcache pageshow) and when a submit just succeeded
// (COMPLETION_EVENT). If the call fails the previous map is kept (empty at first): the module list
// keeps working without ticks, no error screen.
export default function useCourseCompletions(courseId) {
  const [completions, setCompletions] = useState({});
  const [loaded, setLoaded] = useState(false);
  const seqRef = useRef(0);
  const lastRef = useRef(0);

  const refresh = useCallback(
    async (force = false) => {
      if (!courseId) return;
      const now = Date.now();
      if (!force && now - lastRef.current < MIN_GAP_MS) return;
      lastRef.current = now;
      const mine = ++seqRef.current;
      try {
        const map = await fetchMyCompletions(courseId);
        if (mine === seqRef.current) {
          setCompletions(map);
          setLoaded(true);
        }
      } catch {
        if (mine === seqRef.current) setLoaded(true);
      }
    },
    [courseId],
  );

  useEffect(() => {
    setCompletions({});
    setLoaded(false);
    lastRef.current = 0;
    refresh(true);
    return () => {
      seqRef.current += 1; // drop late answers of the old course
    };
  }, [courseId, refresh]);

  useEffect(() => {
    if (!courseId) return undefined;
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh(false);
    };
    const onFocus = () => refresh(false);
    const onPageShow = (e) => {
      if (e?.persisted) refresh(true);
    };
    const onCompleted = () => refresh(true);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener(COMPLETION_EVENT, onCompleted);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener(COMPLETION_EVENT, onCompleted);
    };
  }, [courseId, refresh]);

  return { completions, loaded, refresh };
}
