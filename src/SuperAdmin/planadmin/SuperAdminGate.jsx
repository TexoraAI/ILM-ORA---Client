"use client";

// Shows its children to SUPER_ADMIN only. Every other role sees a short "Not available" text.
// The server is the real guard (403); this only keeps the screen empty for other roles.
// The role is read after mount (localStorage is not readable during the server render).
import { useEffect, useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { isSuperAdminRole, readRole } from "./planAdminLogic";
import base from "../staffadmin/staffadmin.module.css";

/** Pure part: no storage access, so it can be rendered with any role. */
export function Gate({ role, children }) {
  const { dark } = useTheme();
  if (isSuperAdminRole(role)) return children;
  return (
    <div className={`${base.root} ${dark ? base.dark : ""}`}>
      <p className={base.empty} role="status">Not available</p>
    </div>
  );
}

export default function SuperAdminGate({ children }) {
  const [role, setRole] = useState(undefined); // undefined = not read yet
  useEffect(() => {
    setRole(readRole());
  }, []);
  if (role === undefined) return null;
  return <Gate role={role}>{children}</Gate>;
}
