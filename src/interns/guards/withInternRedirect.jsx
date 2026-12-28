"use client";
import { useEffect } from "react";
import { internHomeFor } from "../roles";
import { useStoredRole } from "../hooks";

// Keeps the three new roles out of the Student/Admin shell. Other roles: no change at all.
export default function withInternRedirect(Shell) {
  return function InternAwareShell(props) {
    const home = internHomeFor(useStoredRole());
    useEffect(() => { if (home) window.location.replace(home); }, [home]);
    return home ? null : <Shell {...props} />;
  };
}
