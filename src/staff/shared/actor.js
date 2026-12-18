"use client";
// Who is looking, and a small data hook that reloads when the sample data changes.
import { createContext, useContext, useEffect, useState } from "react";
import { useStaff } from "../StaffContext";
import { getActor, subscribe } from "../data/staffApi";

export const ActorContext = createContext(null); // the preview page overrides the actor

export function useActor() {
  const override = useContext(ActorContext);
  const { roleCodes, isSuperAdmin } = useStaff();
  return override || getActor(roleCodes[0], isSuperAdmin);
}

export function useData(load, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  useEffect(() => {
    let live = true;
    const run = () => load().then(
      (data) => live && setState({ data, loading: false, error: "" }),
      (err) => live && setState({ data: null, loading: false, error: err.message }),
    );
    run();
    const stop = subscribe(run);
    return () => { live = false; stop(); };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}
