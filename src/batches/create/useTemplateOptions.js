"use client";

// Lists the ACTIVE batch templates for the batch form with the existing templates API
// (listTemplates, GET /batch/admin/templates?active=true). The server decides which templates the
// caller sees (own organization plus platform templates). Pages are followed up to a small limit.
// Returns { templates, loading, failed, reload }. Never throws, never logs.
import { useCallback, useEffect, useRef, useState } from "react";
import { listTemplates } from "@/batches/templates/templatesApi";

const PAGE_SIZE = 100;
const MAX_PAGES = 5;

function asText(value) {
  return value === null || value === undefined ? "" : String(value);
}

function normalizeTemplate(t) {
  if (!t || typeof t !== "object") return null;
  if (t.id === undefined || t.id === null || t.id === "") return null;
  if (t.active !== true) return null;
  const days = Number(t.durationDays);
  const capacity = Number(t.capacity);
  const name = typeof t.name === "string" ? t.name.trim() : "";
  return {
    id: t.id,
    name: name || "Unnamed template",
    landingCourseId: asText(t.landingCourseId).trim(),
    durationDays: Number.isInteger(days) && days >= 1 ? days : null,
    capacity: Number.isInteger(capacity) && capacity >= 1 ? capacity : null,
    mode: typeof t.mode === "string" ? t.mode.trim().toUpperCase() : "",
  };
}

export default function useTemplateOptions() {
  const [state, setState] = useState({ templates: [], loading: true, failed: false });
  const reqRef = useRef(0);

  const reload = useCallback(() => {
    const id = ++reqRef.current;
    setState((s) => ({ templates: s.templates, loading: true, failed: false }));
    (async () => {
      try {
        const all = [];
        for (let page = 0; page < MAX_PAGES; page += 1) {
          const raw = await listTemplates({ page, size: PAGE_SIZE, active: true });
          if (id !== reqRef.current) return;
          if (!raw || typeof raw !== "object" || !Array.isArray(raw.content)) {
            throw new Error("bad shape");
          }
          raw.content.forEach((item) => {
            const t = normalizeTemplate(item);
            if (t) all.push(t);
          });
          const totalPages = Number(raw.totalPages);
          if (!Number.isInteger(totalPages) || page + 1 >= totalPages) break;
        }
        const seen = new Set();
        const unique = all.filter((t) => {
          const key = String(t.id);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
        unique.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
        if (id === reqRef.current) setState({ templates: unique, loading: false, failed: false });
      } catch (e) {
        if (id === reqRef.current) setState({ templates: [], loading: false, failed: true });
      }
    })();
  }, []);

  useEffect(() => {
    reload();
    return () => {
      reqRef.current += 1;
    };
  }, [reload]);

  return { templates: state.templates, loading: state.loading, failed: state.failed, reload };
}
