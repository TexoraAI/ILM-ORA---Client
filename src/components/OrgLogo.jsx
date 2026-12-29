"use client";

import { useState } from "react";
import { useOrgLogo } from "@/utils/orgLogo";

// Logos are usually drawn for a light page, so dark headers get a light plate.
const DARK_PLATE = `:is(html.dark, [data-dark="true"], [data-theme="dark"]) img.org-logo { background: #fff; padding: 2px 4px; border-radius: 4px; }`;

// Organisation logo, or `fallback` (the ILM ORA wordmark) when there is none
// or the image cannot be loaded.
export default function OrgLogo({ fallback, maxHeight = 30, maxWidth = "min(150px, 34vw, calc(100vw - 232px))" }) {
  const logo = useOrgLogo();
  const [broken, setBroken] = useState("");

  if (!logo || broken === logo) return fallback;

  return (
    <>
      <style>{DARK_PLATE}</style>
      <img
        className="org-logo"
        src={logo}
        alt="Organization logo"
        onError={() => setBroken(logo)}
        style={{ display: "block", boxSizing: "border-box", maxHeight, maxWidth, width: "auto", height: "auto", objectFit: "contain" }}
      />
    </>
  );
}
