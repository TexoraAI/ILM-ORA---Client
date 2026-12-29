"use client";

// One organisation logo shared by every portal. Everything is keyed by
// organizationId, so one organisation's logo is never shown to another.
// The server is asked once per page load; localStorage only avoids a flash
// of the default brand while that request runs.
import { useEffect, useSyncExternalStore } from "react";
import authService from "@/services/authService";

const PREFIX = "ilmora_org_logo:";
const memory = new Map(); // orgId -> logo URL ("" = no logo)
const versions = new Map(); // orgId -> number of writes, to drop late replies
const requested = new Set(); // "orgId|token" already fetched in this page load
const listeners = new Set();

function getItem(key) {
  try {
    return window.localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

export function getOrgId() {
  if (typeof window === "undefined") return "";
  const id = getItem("organizationId");
  return id === "null" || id === "undefined" ? "" : id;
}

function read(orgId) {
  if (!memory.has(orgId)) memory.set(orgId, getItem(PREFIX + orgId));
  return memory.get(orgId);
}

const emit = () => listeners.forEach((listener) => listener());

export function setOrgLogo(orgId, url) {
  if (!orgId) return;
  const id = String(orgId);
  versions.set(id, (versions.get(id) || 0) + 1);
  memory.set(id, url || "");
  try {
    // Keep only the current organisation: data URLs can be large.
    Object.keys(window.localStorage)
      .filter((k) => k.startsWith(PREFIX) && k !== PREFIX + id)
      .forEach((k) => window.localStorage.removeItem(k));
    // "" (not a removal) tells other tabs that the logo was removed.
    window.localStorage.setItem(PREFIX + id, url || "");
  } catch {
    // Storage full or blocked: never leave an older logo behind.
    try {
      window.localStorage.removeItem(PREFIX + id);
    } catch {}
  }
  emit();
}

function load(orgId, token) {
  const key = `${orgId}|${token}`;
  if (!token || requested.has(key)) return;
  requested.add(key);
  const version = versions.get(orgId) || 0;
  authService
    .getOrgBranding(orgId)
    .then((url) => {
      // A logo saved while this request was running is newer than its reply.
      if ((versions.get(orgId) || 0) === version) setOrgLogo(orgId, url);
    })
    .catch(() => {
      // Refused or failed: show the default brand. The stored copy is kept.
      if ((versions.get(orgId) || 0) === version) {
        memory.set(orgId, "");
        emit();
      }
    });
}

function onStorage(event) {
  if (!event.key) return;
  if (event.key.startsWith(PREFIX) && event.newValue !== null) {
    memory.set(event.key.slice(PREFIX.length), event.newValue);
    emit();
  } else if (event.key === "organizationId") {
    emit();
  }
}

function subscribe(listener) {
  if (!listeners.size) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = () => {
  const orgId = getOrgId();
  return orgId ? read(orgId) : "";
};

// Logo URL of the signed-in user's organisation, or "" for the default brand.
export function useOrgLogo() {
  const logo = useSyncExternalStore(subscribe, getSnapshot, () => "");
  const orgId = getOrgId();
  const token = typeof window === "undefined" ? "" : getItem("lms_token");
  useEffect(() => {
    if (orgId) load(orgId, token);
  }, [orgId, token]);
  return logo;
}
