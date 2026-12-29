"use client";

import { useState } from "react";
import { useOrgLogo } from "@/utils/orgLogo";

// Organisation logo, or `fallback` (the ILM ORA wordmark) when there is none
// or the image cannot be loaded.
export default function OrgLogo({ fallback, maxHeight = 30, maxWidth = "min(150px, 34vw)" }) {
  const logo = useOrgLogo();
  const [broken, setBroken] = useState("");

  if (!logo || broken === logo) return fallback;

  return (
    <img
      src={logo}
      alt="Organization logo"
      onError={() => setBroken(logo)}
      style={{ display: "block", maxHeight, maxWidth, width: "auto", height: "auto", objectFit: "contain" }}
    />
  );
}
