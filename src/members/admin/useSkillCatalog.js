"use client";

// Loads the skill catalog once `enabled` is true. `reload` fetches it again.
import { useCallback, useEffect, useRef, useState } from "react";
import { getSkillCatalog, skillServerMessage } from "@/members/skillsApi";
import { describeError } from "./ConfirmDialog";

export default function useSkillCatalog(enabled = true) {
  const [state, setState] = useState({ status: "loading", tags: [], skills: [], message: "" });
  const reqId = useRef(0);

  const reload = useCallback(() => {
    const id = ++reqId.current;
    setState((s) => ({ ...s, status: "loading", message: "" }));
    getSkillCatalog()
      .then((data) => {
        if (id === reqId.current) setState({ status: "ready", ...data, message: "" });
      })
      .catch((err) => {
        if (id !== reqId.current) return;
        const message = skillServerMessage(err) || describeError(err, "list").message;
        setState({ status: "error", tags: [], skills: [], message });
      });
  }, []);

  // Fetches again without the loading state, so an open picker stays mounted.
  // Throws on failure and keeps what is already shown.
  const refresh = useCallback(async () => {
    const id = ++reqId.current;
    const data = await getSkillCatalog();
    if (id === reqId.current) setState({ status: "ready", ...data, message: "" });
    return data;
  }, []);

  useEffect(() => {
    if (enabled) reload();
    return () => {
      reqId.current += 1;
    };
  }, [enabled, reload]);

  return { ...state, reload, refresh };
}
