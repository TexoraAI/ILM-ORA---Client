"use client";

import React, { useEffect, useState } from "react";

const todayLabel = () =>
  new Date().toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export default function PageHead({ eyebrow, title, subtitle, actions, showLive = true }) {
  // Real "today" (was a hard-coded demo date). Set after mount so server and
  // client markup match, and refreshed every minute so it rolls over at midnight.
  const [dateLabel, setDateLabel] = useState("");
  useEffect(() => {
    const update = () => setDateLabel(todayLabel());
    update();
    const id = setInterval(update, 60000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="ws-page-head">
      <div className="ws-page-head-title">
        {eyebrow && <p className="ws-page-head-eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="ws-page-head-actions">
        {showLive && (
          <span className="live-pill">
            <span className="dot" /> Live
          </span>
        )}
        {dateLabel && (
          <span className="date-pill" title="Today's date">
            {dateLabel}
          </span>
        )}
        {actions}
      </div>
    </div>
  );
}
