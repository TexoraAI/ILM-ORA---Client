"use client";

// Shown when sign-in is refused because this address belongs to one organization.
// Fixed text only. The main-site link appears only when the setting is a valid
// http(s) address whose origin differs from this page's origin.
import { useEffect, useState } from "react";
import { getMainSiteUrl } from "@/members/session";
import styles from "./wrongAddressNotice.module.css";

export default function WrongAddressNotice() {
  const [href, setHref] = useState("");

  useEffect(() => {
    try {
      const main = getMainSiteUrl();
      if (!main) return;
      const u = new URL(main);
      if ((u.protocol === "https:" || u.protocol === "http:") && u.origin !== window.location.origin) {
        setHref(u.origin + "/login");
      }
    } catch (_) {
      /* unreadable setting: show the text without a link */
    }
  }, []);

  return (
    <div className={styles.box} role="alert">
      <p className={styles.text}>
        Sign in is not available here. This address is for members of one organization. Please sign in on the main site.
      </p>
      {href && (
        <a className={styles.link} href={href}>
          Go to the main sign-in page
        </a>
      )}
    </div>
  );
}
