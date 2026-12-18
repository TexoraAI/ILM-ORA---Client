"use client";

// All trainers of the organization with their skills, loaded once when `enabled`.
// `refresh` fetches again and keeps the old list on screen meanwhile.
import { useCallback, useEffect, useRef, useState } from "react";
import { getOrgTrainers, skillServerMessage } from "@/members/skillsApi";
import { describeError } from "./ConfirmDialog";

export default function useOrgTrainers(enabled) {
  const [state, setState] = useState({ trainers: null, error: "" });
  const reqId = useRef(0);

  const refresh = useCallback(() => {
    const id = ++reqId.current;
    setState((s) => ({ ...s, error: "" }));
    getOrgTrainers()
      .then((trainers) => {
        if (id === reqId.current) setState({ trainers, error: "" });
      })
      .catch((err) => {
        if (id !== reqId.current) return;
        const error = skillServerMessage(err) || describeError(err, "list").message;
        setState((s) => ({ ...s, error }));
      });
  }, []);

  useEffect(() => {
    if (enabled) refresh();
    return () => {
      reqId.current += 1;
    };
  }, [enabled, refresh]);

  return { ...state, refresh };
}
