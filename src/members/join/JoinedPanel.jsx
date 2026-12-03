"use client";

// Shared by /join and /invitations. Shows the result of joining an organization.
import { useEffect } from "react";
import { clearSession } from "@/members/session";
import styles from "./joinInvite.module.css";

const PENDING_KEY = "join_pending_token";

export default function JoinedPanel({ organizationName, target }) {
  useEffect(() => {
    try {
      sessionStorage.removeItem(PENDING_KEY);
    } catch (_) {
      /* ignore */
    }
  }, []);

  const org =
    typeof organizationName === "string" && organizationName.trim()
      ? organizationName.trim()
      : "the organization";
  const isTenant = !!target && target.mode === "tenant";

  const handleClick = () => {
    if (isTenant) {
      // Do not carry this session to another address.
      clearSession();
      window.location.assign(target.url + "?notice=joined");
    } else {
      window.location.assign((target && target.path) || "/");
    }
  };

  return (
    <div className={styles.panel} role="status">
      <h1 className={styles.panelTitle}>You joined {org}.</h1>
      {isTenant && (
        <p className={styles.panelText}>
          You joined {org}. Please sign in at your organization&apos;s address.
        </p>
      )}
      {!isTenant && (
        <p className={styles.panelText}>Your account is now part of the organization.</p>
      )}
      <button type="button" className={styles.primaryBtn} onClick={handleClick}>
        {isTenant ? "Go to sign in" : "Open my dashboard"}
      </button>
    </div>
  );
}
