"use client";

// Loads the batches of the organization ONCE when the component that uses it mounts (a dialog
// opens). Only batches that can be chosen are kept: a non-empty code, active, not ENDED.
// It never throws, never logs and never stores anything.
import { useEffect, useState } from "react";
import { getAllBatches } from "@/services/batchService";

// The answer is a plain array today. An object with "content" is accepted too.
function toList(data) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object" && Array.isArray(data.content)) return data.content;
  return null;
}

function toOptions(list) {
  const out = [];
  const seen = new Set();
  for (const b of list) {
    if (!b || typeof b !== "object") continue;
    const code = typeof b.batchCode === "string" ? b.batchCode.trim() : "";
    if (!code || seen.has(code)) continue;
    const status = typeof b.status === "string" ? b.status.toUpperCase() : "";
    if (b.active !== true || status === "INACTIVE" || status === "ENDED") continue;
    const name = typeof b.batchName === "string" ? b.batchName.trim() : "";
    const trainer = typeof b.trainerEmail === "string" ? b.trainerEmail.trim() : "";
    seen.add(code);
    out.push({
      code,
      name: name || code,
      label: name ? `${name} (${code})` : code,
      hasTrainer: trainer !== "",
      status,
    });
  }
  out.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  return out;
}

export default function useBatchOptions() {
  const [state, setState] = useState({ options: [], loading: true, failed: false });

  useEffect(() => {
    let alive = true;
    (async () => {
      let next;
      try {
        const res = await getAllBatches();
        const list = toList(res && res.data !== undefined ? res.data : res);
        next = list ? { options: toOptions(list), loading: false, failed: false } : { options: [], loading: false, failed: true };
      } catch (e) {
        next = { options: [], loading: false, failed: true };
      }
      if (alive) setState(next);
    })();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
