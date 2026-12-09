"use client";

// }

import React, { useState, useCallback, useRef, useMemo } from "react";
import {
  X,
  Save,
  Loader2,
  CheckCircle2,
  Pencil,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Check,
  Star,
} from "lucide-react";
import ProgramBasicInfo from "../components/ProgramBasicInfo";
import CourseDetailsTab from "../components/CourseDetailsTab";
import ProgramAbout from "../components/ProgramAbout";
import LearningOutcomes from "../components/LearningOutcomes";
import ProgramHighlights from "../components/ProgramHighlights";
import ProgramFaqs from "../components/ProgramFaqs";
import SyllabusManager from "../components/SyllabusManager";
import { courseService } from "../../../services/courseService";
import { friendlyError } from "../utils/apiError";
import { validateProgram, hasIssues } from "../utils/validateProgram";

// ─── TAB DEFINITIONS ───────────────────────────────────────────────────────────
const TABS = [
  { id: "basic", label: "Basic Info", shortLabel: "Basic" },
  { id: "details", label: "Course Details", shortLabel: "Details" },
  { id: "about", label: "About", shortLabel: "About" },
  { id: "outcomes", label: "Outcomes", shortLabel: "Outcomes" },
  { id: "highlights", label: "Highlights", shortLabel: "Highlights" },
  { id: "faqs", label: "FAQs", shortLabel: "FAQs" },
  { id: "syllabus", label: "Syllabus", shortLabel: "Syllabus" },
];

// ─── BLANK FORM ────────────────────────────────────────────────────────────────
export const blankForm = () => ({
  title: "",
  slug: "",
  thumbnailUrl: "",
  categoryId: "",
  instructorName: "",
  instructorCompany: "",
  difficultyLevel: "Beginner",
  durationWeeks: "",
  liveSessionsCount: "",
  lessonsCount: "",
  projectsCount: "",
  studentsCount: "",
  rating: "",
  price: "",
  offerText: "",
  displayOrder: "",
  status: "Active",
  shortDescription: "",
  aboutContent: "",
  learningOutcomes: [],
  highlights: [],
  faqs: [],
  programBenefits: [],
  careerOpportunities: [],
  detailsLearningOutcomes: [],
  enrollmentButtonText: "Enroll Now",
  enrollmentUrl: "",
  syllabusButtonText: "Download Syllabus",
  syllabus: {
    mode: "manual",
    weeks: [],
    uploadedFile: null,
    generatedPreview: null,
  },

  // ── Basic: Course Media ──
  bannerUrl: "",
  videoUrl: "",

  // ── Basic: Instructor ──
  instructorPhotoUrl: "",
  instructorRole: "",
  experience: "",
  instructorLinkedIn: "",

  // ── Details: Pricing ──
  originalPrice: "",
  discountPercent: "",
  currency: "INR",
  emiAvailable: false,
  freeTrial: false,

  // ── Details: Course Statistics ──
  assignmentsCount: "",
  quizzesCount: "",
  reviewsCount: "",

  // ── About: Instructor Bio / Career Information ──
  instructorBio: "",
  jobRoles: [],
  salaryRange: "",
  hiringCompanies: [],
  placementSupport: false,
  careerAssistance: "",

  // ── Outcomes: Skills / Projects ──
  skills: [],
  projects: [],

  // ── Highlights: Certificate ──
  certificateTitle: "",
  certificateImageUrl: "",
  certificateVerificationUrl: "",

  // ── FAQs: SEO ──
  metaTitle: "",
  metaDescription: "",
  metaKeywords: [],
  ogImageUrl: "",

  // ── Syllabus: Display Settings ──
  showOnHomepage: false,
  isFeatured: false,
  isTrending: false,
  isBestseller: false,
  isPopular: false,
  isRecommended: false,
  isComingSoon: false,
  publishStatus: "Draft",
});
function buildRequestDTO(fd, categories = []) {
  const categoryName =
    categories.find((c) => String(c.id) === String(fd.categoryId))?.name ||
    fd.categoryId ||
    "";

  return {
    title: fd.title,
    slug: fd.slug,
    category: categoryName,
    instructorName: fd.instructorName,
    company: fd.instructorCompany,
    level: fd.difficultyLevel,
    durationWeeks: Number(fd.durationWeeks) || 0,
    liveSessions: Number(fd.liveSessionsCount) || 0,

    lessons: Number(fd.lessonsCount) || 0,
    projects: Number(fd.projectsCount) || 0,
    studentsEnrolled: String(fd.studentsCount || ""),
    rating: Number(fd.rating) || 0,
    price: Number(fd.price) || 0,
    offerText: fd.offerText || "",
    displayOrder: Number(fd.displayOrder) || 1,
    status: fd.status || "Active",
    shortDescription: fd.shortDescription || "",
    fullDescription: fd.aboutContent || "",
    enrollmentButtonText: fd.enrollmentButtonText || "Enroll Now",
    enrollmentUrl: fd.enrollmentUrl || "",
    syllabusButtonText: fd.syllabusButtonText || "Download Syllabus",
    thumbnailUrl: fd.thumbnailUrl || "",
    videoUrl: fd.videoUrl || "",
    instructorRole: fd.instructorRole || "",
    experience: fd.experience || "",
    studentCount: fd.studentCount || "",
    learnersCount: fd.learnersCount || null,
    publishDate: fd.publishDate || null,
    showLiveBadge: fd.showLiveBadge || false,

    // ✅ NEW — Basic: Course Media
    bannerUrl: fd.bannerUrl || "",

    // ✅ NEW — Basic: Instructor
    instructorPhotoUrl: fd.instructorPhotoUrl || "",
    instructorLinkedIn: fd.instructorLinkedIn || "",

    // ✅ NEW — Details: Pricing
    originalPrice: Number(fd.originalPrice) || 0,
    discountPercent: Number(fd.discountPercent) || 0,
    currency: fd.currency || "INR",
    emiAvailable: !!fd.emiAvailable,
    freeTrial: !!fd.freeTrial,

    // ✅ NEW — Details: Course Statistics
    assignmentsCount: Number(fd.assignmentsCount) || 0,
    quizzesCount: Number(fd.quizzesCount) || 0,
    reviewsCount: Number(fd.reviewsCount) || 0,

    // ✅ NEW — About: Instructor Bio / Career Information
    instructorBio: fd.instructorBio || "",
    jobRoles: Array.isArray(fd.jobRoles) ? fd.jobRoles : [],
    salaryRange: fd.salaryRange || "",
    hiringCompanies: Array.isArray(fd.hiringCompanies)
      ? fd.hiringCompanies
      : [],
    placementSupport: !!fd.placementSupport,
    careerAssistance: fd.careerAssistance || "",

    // ✅ NEW — Outcomes: Skills
    skills: Array.isArray(fd.skills) ? fd.skills : [],

    // ✅ NEW — Outcomes: Projects (repeater). Named "projectsList" to avoid
    // colliding with the existing numeric "projects" (Projects Count) field above.
    projectsList: (Array.isArray(fd.projects) ? fd.projects : []).map((p) => ({
      title: p?.title || "",
      description: p?.description || "",
      image: p?.image || "",
      difficulty: p?.difficulty || "Beginner",
    })),

    // ✅ NEW — Highlights: Certificate
    certificateTitle: fd.certificateTitle || "",
    certificateImageUrl: fd.certificateImageUrl || "",
    certificateVerificationUrl: fd.certificateVerificationUrl || "",

    // ✅ NEW — FAQs: SEO
    metaTitle: fd.metaTitle || "",
    metaDescription: fd.metaDescription || "",
    metaKeywords: Array.isArray(fd.metaKeywords) ? fd.metaKeywords : [],
    ogImageUrl: fd.ogImageUrl || "",

    // ✅ NEW — Syllabus: Display Settings
    showOnHomepage: !!fd.showOnHomepage,
    isFeatured: !!fd.isFeatured,
    isTrending: !!fd.isTrending,
    isBestseller: !!fd.isBestseller,
    isPopular: !!fd.isPopular,
    isRecommended: !!fd.isRecommended,
    isComingSoon: !!fd.isComingSoon,
    // ✅ NEW — Draft / Publish workflow
    publishStatus: fd.publishStatus || "Draft",
    // AFTER
    learningOutcomes: (Array.isArray(fd.learningOutcomes)
      ? fd.learningOutcomes
      : []
    )
      .map((i) => {
        if (typeof i === "string") return i;
        if (i && typeof i === "object" && i.text) return String(i.text);
        return null;
      })
      .filter((s) => s && s !== "[object Object]"),

    highlights: (Array.isArray(fd.highlights) ? fd.highlights : [])
      .map((i) => {
        if (typeof i === "string") return i;
        if (i && typeof i === "object" && i.text) return String(i.text);
        return null;
      })
      .filter((s) => s && s !== "[object Object]"),

    // ✅ MUST be List<FAQDto> — {question, answer, orderIndex}
    faqs: (Array.isArray(fd.faqs) ? fd.faqs : []).map((f, idx) => ({
      question: String(f?.question || ""),
      answer: String(f?.answer || ""),
      orderIndex: idx,
    })),

    // ✅ MUST be List<SyllabusWeekDto>
    // syllabusWeeks: (Array.isArray(fd.syllabus?.weeks)
    //   ? fd.syllabus.weeks
    //   : []
    // ).map((w, wIdx) => ({
    //   weekNumber: wIdx + 1,
    //   title: String(w?.title || ""),
    //   dateRange: [w?.startDate, w?.endDate].filter(Boolean).join(" – "),
    //   // ✅ items MUST be List<String>
    //   items:
    //     Array.isArray(w?.modules) && w.modules.length > 0
    //       ? w.modules.flatMap((m) =>
    //           (m?.sessions || []).map(
    //             (s) => `${m.title}: ${s.title} (${s.type}, ${s.duration})`,
    //           ),
    //         )
    //       : Array.isArray(w?._flatItems)
    //         ? w._flatItems
    //         : [],
    // })),
    syllabusWeeks: (Array.isArray(fd.syllabus?.weeks)
      ? fd.syllabus.weeks
      : []
    ).map((w, wIdx) => ({
      weekNumber: wIdx + 1,
      title: String(w?.title || ""),
      dateRange: [w?.startDate, w?.endDate].filter(Boolean).join(" – "),
      // ✅ items MUST be List<String> (kept for backward compat)
      items:
        Array.isArray(w?.modules) && w.modules.length > 0
          ? w.modules.flatMap((m) =>
              (m?.sessions || []).map(
                (s) => `${m.title}: ${s.title} (${s.type}, ${s.duration})`,
              ),
            )
          : Array.isArray(w?._flatItems)
            ? w._flatItems
            : [],
      // ✅ NEW — structured modules, video fields intentionally omitted (server/Kafka-owned)
      // Only send an `id` for rows we know are real, backend-persisted
      // rows (isPersisted === true). Client-only rows (manually added, or
      // freshly bulk-generated from a PDF extract) never have a real id,
      // so omitting it here tells the backend to insert a new row rather
      // than mistakenly matching/overwriting an existing one.
      modules: (Array.isArray(w?.modules) ? w.modules : []).map((m, mIdx) => ({
        ...(m?.isPersisted && m?.id != null ? { id: m.id } : {}),
        title: String(m?.title || ""),
        orderIndex: mIdx,
        sessions: (Array.isArray(m?.sessions) ? m.sessions : []).map(
          (s, sIdx) => ({
            ...(s?.isPersisted && s?.id != null ? { id: s.id } : {}),
            title: String(s?.title || ""),
            type: String(s?.type || ""),
            duration: String(s?.duration || ""),
            orderIndex: sIdx,
          }),
        ),
      })),
    })),
  };
}
function loadFromDTO(dto) {
  return {
    ...blankForm(),
    title: dto.title || "",
    slug: dto.slug || "",
    categoryId: dto.category || dto.categoryId || "",
    instructorName: dto.instructorName || "",
    instructorCompany: dto.company || dto.instructorCompany || "",
    difficultyLevel: dto.level || dto.difficultyLevel || "Beginner",
    durationWeeks: dto.durationWeeks ?? "",
    liveSessionsCount: dto.liveSessions ?? "",
    lessonsCount: dto.lessons ?? dto.lessonsCount ?? "",
    projectsCount: dto.projects ?? dto.projectsCount ?? "",
    studentsCount: dto.studentsEnrolled ?? dto.studentsCount ?? "",
    rating: dto.rating ?? "",
    price: dto.price ?? "",
    offerText: dto.offerText || "",
    displayOrder: dto.displayOrder ?? "",
    status: dto.status || "Active",
    shortDescription: dto.shortDescription || "",
    aboutContent: dto.fullDescription || dto.aboutContent || "",
    enrollmentButtonText: dto.enrollmentButtonText || "Enroll Now",
    enrollmentUrl: dto.enrollmentUrl || "",
    syllabusButtonText: dto.syllabusButtonText || "Download Syllabus",
    thumbnailUrl: dto.thumbnailUrl || "",
    videoUrl: dto.videoUrl || "",
    instructorRole: dto.instructorRole || "",
    experience: dto.experience || "",
    studentCount: dto.studentCount || "",
    learnersCount: dto.learnersCount || null,
    publishDate: dto.publishDate || null,
    showLiveBadge: dto.showLiveBadge || false,

    // ✅ NEW — Basic: Course Media
    bannerUrl: dto.bannerUrl || "",

    // ✅ NEW — Basic: Instructor
    instructorPhotoUrl: dto.instructorPhotoUrl || "",
    instructorLinkedIn: dto.instructorLinkedIn || "",

    // ✅ NEW — Details: Pricing
    originalPrice: dto.originalPrice ?? "",
    discountPercent: dto.discountPercent ?? "",
    currency: dto.currency || "INR",
    emiAvailable: !!dto.emiAvailable,
    freeTrial: !!dto.freeTrial,

    // ✅ NEW — Details: Course Statistics
    assignmentsCount: dto.assignmentsCount ?? "",
    quizzesCount: dto.quizzesCount ?? "",
    reviewsCount: dto.reviewsCount ?? "",

    // ✅ NEW — About: Instructor Bio / Career Information
    instructorBio: dto.instructorBio || "",
    jobRoles: Array.isArray(dto.jobRoles) ? dto.jobRoles : [],
    salaryRange: dto.salaryRange || "",
    hiringCompanies: Array.isArray(dto.hiringCompanies)
      ? dto.hiringCompanies
      : [],
    placementSupport: !!dto.placementSupport,
    careerAssistance: dto.careerAssistance || "",

    // ✅ NEW — Outcomes: Skills / Projects
    skills: Array.isArray(dto.skills) ? dto.skills : [],
    projects: (Array.isArray(dto.projectsList) ? dto.projectsList : []).map(
      (p, i) => ({
        id: p.id ?? i,
        title: p.title || "",
        description: p.description || "",
        image: p.image || null,
        difficulty: p.difficulty || "Beginner",
      }),
    ),

    // ✅ NEW — Highlights: Certificate
    certificateTitle: dto.certificateTitle || "",
    certificateImageUrl: dto.certificateImageUrl || "",
    certificateVerificationUrl: dto.certificateVerificationUrl || "",

    // ✅ NEW — FAQs: SEO
    metaTitle: dto.metaTitle || "",
    metaDescription: dto.metaDescription || "",
    metaKeywords: Array.isArray(dto.metaKeywords) ? dto.metaKeywords : [],
    ogImageUrl: dto.ogImageUrl || "",

    // ✅ NEW — Syllabus: Display Settings
    showOnHomepage: !!dto.showOnHomepage,
    isFeatured: !!dto.isFeatured,
    isTrending: !!dto.isTrending,
    isBestseller: !!dto.isBestseller,
    isPopular: !!dto.isPopular,
    isRecommended: !!dto.isRecommended,
    isComingSoon: !!dto.isComingSoon,
    publishStatus: dto.publishStatus || "Draft",

    // ✅ Always convert to {id, text} objects for the form
    learningOutcomes: (dto.learningOutcomes || []).map((t, i) =>
      typeof t === "string" ? { id: i, text: t } : t,
    ),

    // ✅ Always convert to {id, text, icon} objects for the form
    highlights: (dto.highlights || []).map((t, i) =>
      typeof t === "string" ? { id: i, text: t, icon: "⭐" } : t,
    ),

    faqs: (dto.faqs || []).map((f) => ({
      id: f.id ?? Math.random(),
      question: f.question || "",
      answer: f.answer || "",
    })),

    syllabus: {
      mode: "manual",
      weeks: (dto.syllabusWeeks || dto.syllabus?.weeks || []).map((w, i) => {
        const hasModules = Array.isArray(w.modules) && w.modules.length > 0;
        return {
          id: w.id ?? i,
          title: w.title || "",
          startDate: "",
          endDate: "",
          modules: hasModules
            ? w.modules.map((m, mIdx) => ({
                id: m.id ?? `${i}-${mIdx}`,
                // isPersisted is the single source of truth for "does this
                // row exist in the backend" — it is ONLY ever set true
                // here, from a real DTO returned by the server. Nothing
                // client-created (addModule/addSession/handleGenerate)
                // ever sets it, and the video-upload row state in
                // SyllabusManager checks this flag, not the id's type.
                isPersisted: m.id != null,
                title: m.title || "",
                sessions: (Array.isArray(m.sessions) ? m.sessions : []).map(
                  (s, sIdx) => ({
                    id: s.id ?? `${i}-${mIdx}-${sIdx}`,
                    isPersisted: s.id != null,
                    title: s.title || "",
                    // type: s.type || "Video",
                    type: normalizeSessionType(s.type),
                    duration: s.duration || "",
                    videoUrl: s.videoUrl || "",
                    videoStatus: s.videoStatus || "NONE",
                    videoThumbnailUrl: s.videoThumbnailUrl || "",
                    videoDurationSeconds: s.videoDurationSeconds ?? null,
                    // ── NEW: Reading-session file fields, same round-trip
                    // pattern as video — this was the missing piece.
                    fileId: s.fileId || null,
                    fileUrl: s.fileUrl || "",
                    fileName: s.fileName || "",
                    fileStatus: s.fileStatus || "NONE",
                    locked: !!s.locked,
                  }),
                ),
              }))
            : [],
          // fallback only for weeks with items but no modules (pre-feature data)
          _flatItems: !hasModules && Array.isArray(w.items) ? w.items : [],
        };
      }),
      uploadedFile: null,
      generatedPreview: null,
    },
  };
}
// ─── VALIDATION ────────────────────────────────────────────────────────────────
const validate = (fd) => {
  const e = {};
  if (!fd.title?.trim()) e.title = "Title is required";
  if (!fd.categoryId) e.categoryId = "Category is required";
  if (!fd.instructorName?.trim())
    e.instructorName = "Instructor name is required";
  return e;
};

const generateSlug = (title) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

const SESSION_TYPE_FROM_BACKEND = {
  VIDEO: "Video",
  LIVE: "Live",
  ASSIGNMENT: "Assignment",
  QUIZ: "Quiz",
  READING: "Reading",
};
const normalizeSessionType = (type) =>
  SESSION_TYPE_FROM_BACKEND[String(type || "").toUpperCase()] ||
  type ||
  "Video";

// ─── VIEW MODE CONTENT ─────────────────────────────────────────────────────────
const ViewProgramContent = ({ program, categories, onEdit }) => {
  console.log(
    "program.learningOutcomes:",
    JSON.stringify(program.learningOutcomes),
  );
  console.log("program.highlights:", JSON.stringify(program.highlights));
  // const category = categories.find(
  //   (c) => String(c.id) === String(program.categoryId),
  // );
  const category = categories.find(
    (c) => String(c.id) === String(program.categoryId),
  ) || { name: program.category || program.categoryId || "" };
  const diffColors = {
    Beginner: "bg-blue-100 text-blue-700",
    Intermediate: "bg-amber-100 text-amber-700",
    Advanced: "bg-purple-100 text-purple-700",
  };
  // ✅ ADD THESE — normalize to plain strings regardless of shape
  // AFTER
  const outcomeTexts = (program.learningOutcomes || [])
    .map((i) => (typeof i === "string" ? i : i?.text || ""))
    .filter((s) => s && s !== "[object Object]");

  const highlightTexts = (program.highlights || [])
    .map((i) => (typeof i === "string" ? i : i?.text || ""))
    .filter((s) => s && s !== "[object Object]");

  return (
    <div className="space-y-4 p-4">
      <div className="w-full h-28 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
        <div className="text-white opacity-80">
          <BookOpen size={32} />
        </div>
      </div>

      <div>
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3 className="font-bold text-gray-900 text-base leading-snug">
            {program.title}
          </h3>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 ${program.status === "Active" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${program.status === "Active" ? "bg-emerald-500" : "bg-red-400"}`}
            />
            {program.status}
          </span>
        </div>
        <p className="text-xs font-mono text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md inline-block mb-2">
          /{program.slug}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {category && (
            <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-xs font-semibold">
              {category.name}
            </span>
          )}
          {(program.level || program.difficultyLevel) && (
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium ${diffColors[program.level || program.difficultyLevel] || "bg-gray-100 text-gray-600"}`}
            >
              {program.level || program.difficultyLevel}
            </span>
          )}
        </div>
      </div>

      <div className="bg-gray-50 rounded-lg p-3 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-sm font-bold">
          {(program.instructorName || "?")[0]}
        </div>
        <div>
          <p className="font-semibold text-gray-800 text-sm">
            {program.instructorName}
          </p>
          <p className="text-xs text-gray-500">
            {program.company || program.instructorCompany}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          {
            label: "Price",
            value: `₹${Number(program.price || 0).toLocaleString()}`,
            sub: program.offerText,
          },
          { label: "Duration", value: `${program.durationWeeks || 0}w` },
          // { label: "Lessons", value: program.lessonsCount || 0 },
          // { label: "Projects", value: program.projectsCount || 0 },
          // {
          //   label: "Students",
          //   value: Number(program.studentsCount || 0).toLocaleString(),
          // },
          {
            label: "Live Sessions",
            value: program.liveSessions ?? program.liveSessionsCount ?? 0,
          },
          {
            label: "Lessons",
            value: program.lessons ?? program.lessonsCount ?? 0,
          },
          {
            label: "Projects",
            value: program.projects ?? program.projectsCount ?? 0,
          },
          {
            label: "Students",
            value: program.studentsEnrolled ?? program.studentsCount ?? 0,
          },

          { label: "Rating", value: program.rating || "N/A" },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white border border-gray-200 rounded-lg px-2 py-2 text-center"
          >
            <div className="text-gray-900 font-bold text-sm">{s.value}</div>
            <div className="text-xs text-gray-400 mt-0.5">{s.label}</div>
            {s.sub && (
              <div className="text-xs text-emerald-600 font-medium mt-0.5 leading-tight">
                {s.sub}
              </div>
            )}
          </div>
        ))}
      </div>

      {program.shortDescription && (
        <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            About
          </p>
          <p className="text-sm text-gray-700">{program.shortDescription}</p>
        </div>
      )}

      {outcomeTexts.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Learning Outcomes
          </p>
          <ul className="space-y-1">
            {outcomeTexts.map((text, idx) => (
              <li
                key={idx}
                className="flex items-center gap-2 text-sm text-gray-700"
              >
                <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0">
                  <Check size={10} strokeWidth={3} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      )}

      {highlightTexts.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Highlights
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {highlightTexts.map((text, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1.5"
              >
                <Star size={14} className="text-amber-500 flex-shrink-0" />
                <span className="text-xs text-gray-700">{text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t border-gray-100">
        <span>
          Order:{" "}
          <strong className="text-gray-600">#{program.displayOrder}</strong>
        </span>
        <span>
          Created:{" "}
          <strong className="text-gray-600">{program.createdAt}</strong>
        </span>
      </div>

      <button
        onClick={() => onEdit(program)}
        className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-colors"
      >
        <Pencil size={14} /> Edit Program
      </button>
    </div>
  );
};

// ─── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function AddEditProgram({
  mode,
  program,
  categories,
  onCategoriesChange,
  onSave,
  onNotify,
  onClose,
  onSwitchToEdit,
}) {
  const isView = mode === "view";
  const isEdit = mode === "edit";

  const [formData, setFormData] = useState(() =>
    (isEdit || isView) && program ? loadFromDTO(program) : blankForm(),
  );
  const [activeTab, setActiveTab] = useState("basic");
  const [errors, setErrors] = useState({});
  const [errorTabs, setErrorTabs] = useState(new Set());
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  // After the first failed save we validate live, so errors disappear as soon
  // as the admin fixes them (and reappear if they break something again).
  const [attempted, setAttempted] = useState(null); // null | { publish: bool }
  const live = useMemo(
    () => (attempted ? validateProgram(formData, attempted) : null),
    [attempted, formData],
  );
  const shownErrors = live ? live.fieldErrors : errors;
  const errorTabSet = live
    ? new Set(Object.keys(live.issues).filter((k) => live.issues[k].length))
    : errorTabs;

  // ── Dirty tracking: snapshot of the form as first loaded ──
  const initialSnapshot = useRef(null);
  if (initialSnapshot.current === null) {
    initialSnapshot.current = JSON.stringify(formData);
  }
  const isDirty = JSON.stringify(formData) !== initialSnapshot.current;
  // Nothing to publish when the program is already Published and untouched.
  const publishDisabled =
    saving || (!isDirty && formData.publishStatus === "Published");
  const draftDisabled = saving || !isDirty;
  const isInactive = formData.status === "Inactive";
  const primaryLabel = isInactive
    ? "Save Changes"
    : formData.publishStatus === "Published"
      ? "Update"
      : "Publish";

  const currentIdx = TABS.findIndex((t) => t.id === activeTab);

  const updateField = useCallback(
    (field, value) => {
      setFormData((prev) => {
        const next = { ...prev, [field]: value };
        if (field === "title") next.slug = generateSlug(value);
        return next;
      });
      if (errors[field])
        setErrors((prev) => {
          const n = { ...prev };
          delete n[field];
          return n;
        });
    },
    [errors],
  );

  const mergeData = useCallback((partial) => {
    setFormData((prev) => ({ ...prev, ...partial }));
  }, []);

  // const handleSave = async () => {
  //   const errs = validate(formData);
  //   if (Object.keys(errs).length) {
  //     setErrors(errs);
  //     setErrorTabs(new Set(["basic"]));
  //     setActiveTab("basic");
  //     return;
  //   }
  //   setErrorTabs(new Set());
  //   setSaving(true);
  //   // Inside handleSave, after setSaving(true):
  //   try {
  //     const dto = buildRequestDTO(formData, categories);
  //     console.log("learningOutcomes:", JSON.stringify(dto.learningOutcomes));
  //     console.log("highlights:", JSON.stringify(dto.highlights));
  //     console.log("syllabusWeeks:", JSON.stringify(dto.syllabusWeeks));
  //     console.log("DTO being sent:", JSON.stringify(dto, null, 2));
  //     // transform helper (see below)
  //     if (isEdit) {
  //       await courseService.updateFeaturedProgram(program.id, dto);
  //     } else {
  //       await courseService.createFeaturedProgram(dto);
  //     }
  //     setSaving(false);
  //     setSaveStatus("saved");
  //     setTimeout(() => {
  //       onSave(formData);
  //       setSaveStatus(null);
  //     }, 400);
  //   } catch (err) {
  //     setSaving(false);
  //     setSaveStatus(null);
  //     alert("Save failed: " + (err?.response?.data?.message || err.message));
  //   }
  // };
  const handleSave = async (publishAfter = false) => {
    const result = validateProgram(formData, { publish: publishAfter });
    if (hasIssues(result)) {
      setAttempted({ publish: publishAfter });
      const firstTab = TABS.find((t) => result.issues[t.id]?.length)?.id || "basic";
      setActiveTab(firstTab);
      const total = Object.values(result.issues).reduce((n, a) => n + a.length, 0);
      const msg = `Please fix ${total} issue${total > 1 ? "s" : ""} before saving`;
      if (onNotify) onNotify("error", msg);
      return;
    }
    setAttempted(null);
    setErrorTabs(new Set());
    setSaving(true);
    try {
      // "Save as Draft" always forces Draft; "Publish" keeps whatever
      // publishStatus is currently on formData (e.g. already Published on
      // an edit), then promotes it via the dedicated endpoint below.
      const dataToSave = publishAfter
        ? formData
        : { ...formData, publishStatus: "Draft" };
      const dto = buildRequestDTO(dataToSave, categories);
      console.log("DTO being sent:", JSON.stringify(dto, null, 2));
      console.log(
        "syllabusWeeks only:",
        JSON.stringify(dto.syllabusWeeks, null, 2),
      );

      let savedId = program?.id;
      // Capture whatever program DTO the backend hands back from each
      // call. This is the source of truth for real, persisted
      // week/module/session ids — previously this response was thrown
      // away and `onSave` was called with the local `formData` instead,
      // so any module/session created in this same save (e.g. via the
      // bulk PDF "Apply to Syllabus" flow) kept its client-only id and
      // isPersisted stayed false forever, even though the row really was
      // saved. That's what made "Save syllabus first to enable video
      // upload" keep showing on already-saved/Published sessions.
      let savedProgramDTO = null;

      if (isEdit) {
        const { data } = await courseService.updateFeaturedProgram(
          program.id,
          dto,
        );
        savedProgramDTO = data || null;
      } else {
        const { data } = await courseService.createFeaturedProgram(dto);
        savedId = data?.id;
        savedProgramDTO = data || null;
      }

      if (publishAfter && dto.publishStatus !== "Published" && savedId) {
        const { data } = await courseService.publishFeaturedProgram(savedId);
        // The publish response is the freshest state (now reflects
        // Published + persisted ids) — prefer it when available.
        savedProgramDTO = data || savedProgramDTO;
      }

      // Rehydrate through loadFromDTO so ids/isPersisted come from the
      // real backend response, not from what the client happened to have
      // before saving. Only fall back to patching local formData if the
      // backend genuinely didn't hand back a usable syllabus payload.
      // const hasSyllabusPayload =
      //   savedProgramDTO &&
      //   (Array.isArray(savedProgramDTO.syllabusWeeks) ||
      //     Array.isArray(savedProgramDTO.syllabus?.weeks));
      // Require weeks AND, if any exist, at least one to structurally carry a modules
      // array — guards against silently rehydrating from a backend response that has
      // weeks but dropped modules (the exact bug this fix addresses).
      const weeksArr =
        savedProgramDTO?.syllabusWeeks || savedProgramDTO?.syllabus?.weeks;
      const hasSyllabusPayload =
        Array.isArray(weeksArr) &&
        (weeksArr.length === 0 ||
          weeksArr.some((w) => Array.isArray(w.modules)));
      const nextFormData = hasSyllabusPayload
        ? loadFromDTO(savedProgramDTO)
        : {
            ...formData,
            publishStatus: publishAfter ? "Published" : "Draft",
          };

      setFormData(nextFormData);
      setSaving(false);
      setSaveStatus("saved");
      const successMsg = !publishAfter
        ? "Program saved as draft"
        : isInactive
          ? "Changes saved successfully"
          : isEdit && formData.publishStatus === "Published"
            ? "Program updated successfully"
            : "Program published successfully";
      setTimeout(() => {
        onSave(nextFormData, successMsg);
        setSaveStatus(null);
      }, 400);
    } catch (err) {
      setSaving(false);
      setSaveStatus(null);
      const msg = "Save failed: " + friendlyError(err);
      if (onNotify) onNotify("error", msg);
      else alert(msg);
    }
  };

  const headerBg = isView
    ? "bg-gradient-to-r from-indigo-600 to-purple-600"
    : isEdit
      ? "bg-indigo-700"
      : "bg-indigo-600";

  const headerTitle = isView
    ? program?.title || "View Program"
    : isEdit
      ? "Edit Program"
      : "Add New Program";

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* ── Header ── */}
      <div
        className={`${headerBg} px-4 py-3 flex items-center justify-between flex-shrink-0`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center text-white flex-shrink-0">
            <BookOpen size={18} />
          </div>
          {/* <div className="min-w-0">
            <p className="text-[10px] text-white/70 font-semibold uppercase tracking-widest leading-none mb-0.5">
              FEATURED PROGRAMS
            </p>
            <h2 className="text-white font-bold text-sm leading-tight truncate max-w-[220px]">
              {headerTitle}
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {!isView && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={14} className="animate-spin" />
              ) : saveStatus === "saved" ? (
                <CheckCircle2 size={14} />
              ) : (
                <Save size={14} />
              )}
              {saving ? "Saving…" : saveStatus === "saved" ? "Saved!" : "Save"}
            </button>
          )}
          <button
            onClick={onClose} */}
          <div className="min-w-0">
            <p className="text-[10px] text-white/70 font-semibold uppercase tracking-widest leading-none mb-0.5">
              FEATURED PROGRAMS
            </p>
            <div className="flex items-center gap-2">
              <h2 className="text-white font-bold text-sm leading-tight truncate max-w-[220px]">
                {headerTitle}
              </h2>
              {!isView && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold flex-shrink-0 ${
                    formData.publishStatus === "Published"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      formData.publishStatus === "Published"
                        ? "bg-emerald-500"
                        : "bg-amber-400"
                    }`}
                  />
                  {formData.publishStatus || "Draft"}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {!isView && (
            <>
              <button
                onClick={() => handleSave(false)}
                disabled={draftDisabled}
                title={!isDirty ? "No changes to save" : undefined}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : saveStatus === "saved" ? (
                  <CheckCircle2 size={14} />
                ) : (
                  <Save size={14} />
                )}
                {saving
                  ? "Saving…"
                  : saveStatus === "saved"
                    ? "Saved!"
                    : "Save as Draft"}
              </button>
              <button
                onClick={() => handleSave(true)}
                disabled={publishDisabled}
                title={publishDisabled && !saving ? "No changes to publish" : undefined}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/90 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                {primaryLabel}
              </button>
            </>
          )}
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* ── VIEW MODE ── */}
      {isView ? (
        <div className="flex-1 overflow-y-auto">
          <ViewProgramContent
            program={program}
            categories={categories}
            onEdit={onSwitchToEdit}
          />
        </div>
      ) : (
        <>
          {/* ── Tab Bar ── */}
          <div className="border-b border-gray-200 bg-white flex-shrink-0">
            <div className="flex overflow-x-auto">
              {TABS.map((tab, idx) => {
                const isActive = activeTab === tab.id;
                const hasError = errorTabSet.has(tab.id);
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={[
                      "relative flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-all flex-shrink-0",
                      isActive
                        ? "text-indigo-600 border-indigo-500 bg-indigo-50/60"
                        : hasError
                          ? "text-red-500 border-transparent hover:border-red-300"
                          : "text-slate-500 border-transparent hover:text-slate-700 hover:border-slate-300",
                    ].join(" ")}
                  >
                    <span
                      className={[
                        "flex items-center justify-center w-4 h-4 rounded-full text-xs font-bold flex-shrink-0",
                        isActive
                          ? "bg-indigo-500 text-white"
                          : hasError
                            ? "bg-red-100 text-red-500"
                            : "bg-slate-100 text-slate-400",
                      ].join(" ")}
                    >
                      {hasError ? "!" : idx + 1}
                    </span>
                    <span>{tab.shortLabel}</span>
                    {hasError && (
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── Tab Content (only this scrolls) ── */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-4">
              {live && live.issues[activeTab]?.length > 0 && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3" role="alert">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-red-700 mb-1.5">
                    <AlertCircle size={14} className="flex-shrink-0" />
                    Fix these before saving ({live.issues[activeTab].length})
                  </p>
                  <ul className="list-disc pl-5 space-y-0.5 text-xs text-red-600">
                    {live.issues[activeTab].map((m) => <li key={m} className="break-words">{m}</li>)}
                  </ul>
                </div>
              )}
              {activeTab === "basic" && (
                <ProgramBasicInfo
                  data={formData}
                  categories={categories}
                  errors={shownErrors}
                  onChange={updateField}
                  onCategoriesChange={onCategoriesChange}
                />
              )}
              {activeTab === "details" && (
                <CourseDetailsTab data={formData} onChange={updateField} />
              )}
              {activeTab === "about" && (
                <ProgramAbout
                  data={{
                    shortDescription: formData.shortDescription,
                    aboutContent: formData.aboutContent,
                    instructorBio: formData.instructorBio,
                    jobRoles: formData.jobRoles,
                    salaryRange: formData.salaryRange,
                    hiringCompanies: formData.hiringCompanies,
                    placementSupport: formData.placementSupport,
                    careerAssistance: formData.careerAssistance,
                  }}
                  onChange={mergeData}
                />
              )}
              {activeTab === "outcomes" && (
                <LearningOutcomes
                  data={{
                    learningOutcomes: formData.learningOutcomes,
                    skills: formData.skills,
                    projects: formData.projects,
                  }}
                  onChange={mergeData}
                />
              )}
              {activeTab === "highlights" && (
                <ProgramHighlights
                  data={{
                    highlights: formData.highlights,
                    certificateTitle: formData.certificateTitle,
                    certificateImageUrl: formData.certificateImageUrl,
                    certificateVerificationUrl:
                      formData.certificateVerificationUrl,
                  }}
                  onChange={mergeData}
                />
              )}
              {activeTab === "faqs" && (
                <ProgramFaqs
                  data={{
                    faqs: formData.faqs,
                    metaTitle: formData.metaTitle,
                    metaDescription: formData.metaDescription,
                    metaKeywords: formData.metaKeywords,
                    ogImageUrl: formData.ogImageUrl,
                  }}
                  onChange={mergeData}
                />
              )}
              {activeTab === "syllabus" && (
                <SyllabusManager
                  syllabusData={formData.syllabus}
                  onChange={(v) => updateField("syllabus", v)}
                  courseSlug={formData.slug}
                  displaySettings={{
                    showOnHomepage: formData.showOnHomepage,
                    isFeatured: formData.isFeatured,
                    isTrending: formData.isTrending,
                    isBestseller: formData.isBestseller,
                    isPopular: formData.isPopular,
                    isRecommended: formData.isRecommended,
                    isComingSoon: formData.isComingSoon,
                  }}
                  onDisplaySettingsChange={mergeData}
                />
              )}
            </div>
          </div>

          {/* ── Footer Navigation ── */}
          <div className="border-t border-gray-200 bg-gray-50 px-3 py-2.5 flex items-center justify-between gap-2 flex-shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                onClick={() => currentIdx > 0 && setActiveTab(TABS[currentIdx - 1].id)}
                disabled={currentIdx === 0}
                className="flex items-center gap-0.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all whitespace-nowrap"
              >
                <ChevronLeft size={14} className="flex-shrink-0" /> Prev
              </button>
              {currentIdx < TABS.length - 1 && (
                <button
                  onClick={() => setActiveTab(TABS[currentIdx + 1].id)}
                  className="flex items-center gap-0.5 px-2.5 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-all whitespace-nowrap"
                >
                  {TABS[currentIdx + 1].shortLabel} <ChevronRight size={14} className="flex-shrink-0" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                onClick={() => handleSave(false)}
                disabled={draftDisabled}
                title={!isDirty ? "No changes to save" : "Save as Draft"}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-all whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {saving ? <Loader2 size={14} className="animate-spin flex-shrink-0" /> : <Save size={14} className="flex-shrink-0" />}
                <span>Save as Draft</span>
              </button>
              <button
                onClick={() => handleSave(true)}
                disabled={publishDisabled}
                title={publishDisabled && !saving ? "No changes to publish" : undefined}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-all whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? <Loader2 size={14} className="animate-spin flex-shrink-0" /> : <CheckCircle2 size={14} className="flex-shrink-0" />}
                <span>{saving ? "Saving…" : primaryLabel}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
