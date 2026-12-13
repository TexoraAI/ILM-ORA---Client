"use client";

import React, { useState, useEffect } from "react";
import { Eye, Pencil, Trash2, ToggleLeft, ToggleRight, Star } from "lucide-react";

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const isActive = (status) => String(status ?? "").toLowerCase() === "active";

// Photo → initial letter when there is no photo OR the photo fails to load
const Avatar = ({ mentor }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [mentor.profileImage]);
  return (
    <div className="w-10 h-10 rounded-full overflow-hidden bg-violet-600 flex items-center justify-center flex-shrink-0">
      {mentor.profileImage && !failed ? (
        <img
          src={mentor.profileImage}
          alt={mentor.candidateName || "Mentor"}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-white font-semibold text-sm">
          {mentor.candidateName?.trim()?.charAt(0)?.toUpperCase() || "M"}
        </span>
      )}
    </div>
  );
};

const MentorTable = ({ mentors, onView, onEdit, onDelete, onToggleStatus, dark = false }) => {
  const t = dark
    ? {
        head: "bg-white/[0.04] text-slate-400",
        headBorder: "border-white/[0.06]",
        row: "hover:bg-white/[0.03]",
        divide: "divide-white/[0.05]",
        name: "text-white",
        body: "text-slate-300",
        muted: "text-slate-500",
        company: "bg-violet-500/10 text-violet-300",
        featured: "bg-violet-500/15 text-violet-300",
        starOff: "text-white/15",
        on: "bg-emerald-500/10 text-emerald-400",
        off: "bg-rose-500/10 text-rose-400",
        stickyBg: "bg-[#12121d]",
        stickyHead: "bg-[#161622]",
        stickyEdge: "shadow-[-8px_0_12px_-8px_rgba(0,0,0,0.6)]",
        icon: "text-slate-400 hover:bg-white/[0.08] hover:text-violet-300",
        iconDanger: "text-slate-400 hover:bg-rose-500/10 hover:text-rose-400",
        emptyTile: "bg-white/[0.04] text-white/30",
        emptyTitle: "text-slate-300",
      }
    : {
        head: "bg-gray-50/70 text-gray-500",
        headBorder: "border-gray-200",
        row: "hover:bg-gray-50/70",
        divide: "divide-gray-100",
        name: "text-gray-900",
        body: "text-gray-600",
        muted: "text-gray-400",
        company: "bg-violet-50 text-violet-700",
        featured: "bg-violet-100 text-violet-700",
        starOff: "text-gray-300",
        on: "bg-emerald-50 text-emerald-600",
        off: "bg-rose-50 text-rose-600",
        stickyBg: "bg-white group-hover:bg-gray-50",
        stickyHead: "bg-gray-50",
        stickyEdge: "shadow-[-8px_0_12px_-8px_rgba(0,0,0,0.12)]",
        icon: "text-gray-400 hover:bg-violet-50 hover:text-violet-600",
        iconDanger: "text-gray-400 hover:bg-rose-50 hover:text-rose-600",
        emptyTile: "bg-violet-50 text-violet-300",
        emptyTitle: "text-gray-800",
      };

  const renderStars = (rating) => {
    const r = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    return Array.from({ length: 5 }, (_, i) => (
      <Star key={i} size={13} className={i < r ? "text-yellow-400 fill-yellow-400" : t.starOff} />
    ));
  };

  if (!mentors || mentors.length === 0) {
    return (
      <div className="py-16 px-6 text-center flex flex-col items-center">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-3 ${t.emptyTile}`}>
          <Star size={28} strokeWidth={1.5} />
        </div>
        <p className={`font-semibold ${t.emptyTitle}`}>No mentor feedbacks found</p>
        <p className={`text-sm mt-1 ${t.muted}`}>Add a new feedback to get started</p>
      </div>
    );
  }

  const th = `text-left px-4 py-3 font-semibold text-[11px] uppercase tracking-wider whitespace-nowrap ${t.head}`;
  const iconBtn = (danger) =>
    `p-2 rounded-lg transition-colors ${danger ? t.iconDanger : t.icon}`;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className={`border-b ${t.headBorder}`}>
            <th scope="col" className={th}>Profile</th>
            <th scope="col" className={th}>Name</th>
            <th scope="col" className={th}>Designation</th>
            <th scope="col" className={th}>Company</th>
            <th scope="col" className={th}>Rating</th>
            <th scope="col" className={`${th} min-w-[180px]`}>Feedback</th>
            <th scope="col" className={th}>Status</th>
            <th scope="col" className={th}>Created</th>
            {/* Actions stay pinned to the right, so they can never be scrolled out of sight */}
            <th scope="col" className={`${th} sticky right-0 ${t.stickyHead} ${t.stickyEdge}`}>Actions</th>
          </tr>
        </thead>
        <tbody className={`divide-y ${t.divide}`}>
          {mentors.map((mentor) => {
            const active = isActive(mentor.status);
            return (
              <tr key={mentor.id} className={`group transition-colors ${t.row}`}>
                <td className="px-4 py-3"><Avatar mentor={mentor} /></td>

                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className={`font-semibold whitespace-nowrap ${t.name}`}>{mentor.candidateName}</span>
                    {mentor.isFeatured && (
                      <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full uppercase tracking-wide ${t.featured}`}>
                        Featured
                      </span>
                    )}
                  </div>
                </td>

                <td className={`px-4 py-3 whitespace-nowrap ${t.body}`}>{mentor.designation || "—"}</td>

                <td className="px-4 py-3">
                  {mentor.company ? (
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${t.company}`}>
                      {mentor.company}
                    </span>
                  ) : (
                    <span className={t.muted}>—</span>
                  )}
                </td>

                <td className="px-4 py-3">
                  <div className="flex items-center gap-0.5 whitespace-nowrap">
                    {renderStars(mentor.rating)}
                    <span className={`ml-1.5 text-xs font-medium ${t.muted}`}>{Number(mentor.rating) || 0}/5</span>
                  </div>
                </td>

                <td className="px-4 py-3 max-w-[240px]">
                  <p title={mentor.feedbackMessage} className={`text-xs line-clamp-2 leading-relaxed ${t.body}`}>
                    {mentor.feedbackMessage}
                  </p>
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${
                      active ? t.on : t.off
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-rose-400"}`} />
                    {active ? "Active" : "Inactive"}
                  </span>
                </td>

                <td className={`px-4 py-3 text-xs whitespace-nowrap ${t.muted}`}>{formatDate(mentor.createdAt)}</td>

                <td className={`px-4 py-3 sticky right-0 ${t.stickyBg} ${t.stickyEdge}`}>
                  <div className="flex items-center gap-0.5">
                    <button onClick={() => onView(mentor)} title="View" aria-label={`View ${mentor.candidateName}`} className={iconBtn(false)}>
                      <Eye size={15} />
                    </button>
                    <button onClick={() => onEdit(mentor)} title="Edit" aria-label={`Edit ${mentor.candidateName}`} className={iconBtn(false)}>
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => onToggleStatus(mentor)}
                      title={active ? "Deactivate" : "Activate"}
                      aria-label={`${active ? "Deactivate" : "Activate"} ${mentor.candidateName}`}
                      className={iconBtn(false)}
                    >
                      {active ? <ToggleRight size={16} className="text-violet-600" /> : <ToggleLeft size={16} />}
                    </button>
                    <button onClick={() => onDelete(mentor)} title="Delete" aria-label={`Delete ${mentor.candidateName}`} className={iconBtn(true)}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default MentorTable;
