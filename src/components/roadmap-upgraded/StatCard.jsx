"use client";

/** Dashboard-style stat card: tinted icon tile + number + label + hint. */
export default function StatCard({ icon: Icon, tone = "purple", value, label, hint, hintTone }) {
  return (
    <div className="ru-stat-box">
      <span className={`ru-tile ru-tone-${tone}`}>{Icon && <Icon size={20} />}</span>
      <div className="ru-stat-text">
        <div className="ru-num">{value}</div>
        <div className="ru-lbl">{label}</div>
        {hint && <div className={`ru-hint ${hintTone || tone}`}>{hint}</div>}
      </div>
    </div>
  );
}
