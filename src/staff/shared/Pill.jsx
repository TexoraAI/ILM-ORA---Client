"use client";
// Small coloured label using the lead screens' tone classes (green, amber, red, blue, gray ...).
import s from "../leads/leads.module.css";

export default function Pill({ tone = "gray", children }) {
  return <span className={`${s.badge} ${s[`tone_${tone}`] || ""}`}>{children}</span>;
}
