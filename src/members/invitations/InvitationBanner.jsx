"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { listMyInvitations } from "@/members/membersApi";
import { hasSession, isEligibleInvitee } from "@/members/session";

const PENDING_KEY = "join_pending_token";
const HIDDEN_PREFIXES = ["/join", "/login", "/invitations", "/staff", "/superadmin"];

function isHiddenPath(p) {
  return HIDDEN_PREFIXES.some((h) => p === h || p.startsWith(h + "/"));
}

export default function InvitationBanner() {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [count, setCount] = useState(0);
  const [closed, setClosed] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    if (isHiddenPath(pathname)) return;

    let pending = null;
    try {
      pending = sessionStorage.getItem(PENDING_KEY);
    } catch (_) {
      pending = null;
    }

    if (pending) {
      if (isEligibleInvitee()) {
        router.replace("/join?mode=existing");
        return;
      }

      if (hasSession()) {
        try {
          sessionStorage.removeItem(PENDING_KEY);
        } catch (_) {
          /* ignore */
        }
      }
    }

    if (!isEligibleInvitee()) {
      setCount(0);
      return;
    }

    const currentRequest = ++requestId.current;

    listMyInvitations()
      .then((data) => {
        if (currentRequest !== requestId.current) return;
        const invitations = Array.isArray(data) ? data : [];
        setCount(invitations.length);
      })
      .catch(() => {
        // A failed request does not block future checks.
      });

    return () => {
      requestId.current += 1;
    };
  }, [pathname, router]);

  if (closed || count < 1 || isHiddenPath(pathname) || !isEligibleInvitee()) {
    return null;
  }

  return (
    <div
      role="status"
      style={{
        position: "fixed",
        left: 12,
        bottom: "calc(12px + env(safe-area-inset-bottom, 0px))",
        maxWidth: "calc(100vw - 96px)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "8px 10px 8px 14px",
        borderRadius: 999,
        background: "#1a2340",
        color: "#fff",
        fontFamily: "'Sora','Plus Jakarta Sans',sans-serif",
        fontSize: 13,
        boxShadow: "0 6px 20px rgba(26,35,64,0.25)",
      }}
    >
      <span>
        You have {count} invitation{count === 1 ? "" : "s"}
      </span>
      <Link
        href="/invitations"
        style={{ color: "#fdba74", fontWeight: 700, textDecoration: "underline" }}
      >
        View
      </Link>
      <button
        type="button"
        onClick={() => setClosed(true)}
        aria-label="Dismiss"
        style={{
          background: "none",
          border: "none",
          color: "#fff",
          cursor: "pointer",
          fontSize: 18,
          lineHeight: 1,
          padding: "0 4px",
        }}
      >
        ×
      </button>
    </div>
  );
}
