"use client";
import { getMyPermissions } from "../api/internApi";
import { useLoad } from "../hooks";

// can(key) is false until the list is loaded. can.status: "loading" | "error" | "ready". The server still decides.
export function useCan() {
  const s = useLoad(getMyPermissions, "my-permissions");
  const can = (key) => s.status === "ready" && s.data.includes(key);
  can.status = s.status;
  can.retry = s.retry;
  return can;
}
