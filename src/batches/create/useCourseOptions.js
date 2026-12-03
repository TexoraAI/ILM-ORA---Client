"use client";

// Loads the landing courses for the batch form with the SAME call the batch template dialog uses:
// listLandingCourses() (GET /course/v1/featurecourse through apiClient, public, noAuth). The template
// screen keeps its answer normalizer private, so the equivalent is written here: an array or a paged
// object with "content"; label = title, else name, else "Course <id>"; duplicates and items without
// an id are dropped. Never throws, never logs. reload() asks again (a slow old answer never
// overwrites a newer one).
// Fallback (STEP 0.4, frontend only): when that call fails, the lightweight public list
// GET /course/v1/featurecourse/summary (id, title, ... without the syllabus) is tried once. It answers
// the same ids and titles and is public in the gateway and in course-service like the full list.
import { useCallback, useEffect, useRef, useState } from "react";
import apiClient from "@/services/apiClient";
import { listLandingCourses } from "@/batches/templates/templatesApi";

async function fetchCourses() {
  try {
    return await listLandingCourses();
  } catch (first) {
    const res = await apiClient.get("/course/v1/featurecourse/summary", { noAuth: true });
    return res.data;
  }
}

function pickText(value) {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

function normalizeCourses(raw) {
  const list = Array.isArray(raw)
    ? raw
    : raw && Array.isArray(raw.content)
      ? raw.content
      : [];
  const out = [];
  const seen = new Set();
  list.forEach((item) => {
    if (!item || typeof item !== "object") return;
    if (item.id === undefined || item.id === null || item.id === "") return;
    const id = String(item.id);
    if (seen.has(id)) return;
    seen.add(id);
    out.push({
      id,
      label: pickText(item.title) || pickText(item.name) || `Course ${id}`,
    });
  });
  out.sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }));
  return out;
}

export default function useCourseOptions() {
  const [state, setState] = useState({ options: [], loading: true, failed: false });
  const reqRef = useRef(0);

  const reload = useCallback(() => {
    const id = ++reqRef.current;
    setState((s) => ({ options: s.options, loading: true, failed: false }));
    fetchCourses()
      .then((raw) => {
        if (id !== reqRef.current) return;
        setState({ options: normalizeCourses(raw), loading: false, failed: false });
      })
      .catch(() => {
        if (id !== reqRef.current) return;
        setState({ options: [], loading: false, failed: true });
      });
  }, []);

  useEffect(() => {
    reload();
    return () => {
      reqRef.current += 1; // ignore answers that arrive after unmount
    };
  }, [reload]);

  return { options: state.options, loading: state.loading, failed: state.failed, reload };
}
