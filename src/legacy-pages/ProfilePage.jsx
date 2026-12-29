"use client";

// export default ProfilePage;
import React, { useState, useRef, useEffect, useCallback } from "react";
import { useLocation, useNavigate, useSearchParams } from "@/lib/routerCompat";
import {
  User,
  Mail,
  IdCard,
  Lock,
  LogOut,
  Layers,
  Shield,
  ShieldCheck,
  CreditCard,
  Award,
  CheckCircle,
  Edit3,
  Save,
  X,
  Zap,
  Building2,
  GraduationCap,
  GitBranch,
  BadgeCheck,
  Upload,
  UploadCloud,
  Camera,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  BookOpen,
  Globe,
  TrendingUp,
  Users,
  ChevronDown,
  ChevronRight,
  Search,
  Plus,
  Eye,
  EyeOff,
  Trophy,
  Crown,
  ArrowRight,
  Minus,
} from "lucide-react";

import { useAvatarContext } from "../context/AvatarContext";
import authService from "../services/authService";
import { setOrgLogo } from "@/utils/orgLogo";
import userService from "@/services/userService";
import { getOrgSummary } from "../services/batchService";
import BillingPanel from "@/components/billing/BillingPanel";

/* ── Mark the profile as complete ── */
const syncProfileCompleted = (value) => {
  try {
    const cached = JSON.parse(localStorage.getItem("lms_user") || "{}");
    localStorage.setItem(
      "lms_user",
      JSON.stringify({ ...cached, profileCompleted: !!value }),
    );
  } catch {
    localStorage.setItem(
      "lms_user",
      JSON.stringify({ profileCompleted: !!value }),
    );
  }
  if (value) {
    authService
      .markProfileCompleted()
      .catch((err) =>
        console.error("Failed to sync profileCompleted with backend:", err),
      );
  }
};

/* ══════════════════════════════════════════════════════════════
   AVATAR COMPONENT — UNCHANGED
══════════════════════════════════════════════════════════════ */
export const Avatar = ({
  initials = "U",
  size = 40,
  editable = false,
  online = false,
  shape = "circle",
  className = "",
}) => {
  const ctx = useAvatarContext();
  const profileImage = ctx?.profileImage ?? null;
  const uploadImage = ctx?.uploadImage ?? (() => {});
  const removeImage = ctx?.removeImage ?? (() => {});
  const fileRef = useRef(null);
  const radius = shape === "circle" ? "9999px" : "22px";
  const dotSize = Math.max(10, Math.round(size * 0.22));
  const dotOffset = Math.round(size * 0.04);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (file && (file.type === "image/jpeg" || file.type === "image/png"))
      uploadImage(file);
    e.target.value = "";
  };

  return (
    <div
      className={`relative inline-flex shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        onClick={editable ? () => fileRef.current?.click() : undefined}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          overflow: "hidden",
          border: "3px solid rgba(255,255,255,0.9)",
          boxShadow: "0 6px 18px rgba(123,47,247,0.25)",
          background: profileImage
            ? "transparent"
            : "linear-gradient(135deg,#7B2FF7,#C030A0)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: editable ? "pointer" : "default",
          transition: "transform 0.2s, box-shadow 0.2s",
          position: "relative",
        }}
        className={editable ? "group hover:scale-105" : ""}
        title={editable ? "Click to change photo" : undefined}
      >
        {profileImage ? (
          <img
            src={profileImage}
            alt="Profile"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span
            style={{
              color: "#fff",
              fontWeight: 800,
              fontSize: Math.max(11, Math.round(size * 0.38)),
              letterSpacing: "-0.5px",
              userSelect: "none",
            }}
          >
            {initials}
          </span>
        )}
        {editable && (
          <div
            className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            style={{ borderRadius: radius }}
          >
            <Camera
              style={{
                width: Math.round(size * 0.32),
                height: Math.round(size * 0.32),
                color: "#fff",
              }}
            />
          </div>
        )}
      </div>

      {online && (
        <span
          style={{
            position: "absolute",
            bottom: dotOffset,
            right: dotOffset,
            width: dotSize,
            height: dotSize,
            borderRadius: "50%",
            background: "#22c55e",
            border: "2px solid white",
            boxShadow: "0 0 0 1px rgba(34,197,94,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            className="animate-ping"
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              background: "#22c55e",
              opacity: 0.6,
            }}
          />
        </span>
      )}

      {editable && profileImage && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            removeImage();
          }}
          title="Remove photo"
          style={{
            position: "absolute",
            top: -6,
            right: -6,
            width: 20,
            height: 20,
            borderRadius: "50%",
            background: "#ef4444",
            border: "2px solid white",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            zIndex: 10,
            padding: 0,
          }}
          className="hover:bg-red-600 transition-colors"
        >
          <X style={{ width: 10, height: 10, color: "#fff", strokeWidth: 3 }} />
        </button>
      )}

      {editable && (
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png"
          style={{ display: "none" }}
          onChange={handleFile}
        />
      )}
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   ROLE CONFIG — UNCHANGED
══════════════════════════════════════════════════════════════ */
const ROLE_CONFIG = {
  student: {
    label: "Employee",
    id: "STU-0012",
    name: "Employee User",
    email: "employee@example.com",
    joined: "—",
    lastLogin: "—",
    avatar: "S",
    heroGradient: "from-[#7B2FF7] via-[#C030A0] to-[#F4962A]",
    accent: "violet",
  },
  trainer: {
    label: "Trainer",
    id: "TRN-0005",
    name: "Trainer User",
    email: "trainer@example.com",
    joined: "—",
    lastLogin: "—",
    avatar: "T",
    heroGradient: "from-[#7B2FF7] via-[#C030A0] to-[#F4962A]",
    accent: "emerald",
  },
  admin: {
    label: "Admin",
    id: "ADM-0001",
    name: "Admin User",
    email: "admin@example.com",
    joined: "—",
    lastLogin: "—",
    avatar: "A",
    heroGradient: "from-[#7B2FF7] via-[#C030A0] to-[#F4962A]",
    accent: "rose",
  },
  business: {
    label: "Business",
    id: "BUS-0003",
    name: "Business User",
    email: "business@example.com",
    joined: "—",
    lastLogin: "—",
    avatar: "B",
    heroGradient: "from-[#7B2FF7] via-[#C030A0] to-[#F4962A]",
    accent: "amber",
  },
};

/* ══════════════════════════════════════════════════════════════
   ACCENT MAP — UNCHANGED
══════════════════════════════════════════════════════════════ */
const ACCENT = {
  violet: {
    btn: "bg-violet-600 hover:bg-violet-700",
    text: "text-violet-600 dark:text-violet-400",
    badge:
      "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-500/20 dark:text-violet-300 dark:border-violet-500/30",
    bar: "bg-violet-500",
    ring: "focus:ring-violet-400",
    iconBg: "bg-violet-100 dark:bg-violet-500/20",
    highlight:
      "bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-300",
    solid: "bg-violet-500",
    tabActive: "bg-violet-600 hover:bg-violet-600 text-white",
  },
  emerald: {
    btn: "bg-emerald-600 hover:bg-emerald-700",
    text: "text-emerald-600 dark:text-emerald-400",
    badge:
      "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30",
    bar: "bg-emerald-500",
    ring: "focus:ring-emerald-400",
    iconBg: "bg-emerald-100 dark:bg-emerald-500/20",
    highlight:
      "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    solid: "bg-emerald-500",
    tabActive: "bg-emerald-600 hover:bg-emerald-600 text-white",
  },
  rose: {
    btn: "bg-rose-600 hover:bg-rose-700",
    text: "text-rose-600 dark:text-rose-400",
    badge:
      "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30",
    bar: "bg-rose-500",
    ring: "focus:ring-rose-400",
    iconBg: "bg-rose-100 dark:bg-rose-500/20",
    highlight:
      "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300",
    solid: "bg-rose-500",
    tabActive: "bg-rose-600 hover:bg-rose-600 text-white",
  },
  amber: {
    btn: "bg-amber-500 hover:bg-amber-600",
    text: "text-amber-600 dark:text-amber-400",
    badge:
      "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30",
    bar: "bg-amber-500",
    ring: "focus:ring-amber-400",
    iconBg: "bg-amber-100 dark:bg-amber-500/20",
    highlight:
      "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300",
    solid: "bg-amber-500",
    tabActive: "bg-amber-500 hover:bg-amber-500 text-white",
  },
};

/* ══════════════════════════════════════════════════════════════
   PROFILE SIDEBAR NAV — RESTYLED to match reference: mini profile
   card + "MAIN MENU" list + promo card + help footer, all inside
   one sticky white card. Same props/API as before (user, tabs,
   activeTab, onChange, accent) — no logic changed.
══════════════════════════════════════════════════════════════ */
const ProfileSidebarNav = ({ user, tabs, activeTab, onChange, accent }) => {
  const ac = ACCENT[accent] || ACCENT.violet;
  return (
    <aside className="w-full lg:w-72 shrink-0">
      <div className="rounded-2xl bg-white dark:bg-white/[0.03] border border-gray-100 dark:border-white/10 shadow-sm overflow-hidden lg:sticky lg:top-8">
        {/* Mini profile card */}
        <div className="flex flex-col items-center text-center gap-2 px-6 pt-8 pb-6">
          <Avatar initials={user.avatar} size={92} shape="rounded" online />
          <p className="text-base font-bold text-gray-900 dark:text-white mt-2">
            {user.name}
          </p>
          <span
            className={`inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${ac.badge}`}
          >
            {user.label}
          </span>
          <div className="flex flex-col items-center gap-1 mt-2 text-xs text-gray-400 dark:text-slate-500">
            <span className="flex items-center gap-1.5">
              <IdCard className="w-3.5 h-3.5" /> {user.id}
            </span>
            <span className="flex items-center gap-1.5 truncate max-w-[220px]">
              <Mail className="w-3.5 h-3.5" /> {user.email}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span className="text-xs text-emerald-500 font-medium">Active</span>
          </div>
        </div>

        {/* Nav items */}
        <div className="px-3">
          <p className="px-3 pb-2 text-[10px] font-bold text-gray-300 dark:text-slate-600 uppercase tracking-widest">
            Main Menu
          </p>
          <nav className="flex flex-col gap-1 pb-3">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onChange(tab.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? `${ac.tabActive} shadow-sm`
                      : "text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5 hover:text-gray-800 dark:hover:text-white"
                  }`}
                >
                  <tab.icon className="w-4 h-4 shrink-0" />
                  <span className="flex-1 text-left">{tab.label}</span>
                  {active && <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Promo card */}
        <div className="mx-3 mb-3 p-5 rounded-2xl bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/15">
          <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center mb-3">
            <Crown className="w-4.5 h-4.5 text-amber-500" />
          </div>
          <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-1">
            Complete Your Profile
          </h4>
          <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed mb-4">
            Complete your profile to unlock all features and personalize your
            learning experience.
          </p>
          <button
            onClick={() => onChange("details")}
            className={`w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-white/10 border border-violet-200 dark:border-violet-500/20 hover:bg-violet-100/60 dark:hover:bg-white/15 transition-colors ${ac.text}`}
          >
            Learn More <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </aside>
  );
};

/* ══════════════════════════════════════════════════════════════
   PROFILE HERO CARD — NEW, replaces the flat bordered hero.
   Purely presentational; percent derived from the same
   `completionItems` array the page already builds.
══════════════════════════════════════════════════════════════ */
const ProfileHeroCard = ({ user, accent, items }) => {
  const ac = ACCENT[accent] || ACCENT.violet;
  const percent = Math.round(
    (items.filter((i) => i.done).length / items.length) * 100,
  );
  return (
    <div className="relative overflow-hidden rounded-2xl p-6 sm:p-8 bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100/70 dark:from-orange-500/10 dark:via-amber-500/5 dark:to-orange-500/10 border border-orange-100/70 dark:border-white/10 shadow-sm">
      <div className="relative flex flex-col lg:flex-row items-start lg:items-center gap-6">
        <Avatar
          initials={user.avatar}
          size={88}
          editable
          online
          shape="rounded"
        />

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              {user.name}
            </h1>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${ac.badge}`}
            >
              {user.label}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-gray-500 dark:text-slate-400 mt-2">
            <span className="flex items-center gap-1.5">
              <IdCard className="w-3.5 h-3.5" /> {user.id}
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" /> {user.email}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> Joined {user.joined}
            </span>
          </div>

          <div className="mt-5 max-w-md">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-semibold text-gray-700 dark:text-white/80">
                Profile Completion
              </span>
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                {percent}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-white/70 dark:bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full ${ac.solid} transition-all duration-500`}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="hidden sm:flex flex-col items-center text-center bg-white/70 dark:bg-white/5 rounded-2xl px-6 py-5 shrink-0 backdrop-blur-sm">
          <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center mb-2">
            <Trophy className="w-5 h-5 text-amber-500" />
          </div>
          <p className="text-sm font-bold text-gray-900 dark:text-white whitespace-nowrap">
            {percent < 100 ? "Keep Going!" : "All Done!"}
          </p>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5 max-w-[150px]">
            {percent < 100
              ? "Complete your profile to unlock all features."
              : "Your profile is fully set up."}
          </p>
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   STAT CARD + STATS GRID — NEW, replaces the old badge-strip
   ProfileCompletionBar with 4 individual stat cards. All values
   derived from existing `items`/`user` props — no new data
   fetching or state.
══════════════════════════════════════════════════════════════ */
const StatCard = ({
  icon: Icon,
  label,
  value,
  footer,
  footerColor,
  iconBg,
  iconColor,
}) => (
  <div className="rounded-2xl p-5 bg-white dark:bg-white/[0.03] border border-gray-100 dark:border-white/10 shadow-sm">
    <div
      className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${iconBg}`}
    >
      <Icon className={`w-5 h-5 ${iconColor}`} />
    </div>
    <p className="text-xs text-gray-400 dark:text-slate-500 mb-1">{label}</p>
    <p className="text-lg font-bold text-gray-900 dark:text-white">{value}</p>
    {footer && (
      <p className={`text-xs font-medium mt-1 ${footerColor}`}>{footer}</p>
    )}
  </div>
);

const ProfileStatsGrid = ({ items, user, accent }) => {
  const ac = ACCENT[accent] || ACCENT.violet;
  const percent = Math.round(
    (items.filter((i) => i.done).length / items.length) * 100,
  );
  const emailDone = !!items.find((i) => i.label === "Email Verified")?.done;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        icon={User}
        label="Profile Completion"
        value={`${percent}%`}
        footer={percent < 100 ? "Keep it up!" : "Complete"}
        footerColor={ac.text}
        iconBg={ac.iconBg}
        iconColor={ac.text}
      />
      <StatCard
        icon={ShieldCheck}
        label="Email Verified"
        value={emailDone ? "Yes" : "No"}
        footer={emailDone ? "Verified" : "Pending"}
        footerColor={emailDone ? "text-emerald-500" : "text-red-500"}
        iconBg="bg-emerald-100 dark:bg-emerald-500/20"
        iconColor="text-emerald-500"
      />
      <StatCard
        icon={GraduationCap}
        label="Current Role"
        value={user.label}
        footer="Learning Journey"
        footerColor="text-orange-500"
        iconBg="bg-orange-100 dark:bg-orange-500/20"
        iconColor="text-orange-500"
      />
      <StatCard
        icon={Calendar}
        label="Member Since"
        value={user.joined}
        footer="—"
        footerColor="text-blue-500"
        iconBg="bg-blue-100 dark:bg-blue-500/20"
        iconColor="text-blue-500"
      />
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   PROFILE TIPS CARD — NEW, presentational only. Reuses the same
   `completionItems` list already computed on the page.
══════════════════════════════════════════════════════════════ */
const ProfileTipsCard = ({ accent, items }) => {
  const tips = [...items, { label: "Explore learning paths", done: false }];
  return (
    <div className="rounded-2xl p-5 bg-white dark:bg-white/[0.03] border border-gray-100 dark:border-white/10 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center">
          <Zap className="w-4 h-4 text-amber-500" />
        </div>
        <h4 className="text-sm font-bold text-gray-900 dark:text-white">
          Profile Tips
        </h4>
      </div>
      <ul className="space-y-2.5 mb-4">
        {tips.map((t) => (
          <li key={t.label} className="flex items-center gap-2 text-xs">
            {t.done ? (
              <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            ) : (
              <span className="w-3.5 h-3.5 rounded-full border-2 border-gray-300 dark:border-white/20 shrink-0" />
            )}
            <span
              className={
                t.done
                  ? "text-gray-700 dark:text-white/80"
                  : "text-gray-400 dark:text-slate-500"
              }
            >
              {t.label}
            </span>
          </li>
        ))}
      </ul>
      <button className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-500/20 transition-colors">
        View Learning Paths <ArrowRight className="w-3 h-3" />
      </button>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   SECURITY STATUS CARD — NEW, presentational only.
══════════════════════════════════════════════════════════════ */
const SecurityStatusCard = ({ accent, emailVerified }) => {
  const ac = ACCENT[accent] || ACCENT.violet;
  return (
    <div className="rounded-2xl p-5 bg-white dark:bg-white/[0.03] border border-gray-100 dark:border-white/10 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center ${ac.iconBg}`}
        >
          <Shield className={`w-4 h-4 ${ac.text}`} />
        </div>
        <h4 className="text-sm font-bold text-gray-900 dark:text-white">
          Security Status
        </h4>
      </div>
      <ul className="space-y-3.5 mb-4">
        <li className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck
              className={`w-4 h-4 shrink-0 ${emailVerified ? "text-emerald-500" : "text-gray-300 dark:text-slate-600"}`}
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-800 dark:text-white/85">
                Email Verification
              </p>
              <p className="text-[11px] text-gray-400 dark:text-slate-500">
                {emailVerified ? "Your email is verified" : "Not verified"}
              </p>
            </div>
          </div>
          {emailVerified && (
            <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
          )}
        </li>
        <li className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="w-4 h-4 shrink-0 text-emerald-500" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-800 dark:text-white/85">
                Password Strength
              </p>
              <p className="text-[11px] text-gray-400 dark:text-slate-500">
                Strong
              </p>
            </div>
          </div>
          <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
        </li>
        <li className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="w-4 h-4 shrink-0 text-orange-400" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-800 dark:text-white/85">
                Two-Factor Auth
              </p>
              <p className="text-[11px] text-gray-400 dark:text-slate-500">
                Not enabled
              </p>
            </div>
          </div>
          <Minus className="w-4 h-4 text-orange-400 shrink-0" />
        </li>
      </ul>
      <button
        className={`w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-opacity hover:opacity-80 ${ac.iconBg} ${ac.text}`}
      >
        Manage Security <ArrowRight className="w-3 h-3" />
      </button>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   TOAST COMPONENT — UNCHANGED
══════════════════════════════════════════════════════════════ */
const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [onClose]);

  const colors =
    type === "success"
      ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
      : "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-400";

  return (
    <div
           className={`fixed top-5 right-5 z-[100000] flex items-center gap-3 px-5 py-3.5 rounded-2xl border shadow-xl text-sm font-medium ${colors}`}
      style={{ animation: "slideIn 0.3s ease" }}
    >
      {type === "success" ? (
        <CheckCircle className="w-4 h-4 shrink-0" />
      ) : (
        <X className="w-4 h-4 shrink-0" />
      )}
      {message}
      <button onClick={onClose} className="ml-2 opacity-60 hover:opacity-100">
        <X className="w-3.5 h-3.5" />
      </button>
      <style>{`@keyframes slideIn{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   STEP 9: Profile Completed Success Popup
   Shown after "Save & Continue" whenever the user got here via
   returnTo (Step 8). "Continue" here triggers Step 10 — sending the
   user back to the exact page they originally clicked.
══════════════════════════════════════════════════════════════ */
const ProfileCompletedCelebration = ({ onContinue }) => (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.55)",
      zIndex: 2000,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
      backdropFilter: "blur(4px)",
    }}
    onClick={(e) => e.target === e.currentTarget && onContinue()}
  >
    <div
      style={{
        background: "#fff",
        borderRadius: 20,
        padding: "36px 28px",
        width: "100%",
        maxWidth: 380,
        textAlign: "center",
        boxShadow: "0 24px 64px rgba(0,0,0,0.25)",
      }}
    >
      <div
        style={{
          width: 60,
          height: 60,
          borderRadius: "50%",
          background: "rgba(22,163,74,0.12)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto 16px",
          position: "relative",
        }}
      >
        <CheckCircle size={32} color="#16a34a" strokeWidth={2} />
        <span
          style={{
            position: "absolute",
            top: -6,
            right: -10,
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: "#F97316",
          }}
        />
        <span
          style={{
            position: "absolute",
            top: 0,
            left: -10,
            width: 5,
            height: 5,
            borderRadius: "50%",
            background: "#16a34a",
          }}
        />
        <span
          style={{
            position: "absolute",
            bottom: -6,
            right: -6,
            width: 4,
            height: 4,
            borderRadius: "50%",
            background: "#F97316",
          }}
        />
      </div>
      <h2
        style={{
          fontSize: "1.2rem",
          fontWeight: 900,
          color: "#1e0e02",
          marginBottom: 8,
        }}
      >
        Congratulations! 🎉
      </h2>
      <p
        style={{
          fontSize: "0.85rem",
          color: "#64748b",
          lineHeight: 1.6,
          marginBottom: 22,
        }}
      >
        Your profile has been completed successfully.
      </p>
      <button
        onClick={onContinue}
        style={{
          width: "100%",
          padding: 13,
          background: "linear-gradient(135deg,#16a34a,#15803d)",
          color: "#fff",
          border: "none",
          borderRadius: 12,
          fontSize: "0.9rem",
          fontWeight: 700,
          cursor: "pointer",
        }}
      >
        Continue
      </button>
    </div>
  </div>
);

/* ══════════════════════════════════════════════════════════════
   SEARCHABLE DROPDOWN COMPONENT — UNCHANGED
══════════════════════════════════════════════════════════════ */
const SearchableDropdown = ({
  name,
  value,
  onChange,
  options: initialOptions,
  placeholder = "Select…",
  error = false,
  accentRing = "focus:ring-violet-400",
  addNewLabel = "Add New",
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState(initialOptions);
  const [addingNew, setAddingNew] = useState(false);
  const [newVal, setNewVal] = useState("");
  const containerRef = useRef(null);
  const searchRef = useRef(null);
  const newInputRef = useRef(null);

  useEffect(() => {
    setOptions((prev) => {
      const merged = [...initialOptions];
      prev.forEach((o) => {
        if (!merged.includes(o)) merged.push(o);
      });
      return merged;
    });
  }, [initialOptions]);

  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setAddingNew(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (open && searchRef.current) searchRef.current.focus();
  }, [open]);

  useEffect(() => {
    if (addingNew && newInputRef.current) newInputRef.current.focus();
  }, [addingNew]);

  const filtered = options.filter((o) =>
    o.toLowerCase().includes(search.toLowerCase()),
  );

  const select = (val) => {
    onChange({ target: { name, value: val } });
    setOpen(false);
    setSearch("");
    setAddingNew(false);
  };

  const handleAddNew = () => {
    const trimmed = newVal.trim();
    if (!trimmed) return;
    if (!options.includes(trimmed)) setOptions((p) => [...p, trimmed]);
    select(trimmed);
    setNewVal("");
  };

  const borderCls = error
    ? "border-red-400"
    : "border-gray-300 dark:border-white/20";

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((p) => !p)}
        className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border ${borderCls} text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${accentRing} transition-colors disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        <span className={value ? "" : "text-gray-400 dark:text-white/30"}>
          {value || placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-gray-400 dark:text-white/40 transition-transform duration-200 shrink-0 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Dropdown panel */}
      {open && (
        <div
          className="absolute z-50 mt-1.5 w-full rounded-xl bg-white dark:bg-[#1a1a2e] border border-gray-200 dark:border-white/10 shadow-xl overflow-hidden"
          style={{ animation: "dropIn 0.15s ease" }}
        >
          <style>{`
            @keyframes dropIn {
              from { opacity: 0; transform: translateY(-6px); }
              to   { opacity: 1; transform: translateY(0); }
            }
          `}</style>

          {/* Search */}
          <div className="p-2 border-b border-gray-100 dark:border-white/10">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 dark:bg-white/10">
              <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                className="flex-1 bg-transparent text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30 focus:outline-none"
              />
              {search && (
                <button onClick={() => setSearch("")}>
                  <X className="w-3 h-3 text-gray-400 hover:text-gray-600 dark:hover:text-white/70" />
                </button>
              )}
            </div>
          </div>

          {/* Options list */}
          <div className="max-h-48 overflow-y-auto">
            {filtered.length === 0 && !addingNew && (
              <p className="px-4 py-3 text-xs text-gray-400 dark:text-slate-500">
                No results found
              </p>
            )}
            {filtered.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => select(opt)}
                className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-gray-50 dark:hover:bg-white/5 flex items-center justify-between ${
                  value === opt
                    ? "text-gray-900 dark:text-white font-medium bg-gray-50 dark:bg-white/5"
                    : "text-gray-700 dark:text-white/80"
                }`}
              >
                {opt}
                {value === opt && (
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                )}
              </button>
            ))}
          </div>

          {/* Add New */}
          <div className="border-t border-gray-100 dark:border-white/10 p-2">
            {addingNew ? (
              <div className="flex gap-2 px-1">
                <input
                  ref={newInputRef}
                  type="text"
                  value={newVal}
                  onChange={(e) => setNewVal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddNew();
                    if (e.key === "Escape") {
                      setAddingNew(false);
                      setNewVal("");
                    }
                  }}
                  placeholder="Type and press Enter"
                  className="flex-1 px-3 py-2 rounded-lg text-sm bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/20 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddNew}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-gray-900 dark:bg-white/20 text-white transition-colors hover:bg-gray-700"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingNew(false);
                    setNewVal("");
                  }}
                  className="px-2 py-2 rounded-lg text-xs text-gray-400 hover:text-gray-600 dark:hover:text-white/70"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAddingNew(true)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                {addNewLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   MULTI-SELECT SEARCHABLE DROPDOWN — UNCHANGED
══════════════════════════════════════════════════════════════ */
const MultiSearchableDropdown = ({
  name,
  value = [],
  onChange,
  options: initialOptions,
  placeholder = "Select…",
  error = false,
  accentRing = "focus:ring-emerald-400",
  accentBadge = "",
  addNewLabel = "Add New",
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState(initialOptions);
  const [addingNew, setAddingNew] = useState(false);
  const [newVal, setNewVal] = useState("");
  const containerRef = useRef(null);
  const searchRef = useRef(null);
  const newInputRef = useRef(null);

  useEffect(() => {
    setOptions((prev) => {
      const merged = [...initialOptions];
      prev.forEach((o) => {
        if (!merged.includes(o)) merged.push(o);
      });
      return merged;
    });
  }, [initialOptions]);

  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        setAddingNew(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (open && searchRef.current) searchRef.current.focus();
  }, [open]);

  useEffect(() => {
    if (addingNew && newInputRef.current) newInputRef.current.focus();
  }, [addingNew]);

  const filtered = options.filter((o) =>
    o.toLowerCase().includes(search.toLowerCase()),
  );

  const toggle = (opt) => {
    const next = value.includes(opt)
      ? value.filter((x) => x !== opt)
      : [...value, opt];
    onChange({ target: { name, value: next } });
  };

  const handleAddNew = () => {
    const trimmed = newVal.trim();
    if (!trimmed) return;
    if (!options.includes(trimmed)) setOptions((p) => [...p, trimmed]);
    if (!value.includes(trimmed)) {
      onChange({ target: { name, value: [...value, trimmed] } });
    }
    setNewVal("");
    setAddingNew(false);
  };

  const borderCls = error
    ? "border-red-400"
    : "border-gray-300 dark:border-white/20";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border ${borderCls} text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${accentRing} transition-colors min-h-[42px]`}
      >
        <span
          className={
            value.length
              ? "text-gray-900 dark:text-white"
              : "text-gray-400 dark:text-white/30"
          }
        >
          {value.length ? `${value.length} selected` : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-gray-400 dark:text-white/40 transition-transform duration-200 shrink-0 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {value.map((v) => (
            <span
              key={v}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${accentBadge}`}
            >
              {v}
              <button
                type="button"
                onClick={() => toggle(v)}
                className="ml-0.5 opacity-70 hover:opacity-100"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div
          className="absolute z-50 mt-1.5 w-full rounded-xl bg-white dark:bg-[#1a1a2e] border border-gray-200 dark:border-white/10 shadow-xl overflow-hidden"
          style={{ animation: "dropIn 0.15s ease" }}
        >
          <style>{`@keyframes dropIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}`}</style>
          <div className="p-2 border-b border-gray-100 dark:border-white/10">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-100 dark:bg-white/10">
              <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                className="flex-1 bg-transparent text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30 focus:outline-none"
              />
              {search && (
                <button onClick={() => setSearch("")}>
                  <X className="w-3 h-3 text-gray-400" />
                </button>
              )}
            </div>
          </div>
          <div className="max-h-48 overflow-y-auto">
            {filtered.map((opt) => {
              const checked = value.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggle(opt)}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-gray-50 dark:hover:bg-white/5 flex items-center gap-3 ${
                    checked
                      ? "font-medium text-gray-900 dark:text-white"
                      : "text-gray-700 dark:text-white/80"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                      checked
                        ? "bg-emerald-500 border-emerald-500"
                        : "border-gray-300 dark:border-white/20"
                    }`}
                  >
                    {checked && <CheckCircle className="w-3 h-3 text-white" />}
                  </span>
                  {opt}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="px-4 py-3 text-xs text-gray-400 dark:text-slate-500">
                No results
              </p>
            )}
          </div>
          <div className="border-t border-gray-100 dark:border-white/10 p-2">
            {addingNew ? (
              <div className="flex gap-2 px-1">
                <input
                  ref={newInputRef}
                  type="text"
                  value={newVal}
                  onChange={(e) => setNewVal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddNew();
                  }}
                  placeholder="Type and press Enter"
                  className="flex-1 px-3 py-2 rounded-lg text-sm bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/20 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddNew}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-gray-900 dark:bg-white/20 text-white"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingNew(false);
                    setNewVal("");
                  }}
                  className="px-2 py-2 rounded-lg text-xs text-gray-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAddingNew(true)}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                {addNewLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   PROFILE INFO TAB — LOGIC UNCHANGED. Avatar block restyled to a
   dashed upload box (matches reference); fields restyled with
   inline leading icons. Same state, same handlers, same API call.
══════════════════════════════════════════════════════════════ */
const ProfileInfoTab = ({ user, accent, onProfileUpdate, returnTo }) => {
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(user.name);
  const [toast, setToast] = useState(null);
  const [showCelebration, setShowCelebration] = useState(false); // Step 9
  const { uploadImage, removeImage, profileImage } = useAvatarContext();
  const fileInputRef = useRef(null);
  const ac = ACCENT[accent];

  useEffect(() => {
    if (!editing) setName(user.name);
  }, [user.name, editing]);

  const showToast = (message, type = "success") => setToast({ message, type });

  const handleSave = async () => {
    if (!name.trim()) {
      showToast("Name cannot be empty", "error");
      return;
    }
    setSaving(true);
    try {
      await userService.updateMyProfile({ displayName: name.trim() });
      if (onProfileUpdate) onProfileUpdate({ name: name.trim() });
      setEditing(false);
      showToast("Profile updated successfully");
      if (returnTo) setShowCelebration(true);
    } catch (err) {
      console.error("Save failed:", err);
      showToast("Failed to update profile. Please try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {showCelebration && (
        <ProfileCompletedCelebration
          onContinue={() => {
            setShowCelebration(false);
            navigate(returnTo);
          }}
        />
      )}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${ac.iconBg}`}
          >
            <User className={`w-4 h-4 ${ac.text}`} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Personal Information
            </h3>
            <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">
              Manage and update your personal details
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button
                onClick={() => setEditing(false)}
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/70 hover:bg-gray-200 dark:hover:bg-white/20 transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm text-white ${ac.btn} shadow transition-colors disabled:opacity-60`}
              >
                {saving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />{" "}
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" /> Save Changes
                  </>
                )}
              </button>
            </>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm bg-white dark:bg-white/10 border border-gray-200 dark:border-white/20 text-gray-700 dark:text-white/80 hover:bg-gray-50 dark:hover:bg-white/20 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit Profile
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6">
        {/* Dashed upload box — same uploadImage / removeImage handlers as before */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="flex flex-col items-center justify-center gap-1.5 p-6 rounded-2xl border-2 border-dashed border-gray-200 dark:border-white/15 bg-gray-50/60 dark:bg-white/[0.02] cursor-pointer hover:border-violet-300 dark:hover:border-violet-500/40 transition-colors text-center min-h-[220px]"
        >
          {profileImage ? (
            <Avatar
              initials={user.avatar}
              size={64}
              shape="rounded"
              className="mb-1"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-violet-100 dark:bg-violet-500/20 flex items-center justify-center mb-1">
              <UploadCloud className="w-6 h-6 text-violet-500" />
            </div>
          )}
          <p className="text-sm font-semibold text-gray-800 dark:text-white">
            Profile Photo
          </p>
          <p className="text-xs text-gray-400 dark:text-slate-500">
            JPG, PNG up to 5MB
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className={`mt-2 flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium text-white ${ac.btn} transition-colors`}
          >
            <Upload className="w-3 h-3" /> Upload Image
          </button>
          {profileImage && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                removeImage();
              }}
              className="text-xs text-red-500 hover:underline mt-1.5"
            >
              Remove Photo
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f && (f.type === "image/jpeg" || f.type === "image/png"))
                uploadImage(f);
              e.target.value = "";
            }}
          />
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 dark:text-slate-400">
              Full Name
            </label>
            {editing ? (
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-sm transition-all bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/20 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30 focus:outline-none focus:ring-2 ${ac.ring}`}
                />
              </div>
            ) : (
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <p className="pl-10 pr-4 py-2.5 rounded-xl text-sm bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-800 dark:text-white/85">
                  {name || "—"}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 dark:text-slate-400">
              Role
            </label>
            <div className="relative">
              <IdCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <p className="pl-10 pr-20 py-2.5 rounded-xl text-sm bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/50 select-none">
                {user.label}
              </p>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-white/40 border border-gray-200 dark:border-white/10">
                <Lock className="w-2.5 h-2.5" /> Locked
              </span>
            </div>
            <p className="text-xs text-gray-400 dark:text-slate-500 pl-1">
              Role cannot be changed from this page
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 dark:text-slate-400">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <p className="pl-10 pr-20 py-2.5 rounded-xl text-sm bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/50 select-none">
                {user.email}
              </p>
              <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-white/40 border border-gray-200 dark:border-white/10">
                <Lock className="w-2.5 h-2.5" /> Locked
              </span>
            </div>
            <p className="text-xs text-gray-400 dark:text-slate-500 pl-1">
              Email cannot be changed from this page
            </p>
          </div>
        </div>
      </div>

      {editing && (
        <button
          onClick={handleSave}
          disabled={saving}
          className={`flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm text-white ${ac.btn} shadow transition-colors disabled:opacity-60`}
        >
          {saving ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />{" "}
              Saving…
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5" /> Save Changes
            </>
          )}
        </button>
      )}
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   COUNTRY CODES — UNCHANGED
══════════════════════════════════════════════════════════════ */
const COUNTRY_CODES = [
  { code: "+91", label: "🇮🇳 +91  India" },
  { code: "+1", label: "🇺🇸 +1   USA / Canada" },
  { code: "+44", label: "🇬🇧 +44  UK" },
  { code: "+61", label: "🇦🇺 +61  Australia" },
  { code: "+971", label: "🇦🇪 +971 UAE" },
  { code: "+65", label: "🇸🇬 +65  Singapore" },
  { code: "+60", label: "🇲🇾 +60  Malaysia" },
  { code: "+49", label: "🇩🇪 +49  Germany" },
  { code: "+33", label: "🇫🇷 +33  France" },
  { code: "+81", label: "🇯🇵 +81  Japan" },
  { code: "+86", label: "🇨🇳 +86  China" },
  { code: "+7", label: "🇷🇺 +7   Russia" },
  { code: "+55", label: "🇧🇷 +55  Brazil" },
  { code: "+27", label: "🇿🇦 +27  South Africa" },
  { code: "+92", label: "🇵🇰 +92  Pakistan" },
  { code: "+880", label: "🇧🇩 +880 Bangladesh" },
  { code: "+94", label: "🇱🇰 +94  Sri Lanka" },
  { code: "+977", label: "🇳🇵 +977 Nepal" },
];

/* ══════════════════════════════════════════════════════════════
   DETAILS TAB HELPERS — UNCHANGED
══════════════════════════════════════════════════════════════ */
const LABEL_CLS =
  "flex items-center gap-1.5 text-xs font-semibold text-gray-400 dark:text-slate-400 uppercase tracking-widest mb-1.5";

const STATIC_CLS =
  "px-4 py-2.5 rounded-xl text-sm bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-800 dark:text-white/85 min-h-[42px]";

const DetailField = ({ icon: Icon, label, children }) => (
  <div className="space-y-1.5">
    <label className={LABEL_CLS}>
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {label}
    </label>
    {children}
  </div>
);

const StaticVal = ({ val }) => <p className={STATIC_CLS}>{val || "—"}</p>;

const ErrorMsg = ({ msg }) =>
  msg ? (
    <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
      <X className="w-3 h-3" /> {msg}
    </p>
  ) : null;

/* ══════════════════════════════════════════════════════════════
   DROPDOWN DATA CONSTANTS — UNCHANGED
══════════════════════════════════════════════════════════════ */
const DD_GENDER = ["Male", "Female", "Other", "Prefer not to say"];

const DD_COUNTRY = [
  "India",
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "Germany",
  "France",
  "Singapore",
  "Japan",
  "UAE",
  "Saudi Arabia",
  "Malaysia",
  "Nepal",
  "Sri Lanka",
  "Pakistan",
  "Bangladesh",
  "South Africa",
  "Brazil",
  "New Zealand",
  "Netherlands",
];

const DD_STATE = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

const DD_CITY = [
  "Hyderabad",
  "Bangalore",
  "Chennai",
  "Mumbai",
  "Delhi",
  "Noida",
  "Gurgaon",
  "Pune",
  "Kolkata",
  "Lucknow",
  "Ahmedabad",
  "Surat",
  "Indore",
  "Jaipur",
  "Patna",
  "Ranchi",
  "Kochi",
  "Chandigarh",
  "Visakhapatnam",
  "Coimbatore",
];

const DD_QUALIFICATION = [
  "10th",
  "12th",
  "Diploma",
  "ITI",
  "Polytechnic",
  "B.Tech",
  "B.E.",
  "BCA",
  "B.Sc",
  "B.Com",
  "BA",
  "BBA",
  "MBA",
  "MCA",
  "M.Tech",
  "M.Sc",
  "MA",
  "PhD",
  "Post Doctorate",
  "Other",
];

const DD_COLLEGE = [
  "IIT Delhi",
  "IIT Bombay",
  "IIT Madras",
  "IIT Kanpur",
  "IIT Kharagpur",
  "BITS Pilani",
  "NIT Trichy",
  "NIT Surathkal",
  "Delhi University",
  "Anna University",
  "VIT",
  "SRM",
  "KIIT",
  "Amity University",
  "LPU",
  "Chandigarh University",
  "Manipal University",
  "JNTU Hyderabad",
  "AMU",
  "Jamia",
];

const DD_DOMAIN = [
  "Full Stack Development",
  "Frontend Development",
  "Backend Development",
  "React.js",
  "Angular",
  "Vue.js",
  "Java",
  "Spring Boot",
  "Python",
  "Django",
  "Node.js",
  "DevOps",
  "AWS",
  "Azure",
  "Cyber Security",
  "Data Science",
  "Artificial Intelligence",
  "Machine Learning",
  "UI/UX Design",
  "Testing / QA",
  "Mobile Development",
];

const DD_EXPERIENCE = [
  "Fresher",
  "Internship",
  "Less than 1 Year",
  "1 Year",
  "2 Years",
  "3 Years",
  "4 Years",
  "5 Years",
  "6–10 Years",
  "10+ Years",
];

// Generate years dynamically from 1980 to current+5
const DD_YEAR_OF_PASSING = (() => {
  const cur = new Date().getFullYear();
  const years = [];
  for (let y = cur + 5; y >= 1980; y--) years.push(String(y));
  return years;
})();

const DD_TRAINER_COUNTRY = DD_COUNTRY;

const DD_COURSE_TOPIC = [
  "React.js",
  "Angular",
  "Vue.js",
  "Python",
  "Java",
  "Spring Boot",
  "Node.js",
  "AWS",
  "Azure",
  "Cloud Computing",
  "Networking",
  "Cyber Security",
  "AI / ML",
  "Data Science",
  "Testing / QA",
  "DevOps",
  "Docker & Kubernetes",
  "SQL / Databases",
  "UI/UX Design",
  "Blockchain",
];

const DD_AUDIENCE_SIZE = [
  "0–1K",
  "1K–10K",
  "10K–50K",
  "50K–100K",
  "100K+",
  "500K+",
];

const DD_FULL_TIME_ROLE = [
  "Yes",
  "No",
  "Part Time",
  "Freelancer",
  "Consultant",
];

const DD_PLATFORMS = [
  "YouTube",
  "Instagram",
  "LinkedIn",
  "Facebook",
  "Twitter/X",
  "Podcast",
  "Telegram",
  "WhatsApp",
  "Discord",
  "TikTok",
  "Blog",
  "Newsletter",
  "Other",
];

const DD_INDUSTRY = [
  "EdTech",
  "FinTech",
  "Healthcare",
  "Retail",
  "Manufacturing",
  "Consulting",
  "Government",
  "IT Services",
  "Media",
  "Real Estate",
  "Education",
  "Banking",
  "Insurance",
  "Telecom",
  "Logistics",
  "NGO",
  "E-Commerce",
  "Other",
];

const DD_LOCATION = [
  "Hyderabad, India",
  "Bangalore, India",
  "Mumbai, India",
  "Delhi, India",
  "Chennai, India",
  "Pune, India",
  "Kolkata, India",
  "Ahmedabad, India",
  "Dubai, UAE",
  "Singapore",
  "London, UK",
  "New York, USA",
  "Toronto, Canada",
  "Sydney, Australia",
  "Berlin, Germany",
];

const DD_ORG_DOMAIN = [
  "Education",
  "Software",
  "Healthcare",
  "Finance",
  "Manufacturing",
  "Retail",
  "Consulting",
  "Enterprise",
  "Startup",
  "Government",
];

/* ══════════════════════════════════════════════════════════════
   STUDENT DETAILS TAB — UNCHANGED (logic identical)
══════════════════════════════════════════════════════════════ */
const StudentDetailsTab = ({ accent, returnTo }) => {
  const navigate = useNavigate();
  const ac = ACCENT[accent];
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [showCelebration, setShowCelebration] = useState(false); // Step 9
  const [errors, setErrors] = useState({});

  const empty = {
    dialCode: "+91",
    localNumber: "",
    dateOfBirth: "",
    gender: "",
    city: "",
    state: "",
    country: "",
    qualification: "",
    collegeName: "",
    yearOfPassing: "",
    domain: "",
    experience: "",
  };
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(empty);

  const fieldRefs = useRef({});

  const parseMobile = useCallback((raw = "") => {
    if (!raw) return { dialCode: "+91", localNumber: "" };
    const match = COUNTRY_CODES.find((c) => raw.startsWith(c.code));
    return match
      ? {
          dialCode: match.code,
          localNumber: raw.slice(match.code.length).trim(),
        }
      : { dialCode: "+91", localNumber: raw };
  }, []);

  useEffect(() => {
    userService
      .getStudentProfile()
      .then((res) => {
        const d = res.data || {};
        const { dialCode, localNumber } = parseMobile(d.mobileNumber);
        const loaded = {
          dialCode,
          localNumber,
          dateOfBirth: d.dateOfBirth || "",
          gender: d.gender || "",
          city: d.city || "",
          state: d.state || "",
          country: d.country || "",
          qualification: d.qualification || "",
          collegeName: d.collegeName || "",
          yearOfPassing: d.yearOfPassing || "",
          domain: d.domain || "",
          experience: d.experience || "",
        };
        setForm(loaded);
        setDraft(loaded);
      })
      .catch(() => {});
  }, [parseMobile]);

  const showToast = (msg, type = "success") => setToast({ message: msg, type });
  const startEdit = () => {
    setDraft({ ...form });
    setErrors({});
    setEditing(true);
  };
  const cancelEdit = () => {
    setDraft({ ...form });
    setErrors({});
    setEditing(false);
  };

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setDraft((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: "" }));
  }, []);

  const validate = (d) => {
    const errs = {};
    if (!d.localNumber.trim()) errs.localNumber = "Mobile number is required";
    else if (!/^\d{6,15}$/.test(d.localNumber.trim()))
      errs.localNumber = "Enter 6–15 digits only";

    if (!d.dateOfBirth) errs.dateOfBirth = "Date of birth is required";
    else {
      const dob = new Date(d.dateOfBirth);
      const now = new Date();
      const age = now.getFullYear() - dob.getFullYear();
      if (dob >= now) errs.dateOfBirth = "Must be a past date";
      else if (age < 10) errs.dateOfBirth = "Age must be at least 10";
      else if (age > 100) errs.dateOfBirth = "Age must be under 100";
    }

    if (!d.gender) errs.gender = "Gender is required";
    if (!d.city.trim()) errs.city = "City is required";
    if (!d.state.trim()) errs.state = "State is required";
    if (!d.country.trim()) errs.country = "Country is required";
    if (!d.qualification.trim())
      errs.qualification = "Qualification is required";
    if (!d.collegeName.trim())
      errs.collegeName = "College / Institute is required";
    if (!d.yearOfPassing) errs.yearOfPassing = "Year of Passing is required";
    if (!d.domain.trim()) errs.domain = "Domain is required";
    if (!d.experience.trim()) errs.experience = "Experience is required";

    return errs;
  };

  const handleSave = async () => {
    const errs = validate(draft);
    if (Object.keys(errs).length) {
      setErrors(errs);
      showToast("Please fix all errors before saving", "error");
      const firstKey = Object.keys(errs)[0];
      if (fieldRefs.current[firstKey]) fieldRefs.current[firstKey].focus?.();
      return;
    }
    setSaving(true);
    try {
      const payload = {
        mobileNumber: draft.localNumber.trim()
          ? `${draft.dialCode}${draft.localNumber.trim()}`
          : "",
        dateOfBirth: draft.dateOfBirth,
        gender: draft.gender,
        city: draft.city.trim(),
        state: draft.state.trim(),
        country: draft.country.trim(),
        qualification: draft.qualification.trim(),
        collegeName: draft.collegeName.trim(),
        yearOfPassing: draft.yearOfPassing,
        domain: draft.domain.trim(),
        experience: draft.experience.trim(),
      };
      await userService.updateStudentProfile(payload);
      setForm({ ...draft });
      setEditing(false);
      showToast("Details saved successfully");
      syncProfileCompleted(true);
      if (returnTo) setShowCelebration(true);
    } catch {
      showToast("Failed to save. Try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  const inputCls = (f) =>
    `w-full px-4 py-2.5 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border ${
      errors[f]
        ? "border-red-400 focus:ring-red-400"
        : `border-gray-300 dark:border-white/20 focus:ring-2 ${ac.ring}`
    } text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30 focus:outline-none`;

  const displayMobile = form.localNumber
    ? `${form.dialCode} ${form.localNumber}`
    : "";

  return (
    <div className="space-y-8">
      {showCelebration && (
        <ProfileCompletedCelebration
          onContinue={() => {
            setShowCelebration(false);
            navigate(returnTo);
          }}
        />
      )}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            Profile Details
          </h3>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">
            Personal, location and education details
          </p>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button
                onClick={cancelEdit}
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/70 hover:bg-gray-200 dark:hover:bg-white/20 transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm text-white ${ac.btn} shadow transition-colors disabled:opacity-60`}
              >
                {saving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />{" "}
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" /> Save Details
                  </>
                )}
              </button>
            </>
          ) : (
            <button
              onClick={startEdit}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/20 text-gray-700 dark:text-white/80 hover:bg-gray-200 dark:hover:bg-white/20 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit Details
            </button>
          )}
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
          <User className="w-3.5 h-3.5" /> Personal Info
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <DetailField icon={Phone} label="Mobile Number">
            {editing ? (
              <div className="space-y-1">
                <div className="flex gap-2">
                  <select
                    name="dialCode"
                    value={draft.dialCode}
                    onChange={handleChange}
                    className={`shrink-0 w-36 px-2 py-2.5 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/20 text-gray-900 dark:text-white focus:outline-none focus:ring-2 ${ac.ring}`}
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    ref={(el) => (fieldRefs.current.localNumber = el)}
                    type="tel"
                    name="localNumber"
                    placeholder="9876543210"
                    value={draft.localNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "");
                      handleChange({
                        target: { name: "localNumber", value: val },
                      });
                    }}
                    maxLength={15}
                    className={inputCls("localNumber")}
                  />
                </div>
                <ErrorMsg msg={errors.localNumber} />
              </div>
            ) : (
              <StaticVal val={displayMobile} />
            )}
          </DetailField>

          <DetailField icon={Calendar} label="Date of Birth">
            {editing ? (
              <div>
                <input
                  ref={(el) => (fieldRefs.current.dateOfBirth = el)}
                  type="date"
                  name="dateOfBirth"
                  value={draft.dateOfBirth}
                  onChange={handleChange}
                  max={new Date().toISOString().split("T")[0]}
                  className={inputCls("dateOfBirth")}
                />
                <ErrorMsg msg={errors.dateOfBirth} />
              </div>
            ) : (
              <StaticVal val={form.dateOfBirth} />
            )}
          </DetailField>

          <DetailField icon={Users} label="Gender">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="gender"
                  value={draft.gender}
                  onChange={handleChange}
                  options={DD_GENDER}
                  placeholder="Select gender"
                  error={!!errors.gender}
                  accentRing={ac.ring}
                  addNewLabel="Add New Gender"
                />
                <ErrorMsg msg={errors.gender} />
              </div>
            ) : (
              <StaticVal val={form.gender} />
            )}
          </DetailField>
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5" /> Location
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <DetailField icon={MapPin} label="City">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="city"
                  value={draft.city}
                  onChange={handleChange}
                  options={DD_CITY}
                  placeholder="Select city"
                  error={!!errors.city}
                  accentRing={ac.ring}
                  addNewLabel="Add New City"
                />
                <ErrorMsg msg={errors.city} />
              </div>
            ) : (
              <StaticVal val={form.city} />
            )}
          </DetailField>

          <DetailField icon={MapPin} label="State">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="state"
                  value={draft.state}
                  onChange={handleChange}
                  options={DD_STATE}
                  placeholder="Select state"
                  error={!!errors.state}
                  accentRing={ac.ring}
                  addNewLabel="Add New State"
                />
                <ErrorMsg msg={errors.state} />
              </div>
            ) : (
              <StaticVal val={form.state} />
            )}
          </DetailField>

          <DetailField icon={MapPin} label="Country">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="country"
                  value={draft.country}
                  onChange={handleChange}
                  options={DD_COUNTRY}
                  placeholder="Select country"
                  error={!!errors.country}
                  accentRing={ac.ring}
                  addNewLabel="Add New Country"
                />
                <ErrorMsg msg={errors.country} />
              </div>
            ) : (
              <StaticVal val={form.country} />
            )}
          </DetailField>
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
          <GraduationCap className="w-3.5 h-3.5" /> Education & Professional
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <DetailField icon={BookOpen} label="Qualification">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="qualification"
                  value={draft.qualification}
                  onChange={handleChange}
                  options={DD_QUALIFICATION}
                  placeholder="Select qualification"
                  error={!!errors.qualification}
                  accentRing={ac.ring}
                  addNewLabel="Add New Qualification"
                />
                <ErrorMsg msg={errors.qualification} />
              </div>
            ) : (
              <StaticVal val={form.qualification} />
            )}
          </DetailField>

          <DetailField icon={Building2} label="College / Institute">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="collegeName"
                  value={draft.collegeName}
                  onChange={handleChange}
                  options={DD_COLLEGE}
                  placeholder="Select college"
                  error={!!errors.collegeName}
                  accentRing={ac.ring}
                  addNewLabel="Add New College"
                />
                <ErrorMsg msg={errors.collegeName} />
              </div>
            ) : (
              <StaticVal val={form.collegeName} />
            )}
          </DetailField>

          <DetailField icon={Calendar} label="Year of Passing">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="yearOfPassing"
                  value={draft.yearOfPassing}
                  onChange={handleChange}
                  options={DD_YEAR_OF_PASSING}
                  placeholder="Select year"
                  error={!!errors.yearOfPassing}
                  accentRing={ac.ring}
                  addNewLabel="Add Custom Year"
                />
                <ErrorMsg msg={errors.yearOfPassing} />
              </div>
            ) : (
              <StaticVal val={form.yearOfPassing} />
            )}
          </DetailField>

          <DetailField icon={Briefcase} label="Domain / Area of Interest">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="domain"
                  value={draft.domain}
                  onChange={handleChange}
                  options={DD_DOMAIN}
                  placeholder="Select domain"
                  error={!!errors.domain}
                  accentRing={ac.ring}
                  addNewLabel="Add New Domain"
                />
                <ErrorMsg msg={errors.domain} />
              </div>
            ) : (
              <StaticVal val={form.domain} />
            )}
          </DetailField>

          <div className="sm:col-span-2">
            <DetailField icon={TrendingUp} label="Experience">
              {editing ? (
                <div>
                  <SearchableDropdown
                    name="experience"
                    value={draft.experience}
                    onChange={handleChange}
                    options={DD_EXPERIENCE}
                    placeholder="Select experience"
                    error={!!errors.experience}
                    accentRing={ac.ring}
                    addNewLabel="Add New Experience"
                  />
                  <ErrorMsg msg={errors.experience} />
                </div>
              ) : (
                <StaticVal val={form.experience} />
              )}
            </DetailField>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   TRAINER DETAILS TAB — UNCHANGED (logic identical)
══════════════════════════════════════════════════════════════ */
const TrainerDetailsTab = ({ accent, returnTo }) => {
  const navigate = useNavigate();
  const ac = ACCENT[accent];
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [showCelebration, setShowCelebration] = useState(false); // Step 9
  const [errors, setErrors] = useState({});

  const empty = {
    linkedinUrl: "",
    country: "",
    audienceSize: "",
    fullTimeRole: "",
    courseTopic: "",
    platforms: [],
  };
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(empty);

  useEffect(() => {
    userService
      .getTrainerProfile()
      .then((res) => {
        const d = res.data || {};
        const loaded = {
          linkedinUrl: d.linkedinUrl || "",
          country: d.country || "",
          audienceSize: d.audienceSize || "",
          fullTimeRole: d.fullTimeRole || "",
          courseTopic: d.courseTopic || "",
          platforms: Array.isArray(d.platforms)
            ? d.platforms
            : d.platforms
              ? d.platforms
                  .split(",")
                  .map((p) => p.trim())
                  .filter(Boolean)
              : [],
        };
        setForm(loaded);
        setDraft(loaded);
      })
      .catch(() => {});
  }, []);

  const showToast = (msg, type = "success") => setToast({ message: msg, type });
  const startEdit = () => {
    setDraft({ ...form, platforms: [...(form.platforms || [])] });
    setErrors({});
    setEditing(true);
  };
  const cancelEdit = () => {
    setDraft({ ...form, platforms: [...(form.platforms || [])] });
    setErrors({});
    setEditing(false);
  };

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setDraft((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: "" }));
  }, []);

  const validate = (d) => {
    const errs = {};
    if (d.linkedinUrl && !/^https?:\/\/.+/.test(d.linkedinUrl.trim()))
      errs.linkedinUrl = "Enter a valid URL starting with http:// or https://";
    if (!d.country.trim()) errs.country = "Country is required";
    if (!d.courseTopic.trim()) errs.courseTopic = "Course topic is required";
    if (!d.audienceSize) errs.audienceSize = "Audience size is required";
    if (!d.fullTimeRole)
      errs.fullTimeRole = "Full-time role selection is required";
    return errs;
  };

  const handleSave = async () => {
    const errs = validate(draft);
    if (Object.keys(errs).length) {
      setErrors(errs);
      showToast("Please fix all errors before saving", "error");
      return;
    }
    setSaving(true);
    try {
      await userService.updateTrainerProfile(draft);
      setForm({ ...draft });
      setEditing(false);
      showToast("Trainer profile saved");
      syncProfileCompleted(true);
      if (returnTo) setShowCelebration(true);
    } catch {
      showToast("Failed to save. Try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  const inputCls = (f) =>
    `w-full px-4 py-2.5 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border ${
      errors[f] ? "border-red-400" : `border-gray-300 dark:border-white/20`
    } text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30 focus:outline-none focus:ring-2 ${ac.ring}`;

  return (
    <div className="space-y-8">
      {showCelebration && (
        <ProfileCompletedCelebration
          onContinue={() => {
            setShowCelebration(false);
            navigate(returnTo);
          }}
        />
      )}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            Trainer Profile
          </h3>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">
            Your training background and platform details
          </p>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button
                onClick={cancelEdit}
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/70 hover:bg-gray-200 transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm text-white ${ac.btn} shadow transition-colors disabled:opacity-60`}
              >
                {saving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />{" "}
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" /> Save Profile
                  </>
                )}
              </button>
            </>
          ) : (
            <button
              onClick={startEdit}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/20 text-gray-700 dark:text-white/80 hover:bg-gray-200 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit Profile
            </button>
          )}
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
          <Globe className="w-3.5 h-3.5" /> Basic Info
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <DetailField icon={Globe} label="LinkedIn URL">
            {editing ? (
              <div>
                <input
                  type="url"
                  name="linkedinUrl"
                  placeholder="https://linkedin.com/in/..."
                  value={draft.linkedinUrl}
                  onChange={handleChange}
                  className={inputCls("linkedinUrl")}
                />
                <ErrorMsg msg={errors.linkedinUrl} />
              </div>
            ) : (
              <StaticVal val={form.linkedinUrl} />
            )}
          </DetailField>

          <DetailField icon={MapPin} label="Country">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="country"
                  value={draft.country}
                  onChange={handleChange}
                  options={DD_TRAINER_COUNTRY}
                  placeholder="Select country"
                  error={!!errors.country}
                  accentRing={ac.ring}
                  addNewLabel="Add New Country"
                />
                <ErrorMsg msg={errors.country} />
              </div>
            ) : (
              <StaticVal val={form.country} />
            )}
          </DetailField>

          <DetailField icon={BookOpen} label="Course Topic">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="courseTopic"
                  value={draft.courseTopic}
                  onChange={handleChange}
                  options={DD_COURSE_TOPIC}
                  placeholder="Select course topic"
                  error={!!errors.courseTopic}
                  accentRing={ac.ring}
                  addNewLabel="Add New Topic"
                />
                <ErrorMsg msg={errors.courseTopic} />
              </div>
            ) : (
              <StaticVal val={form.courseTopic} />
            )}
          </DetailField>

          <DetailField icon={Users} label="Audience Size">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="audienceSize"
                  value={draft.audienceSize}
                  onChange={handleChange}
                  options={DD_AUDIENCE_SIZE}
                  placeholder="Select audience size"
                  error={!!errors.audienceSize}
                  accentRing={ac.ring}
                  addNewLabel="Add Custom Range"
                />
                <ErrorMsg msg={errors.audienceSize} />
              </div>
            ) : (
              <StaticVal val={form.audienceSize} />
            )}
          </DetailField>

          <DetailField icon={Briefcase} label="Full-Time Role?">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="fullTimeRole"
                  value={draft.fullTimeRole}
                  onChange={handleChange}
                  options={DD_FULL_TIME_ROLE}
                  placeholder="Select role type"
                  error={!!errors.fullTimeRole}
                  accentRing={ac.ring}
                  addNewLabel="Add New Option"
                />
                <ErrorMsg msg={errors.fullTimeRole} />
              </div>
            ) : (
              <StaticVal val={form.fullTimeRole} />
            )}
          </DetailField>
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
          <TrendingUp className="w-3.5 h-3.5" /> Platforms
        </p>
        {editing ? (
          <MultiSearchableDropdown
            name="platforms"
            value={draft.platforms}
            onChange={handleChange}
            options={DD_PLATFORMS}
            placeholder="Select platforms"
            accentRing={ac.ring}
            accentBadge={ac.badge}
            addNewLabel="Add New Platform"
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {(form.platforms || []).length === 0 ? (
              <p className={STATIC_CLS}>—</p>
            ) : (
              (form.platforms || []).map((p) => (
                <span
                  key={p}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${ac.badge}`}
                >
                  {p}
                </span>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   ADMIN DETAILS TAB — UNCHANGED (logic identical)
══════════════════════════════════════════════════════════════ */
const AdminDetailsTab = ({ accent, returnTo }) => {
  const navigate = useNavigate();
  const ac = ACCENT[accent];
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [showCelebration, setShowCelebration] = useState(false); // Step 9
  const [errors, setErrors] = useState({});
  // null = logo unchanged, "" = remove it, data URL = new logo
  const [logoDraft, setLogoDraft] = useState(null);
  const logoInputRef = useRef(null);

  const empty = {
    brandLogoUrl: "",
    organizationName: "",
    domain: "",
    contactEmail: "",
    location: "",
    industry: "",
    description: "",
    mobileNumber: "",
    plan: "",
    status: "",
    planExpiryDate: "",
    maxStudents: "",
    maxTrainers: "",
    currentStudents: "",
    currentTrainers: "",
    maxDepartments: "",
    maxBranchesPerDept: "",
    maxBatchesPerBranch: "",
    currentDepartments: "",
    currentBranches: "",
    currentBatches: "",
  };
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(empty);

  useEffect(() => {
    const orgId = localStorage.getItem("organizationId");
    if (!orgId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all([
      authService.getOrgCapacity(orgId),
      authService.getOrgBranding(orgId).catch(() => ""),
    ])
      .then(([capacityData, brandLogoUrl]) =>
        getOrgSummary()
          .catch(() => ({
            currentDepartments: 0,
            currentBranches: 0,
            currentBatches: 0,
          }))
          .then((summaryData) => {
            const loaded = {
              brandLogoUrl,
              organizationName: capacityData.organizationName || "",
              domain: capacityData.domain || "",
              contactEmail: capacityData.contactEmail || "",
              location: capacityData.location || "",
              industry: capacityData.industry || "",
              description: capacityData.description || "",
              mobileNumber: capacityData.mobileNumber || "",
              plan: capacityData.plan || "",
              status: capacityData.status || "",
              planExpiryDate: capacityData.planExpiryDate || "",
              maxStudents:
                capacityData.maxStudents != null
                  ? String(capacityData.maxStudents)
                  : "",
              maxTrainers:
                capacityData.maxTrainers != null
                  ? String(capacityData.maxTrainers)
                  : "",
              currentStudents:
                capacityData.currentStudents != null
                  ? String(capacityData.currentStudents)
                  : "",
              currentTrainers:
                capacityData.currentTrainers != null
                  ? String(capacityData.currentTrainers)
                  : "",
              maxDepartments:
                capacityData.maxDepartments != null
                  ? String(capacityData.maxDepartments)
                  : "",
              maxBranchesPerDept:
                capacityData.maxBranchesPerDept != null
                  ? String(capacityData.maxBranchesPerDept)
                  : "",
              maxBatchesPerBranch:
                capacityData.maxBatchesPerBranch != null
                  ? String(capacityData.maxBatchesPerBranch)
                  : "",
              currentDepartments:
                summaryData.currentDepartments != null
                  ? String(summaryData.currentDepartments)
                  : "0",
              currentBranches:
                summaryData.currentBranches != null
                  ? String(summaryData.currentBranches)
                  : "0",
              currentBatches:
                summaryData.currentBatches != null
                  ? String(summaryData.currentBatches)
                  : "0",
            };
            setForm(loaded);
            setDraft(loaded);
          }),
      )
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const showToast = (msg, type = "success") => setToast({ message: msg, type });
  const startEdit = () => {
    setDraft({ ...form });
    setLogoDraft(null);
    setErrors({});
    setEditing(true);
  };
  const cancelEdit = () => {
    setDraft({ ...form });
    setLogoDraft(null);
    setErrors({});
    setEditing(false);
  };

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // the same file can be picked again
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      showToast("Please upload PNG, JPG or WEBP image", "error");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast("Logo size must be 2 MB or less", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLogoDraft(reader.result);
    reader.onerror = () => showToast("Could not read the image", "error");
    reader.readAsDataURL(file);
  };
  const shownLogo = logoDraft ?? form.brandLogoUrl;

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setDraft((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: "" }));
  }, []);

  const validate = (d) => {
    const errs = {};
    if (!d.organizationName.trim())
      errs.organizationName = "Organization name is required";
    if (!d.industry) errs.industry = "Industry is required";
    if (!d.location.trim()) errs.location = "Location is required";
    if (
      d.contactEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contactEmail.trim())
    )
      errs.contactEmail = "Enter a valid email address";
    if (
      d.mobileNumber &&
      !/^\+?\d{7,15}$/.test(d.mobileNumber.replace(/\s/g, ""))
    )
      errs.mobileNumber = "Enter a valid mobile number";
    return errs;
  };

  const handleSave = async () => {
    const errs = validate(draft);
    if (Object.keys(errs).length) {
      setErrors(errs);
      showToast("Please fix all errors before saving", "error");
      return;
    }
    setSaving(true);
    try {
      const orgId = localStorage.getItem("organizationId");
      const payload = {
        organizationName: draft.organizationName.trim(),
        domain: draft.domain.trim(),
        contactEmail: draft.contactEmail.trim(),
        location: draft.location.trim(),
        industry: draft.industry,
        description: draft.description.trim(),
        mobileNumber: draft.mobileNumber.trim(),
      };
      // Sent only when changed, so a failed load can never wipe the logo.
      const logoChanged = logoDraft !== null && logoDraft !== form.brandLogoUrl;
      if (logoChanged) payload.brandLogoUrl = logoDraft;
      const saved = await authService.updateAdminOrgProfile(orgId, payload);
      let logoRejected = false;
      if (logoChanged) {
        const stored =
          saved?.brandLogoUrl !== undefined ? saved.brandLogoUrl || "" : logoDraft;
        logoRejected = !!logoDraft && !stored;
        payload.brandLogoUrl = stored;
        setOrgLogo(orgId, stored); // header updates immediately
      }
      setForm((prev) => ({ ...prev, ...payload }));
      setLogoDraft(null);
      setEditing(false);
      if (logoRejected)
        showToast("Details saved, but the server did not save the logo", "error");
      else showToast("Organization details saved");
      syncProfileCompleted(true);
      if (returnTo) setShowCelebration(true);
    } catch {
      showToast("Failed to save. Try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  const inputCls = (f) =>
    `w-full px-4 py-2.5 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border ${
      errors[f] ? "border-red-400" : `border-gray-300 dark:border-white/20`
    } text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30 focus:outline-none focus:ring-2 ${ac.ring}`;

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 rounded-xl bg-gray-200 dark:bg-white/10" />
        <div className="grid grid-cols-2 gap-4">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-12 rounded-xl bg-gray-200 dark:bg-white/10"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {showCelebration && (
        <ProfileCompletedCelebration
          onContinue={() => {
            setShowCelebration(false);
            navigate(returnTo);
          }}
        />
      )}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            Organization Details
          </h3>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">
            Your organization information
          </p>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button
                onClick={cancelEdit}
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/70 hover:bg-gray-200 transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm text-white ${ac.btn} shadow transition-colors disabled:opacity-60`}
              >
                {saving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />{" "}
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" /> Save Details
                  </>
                )}
              </button>
            </>
          ) : (
            <button
              onClick={startEdit}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/20 text-gray-700 dark:text-white/80 hover:bg-gray-200 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit Details
            </button>
          )}
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
          <Building2 className="w-3.5 h-3.5" /> Organization Logo
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-20 w-44 items-center justify-center overflow-hidden rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 p-2">
            {shownLogo ? (
              <img src={shownLogo} alt="Organization logo" className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="font-serif text-lg font-bold">
                <span className="text-green-600">ILM</span>{" "}
                <span className="text-orange-500">ORA</span>
              </span>
            )}
          </div>
          <div className="space-y-2">
            {editing && (
              <div className="flex gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleLogoChange}
                />
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => logoInputRef.current?.click()}
                  className={`px-4 py-2 rounded-xl text-sm text-white ${ac.btn} disabled:opacity-60`}
                >
                  {shownLogo ? "Change Logo" : "Upload Logo"}
                </button>
                {shownLogo && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setLogoDraft("")}
                    className="px-4 py-2 rounded-xl text-sm bg-gray-100 dark:bg-white/10 text-red-500 disabled:opacity-60"
                  >
                    Remove
                  </button>
                )}
              </div>
            )}
            <p className="text-xs text-gray-500 dark:text-slate-400">
              PNG, JPG or WEBP, max 2 MB.{" "}
              {editing ? "Click Save Details to apply." : "Click Edit Details to change."}
            </p>
          </div>
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
          <Building2 className="w-3.5 h-3.5" /> Organization Info
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <DetailField icon={Building2} label="Organization Name">
            {editing ? (
              <div>
                <input
                  type="text"
                  name="organizationName"
                  placeholder="e.g. Texora AI"
                  value={draft.organizationName}
                  onChange={handleChange}
                  className={inputCls("organizationName")}
                />
                <ErrorMsg msg={errors.organizationName} />
              </div>
            ) : (
              <StaticVal val={form.organizationName} />
            )}
          </DetailField>

          <DetailField icon={Globe} label="Domain">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="domain"
                  value={draft.domain}
                  onChange={handleChange}
                  options={DD_ORG_DOMAIN}
                  placeholder="Select domain"
                  error={!!errors.domain}
                  accentRing={ac.ring}
                  addNewLabel="Add New Domain"
                />
                <ErrorMsg msg={errors.domain} />
              </div>
            ) : (
              <StaticVal val={form.domain} />
            )}
          </DetailField>

          <DetailField icon={Mail} label="Contact Email">
            {editing ? (
              <div>
                <input
                  type="email"
                  name="contactEmail"
                  placeholder="e.g. admin@texora.ai"
                  value={draft.contactEmail}
                  onChange={handleChange}
                  className={inputCls("contactEmail")}
                />
                <ErrorMsg msg={errors.contactEmail} />
              </div>
            ) : (
              <StaticVal val={form.contactEmail} />
            )}
          </DetailField>

          <DetailField icon={MapPin} label="Location">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="location"
                  value={draft.location}
                  onChange={handleChange}
                  options={DD_LOCATION}
                  placeholder="Select location"
                  error={!!errors.location}
                  accentRing={ac.ring}
                  addNewLabel="Add New Location"
                />
                <ErrorMsg msg={errors.location} />
              </div>
            ) : (
              <StaticVal val={form.location} />
            )}
          </DetailField>

          <DetailField icon={Briefcase} label="Industry">
            {editing ? (
              <div>
                <SearchableDropdown
                  name="industry"
                  value={draft.industry}
                  onChange={handleChange}
                  options={DD_INDUSTRY}
                  placeholder="Select industry"
                  error={!!errors.industry}
                  accentRing={ac.ring}
                  addNewLabel="Add New Industry"
                />
                <ErrorMsg msg={errors.industry} />
              </div>
            ) : (
              <StaticVal val={form.industry} />
            )}
          </DetailField>

          <DetailField icon={Phone} label="Mobile Number">
            {editing ? (
              <div>
                <input
                  type="tel"
                  name="mobileNumber"
                  placeholder="+91 9876543210"
                  value={draft.mobileNumber}
                  onChange={handleChange}
                  className={inputCls("mobileNumber")}
                />
                <ErrorMsg msg={errors.mobileNumber} />
              </div>
            ) : (
              <StaticVal val={form.mobileNumber} />
            )}
          </DetailField>

          <div className="sm:col-span-2">
            <DetailField icon={BookOpen} label="Description">
              {editing ? (
                <textarea
                  name="description"
                  rows={3}
                  placeholder="Brief description of your organization"
                  value={draft.description}
                  onChange={handleChange}
                  className={`${inputCls("description")} resize-none`}
                />
              ) : (
                <StaticVal val={form.description} />
              )}
            </DetailField>
          </div>
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5" /> Plan & Limits
          <span className="ml-1 text-xs font-normal normal-case text-gray-400 dark:text-slate-500">
            — managed by SuperAdmin
          </span>
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            { icon: CreditCard, label: "Plan", val: form.plan },
            { icon: Shield, label: "Status", val: form.status },
            { icon: Calendar, label: "Plan Expiry", val: form.planExpiryDate },
            { icon: Users, label: "Max Employees", val: form.maxStudents },
            { icon: Users, label: "Max Trainers", val: form.maxTrainers },
            {
              icon: Building2,
              label: "Max Departments",
              val: form.maxDepartments,
            },
            {
              icon: GitBranch,
              label: "Max Branches / Dept",
              val: form.maxBranchesPerDept,
            },
            {
              icon: Layers,
              label: "Max Batches / Branch",
              val: form.maxBatchesPerBranch,
            },
          ].map(({ icon: Ic, label, val }) => (
            <div key={label} className="space-y-1.5">
              <label className={LABEL_CLS}>
                <Ic className="w-3.5 h-3.5" /> {label}
              </label>
              <div className="relative">
                <p className="px-4 py-2.5 rounded-xl text-sm bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-500 dark:text-white/50 select-none pr-16">
                  {val || "—"}
                </p>
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs px-2 py-0.5 rounded-full bg-gray-200 dark:bg-white/10 text-gray-500 dark:text-white/40 border border-gray-300 dark:border-white/10">
                  Locked
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4 mt-4">
          {[
            {
              icon: Users,
              label: "Current Employees",
              val: form.currentStudents,
            },
            {
              icon: Users,
              label: "Current Trainers",
              val: form.currentTrainers,
            },
            {
              icon: Building2,
              label: "Current Departments",
              val: form.currentDepartments,
            },
            {
              icon: GitBranch,
              label: "Current Branches",
              val: form.currentBranches,
            },
            {
              icon: Layers,
              label: "Current Batches",
              val: form.currentBatches,
            },
          ].map(({ icon: Ic, label, val }) => (
            <div key={label} className="space-y-1.5">
              <label className={LABEL_CLS}>
                <Ic className="w-3.5 h-3.5" /> {label}
              </label>
              <p
                className={`${STATIC_CLS} text-emerald-600 dark:text-emerald-400 font-semibold`}
              >
                {val || "0"}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   BUSINESS DETAILS TAB — UNCHANGED
══════════════════════════════════════════════════════════════ */
const BusinessDetailsTab = ({ accent, returnTo }) => {
  const navigate = useNavigate();
  const ac = ACCENT[accent];
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [showCelebration, setShowCelebration] = useState(false); // Step 9

  const empty = {
    companyName: "",
    industry: "",
    location: "",
    website: "",
    contactEmail: "",
    mobileNumber: "",
    description: "",
  };
  const [form, setForm] = useState(empty);
  const [draft, setDraft] = useState(empty);

  useEffect(() => {
    userService
      .getBusinessProfile()
      .then((res) => {
        const d = res.data || {};
        const loaded = {
          companyName: d.companyName || "",
          industry: d.industry || "",
          location: d.location || "",
          website: d.website || "",
          contactEmail: d.contactEmail || "",
          mobileNumber: d.mobileNumber || "",
          description: d.description || "",
        };
        setForm(loaded);
        setDraft(loaded);
      })
      .catch(() => {});
  }, []);

  const showToast = (msg, type = "success") => setToast({ message: msg, type });
  const startEdit = () => {
    setDraft({ ...form });
    setEditing(true);
  };
  const cancelEdit = () => {
    setDraft({ ...form });
    setEditing(false);
  };

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setDraft((p) => ({ ...p, [name]: value }));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await userService.updateBusinessProfile(draft);
      setForm({ ...draft });
      setEditing(false);
      showToast("Business details saved");
      syncProfileCompleted(true);
      if (returnTo) setShowCelebration(true);
    } catch {
      showToast("Failed to save. Try again.", "error");
    } finally {
      setSaving(false);
    }
  };

  const inputCls = `w-full px-4 py-2.5 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/20 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30 focus:outline-none focus:ring-2 ${ac.ring}`;

  return (
    <div className="space-y-8">
      {showCelebration && (
        <ProfileCompletedCelebration
          onContinue={() => {
            setShowCelebration(false);
            navigate(returnTo);
          }}
        />
      )}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">
            Business Details
          </h3>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">
            Your company and contact information
          </p>
        </div>
        <div className="flex gap-2">
          {editing ? (
            <>
              <button
                onClick={cancelEdit}
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/70 hover:bg-gray-200 transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm text-white ${ac.btn} shadow transition-colors disabled:opacity-60`}
              >
                {saving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />{" "}
                    Saving…
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" /> Save Details
                  </>
                )}
              </button>
            </>
          ) : (
            <button
              onClick={startEdit}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/20 text-gray-700 dark:text-white/80 hover:bg-gray-200 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit Details
            </button>
          )}
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
          <Building2 className="w-3.5 h-3.5" /> Company Info
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <DetailField icon={Building2} label="Company Name">
            {editing ? (
              <input
                type="text"
                name="companyName"
                placeholder="e.g. Acme Corp"
                value={draft.companyName}
                onChange={handleChange}
                className={inputCls}
              />
            ) : (
              <StaticVal val={form.companyName} />
            )}
          </DetailField>
          <DetailField icon={Briefcase} label="Industry">
            {editing ? (
              <SearchableDropdown
                name="industry"
                value={draft.industry}
                onChange={handleChange}
                options={DD_INDUSTRY}
                placeholder="Select industry"
                accentRing={ac.ring}
                addNewLabel="Add New Industry"
              />
            ) : (
              <StaticVal val={form.industry} />
            )}
          </DetailField>
          <DetailField icon={MapPin} label="Location">
            {editing ? (
              <input
                type="text"
                name="location"
                placeholder="e.g. Mumbai, India"
                value={draft.location}
                onChange={handleChange}
                className={inputCls}
              />
            ) : (
              <StaticVal val={form.location} />
            )}
          </DetailField>
          <DetailField icon={Globe} label="Website">
            {editing ? (
              <input
                type="url"
                name="website"
                placeholder="https://example.com"
                value={draft.website}
                onChange={handleChange}
                className={inputCls}
              />
            ) : (
              <StaticVal val={form.website} />
            )}
          </DetailField>
          <DetailField icon={Mail} label="Contact Email">
            {editing ? (
              <input
                type="email"
                name="contactEmail"
                placeholder="e.g. contact@company.com"
                value={draft.contactEmail}
                onChange={handleChange}
                className={inputCls}
              />
            ) : (
              <StaticVal val={form.contactEmail} />
            )}
          </DetailField>
          <DetailField icon={Phone} label="Mobile Number">
            {editing ? (
              <input
                type="tel"
                name="mobileNumber"
                placeholder="+91 9876543210"
                value={draft.mobileNumber}
                onChange={handleChange}
                className={inputCls}
              />
            ) : (
              <StaticVal val={form.mobileNumber} />
            )}
          </DetailField>
          <div className="sm:col-span-2">
            <DetailField icon={BookOpen} label="Description">
              {editing ? (
                <textarea
                  name="description"
                  placeholder="Brief description of your business"
                  value={draft.description}
                  onChange={handleChange}
                  rows={3}
                  className={`${inputCls} resize-none`}
                />
              ) : (
                <StaticVal val={form.description} />
              )}
            </DetailField>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── DETAILS TAB ROUTER — UNCHANGED ── */
// const DetailsTab = ({ accent, roleKey, returnTo }) => {
//   if (roleKey === "trainer")
//     return <TrainerDetailsTab accent={accent} returnTo={returnTo} />;
//   if (roleKey === "admin")
//     return <AdminDetailsTab accent={accent} returnTo={returnTo} />;
//   if (roleKey === "business")
//     return <BusinessDetailsTab accent={accent} returnTo={returnTo} />;
//   return <StudentDetailsTab accent={accent} returnTo={returnTo} />;
// };
// "business" is a legacy alias only — both "admin" and "business" open the
// same Organization Details form. BusinessDetailsTab is kept in the file,
// unused, matching IlmDemoProfilePage.jsx's existing pattern.
const DetailsTab = ({ accent, roleKey, returnTo }) => {
  if (roleKey === "trainer")
    return <TrainerDetailsTab accent={accent} returnTo={returnTo} />;
  if (roleKey === "admin" || roleKey === "business")
    return <AdminDetailsTab accent={accent} returnTo={returnTo} />;
  return <StudentDetailsTab accent={accent} returnTo={returnTo} />;
};

/* ══════════════════════════════════════════════════════════════
   SECURITY TAB — UNCHANGED
══════════════════════════════════════════════════════════════ */
const SecurityTab = ({ accent }) => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const ac = ACCENT[accent];

  const showToast = (message, type = "success") => setToast({ message, type });
  const STRONG_PASSWORD_REGEX =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
  const handlePasswordChange = async () => {
    if (!newPassword || !confirmPassword) {
      showToast("Both fields are required", "error");
      return;
    }
    if (newPassword.length < 6) {
      showToast("Password must be at least 6 characters", "error");
      return;
    }
    if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
      showToast(
        "Password must include uppercase, lowercase, a number & a special character",
        "error",
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match", "error");
      return;
    }
    setLoading(true);
    try {
      await authService.changePassword(newPassword, confirmPassword);
      showToast("Password updated successfully");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      console.error("Change password error:", err);
      const msg =
        err?.response?.data?.message ||
        err?.response?.data ||
        "Failed to update password. Please try again.";
      showToast(
        typeof msg === "string" ? msg : "Failed to update password",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <div className="rounded-2xl p-6 shadow-sm bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10">
        <div className="mb-5">
          <h3 className="font-bold text-gray-900 dark:text-white text-lg">
            Change Password
          </h3>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-0.5">
            Choose a strong password with at least 6 characters
          </p>
        </div>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 dark:text-slate-400 uppercase tracking-widest">
              <Lock className="w-3.5 h-3.5" /> New Password
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? "text" : "password"}
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={`w-full px-4 py-2.5 pr-11 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/20 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30 focus:outline-none focus:ring-2 ${ac.ring}`}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white/70"
                tabIndex={-1}
              >
                {showNewPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 dark:text-slate-400 uppercase tracking-widest">
              <Lock className="w-3.5 h-3.5" /> Confirm New Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`w-full px-4 py-2.5 pr-11 rounded-xl text-sm bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/20 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-white/30 focus:outline-none focus:ring-2 ${ac.ring}`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white/70"
                tabIndex={-1}
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
          {confirmPassword && (
            <p
              className={`text-xs flex items-center gap-1.5 ${newPassword === confirmPassword ? "text-emerald-500" : "text-red-500"}`}
            >
              {newPassword === confirmPassword ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5" /> Passwords match
                </>
              ) : (
                <>
                  <X className="w-3.5 h-3.5" /> Passwords do not match
                </>
              )}
            </p>
          )}
        </div>
        <button
          onClick={handlePasswordChange}
          disabled={loading}
          className={`mt-6 flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-sm font-medium ${ac.btn} shadow transition-colors disabled:opacity-60`}
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />{" "}
              Updating…
            </>
          ) : (
            <>
              <Shield className="w-4 h-4" /> Update Password
            </>
          )}
        </button>
      </div>
      <div className="rounded-2xl p-5 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10">
        <h4 className="text-sm font-semibold text-gray-700 dark:text-white/80 mb-3">
          Password Tips
        </h4>
        <ul className="space-y-2">
          {[
            "Use at least 8 characters",
            "Mix uppercase, lowercase, numbers & symbols",
            "Avoid using personal info like your name or birthday",
            "Don't reuse passwords from other sites",
          ].map((tip, i) => (
            <li
              key={i}
              className="flex items-start gap-2 text-xs text-gray-500 dark:text-slate-400"
            >
              <CheckCircle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-gray-400 dark:text-slate-500" />
              {tip}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   BILLING TAB — UNCHANGED
══════════════════════════════════════════════════════════════ */
const BillingTab = ({ user, accent, roleKey }) => {
  // UI-8D: the whole billing view now lives in one shared component
  // (also used by IlmDemoProfilePage.jsx).
  return (
    <BillingPanel
      user={user}
      accent={accent}
      roleKey={roleKey}
      planLabel="Current Plan"
    />
  );
};

/* ══════════════════════════════════════════════════════════════
   SKELETON — UNCHANGED
══════════════════════════════════════════════════════════════ */
const Skeleton = () => (
  <div className="min-h-screen bg-gray-50 dark:bg-[#0a0a0f] p-8 space-y-6 animate-pulse">
    <div className="h-40 rounded-2xl bg-gray-200 dark:bg-white/5" />
    <div className="h-64 rounded-2xl bg-gray-200 dark:bg-white/5" />
  </div>
);

/* ══════════════════════════════════════════════════════════════
   PROFILE PAGE — MAIN. State/handlers/data-fetching all unchanged;
   only the returned JSX/layout is restyled to match the reference.
══════════════════════════════════════════════════════════════ */
const ProfilePage = ({ roleOverride, onClose } = {}) => {
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const [activeTab, setActiveTab] = useState(returnTo ? "details" : "profile");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showReturnBanner, setShowReturnBanner] = useState(!!returnTo);
  const { profileImage } = useAvatarContext();

  const roleKey =
    roleOverride ||
    (pathname.startsWith("/trainer")
      ? "trainer"
      : pathname.startsWith("/admin")
        ? "admin"
        : pathname.startsWith("/business")
          ? "business"
          : "student");

  const [user, setUser] = useState({ ...ROLE_CONFIG[roleKey] });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    userService
      .getMyProfile()
      .then((res) => {
        if (cancelled) return;
        const data = res.data;
        const roleLabel = (() => {
          if (!data?.roles) return ROLE_CONFIG[roleKey].label;
          // UI-8D: "ROLE_TRAINER" -> "Trainer" (first role only; TENANT_ADMIN -> "Admin")
          const r = data.roles
            .toString()
            .split(",")[0]
            .trim()
            .toLowerCase()
            .replace(/^role_/, "");
          if (r === "tenant_admin") return "Admin";
          if (r === "student") return "Employee";
          const t = r.replace(/_/g, " ");
          return t.charAt(0).toUpperCase() + t.slice(1);
        })();
        const apiName = data?.displayName || ROLE_CONFIG[roleKey].name;
        const apiEmail = data?.email || ROLE_CONFIG[roleKey].email;
        const apiId = data?.userId || ROLE_CONFIG[roleKey].id;
        const initial = apiName.charAt(0).toUpperCase();
        setUser((prev) => ({
          ...prev,
          name: apiName,
          email: apiEmail,
          id: apiId,
          label: roleLabel,
          avatar: initial,
        }));
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("Profile fetch failed:", err);
          setError("Could not load profile — showing cached data.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const handleProfileUpdate = (updatedForm) => {
    setUser((prev) => ({
      ...prev,
      name: updatedForm.name,
      avatar: updatedForm.name.charAt(0).toUpperCase(),
    }));
  };

  const localProfileCompleted = (() => {
    try {
      return !!JSON.parse(localStorage.getItem("lms_user") || "{}")
        .profileCompleted;
    } catch {
      return false;
    }
  })();

  const completionItems = [
    { label: "Profile Photo", done: !!profileImage },
    { label: "Full Name", done: !!user.name },
    { label: "Email Verified", done: !!user.email },
    { label: "Details Completed", done: localProfileCompleted },
  ];

  const tabs = [
    { id: "profile", label: "Profile Info", icon: User },
    // {
    //   id: "details",
    //   label: roleKey === "admin" ? "Organization Details" : "Details",
    //   icon: roleKey === "admin" ? Building2 : GraduationCap,
    // },
    {
      id: "details",
      label:
        roleKey === "admin" || roleKey === "business"
          ? "Organization Details"
          : "Details",
      icon:
        roleKey === "admin" || roleKey === "business"
          ? Building2
          : GraduationCap,
    },
    { id: "security", label: "Security", icon: Shield },
    { id: "billing", label: "Billing", icon: CreditCard },
  ];

  if (loading) return <Skeleton />;

  return (
    <div className="min-h-screen w-full bg-[#F8F7FA] dark:bg-[#0a0a0f] transition-colors duration-300">
      <div className="w-full px-4 sm:px-6 lg:px-10 py-8">
        {error && (
          <div className="mb-6 px-4 py-3 rounded-2xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 text-sm">
            {error}
          </div>
        )}
        {showReturnBanner && (
          <div className="mb-6 px-4 py-3 rounded-2xl bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/30 text-orange-700 dark:text-orange-400 text-sm flex items-center justify-between gap-3">
            <span>
              Complete your profile below to continue to your dashboard.
            </span>
            <button
              onClick={() => setShowReturnBanner(false)}
              className="text-xs underline opacity-70 hover:opacity-100 shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* SIDEBAR + MAIN COLUMN */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <ProfileSidebarNav
            user={user}
            tabs={tabs}
            activeTab={activeTab}
            onChange={setActiveTab}
            accent={user.accent}
          />

          <div className="flex-1 min-w-0 w-full space-y-6">
            {/* HERO */}
            <ProfileHeroCard
              user={user}
              accent={user.accent}
              items={completionItems}
            />

            {/* STAT CARDS */}
            <ProfileStatsGrid
              items={completionItems}
              user={user}
              accent={user.accent}
            />

            {/* MAIN CONTENT + RIGHT RAIL */}
            <div className="flex flex-col xl:flex-row gap-6 items-start">
              <div className="flex-1 min-w-0 w-full rounded-2xl overflow-hidden shadow-sm bg-white dark:bg-white/[0.03] border border-gray-100 dark:border-white/10">
                <div className="p-6 lg:p-8">
                  {activeTab === "profile" && (
                    <ProfileInfoTab
                      user={user}
                      accent={user.accent}
                      onProfileUpdate={handleProfileUpdate}
                      returnTo={returnTo}
                    />
                  )}
                  {activeTab === "details" && (
                    <DetailsTab
                      accent={user.accent}
                      roleKey={roleKey}
                      returnTo={returnTo}
                    />
                  )}
                  {activeTab === "security" && (
                    <SecurityTab accent={user.accent} />
                  )}
                  {activeTab === "billing" && (
                    <BillingTab user={user} accent={user.accent} roleKey={roleKey} />
                  )}
                </div>
              </div>

              <div className="w-full xl:w-80 shrink-0 space-y-6">
                <ProfileTipsCard accent={user.accent} items={completionItems} />
                <SecurityStatusCard
                  accent={user.accent}
                  emailVerified={!!user.email}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
