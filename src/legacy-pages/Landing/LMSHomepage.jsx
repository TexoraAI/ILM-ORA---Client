// "use client";

// import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// import {
//   PublicAuthModals,
//   openLoginModal,
//   openSignupModal,
//   closeAuthModals,
// } from "./components/PublicLayout";
// import SplitText from "../../components/SplitText";
// import {
//   ArrowRight,
//   Award,
//   BookOpen,
//   Bot,
//   ChevronLeft,
//   ChevronRight,
//   ClipboardList,
//   Clock,
//   Flame,
//   GraduationCap,
//   Heart,
//   Lightbulb,
//   Mic,
//   MessageSquare,
//   Quote,
//   PlayCircle,
//   Sparkles,
//   Star,
//   Target,
//   TrendingUp,
//   Trophy,
//   Users,
//   Wand2,
//   Zap,
//   BarChart3,
//   CalendarClock,
//   FileText,
//   Shield,
//   Video,
//   Cloud,
//   Globe,
//   Layers,
//   Code2,
//   Smartphone,
//   Settings,
//   PenTool,
//   Brain,
//   Eye,
//     Search,
//   Compass,
//   Telescope,
// } from "lucide-react";
// import { useEffect, useRef, useState } from "react";
// import { useNavigate } from "@/lib/routerCompat";
// import heroVideo from "../../assets/hero-1.mp4";
// import heroStudent2 from "../../assets/hero-student-2.webp";
// import heroStudent3 from "../../assets/hero-student-3.webp";
// import hero4 from "../../assets/hero-4.webp";
// import hero5 from "../../assets/hero-5.webp";
// import hero6 from "../../assets/hero-6.webp";
// import hero7 from "../../assets/hero-7.webp";
// import hero8 from "../../assets/hero-8.webp";
// import heroStudent from "../../assets/hero-student.webp";
// import aiChatImg from "../../assets/AI Companion/AI_Chat.webp";
// import aiWriteImg from "../../assets/AI Companion/Help_Me_Write.webp";
// import aiNotesImg from "../../assets/AI Companion/Live_Notes.webp";
// import aiWorkflowsImg from "../../assets/AI Companion/Workflows.webp";
// import workspacePreviewImg from "../../assets/WorkspacePreview.webp";
// import workspaceDashboardImg from "../../assets/Dashboard.webp";
// import workspaceHostImg from "../../assets/Host Controller.webp";
// import workspaceRecordingsImg from "../../assets/RecordingsNotes.webp";
// import workspaceStartJoinImg from "../../assets/StartJoin.webp";
// import wbDrawingImg from "../../assets/white board/Drawing Tools Dashboard Illustration.webp";
// import wbDiagramsImg from "../../assets/white board/Diagrams & Mind Maps Dashboard.webp";
// import wbTemplatesImg from "../../assets/white board/Templates Gallery Dashboard UI.webp";
// import wbCollabImg from "../../assets/white board/Pastel Live Collaboration Whiteboard.webp";
// import wbPresentImg from "../../assets/white board/present-mode.webp";
// import ctaStudent from "../../assets/cta-student.webp";
// import lsJourneyImg from "../../assets/life-skills-webp/life-skills-learning-journey.webp";
// import lsCoachImg from "../../assets/life-skills-webp/life-skills-ai-coach.webp";
// import lsPracticeImg from "../../assets/life-skills-webp/Screenshot_20261024-005713.webp";
// import lsOwnImg from "../../assets/life-skills-webp/Screenshot_20261024-005946.webp";
// import lsPlanImg from "../../assets/life-skills-webp/Screenshot_20261024-005851.webp";
// // Futurism + Storyline previews (same files those pages already use)
// import futHeroImg from "../../assets/ILMORA_Futurism_SVGs/01_hero_future_vision.webp";
// import futJourneyImg from "../../assets/ILMORA_Futurism_SVGs/02_journey_10_steps.webp";
// import futRoadmapImg from "../../assets/ILMORA_Futurism_SVGs/03_roadmap_6_levels.webp";
// import futPlanImg from "../../assets/ILMORA_Futurism_SVGs/06_future_plan_preview.webp";
// import futQuizImg from "../../assets/ILMORA_Futurism_SVGs/07_quiz_interface.webp";

// import Navbar from "./components/Navbar";
// import AnnouncementBanner from "./components/AnnouncementBanner";

// import { courseService } from "../../services/courseService";
// import { subscribeNewsletter } from "../../services/notificationService";
// import TexoraFloatingWidget from "./components/TexoraFloatingWidget";
// import HorizontalCarousel from "./components/HorizontalCarousel";
// import CategoryTabScroller from "./components/CategoryTabScroller";
// import WatchNowSection from "./components/WatchNow";
// import Footer from "./components/Footer";
// import RelatedLinks, { SITE_LINKS, relatedLinksColors } from "./components/RelatedLinks";

// // Renders children only after mounting in the browser (avoids hydration mismatch)
// function ClientOnly({ children, fallback = null }) {
//   const [mounted, setMounted] = useState(false);
//   useEffect(() => {
//     setMounted(true);
//   }, []);
//   return mounted ? children : fallback;
// }



// /* ── Fallback data for the "Top Global Companies" section ──
//    Used only while the backend call is loading or if it returns nothing. */
// const FALLBACK_TECH_PARTNERS = [
//   { src: "/aws.png", name: "AWS", desc: "Amazon Web Services" },
//   { src: "/Google.jpg", name: "Google Cloud", desc: "Google Cloud Platform" },
//   { src: "/Amazone.jpg", name: "Amazon AWS", desc: "Amazon Web Services" },
//   {
//     src: "/Micrososft.jpg",
//     name: "Microsoft Azure",
//     desc: "Microsoft Cloud Platform",
//   },
// ];

// const FALLBACK_BIZ_PARTNERS = [
//   { src: "/Picture1.jpg", name: "Texora AI", desc: "AI & Digital Solutions" },
//   {
//     src: "/UFS-Logo.jpg",
//     name: "UFS Network",
//     desc: "Unified Consultancy Services",
//   },
// ];

// const ECOSYSTEM_COLORS = ["blue", "orange", "purple", "green", "rose"];

// const FALLBACK_ECOSYSTEM = [
//   {
//     name: "TORA CX",
//     color: "blue",
//     desc: "Customer experience platform",
//     Icon: null,
//     svgPath: (
//       <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
//     ),
//   },
//   {
//     name: "UNIFIED CRM",
//     color: "orange",
//     desc: "AI-driven CRM for sales",
//     Icon: Users,
//   },
//   {
//     name: "ILM ORA",
//     color: "purple",
//     desc: "LMS with AI learning paths",
//     Icon: GraduationCap,
//   },
//   {
//     name: "INNOVORA AI",
//     color: "green",
//     desc: "AI-powered innovation suite",
//     Icon: Lightbulb,
//   },
//   {
//     name: "TASK ORBIT",
//     color: "rose",
//     desc: "AI-powered task management",
//     Icon: ClipboardList,
//   },
// ];

// // MentorTestimonialCarousel — horizontally scrollable testimonial cards with
// // arrow navigation + dot pagination. Purely presentational; consumes the
// // same `testimonials` array/state already loaded from the backend — no
// // data-fetching or business logic here.
// // ─────────────────────────────────────────────────────────────────────────────

// // Small avatar helper: shows the backend image in a circular frame,
// // falls back to initials if there's no image or the image fails to load.
// function MentorAvatar({ name, image, size = "w-9 h-9", showBadge = false }) {
//   const [imgError, setImgError] = useState(false);
//   const initials = (name || "").charAt(0).toUpperCase();

//   return (
//     <div className={`relative ${size} flex-shrink-0`}>
//       <div
//         className={`${size} rounded-full overflow-hidden bg-[#1E293B] dark:bg-[#F97316] flex items-center justify-center text-white font-bold`}
//       >
//         {image && !imgError ? (
//           <img
//             src={image}
//             alt={name}
//             className="w-full h-full object-cover"
//             onError={() => setImgError(true)}
//           />
//         ) : (
//           <span>{initials}</span>
//         )}
//       </div>
//       {showBadge && (
//         <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#22C55E] border-2 border-white dark:border-gray-900 flex items-center justify-center">
//           <svg
//             viewBox="0 0 24 24"
//             fill="none"
//             className="w-2.5 h-2.5 sm:w-3 sm:h-3"
//           >
//             <path
//               d="M5 13l4 4L19 7"
//               stroke="white"
//               strokeWidth="3"
//               strokeLinecap="round"
//               strokeLinejoin="round"
//             />
//           </svg>
//         </span>
//       )}
//     </div>
//   );
// }

// function MentorTestimonialCarousel({ testimonials }) {
//   const scrollerRef = useRef(null);
//   const [activeIndex, setActiveIndex] = useState(0);
//   // UI-only: tracks which cards have "Read More" expanded. Does not touch
//   // backend data, carousel/scroll logic, or pagination logic below.
//   const [expandedCards, setExpandedCards] = useState({});
//   const toggleExpanded = (i) =>
//     setExpandedCards((prev) => (prev[i] ? {} : { [i]: true }));

//   const scrollToIndex = (index) => {
//     const el = scrollerRef.current;
//     if (!el) return;
//     const card = el.children[index];
//     if (card) {
//       el.scrollTo({
//         left: card.offsetLeft - el.offsetLeft,
//         behavior: "smooth",
//       });
//     }
//     setActiveIndex(index);
//   };

//   const handlePrev = () => scrollToIndex(Math.max(activeIndex - 1, 0));
//   const handleNext = () =>
//     scrollToIndex(Math.min(activeIndex + 1, testimonials.length - 1));

//   const handleScroll = () => {
//     const el = scrollerRef.current;
//     if (!el) return;
//     let closest = 0;
//     let closestDist = Infinity;
//     Array.from(el.children).forEach((child, i) => {
//       const dist = Math.abs(child.offsetLeft - el.scrollLeft - el.offsetLeft);
//       if (dist < closestDist) {
//         closestDist = dist;
//         closest = i;
//       }
//     });
//     setActiveIndex(closest);
//   };

//   if (!testimonials || testimonials.length === 0) return null;

//   return (
//     <div className="w-full">
//       <style>{`
//         .mentor-scroll::-webkit-scrollbar { display: none; }
//         .mentor-scroll { -ms-overflow-style: none; scrollbar-width: none; }
//         @keyframes mentorFadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
//       `}</style>

//       <div className="relative flex items-center gap-3 sm:gap-4 lg:gap-6">
//         {/* Prev arrow — outside the card, desktop/tablet */}
//         <button
//           onClick={handlePrev}
//           aria-label="Previous testimonial"
//           disabled={activeIndex === 0}
//           className="hidden sm:flex flex-shrink-0 w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-[0_8px_20px_rgba(0,0,0,0.08)] items-center justify-center hover:bg-[#F97316] hover:border-[#F97316] group transition-all duration-300 disabled:opacity-30 disabled:pointer-events-none"
//         >
//           <ChevronLeft className="w-5 h-5 text-[#1E293B] dark:text-white group-hover:text-white transition-colors" />
//         </button>

//         {/* Scroller */}
//         <div
//           ref={scrollerRef}
//           onScroll={handleScroll}
//           style={{ scrollSnapType: "x mandatory", scrollPaddingLeft: 6 }}
//           className="mentor-scroll flex items-start overflow-x-auto flex-1 min-w-0 gap-6 px-1.5 pt-3 pb-5 -mt-3 -mb-5"
//         >
//           {testimonials.map((t, i) => {
//             const isExpanded = !!expandedCards[i];
//             return (
//               <div
//                 key={i}
//                 style={{ scrollSnapAlign: "start" }}
//                 className={`w-full min-w-0 flex-shrink-0 transition-all duration-500 ease-out ${
//                   isExpanded
//                     ? "md:w-[calc(66.666%-12px)] lg:w-[calc(50%-12px)]"
//                     : "sm:w-[calc(50%-12px)] md:w-[calc(33.333%-16px)] lg:w-[calc(25%-18px)]"
//                 }`}
//               >
//                 <div
//                   className={`relative h-full bg-white dark:bg-gray-900 rounded-[22px] border p-4 flex flex-col transition-all duration-300 ease-out hover:-translate-y-1.5 ${
//                     isExpanded
//                       ? "border-[#F97316] ring-2 ring-[#F97316] shadow-[0_18px_38px_rgba(249,115,22,0.18)]"
//                       : "border-[#ECECEC] dark:border-gray-800 shadow-[0_8px_24px_rgba(17,24,39,0.06)] hover:shadow-[0_18px_38px_rgba(17,24,39,0.12)]"
//                   }`}
//                   style={{ animation: "mentorFadeIn 0.4s ease both" }}
//                 >
//                   {/* Quote icon — top-left, solid orange */}
//                   <Quote
//                     className="w-7 h-7 text-[#F97316] mb-2 flex-shrink-0"
//                     fill="currentColor"
//                     strokeWidth={0}
//                   />

//                   {/* Testimonial text */}
//                   <p
//                     className="text-gray-600 dark:text-gray-300 text-[14px] sm:text-[15px] flex-1"
//                     style={{
//                       lineHeight: "170%",
//                       whiteSpace: "pre-wrap",
//                       overflowWrap: "break-word",
//                       wordBreak: "break-word",
//                       display: "-webkit-box",
//                       WebkitBoxOrient: "vertical",
//                       WebkitLineClamp: isExpanded ? "unset" : 6,
//                       overflow: isExpanded ? "visible" : "hidden",
//                     }}
//                   >
//                     {t.text}
//                   </p>

//                   {t.text && t.text.length > 160 && (
//                     <button
//                       type="button"
//                       onClick={() => toggleExpanded(i)}
//                       className="mt-2 inline-flex items-center gap-2 text-[13px] font-bold text-[#F97316] hover:underline bg-transparent border-none p-0 cursor-pointer text-left w-fit"
//                     >
//                       {isExpanded ? "Read Less" : "Read More"}
//                       <ArrowRight
//                         className={`w-3.5 h-3.5 transition-transform duration-300 ${
//                           isExpanded ? "-rotate-90" : ""
//                         }`}
//                       />
//                     </button>
//                   )}

//                   {/* LinkedIn + date row */}
//                   <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[#F1F1F1] dark:border-gray-800 text-xs text-gray-400">
//                     <span className="inline-flex items-center gap-1 text-[#0A66C2] font-semibold">
//                       <svg
//                         viewBox="0 0 24 24"
//                         className="w-3.5 h-3.5"
//                         fill="currentColor"
//                       >
//                         <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.38-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z" />
//                       </svg>
//                       LinkedIn
//                     </span>
//                     {t.date && (
//                       <>
//                         <span className="text-gray-300">•</span>
//                         <span>{t.date}</span>
//                       </>
//                     )}
//                   </div>

//                   {/* Bottom profile row */}
//                   <div className="flex items-center gap-3 mt-3">
//                     <MentorAvatar
//                       name={t.name}
//                       image={t.image}
//                       size="w-12 h-12"
//                       showBadge
//                     />
//                     <div className="min-w-0">
//                       <p className="font-bold text-[#1E293B] dark:text-white text-sm leading-snug truncate">
//                         {t.name}
//                       </p>
//                       <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug truncate">
//                         {t.role}
//                       </p>
//                       {t.experience && (
//                         <p className="text-[11px] text-gray-400 dark:text-gray-500 leading-snug mt-0.5">
//                           {t.experience}
//                         </p>
//                       )}
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             );
//           })}
//         </div>

//         {/* Next arrow — outside the card, desktop/tablet */}
//         <button
//           onClick={handleNext}
//           aria-label="Next testimonial"
//           disabled={activeIndex === testimonials.length - 1}
//           className="hidden sm:flex flex-shrink-0 w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-[0_8px_20px_rgba(0,0,0,0.08)] items-center justify-center hover:bg-[#F97316] hover:border-[#F97316] group transition-all duration-300 disabled:opacity-30 disabled:pointer-events-none"
//         >
//           <ChevronRight className="w-5 h-5 text-[#1E293B] dark:text-white group-hover:text-white transition-colors" />
//         </button>
//       </div>

//       {/* Arrows on mobile — sit below the card instead of overlapping it */}
//       <div className="flex sm:hidden items-center justify-center gap-4 mt-4">
//         <button
//           onClick={handlePrev}
//           aria-label="Previous testimonial"
//           disabled={activeIndex === 0}
//           className="w-10 h-10 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-md flex items-center justify-center disabled:opacity-30"
//         >
//           <ChevronLeft className="w-4 h-4 text-[#1E293B] dark:text-white" />
//         </button>
//         <button
//           onClick={handleNext}
//           aria-label="Next testimonial"
//           disabled={activeIndex === testimonials.length - 1}
//           className="w-10 h-10 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-md flex items-center justify-center disabled:opacity-30"
//         >
//           <ChevronRight className="w-4 h-4 text-[#1E293B] dark:text-white" />
//         </button>
//       </div>

//       {/* Dot pagination */}
//       <div className="flex items-center justify-center gap-2 mt-3 sm:mt-4">
//         {testimonials.map((_, i) => (
//           <button
//             key={i}
//             onClick={() => scrollToIndex(i)}
//             aria-label={`Go to testimonial ${i + 1}`}
//             style={{
//               width: activeIndex === i ? "24px" : "8px",
//               height: "8px",
//               borderRadius: "9999px",
//               background: activeIndex === i ? "#F97316" : "#CBD5E1",
//               border: "none",
//               cursor: "pointer",
//               padding: 0,
//               transition: "width 300ms ease, background 300ms ease",
//             }}
//           />
//         ))}
//       </div>
//     </div>
//   );
// }

// function TopCompaniesCarousel({ logos }) {
//   const [duration, setDuration] = useState(30);
//   const [brokenSrcs, setBrokenSrcs] = useState(new Set());

//   // Responsive speed: desktop 30-35s, tablet 25-30s, mobile 20-25s
//   useEffect(() => {
//     const calcDuration = () => {
//       const w = window.innerWidth;
//       if (w >= 1024) setDuration(32);
//       else if (w >= 768) setDuration(27);
//       else setDuration(22);
//     };
//     calcDuration();
//     window.addEventListener("resize", calcDuration);
//     return () => window.removeEventListener("resize", calcDuration);
//   }, []);

//   if (!logos || logos.length === 0) return null;

//   // Always duplicate — required for a seamless CSS loop at translate(-50%)
//   const infiniteLogos = [...logos, ...logos];

//   return (
//     <div className="relative max-w-[1400px] mx-auto">
//       <style>{`
//         @keyframes ilmora-marquee {
//           0%   { transform: translate3d(0,0,0); }
//           100% { transform: translate3d(-50%,0,0); }
//         }
//         .ilmora-marquee-track {
//           display: flex;
//           width: max-content;
//           align-items: center;
//           animation: ilmora-marquee var(--marquee-duration, 30s) linear infinite;
//           will-change: transform;
//           transform: translate3d(0,0,0);
//         }
//         /* Pause on hover — desktop only, matches spec */
//         @media (hover: hover) and (pointer: fine) {
//           .ilmora-marquee-viewport:hover .ilmora-marquee-track {
//             animation-play-state: paused;
//           }
//         }
//       `}</style>

//       <div
//         className="ilmora-marquee-viewport bg-white dark:bg-[#111827] rounded-[18px] sm:rounded-[20px] lg:rounded-[22px] border border-gray-100 dark:border-white/[0.08] h-[72px] sm:h-[80px] lg:h-[88px] flex items-center overflow-hidden shadow-[0_15px_40px_rgba(15,23,42,0.08)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
//         style={{
//           paddingLeft: 40,
//           paddingRight: 40,
//           "--marquee-duration": `${duration}s`,
//         }}
//       >
//         <div className="ilmora-marquee-track h-full">
//           {infiniteLogos
//             .filter((logo) => logo?.name || logo?.src)
//             .map((logo, i) => {
//               const isBroken = logo.src && brokenSrcs.has(logo.src);
//               const showImage = Boolean(logo.src) && !isBroken;
//               const initials = (logo.name || "?")
//                 .trim()
//                 .split(/\s+/)
//                 .slice(0, 2)
//                 .map((w) => w[0])
//                 .join("")
//                 .toUpperCase();

//               return (
//                 <div
//                   key={`${logo.name}-${i}`}
//                   className="flex items-center justify-center h-full flex-shrink-0 px-4 sm:px-6 transition-transform duration-300 hover:scale-105"
//                   style={{ width: 160 }}
//                   title={logo.desc || logo.name}
//                 >
//                   {showImage ? (
//                     <img
//                       src={logo.src}
//                       alt={logo.name}
//                       loading="lazy"
//                       className="max-h-[36px] sm:max-h-[40px] max-w-full object-contain"
//                       onError={() =>
//                         setBrokenSrcs((prev) => new Set(prev).add(logo.src))
//                       }
//                     />
//                   ) : (
//                     <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#1E293B] dark:bg-[#F97316] flex items-center justify-center text-white font-bold text-sm sm:text-base flex-shrink-0">
//                       {initials}
//                     </div>
//                   )}
//                 </div>
//               );
//             })}
//         </div>
//       </div>
//     </div>
//   );
// }

// // ─────────────────────────────────────────────────────────────────────────────
// // AiCompanionTeaser — preview card for the AI Companion product. Chips and
// // dots switch between the four feature screenshots (auto-rotates every 3.5s,
// // pauses on hover). Clicking the preview or CTA opens /ai-companion.
// // ─────────────────────────────────────────────────────────────────────────────
// function AiCompanionTeaser({ navigate }) {
//   const cardRef = useRef(null);
//   const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
//   const [activeFeature, setActiveFeature] = useState(0);
//   const [paused, setPaused] = useState(false);

//   const features = [
//     { icon: MessageSquare, label: "AI Chat", img: aiChatImg },
//     { icon: Wand2, label: "Help Me Write", img: aiWriteImg },
//     { icon: Mic, label: "Live Notes", img: aiNotesImg },
//     { icon: Zap, label: "Workflows", img: aiWorkflowsImg },
//   ];
//   const activeImg = features[activeFeature].img;

//   // Auto-rotate every 3.5s; pauses while the user hovers the preview
//   useEffect(() => {
//     if (paused) return;
//     const t = setInterval(() => {
//       setActiveFeature((p) => (p + 1) % features.length);
//     }, 3500);
//     return () => clearInterval(t);
//   }, [activeFeature, paused]);

//   const handleMouseMove = (e) => {
//     const el = cardRef.current;
//     if (!el) return;
//     const rect = el.getBoundingClientRect();
//     const px = (e.clientX - rect.left) / rect.width - 0.5;
//     const py = (e.clientY - rect.top) / rect.height - 0.5;
//     setTilt({ rx: py * -8, ry: px * 10 });
//   };
//   const resetTilt = () => setTilt({ rx: 0, ry: 0 });

//   const goToAiCompanion = () => navigate("/ai-companion");

//   return (
//     <section
//       id="ai-companion"
//       className="relative pt-4 pb-8 sm:pt-6 sm:pb-10 px-6 scroll-mt-20 overflow-hidden bg-[#F6EDE6] dark:bg-black"
//     >
//       <style>{`
//         @keyframes aicFloat { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
//         @keyframes aicFade { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
//         .aic-img-float { animation: aicFloat 5s ease-in-out infinite; }
//         @media (prefers-reduced-motion: reduce) {
//           .aic-img-float { animation: none !important; }
//         }
//       `}</style>

//       {/* ambient background glow — static, low-cost */}
//       <div
//         className="absolute -top-24 -left-24 w-[380px] h-[380px] rounded-full blur-2xl pointer-events-none opacity-40"
//         style={{ background: "radial-gradient(circle, rgba(249,115,22,0.35), transparent 70%)" }}
//       />
//       <div
//         className="absolute bottom-0 right-0 w-[420px] h-[420px] rounded-full blur-2xl pointer-events-none opacity-25"
//         style={{ background: "radial-gradient(circle, rgba(59,130,246,0.3), transparent 70%)" }}
//       />

//       <div className="max-w-6xl mx-auto relative grid lg:grid-cols-2 items-center gap-10 lg:gap-12">
//         {/* left: copy + chips + CTA */}
//         <div className="text-center lg:text-left">
//           <h2 className="text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-[#1E293B] dark:text-white mb-4 leading-tight">
//             Meet Your <br className="hidden lg:block" />
//             <span className="text-[#F97316]">AI Companion</span>
//           </h2>

//           <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-md mx-auto lg:mx-0 mb-6 leading-relaxed">
//             Chat, write, transcribe meetings and automate workflows — one AI
//             sidebar that follows you across every course and session.
//           </p>

//           <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mb-8">
//             {features.map((f, i) => (
//               <button
//                 type="button"
//                 key={f.label}
//                 onClick={() => setActiveFeature(i)}
//                 aria-pressed={activeFeature === i}
//                 className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all duration-300 cursor-pointer ${
//                   activeFeature === i
//                     ? "bg-[#F97316] text-white border-[#F97316] shadow-lg shadow-orange-500/30"
//                     : "bg-white dark:bg-transparent text-[#1E293B] dark:text-white border-[#1E293B]/10 hover:border-[#F97316]/40"
//                 }`}
//                 style={
//                   activeFeature === i
//                     ? undefined
//                     : { boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }
//                 }
//               >
//                 <f.icon
//                   className={`w-3.5 h-3.5 ${
//                     activeFeature === i ? "text-white" : "text-[#F97316]"
//                   }`}
//                 />
//                 {f.label}
//               </button>
//             ))}
//           </div>

//           <button
//             onClick={goToAiCompanion}
//             className="inline-flex items-center justify-center gap-2 bg-[#EA580C] text-white font-semibold px-6 py-3.5 rounded-xl text-sm sm:text-base whitespace-nowrap hover:bg-[#C2410C] transition-all hover:scale-105 shadow-lg"
//           >
//             Explore AI Companion <ArrowRight className="w-4 h-4" />
//           </button>
//         </div>

//         {/* right: switching preview image + dots */}
//         <div className="w-full">
//           <div
//             ref={cardRef}
//             onMouseMove={handleMouseMove}
//             onMouseEnter={() => setPaused(true)}
//             onMouseLeave={() => {
//               resetTilt();
//               setPaused(false);
//             }}
//             onClick={goToAiCompanion}
//             role="button"
//             tabIndex={0}
//             aria-label="Open AI Companion"
//             onKeyDown={(e) => e.key === "Enter" && goToAiCompanion()}
//             className="aic-img-float relative cursor-pointer select-none"
//             style={{
//               transformStyle: "preserve-3d",
//               transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
//               transition: "transform 0.15s ease-out",
//             }}
//           >
//             <img
//               key={activeFeature}
//               src={activeImg.src || activeImg}
//               alt={`AI Companion — ${features[activeFeature].label}`}
//               loading="lazy"
//               decoding="async"
//               className="w-full h-auto rounded-2xl shadow-2xl"
//               style={{ animation: "aicFade 0.35s ease both" }}
//             />
//           </div>

//           {/* Dot pagination */}
//           <div className="flex items-center justify-center gap-2 mt-5">
//             {features.map((f, i) => (
//               <button
//                 type="button"
//                 key={f.label}
//                 onClick={() => setActiveFeature(i)}
//                 aria-label={`Show ${f.label}`}
//                 style={{
//                   width: activeFeature === i ? "28px" : "10px",
//                   height: "10px",
//                   borderRadius: "9999px",
//                   background: activeFeature === i ? "#F97316" : "rgba(30,41,59,0.25)",
//                   border: "none",
//                   cursor: "pointer",
//                   padding: 0,
//                   transition: "width 0.35s ease, background 0.35s ease",
//                 }}
//               />
//             ))}
//           </div>
//         </div>
//       </div>
//     </section>
//   );
// }

// // ─────────────────────────────────────────────────────────────────────────────
// // CalendarShowcase — "ILM ORA Calendry" tab content (ported from ilmorameet.jsx)
// // ─────────────────────────────────────────────────────────────────────────────
// const CAL_FEATURES = [
//   {
//     key: "video",
//     Icon: Video,
//     label: "Live sessions",
//     badge: "Scheduling",
//     heading: "Book a seat with the world’s best mentors",
//     desc: "Giving you complete control over your calendar, ILM ORA makes it the easiest and most flexible way to find your next live class.",
//     linkText: "Learn more",
//     duration: 7200,
//   },
//   {
//     key: "spark",
//     Icon: Sparkles,
//     label: "AI-matched mentors",
//     badge: "AI matching",
//     heading: "Get matched to the right mentor, instantly",
//     desc: "Texora AI reads your goal and current level, then recommends the class and mentor most likely to move you forward this week.",
//     linkText: "See how matching works",
//     duration: 3200,
//   },
//   {
//     key: "shield",
//     Icon: Shield,
//     label: "Verified credentials",
//     badge: "Credentials",
//     heading: "A certificate employers can actually check",
//     desc: "Every certificate carries a verifiable link, so anyone you share it with can confirm it in seconds.",
//     linkText: "View a sample certificate",
//     duration: 3200,
//   },
//   {
//     key: "chat",
//     Icon: MessageSquare,
//     label: "Live chat support",
//     badge: "Support",
//     heading: "Help is one message away",
//     desc: "Stuck mid-assignment or unsure which track fits? Message a mentor or our support team and get a real answer, fast.",
//     linkText: "Message support",
//     duration: 3200,
//   },
// ];

// const CAL_DATE = 24;
// const CAL_SLOT = "2:00 PM";
// // October 2026 starts on a Thursday → 4 blank cells before day 1
// const CAL_BLANKS = 4;
// const CAL_TODAY = 3;

// function CalAvatar({ initials, from, to, size = "w-10 h-10" }) {
//   return (
//     <span
//       className={`${size} rounded-full flex-shrink-0 flex items-center justify-center text-[12px] font-bold text-[#1E293B]`}
//       style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
//     >
//       {initials}
//     </span>
//   );
// }

// function CalendarShowcase({ onLearnMore }) {
//   const [reduce, setReduce] = useState(false);
//   const [active, setActive] = useState(0);
//   const [pickedDate, setPickedDate] = useState(null);
//   const [pickedSlot, setPickedSlot] = useState(null);
//   const [confirming, setConfirming] = useState(false);
//   const [cursor, setCursor] = useState({ x: 24, y: 24, show: false });

//   const visualRef = useRef(null);
//   const dateElRef = useRef(null);
//   const slotElRef = useRef(null);
//   const confirmElRef = useRef(null);

//   const current = CAL_FEATURES[active];
//   const isVideoActive = active === 0;

//   useEffect(() => {
//     setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
//   }, []);

//   // Auto-advance through the 4 panels (each has its own dwell time)
//   useEffect(() => {
//     if (reduce) return;
//     const t = setTimeout(() => {
//       setActive((i) => (i + 1) % CAL_FEATURES.length);
//     }, CAL_FEATURES[active].duration);
//     return () => clearTimeout(t);
//   }, [reduce, active]);

//   // Fake-cursor demo — only while the calendar panel is on screen
//   useEffect(() => {
//     if (reduce) {
//       setPickedDate(CAL_DATE);
//       setPickedSlot(CAL_SLOT);
//       return;
//     }
//     if (!isVideoActive) {
//       setPickedDate(null);
//       setPickedSlot(null);
//       setConfirming(false);
//       setCursor((c) => ({ ...c, show: false }));
//       return;
//     }

//     let cancelled = false;
//     const wait = (ms) => new Promise((r) => setTimeout(r, ms));

//     const moveCursorTo = (el) => {
//       if (!el || !visualRef.current) return;
//       const target = el.getBoundingClientRect();
//       const box = visualRef.current.getBoundingClientRect();
//       setCursor({
//         x: target.left - box.left + target.width / 2,
//         y: target.top - box.top + target.height / 2,
//         show: true,
//       });
//     };

//     async function run() {
//       setPickedDate(null);
//       setPickedSlot(null);
//       setConfirming(false);
//       setCursor({ x: 24, y: 24, show: false });
//       await wait(500);
//       if (cancelled) return;

//       moveCursorTo(dateElRef.current);
//       await wait(650);
//       if (cancelled) return;
//       setPickedDate(CAL_DATE);
//       await wait(550);
//       if (cancelled) return;

//       moveCursorTo(slotElRef.current);
//       await wait(650);
//       if (cancelled) return;
//       setPickedSlot(CAL_SLOT);
//       await wait(550);
//       if (cancelled) return;

//       moveCursorTo(confirmElRef.current);
//       await wait(650);
//       if (cancelled) return;
//       setConfirming(true);
//       await wait(900);
//       if (cancelled) return;

//       setCursor((c) => ({ ...c, show: false }));
//     }
//     run();
//     return () => {
//       cancelled = true;
//     };
//   }, [isVideoActive, reduce]);

//   return (
//     <div className="max-w-5xl mx-auto relative pt-6">
//       <style>{`
//         @keyframes calFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
//         @keyframes calIn { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: none; } }
//         @keyframes calClick { 0% { transform: scale(1); } 35% { transform: scale(.72); } 100% { transform: scale(1); } }
//         .cal-float { animation: calFloat 3.2s ease-in-out infinite; }
//         .cal-in { animation: calIn .5s cubic-bezier(.22,1,.36,1) both; }
//         .cal-cursor { position:absolute; left:0; top:0; pointer-events:none; opacity:0; z-index:5;
//           transition: transform .65s cubic-bezier(.22,1,.36,1), opacity .3s ease;
//           filter: drop-shadow(0 3px 6px rgba(0,0,0,.35)); }
//         .cal-cursor.show { opacity:1; }
//         .cal-cursor.click svg { animation: calClick .5s ease; }
//         @media (prefers-reduced-motion: reduce) { .cal-float, .cal-in { animation: none !important; } }
//       `}</style>

//       <div
//         className="relative rounded-[22px] px-3 sm:px-6 pt-8 pb-4 sm:pb-5"
//         style={{
//           background:
//             "linear-gradient(150deg,#1E293B 0%,#334155 55%,#9A3412 100%)",
//           boxShadow: "0 40px 80px -30px rgba(208,106,26,.45)",
//         }}
//       >
//         {/* Floating icons */}
//         <div
//           className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 flex gap-2 sm:gap-3.5 z-10"
//           role="tablist"
//           aria-label="ILM ORA calendar features"
//         >
//           {CAL_FEATURES.map(({ Icon, label }, i) => {
//             const isActive = active === i;
//             return (
//               <button
//                 key={label}
//                 type="button"
//                 role="tab"
//                 aria-selected={isActive}
//                 title={label}
//                 onClick={() => setActive(i)}
//                 style={{ animationDelay: `${i * 0.35}s` }}
//                 className={`group relative rounded-full flex items-center justify-center border-none cursor-pointer shadow-lg transition-all duration-200 ${
//                   reduce ? "" : "cal-float"
//                 } ${
//                   isActive
//                     ? "w-9 h-9 sm:w-11 sm:h-11 bg-[#1a1a2e] text-white ring-2 ring-white/55"
//                     : "w-8 h-8 sm:w-10 sm:h-10 bg-white text-gray-500 hover:text-[#1E293B]"
//                 }`}
//               >
//                 <Icon className="w-4 h-4" />
//                 <span
//                   className={`absolute left-1/2 top-[calc(100%+10px)] -translate-x-1/2 whitespace-nowrap bg-[#1a1a2e] text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg pointer-events-none transition-opacity duration-200 ${
//                     isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
//                   }`}
//                 >
//                   {label}
//                 </span>
//               </button>
//             );
//           })}
//         </div>

//         <div className="grid md:grid-cols-2 gap-3 sm:gap-4 mt-5">
//           {/* left: glass info panel */}
//           <div
//             key={`info-${current.key}`}
//             className="cal-in flex flex-col justify-center rounded-[18px] p-4 sm:p-5 text-white bg-white/15 backdrop-blur-md border border-white/35"
//           >
//             <span className="inline-flex self-start bg-white/25 text-[12px] font-semibold px-3 py-1 rounded-full mb-4">
//               {current.badge}
//             </span>
//             <h3 className="text-base sm:text-lg lg:text-xl font-normal leading-tight mb-2 text-white">
//               {current.heading}
//             </h3>
//             <p className="text-xs sm:text-sm text-white/85 mb-3 max-w-md">
//               {current.desc}
//             </p>
//             <button
//               type="button"
//               onClick={onLearnMore}
//               className="inline-flex items-center gap-1.5 w-fit font-semibold text-white bg-transparent border-0 border-b-2 border-white/60 hover:border-white pb-0.5 cursor-pointer transition-colors"
//             >
//               {current.linkText} <ArrowRight className="w-4 h-4" />
//             </button>
//           </div>

//           {/* right: visual */}
//           <div
//             ref={visualRef}
//             key={`visual-${current.key}`}
//             className="cal-in relative"
//             aria-hidden="true"
//           >
//             {current.key === "video" && (
//               <div className="bg-white rounded-[18px] p-3 shadow-2xl text-[#1E293B] text-sm">
//                 <div className="flex items-center justify-between font-semibold mb-2">
//                   <span>October 2026</span>
//                   <span className="flex gap-1.5">
//                     <i className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
//                       <ChevronLeft className="w-3.5 h-3.5" />
//                     </i>
//                     <i className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
//                       <ChevronRight className="w-3.5 h-3.5" />
//                     </i>
//                   </span>
//                 </div>
//                 <div className="grid grid-cols-7 text-center text-[11px] text-gray-500 mb-1.5">
//                   {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
//                     <span key={i}>{d}</span>
//                   ))}
//                 </div>
//                 <div className="grid grid-cols-7 gap-0.5 mb-2">
//                   {Array.from({ length: CAL_BLANKS }).map((_, i) => (
//                     <span key={`b${i}`} />
//                   ))}
//                   {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
//                     const isToday = d === CAL_TODAY;
//                     const isPicked = d === pickedDate;
//                     return (
//                       <span
//                         key={d}
//                         ref={d === CAL_DATE ? dateElRef : null}
//                         className={`h-6 flex items-center justify-center rounded-md text-[11px] transition-colors duration-200 ${
//                           isPicked
//                             ? "bg-[#F97316] text-white font-semibold"
//                             : isToday
//                               ? "border-[1.5px] border-[#F97316] font-semibold"
//                               : ""
//                         }`}
//                       >
//                         {d}
//                       </span>
//                     );
//                   })}
//                 </div>
//                 <div className="grid grid-cols-3 gap-1.5 mb-2">
//                   {["10:00 AM", CAL_SLOT, "4:30 PM"].map((s) => (
//                     <span
//                       key={s}
//                       ref={s === CAL_SLOT ? slotElRef : null}
//                       className={`rounded-lg px-2 py-1 text-[11px] text-center font-medium border-[1.5px] transition-colors duration-200 ${
//                         s === pickedSlot
//                           ? "border-[#F97316] bg-orange-50 text-[#d06a1a]"
//                           : "border-gray-200"
//                       }`}
//                     >
//                       {s}
//                     </span>
//                   ))}
//                 </div>
//                 <div
//                   ref={confirmElRef}
//                   className={`text-center text-white text-xs font-semibold py-2 rounded-lg transition-all duration-200 ${
//                     confirming ? "bg-[#0E7A5F] scale-[.97]" : "bg-[#1a1a2e]"
//                   }`}
//                 >
//                   {confirming ? "Seat confirmed" : "Confirm seat"}
//                 </div>
//               </div>
//             )}

//             {current.key === "spark" && (
//               <div className="bg-white rounded-[18px] p-4 shadow-2xl text-[#1E293B] flex flex-col gap-3 h-full justify-center">
//                 <span className="inline-flex self-start bg-orange-50 text-[#d06a1a] text-[12px] font-semibold px-2.5 py-1 rounded-full">
//                   Texora AI match
//                 </span>
//                 <div className="flex items-center gap-3 border-[1.5px] border-gray-200 rounded-xl px-3.5 py-3">
//                   <CalAvatar initials="MR" from="#FFE8A3" to="#FFC7B8" />
//                   <div>
//                     <b className="block text-[15px] leading-snug">Meera Rao</b>
//                     <small className="text-gray-500 text-[12px]">
//                       Product mentor · 98% fit for your goal
//                     </small>
//                   </div>
//                 </div>
//                 <div className="flex items-center gap-3 border-[1.5px] border-gray-200 rounded-xl px-3.5 py-3">
//                   <CalAvatar initials="AS" from="#9BE7D6" to="#CFE0FF" />
//                   <div>
//                     <b className="block text-[15px] leading-snug">
//                       Writing Specs Engineers Read
//                     </b>
//                     <small className="text-gray-500 text-[12px]">
//                       Recommended next class, Sunday 11:00
//                     </small>
//                   </div>
//                 </div>
//                 <div className="text-center text-white font-semibold py-3 rounded-xl bg-[#F97316]">
//                   View match
//                 </div>
//               </div>
//             )}

//             {current.key === "shield" && (
//               <div className="bg-white rounded-[22px] p-6 shadow-2xl text-[#1E293B] flex flex-col items-center justify-center text-center gap-2 h-full">
//                 <small className="text-gray-500">Certificate of completion</small>
//                 <h4 className="text-xl font-normal">Product Management</h4>
//                 <div className="font-semibold text-base">Ananya Sharma</div>
//                 <small className="text-gray-500">
//                   completed all sessions and assignments
//                 </small>
//                 <span className="inline-flex items-center gap-2 mt-2 bg-white rounded-2xl px-3.5 py-2 shadow-md text-[13px] font-semibold text-[#0E7A5F]">
//                   <svg
//                     width="16"
//                     height="16"
//                     viewBox="0 0 24 24"
//                     fill="none"
//                     stroke="currentColor"
//                     strokeWidth="2.6"
//                     strokeLinecap="round"
//                     strokeLinejoin="round"
//                   >
//                     <path d="M20 6 9 17l-5-5" />
//                   </svg>
//                   Verified credential
//                 </span>
//               </div>
//             )}

//             {current.key === "chat" && (
//               <div className="bg-white rounded-[22px] p-6 shadow-2xl text-[#1E293B] flex flex-col gap-3 h-full justify-center">
//                 <div className="flex items-end gap-2">
//                   <CalAvatar initials="RK" from="#C3B3FF" to="#CFE0FF" size="w-7 h-7" />
//                   <span className="bg-[#EEF3FF] rounded-[14px_14px_14px_4px] px-3 py-2 text-[13px] leading-snug max-w-[82%]">
//                     Which metric should I pick for onboarding?
//                   </span>
//                 </div>
//                 <div className="flex items-end gap-2">
//                   <CalAvatar initials="MR" from="#FFE8A3" to="#FFC7B8" size="w-7 h-7" />
//                   <span className="bg-[#E6F8F3] rounded-[14px_14px_14px_4px] px-3 py-2 text-[13px] leading-snug max-w-[82%]">
//                     Start with activation rate in week one.
//                   </span>
//                 </div>
//                 <div className="text-center text-white font-semibold py-3 rounded-xl bg-[#F97316]">
//                   Ask a mentor
//                 </div>
//               </div>
//             )}

//             {!reduce && isVideoActive && (
//               <div
//                 className={`cal-cursor${cursor.show ? " show" : ""}${confirming ? " click" : ""}`}
//                 style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
//               >
//                 <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
//                   <path
//                     d="M2 1.5 19 9.2l-6.9 1.6L9 19 2 1.5Z"
//                     fill="#1a1a2e"
//                     stroke="#fff"
//                     strokeWidth="1.2"
//                     strokeLinejoin="round"
//                   />
//                 </svg>
//               </div>
//             )}
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// function WorkspaceTeaser({
//   navigate,
//   to = "/workspace",
//   calendarTo = "/calendar", // apna real Calendar route yahan daalo
// }) {
//   const goToWorkspace = () => navigate(to);
//   const [activeFeature, setActiveFeature] = useState(0);

//   const workspaceFeatures = [
//     { icon: CalendarClock, label: "Start & Join", img: workspaceStartJoinImg },
//     { icon: Video, label: "Workshop", img: workspacePreviewImg },
//     { icon: Shield, label: "Host Controls", img: workspaceHostImg },
//     { icon: BarChart3, label: "Dashboard", img: workspaceDashboardImg },
//     { icon: FileText, label: "Recordings & Notes", img: workspaceRecordingsImg },
//   ];
//   const activeImg = workspaceFeatures[activeFeature].img;

//   // Top tab bar (image 1 jaisa). "workspace" yahan active tab hai.
//   const [activeTopTab, setActiveTopTab] = useState("workspace");
//   const topTabs = [
//     { key: "workspace", label: "ILM ORA Workspace", icon: Users, onClick: () => setActiveTopTab("workspace") },
//     { key: "calendar", label: "ILM ORA Calendry", icon: CalendarClock, onClick: () => setActiveTopTab("calendar") },
//   ];

//   // Auto-rotate every 3.5s; resets whenever user clicks a chip
//   useEffect(() => {
//     const t = setInterval(() => {
//       setActiveFeature((p) => (p + 1) % workspaceFeatures.length);
//     }, 3500);
//     return () => clearInterval(t);
//   }, [activeFeature]);

//   return (
//     <section
//       id="workspace-teaser"
//       className="relative pt-0 pb-6 sm:pb-8 px-6 scroll-mt-20 overflow-hidden bg-[#1E293B] dark:bg-gray-900"
//     >
//       <div
//         className="absolute -top-24 -right-24 w-[380px] h-[380px] rounded-full blur-2xl pointer-events-none opacity-40"
//         style={{
//           background:
//             "radial-gradient(circle, rgba(249,115,22,0.35), transparent 70%)",
//         }}
//       />

//       {/* ── Top tab bar ── */}
//       <div className="max-w-6xl mx-auto relative">
//         <div className="flex items-center justify-center md:justify-start gap-6 sm:gap-10 border-b border-white/10 mb-5 sm:mb-6">
//           {topTabs.map((tab) => {
//             const isActive = activeTopTab === tab.key;
//             return (
//               <button
//                 type="button"
//                 key={tab.key}
//                 onClick={tab.onClick}
//                 aria-current={isActive ? "page" : undefined}
//                 className={`relative inline-flex items-center gap-2 px-2 sm:px-4 md:first:pl-0 py-3 text-sm sm:text-base font-semibold whitespace-nowrap transition-colors duration-300 cursor-pointer bg-transparent border-none ${
//                   isActive ? "text-[#F97316]" : "text-white hover:text-[#F97316]"
//                 }`}
//               >
//                 <tab.icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
//                 {tab.label}
//                 <span
//                   className={`absolute left-0 right-0 -bottom-px h-[2px] rounded-full bg-[#F97316] transition-opacity duration-300 ${
//                     isActive ? "opacity-100" : "opacity-0"
//                   }`}
//                 />
//               </button>
//             );
//           })}
//         </div>
//       </div>

//       {activeTopTab === "calendar" && (
//         <CalendarShowcase onLearnMore={() => navigate(calendarTo)} />
//       )}

//       <div
//         className={`max-w-6xl mx-auto relative items-center gap-10 lg:gap-12 ${
//           activeTopTab === "calendar" ? "hidden" : "grid lg:grid-cols-2"
//         }`}
//       >
//         {/* left: copy + chips + CTA */}
//         <div className="text-center lg:text-left">
//           <h2 className="text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-white mb-4 leading-tight">
//             Your Complete <br className="hidden lg:block" />
//             <span className="text-[#F97316]">Meeting Workspace</span>
//           </h2>

//           <p className="text-base sm:text-lg text-slate-300 max-w-md mx-auto lg:mx-0 mb-6 leading-relaxed">
//             Schedule, host and review live sessions — everything before, during
//             and after the meeting, together in one place.
//           </p>

//           <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mb-8">
//             {workspaceFeatures.map((f, i) => (
//               <button
//                 type="button"
//                 key={f.label}
//                 onClick={() => setActiveFeature(i)}
//                 aria-pressed={activeFeature === i}
//                 className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold text-white border transition-all duration-300 cursor-pointer ${
//                   activeFeature === i
//                     ? "bg-[#F97316] border-[#F97316] shadow-lg shadow-orange-500/30"
//                     : "bg-white/10 border-white/15 hover:bg-white/20"
//                 }`}
//               >
//                 <f.icon
//                   className={`w-3.5 h-3.5 ${
//                     activeFeature === i ? "text-white" : "text-[#F97316]"
//                   }`}
//                 />
//                 {f.label}
//               </button>
//             ))}
//           </div>

//           <button
//             onClick={goToWorkspace}
//             className="inline-flex items-center justify-center gap-2 bg-[#EA580C] text-white font-semibold px-6 py-3.5 rounded-xl text-sm sm:text-base whitespace-nowrap hover:bg-[#C2410C] transition-all hover:scale-105 shadow-lg"
//           >
//             Explore Workspace <ArrowRight className="w-4 h-4" />
//           </button>
//         </div>

//         {/* right: meeting-window preview image + dots */}
//         <div>
//           <div
//             onClick={goToWorkspace}
//             role="button"
//             tabIndex={0}
//             onKeyDown={(e) => e.key === "Enter" && goToWorkspace()}
//             aria-label="Open ILM ORA Meetings workspace"
//             className="cursor-pointer select-none hover:-translate-y-1 transition-transform duration-300"
//           >
//             <style>{`@keyframes wsFade { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }`}</style>
//             <img
//               key={activeFeature}
//               src={activeImg.src || activeImg}
//               alt={`ILM ORA Meetings — ${workspaceFeatures[activeFeature].label}`}
//               loading="lazy"
//               decoding="async"
//               className="w-full h-auto rounded-2xl shadow-2xl"
//               style={{ animation: "wsFade 0.35s ease both" }}
//             />
//           </div>

//           {/* Dot pagination */}
//           <div className="flex items-center justify-center gap-2 mt-5">
//             {workspaceFeatures.map((f, i) => (
//               <button
//                 type="button"
//                 key={f.label}
//                 onClick={() => setActiveFeature(i)}
//                 aria-label={`Show ${f.label}`}
//                 style={{
//                   width: activeFeature === i ? "28px" : "10px",
//                   height: "10px",
//                   borderRadius: "9999px",
//                   background:
//                     activeFeature === i ? "#F97316" : "rgba(255,255,255,0.4)",
//                   border: "none",
//                   cursor: "pointer",
//                   padding: 0,
//                   transition: "width 0.35s ease, background 0.35s ease",
//                 }}
//               />
//             ))}
//           </div>
//         </div>
//       </div>
//     </section>
//   );
// }

// // ─────────────────────────────────────────────────────────────────────────────
// // PersonalityPreview — code-drawn illustrations for the Personality Development
// // tab in the platform hub (no image files needed). index = active feature chip.
// // ─────────────────────────────────────────────────────────────────────────────
// function PersonalityPreview({ index = 0 }) {
//   const TEAL = "#0e8fa8";
//   const ORG = "#f97316";
//   const titles = [
//     "How to identify personality",
//     "Internal foundation",
//     "External foundation",
//     "Your 30-day journey",
//     "Quick self-check",
//   ];
//   const orbit = [
//     [MessageSquare, "Communication", ORG],
//     [Eye, "Body language", ORG],
//     [Users, "Behaviour", ORG],
//     [Heart, "Emotions", TEAL],
//     [TrendingUp, "Confidence", TEAL],
//     [Target, "Consistency", TEAL],
//   ];
//   const internal = [
//     [Brain, "Self-awareness & mindset"],
//     [Heart, "Emotional balance"],
//     [TrendingUp, "Confidence & resilience"],
//     [Shield, "Integrity & discipline"],
//     [Target, "Personal responsibility"],
//   ];
//   const external = [
//     [MessageSquare, "Communication"],
//     [Eye, "Body language"],
//     [Heart, "Respect & empathy"],
//     [Star, "Dressing & hygiene"],
//     [Sparkles, "Etiquette"],
//     [Users, "Leadership"],
//   ];
//   const stages = [
//     ["Know", "Days 1–7", "#0e8fa8"],
//     ["Express", "Days 8–14", "#f97316"],
//     ["Balance", "Days 15–21", "#22c55e"],
//     ["Execute", "Days 22–30", "#c2410c"],
//   ];
//   const checks = [
//     ["Self-Awareness", 78],
//     ["Communication", 64],
//     ["Emotional Balance", 52],
//     ["Confidence", 70],
//     ["Discipline", 45],
//   ];

//   return (
//     <div
//       className="w-full max-w-[520px] mx-auto rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[300px] sm:h-[320px]"
//       style={{
//         background: "linear-gradient(150deg,#1E293B 0%,#334155 60%,#9A3412 100%)",
//         animation: "hubFade 0.35s ease both",
//       }}
//     >
//       <div className="mx-4 mt-3 w-fit rounded-full bg-white dark:bg-white/15 dark:text-white shadow-sm px-3 py-1 text-[11px] font-normal uppercase tracking-[0.18em] text-slate-700">
//         {titles[index]}
//       </div>

//       <div className="flex-1 min-h-0 p-3 sm:p-4 flex items-center justify-center">
//         {index === 0 && (
//           <svg viewBox="0 0 520 300" className="w-full h-full" role="img" aria-label="Six signals around a person">
//             {orbit.map(([, , c], i) => {
//               const a = ((210 + i * 60) * Math.PI) / 180;
//               return (
//                 <line
//                   key={i}
//                   x1="260" y1="150"
//                   x2={260 + 190 * Math.cos(a)} y2={150 + 100 * Math.sin(a)}
//                   stroke={c} strokeWidth="2" strokeDasharray="5 5" strokeOpacity=".8"
//                 />
//               );
//             })}
//             <circle cx="260" cy="150" r="52" fill="rgba(249,115,22,.2)" />
//             <circle cx="260" cy="150" r="42" fill="#12141c" />
//             <Brain x={244} y={132} size={32} color="#fb923c" strokeWidth={2} />
//             <text x="260" y="186" textAnchor="middle" fontSize="11" fontWeight="600" fill="#fff">Personality</text>
//             {orbit.map(([Icon, label, c], i) => {
//               const a = ((210 + i * 60) * Math.PI) / 180;
//               const x = 260 + 190 * Math.cos(a);
//               const y = 150 + 100 * Math.sin(a);
//               return (
//                 <g key={label}>
//                   <circle cx={x} cy={y} r="22" fill={c} stroke="#fff" strokeOpacity=".9" strokeWidth="3" />
//                   <Icon x={x - 11} y={y - 11} size={22} color="#fff" strokeWidth={2} />
//                   <text x={x} y={y + 40} textAnchor="middle" fontSize="12" fontWeight="600" fill="#fff">{label}</text>
//                 </g>
//               );
//             })}
//           </svg>
//         )}

//         {index === 1 && (
//           <div className="w-full flex flex-col gap-2">
//             {internal.map(([Icon, label]) => (
//               <div key={label} className="flex items-center gap-3 rounded-xl bg-white/10 border border-white/15 px-3 py-2">
//                 <span className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: TEAL }}>
//                   <Icon className="w-4 h-4 text-white" />
//                 </span>
//                 <span className="text-sm font-semibold text-white">{label}</span>
//               </div>
//             ))}
//           </div>
//         )}

//         {index === 2 && (
//           <div className="w-full grid grid-cols-2 gap-2">
//             {external.map(([Icon, label]) => (
//               <div key={label} className="flex items-center gap-2.5 rounded-xl bg-white/10 border border-white/15 px-3 py-3">
//                 <span className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: ORG }}>
//                   <Icon className="w-4 h-4 text-white" />
//                 </span>
//                 <span className="text-[13px] font-semibold text-white leading-tight">{label}</span>
//               </div>
//             ))}
//           </div>
//         )}

//         {index === 3 && (
//           <div className="w-full">
//             <div className="grid grid-cols-4 gap-2 mb-4">
//               {stages.map(([name, days, c], i) => (
//                 <div key={name} className="rounded-xl bg-white/10 border border-white/15 p-2.5 text-center" style={{ borderTop: `3px solid ${c}` }}>
//                   <div className="text-xl font-bold text-white">{i + 1}</div>
//                   <div className="text-xs font-semibold text-white">{name}</div>
//                   <div className="text-[10px] text-white/70 mt-0.5">{days}</div>
//                 </div>
//               ))}
//             </div>
//             <div className="h-3 rounded-full bg-white/15 overflow-hidden">
//               <div className="h-full w-full rounded-full" style={{ background: "linear-gradient(90deg,#0e8fa8,#f97316,#22c55e,#c2410c)" }} />
//             </div>
//             <p className="text-center text-xs text-white/80 mt-3">One small task a day for 30 days</p>
//           </div>
//         )}

//         {index === 4 && (
//           <div className="w-full flex flex-col gap-3">
//             {checks.map(([label, v]) => (
//               <div key={label}>
//                 <div className="flex justify-between text-xs font-semibold text-white mb-1">
//                   <span>{label}</span>
//                   <span className="text-white/70">{v}%</span>
//                 </div>
//                 <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
//                   <div className="h-full rounded-full" style={{ width: `${v}%`, background: "linear-gradient(90deg,#0e8fa8,#f97316)" }} />
//                 </div>
//               </div>
//             ))}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }
// // StorylinePreview — code-drawn illustrations for the Storyline tab in the
// // platform hub (no image files needed). index = active feature chip.
// // ─────────────────────────────────────────────────────────────────────────────
// function StorylinePreview({ index = 0 }) {
//   const TEAL = "#0e8fa8";
//   const ORG = "#f97316";
//   const titles = [
//     "The story flow",
//     "6 learning levels",
//     "6 steps to a storyline",
//     "Storyline builder",
//     "Quick checklist",
//   ];
//   const flow = ["Idea", "Events", "People", "Challenge", "Ending", "Message"];
//   const levels = ["The basics", "Structure", "Characters", "Plot", "Advanced techniques", "Review"];
//   const steps = [
//     "Define the purpose",
//     "Outline the events",
//     "Add motivation",
//     "Add obstacles",
//     "Resolve it",
//     "Improve it",
//   ];
//   const builder = [
//     ["Purpose & audience", "Topic · audience · message"],
//     ["Character & goal", "Who · wants what · why"],
//     ["Events & obstacles", "Beginning · middle · obstacle"],
//     ["Turning point & ending", "Decision · ending · lesson"],
//   ];
//   const checks = [
//     "Audience and main message are clear",
//     "Events follow a logical order",
//     "Goal and challenge matter to the character",
//     "Ending points to a meaningful next step",
//     "Visuals support the story",
//   ];

//   return (
//     <div
//       className="w-full max-w-[520px] mx-auto rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[300px] sm:h-[320px]"
//       style={{
//         background: "linear-gradient(150deg,#1E293B 0%,#334155 60%,#9A3412 100%)",
//         animation: "hubFade 0.35s ease both",
//       }}
//     >
//       <div className="mx-4 mt-3 w-fit rounded-full bg-white shadow-sm px-3 py-1 text-[11px] font-normal uppercase tracking-[0.18em] text-slate-700">
//         {titles[index]}
//       </div>

//       <div className="flex-1 min-h-0 p-3 sm:p-4 flex items-center justify-center">
//         {index === 0 && (
//           <div className="w-full grid grid-cols-3 gap-2">
//             {flow.map((label, i) => (
//               <div key={label} className="rounded-xl bg-white/10 border border-white/15 p-3 text-center" style={{ borderTop: `3px solid ${i % 2 ? ORG : TEAL}` }}>
//                 <div className="text-xl font-bold text-white">{i + 1}</div>
//                 <div className="text-xs sm:text-sm font-semibold text-white">{label}</div>
//               </div>
//             ))}
//           </div>
//         )}

//         {index === 1 && (
//           <div className="w-full grid grid-cols-2 gap-2">
//             {levels.map((label, i) => (
//               <div key={label} className="flex items-center gap-2.5 rounded-xl bg-white/10 border border-white/15 px-3 py-3">
//                 <span className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold text-white" style={{ background: i % 2 ? ORG : TEAL }}>
//                   {i + 1}
//                 </span>
//                 <span className="text-[13px] font-semibold text-white leading-tight">{label}</span>
//               </div>
//             ))}
//           </div>
//         )}

//         {index === 2 && (
//           <div className="w-full flex flex-col gap-1.5">
//             {steps.map((label, i) => (
//               <div key={label} className="flex items-center gap-3 rounded-xl bg-white/10 border border-white/15 px-3 py-1.5">
//                 <span className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-[11px] font-bold text-white" style={{ background: ORG }}>
//                   {i + 1}
//                 </span>
//                 <span className="text-sm font-semibold text-white">{label}</span>
//               </div>
//             ))}
//           </div>
//         )}

//         {index === 3 && (
//           <div className="w-full grid grid-cols-2 gap-2">
//             {builder.map(([title, sub], i) => (
//               <div key={title} className="rounded-xl bg-white/10 border border-white/15 p-3" style={{ borderTop: `3px solid ${i % 2 ? ORG : TEAL}` }}>
//                 <div className="text-[13px] font-bold text-white leading-tight mb-1.5">{title}</div>
//                 <div className="h-2 rounded-full bg-white/20 mb-1.5" />
//                 <div className="h-2 w-2/3 rounded-full bg-white/20 mb-2" />
//                 <div className="text-[10px] text-white/70">{sub}</div>
//               </div>
//             ))}
//           </div>
//         )}

//         {index === 4 && (
//           <div className="w-full flex flex-col gap-2">
//             {checks.map((label) => (
//               <div key={label} className="flex items-center gap-3 rounded-xl bg-white/10 border border-white/15 px-3 py-2">
//                 <span className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-white" style={{ background: "#22c55e" }}>
//                   ✓
//                 </span>
//                 <span className="text-[13px] font-semibold text-white leading-tight">{label}</span>
//               </div>
//             ))}
//           </div>
//         )}
//       </div>
//     </div>
//   );
// }

// // ProductHubSection — "ILM ORA Platform" hub: left product list, middle copy +
// // feature chips + CTA, right preview image with dots. Pure UI, no backend.
// // ─────────────────────────────────────────────────────────────────────────────
// function ProductHubSection({ navigate }) {
//   const [activeProduct, setActiveProduct] = useState(0);
//   const [activeFeature, setActiveFeature] = useState(0);
//   const [paused, setPaused] = useState(false);

//   const products = [
//     {
//       key: "ai",
//       label: "ILM ORA AI Companion",
//       icon: MessageSquare,
//       badge: "NEW · POWERED BY AI",
//       line1: "Meet Your",
//       line2: "AI Companion",
//       desc: "Chat, write, summarize meetings and automate workflows — one AI assistant that helps you across every course and session.",
//       cta: "Explore AI Companion",
//       to: "/ai-companion",
//       features: [
//         { icon: MessageSquare, label: "AI Chat", img: aiChatImg },
//         { icon: Wand2, label: "Help Me Write", img: aiWriteImg },
//         { icon: Mic, label: "Live Notes", img: aiNotesImg },
//         { icon: Zap, label: "Workflows", img: aiWorkflowsImg },
//       ],
//     },
//     {
//       key: "workspace",
//       label: "ILM ORA Workspace",
//       icon: Users,
//       badge: "LIVE SESSIONS",
//       line1: "Your Complete",
//       line2: "Meeting Workspace",
//       desc: "Schedule, host and review live sessions — everything before, during and after the meeting, together in one place.",
//       cta: "Explore Workspace",
//       to: "/workspace",
//       features: [
//         { icon: CalendarClock, label: "Start & Join", img: workspaceStartJoinImg },
//         { icon: Video, label: "Workshop", img: workspacePreviewImg },
//         { icon: Shield, label: "Host Controls", img: workspaceHostImg },
//         { icon: BarChart3, label: "Dashboard", img: workspaceDashboardImg },
//         { icon: FileText, label: "Recordings & Notes", img: workspaceRecordingsImg },
//       ],
//     },
//     {
//       key: "calendar",
//       label: "ILM ORA Calendry",
//       icon: CalendarClock,
//       badge: "SMART SCHEDULING",
//       line1: "Book Your Seat With",
//       line2: "Top Mentors",
//       desc: "Complete control over your calendar — find, book and manage your next live class in a few clicks.",
//       cta: "Explore Calendar",
//       to: "/calendry",
//       // TODO: apne calendar ke screenshots yahan replace kar dena
//       features: [
//         { icon: CalendarClock, label: "Scheduling", img: workspaceStartJoinImg },
//         { icon: FileText, label: "Recordings & Notes", img: workspaceRecordingsImg },
//       ],
//     },
//     {
//       key: "whiteboard",
//       label: "ILM ORA Whiteboard",
//       icon: PenTool,
//       badge: "VISUAL COLLABORATION",
//       line1: "Think, Draw & Teach",
//       line2: "Smart Whiteboard",
//       desc: "Sketch ideas, build flowcharts and mind maps, and collaborate live on one canvas.",
//       cta: "Explore Whiteboard",
//       to: "/whiteboard", // agar landing page ka route alag hai to yahan badal dena
//       features: [
//         { icon: PenTool, label: "Drawing Tools", img: wbDrawingImg },
//         { icon: Lightbulb, label: "Diagrams & Mind Maps", img: wbDiagramsImg },
//                 { icon: FileText, label: "Templates", img: wbTemplatesImg },
//         { icon: Users, label: "Live Collaboration", img: wbCollabImg },
//         { icon: Video, label: "Present Mode", img: wbPresentImg },
//       ],
//     },
//     {
//            key: "personality",
//       label: "ILM ORA Personality Development",
//       icon: Brain,
//       badge: "SELF GROWTH",
//       line1: "Know Your Personality.",
//       line2: "Improve It. Prove It.",
//       desc: "Learn how personality is identified, build your inner and outer foundation, follow a 30-day plan and take a quick self-check.",
//       cta: "Explore Personality Development",
//       to: "/personality-development",
//       // img: null → PersonalityPreview illustration dikhta hai
//       features: [
//         { icon: Search, label: "Identify Personality", img: null },
//         { icon: Brain, label: "Internal Foundation", img: null },
//         { icon: Sparkles, label: "External Foundation", img: null },
//                 { icon: Target, label: "30-Day Plan", img: null },
//         { icon: ClipboardList, label: "Self-Check", img: null },
//       ],
//     },
//     {
//       key: "lifeskills",
//       label: "ILM ORA Life Skills",
//       icon: Compass,
//       badge: "FUTURE-READY SKILLS",
//       line1: "Build Skills For",
//       line2: "Study, Work & Life",
//       desc: "Pick a skill, learn it, practise real situations with an AI coach or on your own, and get a clear one-week plan for what to do next.",
//       cta: "Explore Life Skills",
//       to: "/life-skills",
//       features: [
//         { icon: Compass, label: "Learning Journey", img: lsJourneyImg },
//         { icon: MessageSquare, label: "AI Coach", img: lsCoachImg },
//         { icon: Mic, label: "Practice", img: lsPracticeImg },
//         { icon: BookOpen, label: "On Your Own", img: lsOwnImg },
//                 { icon: ClipboardList, label: "Your Plan", img: lsPlanImg },
//       ],
//     },
//     {
//       key: "futurism",
//       label: "ILM ORA Futurism",
//       icon: Telescope,
//       badge: "FUTURE THINKING",
//       line1: "See What's Next.",
//       line2: "Plan For It.",
//       desc: "Spot signals, understand trends, compare scenarios and finish with a one-page Future Plan you can copy or print.",
//       cta: "Explore Futurism",
//       to: "/futurism", // agar Futurism page ka route alag hai to yahan badal dena
//       features: [
//         { icon: Eye, label: "Future Vision", img: futHeroImg },
//         { icon: Compass, label: "10-Step Journey", img: futJourneyImg },
//         { icon: Layers, label: "6 Levels", img: futRoadmapImg },
//         { icon: FileText, label: "Future Plan", img: futPlanImg },
//         { icon: ClipboardList, label: "Quiz", img: futQuizImg },
//       ],
//     },
//     {
//       key: "storyline",
//       label: "ILM ORA Storyline",
//       icon: BookOpen,
//       badge: "STORYTELLING SKILLS",
//       line1: "Turn Ideas Into",
//       line2: "Stories That Stick",
//       desc: "Learn story structure, characters and plot, then build and review your own storyline step by step.",
//       cta: "Explore Storyline",
//       to: "/storyline", // agar Storyline page ka route alag hai to yahan badal dena
//       // img: null → StorylinePreview illustration dikhta hai
//       features: [
//         { icon: Compass, label: "Story Flow", img: null },
//         { icon: Layers, label: "6 Levels", img: null },
//         { icon: Target, label: "6 Steps", img: null },
//         { icon: PenTool, label: "Story Builder", img: null },
//         { icon: ClipboardList, label: "Checklist", img: null },
//       ],
//     },
//   ];

//   const product = products[activeProduct];
//   const feature = product.features[activeFeature] || product.features[0];

//   const selectProduct = (i) => {
//     setActiveProduct(i);
//     setActiveFeature(0);
//   };

//   // Section sirf tab rotate hoga jab screen par dikh raha ho
//   const hubRef = useRef(null);
//   const [inView, setInView] = useState(false);
//   useEffect(() => {
//     const el = hubRef.current;
//     if (!el || !("IntersectionObserver" in window)) {
//       setInView(true);
//       return;
//     }
//     const io = new IntersectionObserver(
//       ([entry]) => setInView(entry.isIntersecting),
//       { threshold: 0.35 },
//     );
//     io.observe(el);
//     return () => io.disconnect();
//   }, []);

//   // Auto-rotate: features pehle, last feature ke baad agla product.
//   // Calendry tab me (jisme apna showcase hai) 12s baad wapas AI Companion.
//   useEffect(() => {
//     if (paused || !inView) return;
//     const isCalendar = product.key === "calendar";
//     const delay = isCalendar ? 12000 : 3500;
//     const t = setTimeout(() => {
//       if (document.hidden) return;
//       if (isCalendar) {
//         setActiveProduct((p) => (p + 1) % products.length);
//         setActiveFeature(0);
//         return;
//       }
//       if (activeFeature >= product.features.length - 1) {
//         setActiveProduct((p) => (p + 1) % products.length);
//         setActiveFeature(0);
//       } else {
//         setActiveFeature((p) => p + 1);
//       }
//     }, delay);
//     return () => clearTimeout(t);
//   }, [activeProduct, activeFeature, paused, inView]);
//   return (
//     <section
//       ref={hubRef}
//       id="product-hub"
//       onMouseEnter={() => setPaused(true)}
//       onMouseLeave={() => setPaused(false)}
//            className="relative py-2 sm:py-3 px-4 sm:px-6 scroll-mt-20 overflow-hidden bg-[#F8FAFC] dark:bg-black"
//     >
//       <style>{`@keyframes hubFade { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }`}</style>

//       <div className="text-center mb-2 sm:mb-3 relative left-1/2 -translate-x-1/2 w-screen max-w-none rounded-none border-y border-x-0 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm px-4 sm:px-6 py-2.5 overflow-hidden">
//                 <h2 className="text-base sm:text-xl md:text-2xl font-normal tracking-tight text-[#1E293B] dark:text-white truncate">
//           Explore the <span className="text-[#F97316]">ILM ORA Platform</span>
//         </h2>
//         <p className="mt-0.5 text-[11px] sm:text-sm text-slate-600 dark:text-slate-300 truncate">
//           Pick a product, preview its features and open it with one click.
//         </p>
//       </div>

//             <div className="max-w-[1400px] mx-auto grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)_minmax(0,1.2fr)] xl:grid-cols-[270px_minmax(0,1fr)_minmax(0,1.35fr)] gap-3 lg:gap-5 xl:gap-6 items-start">
//                {/* ── Left: product list ── */}
//         <div className="min-w-0">
//           <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
//             {products.map((p, i) => {
//               const isActive = activeProduct === i;
//               return (
//                 <button
//                   type="button"
//                   key={p.key}
//                   onClick={() => selectProduct(i)}
//                   aria-pressed={isActive}
//                   className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left whitespace-nowrap flex-shrink-0 lg:w-full transition-all duration-300 cursor-pointer border-none ${
//                     isActive
//                       ? "bg-[#F97316] text-white shadow-md shadow-orange-500/30"
//                       : "bg-transparent text-[#1E293B] dark:text-white hover:bg-[#F97316] hover:text-white hover:shadow-md hover:shadow-orange-500/30"
//                   }`}
//                 >
//                   <span
//                     className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-300 ${
//                       isActive
//                         ? "bg-white/25 text-white"
//                         : "bg-gray-100 dark:bg-white/10 text-[#1E293B] dark:text-white group-hover:bg-white/25 group-hover:text-white"
//                     }`}
//                   >
//                     <p.icon className="w-4 h-4" />
//                   </span>
//                   <span className="font-semibold text-[13px] sm:text-sm flex-1 truncate">
//                     {p.label}
//                   </span>
//                   <ChevronRight className="w-4 h-4 opacity-60 hidden lg:block flex-shrink-0" />
//                 </button>
//               );
//             })}
//           </div>
//         </div>

//         {/* ── Middle: copy + chips + CTA ── */}
//         <div
//           key={product.key}
//                     className={`min-w-0 text-center lg:text-left lg:pt-6 ${
//             product.key === "calendar" ? "hidden" : ""
//           }`}
//           style={{ animation: "hubFade 0.35s ease both" }}
//         >
//                     <h2 className="w-full rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm px-3 py-2 text-sm sm:text-base font-normal tracking-tight text-[#1E293B] dark:text-white leading-snug mb-2 truncate">
//             {product.line1}{" "}
//             <span className="text-[#F97316]">{product.line2}</span>
//           </h2>

//           <p className="w-full rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm px-3 py-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-3 leading-snug">
//             {product.desc}
//           </p>

//           <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5 mb-3">
//             {product.features.map((f, i) => (
//               <button
//                 type="button"
//                 key={f.label}
//                 onClick={() => setActiveFeature(i)}
//                 aria-pressed={activeFeature === i}
//                 className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-all duration-300 cursor-pointer ${
//                   activeFeature === i
//                     ? "bg-[#F97316] text-white border-[#F97316] shadow-md shadow-orange-500/30"
//                     : "bg-white dark:bg-white/10 text-[#1E293B] dark:text-white border-gray-100 dark:border-white/15 hover:border-[#F97316]/40"
//                 }`}
//               >
//                 <f.icon className={`w-3.5 h-3.5 ${activeFeature === i ? "text-white" : ""}`} />
//                 {f.label}
//               </button>
//             ))}
//           </div>

//           <button
//             type="button"
//             onClick={() => navigate(product.to)}
//             className="inline-flex items-center justify-center gap-1.5 bg-[#F97316] text-white font-semibold px-4 py-2 rounded-lg text-xs sm:text-sm whitespace-nowrap hover:bg-[#EA580C] transition-all hover:scale-105 shadow-md shadow-orange-500/30"
//           >
//             {product.cta} <ArrowRight className="w-3.5 h-3.5" />
//           </button>
//         </div>

//         {/* ── Calendar showcase (sirf Calendry tab me) ── */}
//         {product.key === "calendar" && (
//           <div className="lg:col-span-2 min-w-0">
//             <CalendarShowcase onLearnMore={() => navigate(product.to)} />
//           </div>
//         )}

//         {/* ── Right: preview + dots ── */}
//         <div className={`min-w-0 ${product.key === "calendar" ? "hidden" : ""}`}>
//           <div
//             onClick={() => navigate(product.to)}
//             onMouseEnter={() => setPaused(true)}
//             onMouseLeave={() => setPaused(false)}
//             role="button"
//             tabIndex={0}
//             aria-label={`Open ${product.label}`}
//             onKeyDown={(e) => e.key === "Enter" && navigate(product.to)}
//             className="cursor-pointer select-none hover:-translate-y-1 transition-transform duration-300"
//           >
//                        {feature.img ? (
//               <img
//                 key={`${product.key}-${activeFeature}`}
//                 src={feature.img.src || feature.img}
//                 alt={`${product.label} — ${feature.label}`}
//                 loading="lazy"
//                 decoding="async"
//                 className="w-full h-auto max-w-[520px] mx-auto rounded-2xl shadow-2xl"
//                 style={{ animation: "hubFade 0.35s ease both" }}
//               />
//                         ) : product.key === "storyline" ? (
//               <StorylinePreview key={`${product.key}-${activeFeature}`} index={activeFeature} />
//             ) : (
//               <PersonalityPreview key={`${product.key}-${activeFeature}`} index={activeFeature} />
//             )}
//           </div>

//                     <div className="flex items-center justify-center gap-2 mt-3">
//             {product.features.map((f, i) => (
//               <button
//                 type="button"
//                 key={f.label}
//                 onClick={() => setActiveFeature(i)}
//                 aria-label={`Show ${f.label}`}
//                 style={{
//                   width: activeFeature === i ? "28px" : "10px",
//                   height: "10px",
//                   borderRadius: "9999px",
//                   background: activeFeature === i ? "#F97316" : "rgba(100,116,139,0.35)",
//                   border: "none",
//                   cursor: "pointer",
//                   padding: 0,
//                   transition: "width 0.35s ease, background 0.35s ease",
//                 }}
//               />
//             ))}
//           </div>
//         </div>
//       </div>
//     </section>
//   );
// }


// const getCategoryIcon = (name = "") => {
//   const n = name.toLowerCase();
//   if (/full\s?stack|web/.test(n)) return Layers;
//   if (/data|analytic/.test(n)) return BarChart3;
//   if (/\bai\b|machine|\bml\b/.test(n)) return Bot;
//   if (/cloud/.test(n)) return Cloud;
//   if (/mobile|android|ios/.test(n)) return Smartphone;
//   if (/devops|tool/.test(n)) return Settings;
//   if (/security|cyber/.test(n)) return Shield;
//   if (/design|ux|ui/.test(n)) return PenTool;
//   if (/program|code|develop/.test(n)) return Code2;
//   return BookOpen;
// };
// // ─────────────────────────────────────────────────────────────────────────────
// // Hero "pill" mode — video shrinks into an oval and floating UI cards fly in.
// // ─────────────────────────────────────────────────────────────────────────────
// function HeroFloat({ show, from = "left", delay = 0, bob = 0, className = "", children }) {
//   const off = {
//     left: "translate3d(-70px,0,0) scale(.96)",
//     right: "translate3d(70px,0,0) scale(.96)",
//     up: "translate3d(0,-40px,0) scale(.96)",
//     down: "translate3d(0,40px,0) scale(.96)",
//     zoom: "scale(.7)",
//   }[from];
//   const d = show ? delay : 0;
//   return (
//     <div
//       className={`absolute ${className}`}
//       style={{
//         opacity: show ? 1 : 0,
//         transform: show ? "none" : off,
//         transition: `opacity .55s ease ${d}ms, transform .85s cubic-bezier(.22,1,.36,1) ${d}ms`,
//         willChange: "transform, opacity",
//       }}
//     >
//       <div className="hx-bob" style={{ animationDelay: `${bob}s` }}>
//         {children}
//       </div>
//     </div>
//   );
// }

// const HX_PANEL =
//   "rounded-xl bg-white text-[#1E293B] border border-[#F97316]/40 shadow-[0_12px_30px_rgba(15,23,42,0.18)]";
// const HX_BARS = [8, 14, 22, 12, 18, 24, 10, 20, 14, 22, 9, 16, 24, 12, 18, 10];

// function HeroFloatingCards({ show }) {
//   return (
//     <>
//       <style>{`
//         .hx-media { clip-path: inset(0% 0% 0% 0% round 0px); transition: clip-path 1s cubic-bezier(.65,0,.35,1); will-change: clip-path; }
//         .hx-media[data-pill="1"] { clip-path: inset(10% 14% 10% 14% round 260px); }
//         @media (max-width: 639px) { .hx-media[data-pill="1"] { clip-path: inset(24% 4% 24% 4% round 260px); } }
//         @keyframes hxBob { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-8px) rotate(.4deg); } }
//         @keyframes hxBar { 0%,100% { transform: scaleY(.3); } 50% { transform: scaleY(1); } }
//         .hx-bob { animation: hxBob 4.5s ease-in-out infinite; }
//         .hx-bar { width: 3px; border-radius: 3px; background: #F97316; transform-origin: center; animation: hxBar 1s ease-in-out infinite; }
//         @media (prefers-reduced-motion: reduce) { .hx-bob, .hx-bar { animation: none !important; } }
//       `}</style>

//            <div className="pointer-events-none absolute inset-0 z-10 block" aria-hidden="true">
//         {/* AI Companion */}
//         <HeroFloat show={show} from="left" delay={700} bob={0} className="left-2 top-[14%] w-[150px] md:left-[7%] md:top-[24%] md:w-[230px]">
//           <div className={`${HX_PANEL} p-2 md:p-3`}>
//             <div className="flex items-center gap-1.5 md:gap-2 mb-1 md:mb-1.5">
//               <span className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-[#F97316]/15 flex items-center justify-center">
//                 <Bot className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" />
//               </span>
//               <span className="text-[11px] md:text-[12px] font-bold">AI Companion</span>
//               <span className="relative ml-auto flex h-2 w-2">
//                 <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 animate-ping" />
//                 <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
//               </span>
//             </div>
//             <p className="text-[9.5px] md:text-[11px] leading-snug text-slate-600 line-clamp-2 md:line-clamp-none">
//               Here’s your recap. I’ll summarise today’s class and plan your next steps.
//             </p>
//           </div>
//         </HeroFloat>

//         {/* Mentor Copilot */}
//         <HeroFloat show={show} from="right" delay={850} bob={0.6} className="right-2 top-[21%] w-[138px] md:right-[9%] md:top-[17%] md:w-[215px]">
//           <div className={`${HX_PANEL} p-2 md:p-3`}>
//             <div className="flex items-center gap-1.5 md:gap-2">
//               <span className="text-[11px] md:text-[12px] font-bold flex items-center gap-1 md:gap-1.5">
//                 <Sparkles className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" /> Mentor Copilot
//               </span>
//               <span
//                 className="ml-auto w-5 h-5 md:w-7 md:h-7 rounded-full flex items-center justify-center text-[8px] md:text-[10px] font-bold"
//                 style={{ background: "linear-gradient(135deg,#FFE8A3,#FFC7B8)" }}
//               >
//                 MR
//               </span>
//             </div>
//             <div className="mt-1.5 md:mt-2 flex items-center gap-1 md:gap-1.5 rounded-lg bg-slate-100 px-1.5 md:px-2 py-1 md:py-1.5 text-[8.5px] md:text-[10px] font-semibold text-slate-600">
//               <FileText className="w-2.5 h-2.5 md:w-3 md:h-3 flex-shrink-0" /> <span className="truncate">REVIEW PROJECT FEEDBACK</span>
//             </div>
//           </div>
//         </HeroFloat>

//         {/* Class booked */}
//         <HeroFloat show={show} from="right" delay={1050} bob={1.1} className="right-3 top-[46%] md:right-[17%] md:top-[40%]">
//           <div className={`${HX_PANEL} px-2 py-1 md:px-3 md:py-1.5 flex items-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] font-semibold`}>
//             <CalendarClock className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" /> Class booked
//           </div>
//         </HeroFloat>

//         {/* Certificate issued */}
//         <HeroFloat show={show} from="right" delay={1200} bob={1.6} className="right-8 top-[54%] md:right-[10%] md:top-[49%]">
//           <div className={`${HX_PANEL} px-2 py-1 md:px-3 md:py-1.5 flex items-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] font-semibold`}>
//             <Award className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" /> Certificate issued
//           </div>
//         </HeroFloat>

//         {/* Live Notes */}
//         <HeroFloat show={show} from="left" delay={1000} bob={0.9} className="left-2 bottom-[22%] w-[150px] md:left-[10%] md:bottom-[24%] md:w-[250px]">
//           <div className={`${HX_PANEL} p-2 md:p-3`}>
//             <div className="flex items-center gap-1.5 md:gap-2 mb-0.5 md:mb-1">
//               <Mic className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" />
//               <span className="text-[11px] md:text-[12px] font-bold">Live Notes</span>
//             </div>
//             <p className="text-[9.5px] md:text-[11px] leading-snug text-slate-600 line-clamp-2 md:line-clamp-none">
//               Transcribing your session and tagging key moments…
//             </p>
//           </div>
//         </HeroFloat>

//         {/* Waveform + Improving */}
//         <HeroFloat show={show} from="down" delay={1300} bob={0.3} className="right-2 bottom-[12%] md:right-[20%] md:bottom-[17%]">
//           <div className="flex items-center gap-1.5 md:gap-3">
//             <div className={`${HX_PANEL} px-2 md:px-3 py-1.5 md:py-2 flex items-center gap-[2px] md:gap-[3px] h-[28px] md:h-[34px]`}>
//               {HX_BARS.map((h, i) => (
//                 <span
//                   key={i}
//                   className={`hx-bar ${i > 9 ? "hidden md:block" : ""}`}
//                   style={{ height: h, animationDelay: `${i * 0.07}s` }}
//                 />
//               ))}
//             </div>
//             <span className="inline-flex items-center gap-1 md:gap-1.5 rounded-lg bg-[#16a34a] text-white text-[10px] md:text-[11px] font-semibold px-2 py-1.5 md:px-3 md:py-2 shadow-lg">
//               <TrendingUp className="w-3 h-3 md:w-3.5 md:h-3.5" /> Improving
//             </span>
//           </div>
//         </HeroFloat>

//         {/* Notes saved */}
//         <HeroFloat show={show} from="up" delay={1450} bob={1.4} className="left-6 bottom-[13%] md:left-[17%] md:bottom-[13%]">
//           <div className={`${HX_PANEL} px-2 py-1 md:px-3 md:py-1.5 flex items-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] font-semibold`}>
//             <Zap className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" /> Notes saved
//           </div>
//         </HeroFloat>
//       </div>
//     </>
//   );
// }
// function HeroRollText({ text, className = "", gradient = "", delay = 0 }) {
//   const [shown, setShown] = useState(text);
//   const [leaving, setLeaving] = useState(null);

//   // text changed → old text starts leaving, new text takes its place (same render)
//   if (text !== shown) {
//     setLeaving(shown);
//     setShown(text);
//   }

//   useEffect(() => {
//     if (leaving === null) return;
//     const t = setTimeout(() => setLeaving(null), 600 + delay);
//     return () => clearTimeout(t);
//   }, [leaving, delay]);

//   const changing = leaving !== null;

//   return (
//     <span
//       className={`hero-roll relative block overflow-hidden ${className}`}
//       // room for descenders (g, y, j) so the clip never cuts them
//       style={{ paddingBottom: "0.22em", marginBottom: "-0.22em" }}
//     >
//       {changing && (
//         <span
//           key={`out-${leaving}`}
//           aria-hidden="true"
//           className={`absolute left-0 top-0 inline-block whitespace-nowrap ${gradient}`}
//           style={{ animation: `heroRollOut 0.3s cubic-bezier(.5,0,.75,0) ${delay}ms both` }}
//         >
//           {leaving}
//         </span>
//       )}
//       <span
//         key={`in-${shown}`}
//         className={`inline-block whitespace-nowrap ${gradient}`}
//         style={{ animation: `heroRollIn 0.45s cubic-bezier(.2,.8,.2,1) ${changing ? delay + 250 : 0}ms both` }}
//       >
//         {shown}
//       </span>
//     </span>
//   );
// }

// export default function LMSHomepage({ theme, toggleTheme }) {
//   const [activeTab, setActiveTab] = useState("product");
//   const [featuredPrograms, setFeaturedPrograms] = useState({});
//   const [programsLoading, setProgramsLoading] = useState(true);
//   const [wishlist, setWishlist] = useState(new Set());
//   // UI-only: which course-card descriptions are expanded via "Read More".
//   // Presentational state only — no data-fetching or business logic.
//   const [expandedDescriptions, setExpandedDescriptions] = useState(new Set());

//   // ── Mentors (testimonials) — now backend-connected ──
//   const [testimonials, setTestimonials] = useState([]);

//   // ── Top Global Companies — now backend-connected ──
//   const [companyData, setCompanyData] = useState(null);
//   const [companiesLoading, setCompaniesLoading] = useState(true);

//   const [user, setUser] = useState(null);
  
//   const [journey, setJourney] = useState("learner");

//       const heroImages = [
//     heroStudent,
//     heroStudent2,
//     heroStudent3,
//     hero4,
//     hero5,
//     hero6,
//     hero7,
//     hero8,
//   ];
//   // object-position per image: mobile / desktop
//   const heroPosMobile = ["center", "45% center", "16% center", "center", "center", "center", "center", "center"];
//   const heroPosDesktop = ["center 3%", "center 20%", "center 9%", "center 25%", "center", "center 15%", "center 35%", "center 10%"];
//   // Index = currentSlide + 1  ->  0: video, 1: student, 2: high-five, 3: team, 4-8: hero-4 to hero-8
//   const heroTexts = [
//     {
//       line1: "Empower Your",
//       line2: "Learning Journey",
//       desc: "Master in-demand skills through AI-powered learning, live sessions, certifications, and expert-led programs designed for students, professionals, trainers, and organizations.",
//     },
//     {
//       line1: "Your Skills Journey",
//       line2: "Starts Here",
//       desc: "Learn at your own pace with AI-powered courses, live classes, and certifications built for students ready to take the first step.",
//     },
//     {
//       line1: "Celebrate Every",
//       line2: "Career Win",
//       desc: "From your first job to your next promotion, our programs and career support help you reach goals worth celebrating.",
//     },
//     {
//       line1: "Learn Together",
//       line2: "With Expert Mentors",
//       desc: "Join small cohorts, get project reviews from industry mentors, and grow with a community that keeps you accountable.",
//     },
//     {
//       line1: "Build Skills That",
//       line2: "Get You Hired",
//       desc: "Hands-on projects, live mentor feedback, and verified certificates that help you stand out and step confidently into your dream role.",
//     },
//     {
//       line1: "Learn Anytime,",
//       line2: "Anywhere",
//       desc: "Access live classes, recorded sessions, and AI-powered study tools on any device, so learning fits around your schedule.",
//     },
//     {
//       line1: "Grow With a",
//       line2: "Community That Cares",
//       desc: "Connect with peers, share ideas, and stay motivated together with a supportive network of learners and mentors.",
//     },
//     {
//       line1: "Turn Knowledge Into",
//       line2: "Real Results",
//       desc: "Apply what you learn through real-world projects and assessments that prove your skills to top employers.",
//     },
//     {
//       line1: "Your Future Career",
//       line2: "Starts Today",
//       desc: "Take the next step with expert-led programs, career support, and certifications designed to open new doors.",
//     },
//   ];

//   // Slide-wise CTA buttons. Index = currentSlide + 1 (same order as heroTexts).
//   // route   -> navigate(route)  (alag page)
//   // section -> scroll to section (jab tak uska alag page nahi bana)
//   // action  -> "signup" / "login" modal
//   // Jis button ka page ban jaye, uske `section` ki jagah `route: "/your-page"` likh do.
//   const heroCtas = [
//     // 0: Empower Your Learning Journey
//     [
//       { label: "Explore Programs", route: "/all-courses" },
//       { label: "For Trainers & Teams", section: "product-hub" },
//     ],
//     // 1: Your Skills Journey Starts Here
//     [
//       { label: "Start Learning Free", action: "signup" },
//       { label: "Browse Courses", route: "/all-courses" },
//     ],
//     // 2: Celebrate Every Career Win
//     [
//       { label: "Get Career Support", section: "successstories" }, // TODO: career page route
//       { label: "Meet Our Mentors", section: "mentors" }, // TODO: mentors page route
//     ],
//     // 3: Learn Together With Expert Mentors
//     [
//       { label: "Meet Your Mentors", section: "mentors" }, // TODO: mentors page route
//       { label: "Join a Cohort", route: "/all-courses" },
//     ],
//     // 4: Build Skills That Get You Hired
//     [
//       { label: "View Job-Ready Programs", route: "/all-courses" },
//       { label: "Career Support", section: "successstories" }, // TODO: career page route
//     ],
//     // 5: Learn Anytime, Anywhere
//     [
//       { label: "Try AI Companion", route: "/ai-companion" },
//       { label: "Host Live Classes", section: "product-hub" },
//     ],
//     // 6: Grow With a Community That Cares
//     [
//       { label: "Join the Community", action: "signup" },
//       { label: "Hear From Learners", section: "mentors" }, // TODO: mentors page route
//     ],
//     // 7: Turn Knowledge Into Real Results
//     [
//       { label: "See Success Stories", section: "successstories" }, // TODO: stories page route
//       { label: "Explore Programs", route: "/all-courses" },
//     ],
//     // 8: Your Future Career Starts Today
//     [
//       { label: "Get Started", action: "signup" },
//       { label: "Browse All Courses", route: "/all-courses" },
//     ],
//   ];
//   // Featured Programs journey classification.
//   // route -> navigate(route) | section -> scroll to section
//   const journeyPanels = {
//     learner: {
//       label: "Learner",
//       Icon: GraduationCap,
//       title: "Learn job-ready skills from industry mentors",
//       desc: "Pick a category, compare programs and start learning with live sessions, projects and verified certificates.",
//       benefits: [
//         { Icon: Target, text: "Project-based learning" },
//         { Icon: Users, text: "Live mentor sessions" },
//         { Icon: Award, text: "Verified certificates" },
//       ],
//             ctas: [
//         { label: "See Student Dashboard", route: "/student-hub" },
//       ],
//     },
//     trainer: {
//       label: "Trainer",
//       Icon: Video,
//       title: "Run live classes and manage every batch in one place",
//       desc: "Host sessions, control the room, share recordings and notes, and keep your batches organised.",
//       benefits: [
//         { Icon: Video, text: "Host live classes" },
//         { Icon: Shield, text: "Host controls & dashboard" },
//         { Icon: FileText, text: "Recordings & notes" },
//       ],
//             ctas: [
//         { label: "See Trainer Dashboard", route: "/trainer-hub" },
//       ],
//     },
//     org: {
//       label: "Organization",
//       Icon: Users,
//       title: "Manage your team's learning and live sessions in one place",
//       desc: "Organise batches, host live sessions and keep recordings and notes together in one admin dashboard for your whole team.",
//       benefits: [
//         { Icon: BarChart3, text: "Central admin dashboard" },
//         { Icon: Shield, text: "Host controls" },
//         { Icon: FileText, text: "Recordings & notes" },
//       ],
//       ctas: [
//         { label: "See Admin Dashboard", route: "/manager-hub" },
       
//         // TODO: demo/contact page ban jaye to yaha "Request Demo" route daal dena
//       ],
//     },
//   };
//   const [currentSlide, setCurrentSlide] = useState(0);
//   // Perf: don't fetch the hero video until the browser is idle, so it never
//   // competes with the LCP image/text for bandwidth on first paint.
//   const [videoReady, setVideoReady] = useState(false);
//   const videoRef = useRef(null);
//   useEffect(() => {
//     const idle =
//       window.requestIdleCallback || ((cb) => setTimeout(cb, 0));
//     const cancel = window.cancelIdleCallback || clearTimeout;
//     const id = idle(() => setVideoReady(true));
//     return () => cancel(id);
//   }, []);

//   // Mobile browsers pause/skip autoplay on hidden or late-src videos, so force play
//   useEffect(() => {
//     const v = videoRef.current;
//     if (!v || !videoReady) return;
//     v.muted = true;
//     v.setAttribute("playsinline", "");
//     v.setAttribute("webkit-playsinline", "");
//     const p = v.play();
//     if (p && p.catch) p.catch(() => {});
//   }, [videoReady, currentSlide]);
//   const carouselTimerRef = useRef(null);
  

//   // ── Hero "pill" cycle: full-bleed video ⇄ oval video + floating cards ──
//   const [heroPill, setHeroPill] = useState(false);
//   const heroSectionRef = useRef(null);

//   useEffect(() => {
//     if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

//     let inView = true;
//     const el = heroSectionRef.current;

//     const io =
//       el && "IntersectionObserver" in window
//         ? new IntersectionObserver(
//             ([e]) => {
//               inView = e.isIntersecting;
//             },
//             { threshold: 0.3 }
//           )
//         : null;

//     if (io) io.observe(el);

//     let t;

//     const schedule = (next) => {
//       t = setTimeout(() => {
//         if (document.hidden || !inView) return schedule(next);

//         setHeroPill(next);
//         schedule(!next);
//       }, next ? 4200 : 5200);
//     };

//     schedule(true);

//     return () => {
//       clearTimeout(t);
//       io && io.disconnect();
//     };
//   }, []);

 
//   const navigate = useNavigate();

//   const startCarouselTimer = () => {
//     clearInterval(carouselTimerRef.current);
//     carouselTimerRef.current = setInterval(() => {
//       setCurrentSlide((prev) => {
//         if (prev === -1) return 0;
//         if (prev >= heroImages.length - 1) return -1;
//         return prev + 1;
//       });
//     }, 3500);
//   };

//   useEffect(() => {
//     startCarouselTimer();
//     return () => clearInterval(carouselTimerRef.current);
//   }, []);

//   const goToSlide = (index) => {
//     setCurrentSlide(index);
//     startCarouselTimer();
//   };

//   /* ── Load real featured programs from the backend (courseService) ──
//      Falls back to the static `courses` object below if the API call
//      fails or returns no programs in any category. Includes the fuller
//      backend field mapping: thumbnails, banners, instructor photos,
//      LinkedIn, video URL, and only shows Published programs. */
//   useEffect(() => {
//     async function loadPrograms() {
//       try {
//         const { data } = await courseService.getFeaturedProgramsSummary();
//         const grouped = {};

//         data.forEach((p) => {
//           const cat = (p.category || "Other").trim();

//           if (!grouped[cat]) {
//             grouped[cat] = [];
//           }

//           grouped[cat].push({
//             id: p.id,
//             title: p.title,
//             instructor: p.instructorRole || p.instructorName,
//             instructorFull: p.instructorName,
//             instructorTitle: p.instructorRole || "",
//             duration: `${p.durationWeeks} weeks`,
//             students: p.studentsEnrolled,
//             rating: p.rating,
//             level: p.level,
//             description: p.shortDescription,
//             modules: [],
//             price: `₹${Number(p.price).toLocaleString("en-IN")}`,
//             thumbnailUrl: p.thumbnailUrl || "",
//             bannerUrl: p.bannerUrl || "",
//             instructorPhotoUrl: p.instructorPhotoUrl || "",
//             instructorLinkedIn: p.instructorLinkedIn || "",
//             videoUrl: p.videoUrl || "",
//             highlights: [],
//             learningOutcomes: [],
//             totalLessons: p.lessons,
//             projects: p.projects,
//             syllabusWeeks: [],
//             enrollmentUrl: p.enrollmentUrl || "",
//             liveSessions: p.liveSessions ?? "—",
//             // ── NEW: real badge flags from superadmin, plus discount pricing.
//             // Falls back to undefined/false if the backend hasn't been
//             // redeployed with the extended summary DTO yet, so this is safe
//             // to ship ahead of the backend if needed. ──
//             isFeatured: !!p.isFeatured,
//             isTrending: !!p.isTrending,
//             isBestseller: !!p.isBestseller,
//             isPopular: !!p.isPopular,
//             isRecommended: !!p.isRecommended,
//             isComingSoon: !!p.isComingSoon,
//             originalPrice: p.originalPrice
//               ? `₹${Number(p.originalPrice).toLocaleString("en-IN")}`
//               : "",
//             discountPercent: p.discountPercent || 0,
//           });
//         });

//         // Only use API data if we actually got programs
//         const hasPrograms = Object.values(grouped).some(
//           (arr) => arr.length > 0,
//         );
//         if (hasPrograms) {
//           setFeaturedPrograms(grouped);

//           const firstCategory = Object.keys(grouped)[0];

//           if (firstCategory) {
//             setActiveTab(firstCategory);
//           }
//         }
//         // else featuredPrograms stays empty → fallback to hardcoded courses
//       } catch (err) {
//         console.error("Failed to load featured programs", err);
//       } finally {
//         setProgramsLoading(false);
//       }
//     }
//     loadPrograms();
//   }, []);

//   /* ── Load real mentor feedback (testimonials) from the backend ── */
//   useEffect(() => {
//     async function loadMentorFeedback() {
//       try {
//         const { data } = await courseService.getActiveMentorFeedbacks();
//         const mapped = data.map((m) => {
//           console.log("Feedback:", m.feedbackMessage);

//           return {
//             name: m.candidateName,
//             role: `${m.designation} @ ${m.company}`,
//             text: m.feedbackMessage,
//             image: m.profileImage || m.image || m.imageUrl || m.photo || null,
//           };
//         });
//         setTestimonials(mapped);
//       } catch (err) {
//         console.error("Failed to load mentor feedback", err);
//       }
//     }
//     loadMentorFeedback();
//   }, []);

//   /* ── Load real companies (tech / business partners + product ecosystem) ── */
//   useEffect(() => {
//     async function loadCompanies() {
//       try {
//         const { data } = await courseService.getActiveCompanies();
//         setCompanyData(data);
//       } catch (err) {
//         console.error("Failed to load companies", err);
//       } finally {
//         setCompaniesLoading(false);
//       }
//     }
//     loadCompanies();
//   }, []);

//   useEffect(() => {
//     const userData = sessionStorage.getItem("user");
//     if (userData) {
//       try {
//         setUser(JSON.parse(userData));
//       } catch {
//         sessionStorage.removeItem("user");
//       }
//     }
//   }, []);

  

//   useEffect(() => {
//     const handler = (e) => {
//       const { tab } = e.detail || {};
//       if (tab) setActiveTab(tab);
//     };
//     window.addEventListener("mm-course-tab", handler);
//     return () => window.removeEventListener("mm-course-tab", handler);
//   }, []);

//   const scrollToSection = (sectionId, tabName = null) => {
//     if (window.location.pathname !== "/") {
//       navigate("/");
//       setTimeout(() => {
//         if (tabName) setActiveTab(tabName);
//         document
//           .getElementById(sectionId)
//           ?.scrollIntoView({ behavior: "smooth", block: "start" });
//       }, 150);
//     } else {
//       if (tabName) setActiveTab(tabName);
//       document
//         .getElementById(sectionId)
//         ?.scrollIntoView({ behavior: "smooth", block: "start" });
//     }
//   };

  

//   /* ── Hidden subscriber-admin trigger (callable from elsewhere if needed) ── */
//   const openNewsletterAdmin = () => {
//     document.getElementById("newsletter-admin-trigger")?.click();
//   };

//   const courses = {
//     product: [
//       {
//         id: 1,
//         title: "Product Management Mastery",
//         instructor: "Ex-Google PM",
//         duration: "8 weeks",
//         students: "2,500+",
//         rating: 4.9,
//         level: "Intermediate",
//         description:
//           "Master product lifecycle from ideation to launch. Learn roadmapping, prioritization, stakeholder management & metrics that matter.",
//         modules: [
//           "Discovery & Research",
//           "Roadmapping",
//           "Prioritization Frameworks",
//           "Launch Strategy",
//           "Metrics & Analytics",
//         ],
//         price: "₹49,000",
//         highlights: [
//           "Live sessions with Google PMs",
//           "Real case studies",
//           "1:1 mentorship",
//           "Job referral support",
//         ],
//         liveSessions: 5,
//         totalLessons: 81,
//         projects: 3,
//       },
//       {
//         id: 2,
//         title: "Product Analytics",
//         instructor: "Ex-Amazon",
//         duration: "6 weeks",
//         students: "1,800+",
//         rating: 4.8,
//         level: "Advanced",
//         description:
//           "Data-driven product decisions. Master A/B testing, cohort analysis, funnel optimization & retention strategies.",
//         modules: [
//           "SQL for Product Managers",
//           "Experimentation",
//           "Funnel Analysis",
//           "Retention Metrics",
//           "Customer Segmentation",
//         ],
//         price: "₹39,000",
//         highlights: [
//           "Amazon case studies",
//           "Live SQL projects",
//           "Advanced Mixpanel",
//           "Retention frameworks",
//         ],
//         liveSessions: 4,
//         totalLessons: 60,
//         projects: 2,
//       },
//       {
//         id: 3,
//         title: "Product Strategy",
//         instructor: "Ex-Meta",
//         duration: "10 weeks",
//         students: "2,100+",
//         rating: 4.9,
//         level: "Advanced",
//         description:
//           "Strategic frameworks for product success. Positioning, competitive analysis, growth strategies & portfolio management.",
//         modules: [
//           "Market Analysis",
//           "Competitive Strategy",
//           "Growth Playbooks",
//           "Portfolio Management",
//           "Pricing Strategy",
//         ],
//         price: "₹59,000",
//         highlights: [
//           "Meta growth case studies",
//           "Strategy templates",
//           "Live workshops",
//           "Executive simulations",
//         ],
//         liveSessions: 6,
//         totalLessons: 90,
//         projects: 4,
//       },
//     ],
//     design: [
//       {
//         id: 4,
//         title: "UI/UX Design Bootcamp",
//         instructor: "Ex-Airbnb Designer",
//         duration: "12 weeks",
//         students: "3,200+",
//         rating: 5.0,
//         level: "Beginner",
//         description:
//           "Complete UI/UX journey from research to prototype. Figma mastery, design systems & portfolio projects.",
//         modules: [
//           "User Research",
//           "Wireframing",
//           "Prototyping",
//           "Design Systems",
//           "Portfolio Building",
//         ],
//         price: "₹69,000",
//         highlights: [
//           "Airbnb case studies",
//           "Figma certification",
//           "Live design reviews",
//           "Job ready portfolio",
//         ],
//         liveSessions: 8,
//         totalLessons: 110,
//         projects: 5,
//       },
//       {
//         id: 5,
//         title: "Design Systems",
//         instructor: "Ex-Netflix",
//         duration: "8 weeks",
//         students: "1,500+",
//         rating: 4.8,
//         level: "Advanced",
//         description:
//           "Build scalable design systems like Netflix. Components, tokens, documentation & developer handoff.",
//         modules: [
//           "Component Libraries",
//           "Design Tokens",
//           "Documentation",
//           "Dev Handoff",
//           "Scale Patterns",
//         ],
//         price: "₹45,000",
//         highlights: [
//           "Netflix system breakdown",
//           "Figma + Storybook",
//           "Live system audits",
//           "Enterprise patterns",
//         ],
//         liveSessions: 4,
//         totalLessons: 70,
//         projects: 3,
//       },
//       {
//         id: 6,
//         title: "User Research Pro",
//         instructor: "Ex-Microsoft",
//         duration: "6 weeks",
//         students: "1,900+",
//         rating: 4.7,
//         level: "Intermediate",
//         description:
//           "Research methods that drive product decisions. Interviews, surveys, usability testing & synthesis.",
//         modules: [
//           "Interview Techniques",
//           "Survey Design",
//           "Usability Testing",
//           "Synthesis Methods",
//           "Stakeholder Reports",
//         ],
//         price: "₹35,000",
//         highlights: [
//           "Microsoft research frameworks",
//           "Live user testing",
//           "Report templates",
//           "Stakeholder presentations",
//         ],
//         liveSessions: 3,
//         totalLessons: 55,
//         projects: 2,
//       },
//     ],
//     growth: [
//       {
//         id: 7,
//         title: "Growth Marketing",
//         instructor: "Ex-Uber Growth",
//         duration: "8 weeks",
//         students: "2,800+",
//         rating: 4.9,
//         level: "Intermediate",
//         description:
//           "Growth loops, viral mechanics & acquisition strategies that scale businesses.",
//         modules: [
//           "Growth Frameworks",
//           "Viral Loops",
//           "Acquisition Channels",
//           "Experimentation",
//           "Scaling",
//         ],
//         price: "₹49,000",
//         highlights: [
//           "Uber growth case studies",
//           "Live experiments",
//           "Channel deep dives",
//           "Scaling frameworks",
//         ],
//         liveSessions: 5,
//         totalLessons: 75,
//         projects: 3,
//       },
//       {
//         id: 8,
//         title: "SEO & Content Strategy",
//         instructor: "Ex-Spotify",
//         duration: "10 weeks",
//         students: "2,300+",
//         rating: 4.8,
//         level: "Intermediate",
//         description:
//           "Organic growth mastery. Technical SEO, content systems & link building at scale.",
//         modules: [
//           "Technical SEO",
//           "Content Systems",
//           "Link Building",
//           "Analytics",
//           "Scaling Organic",
//         ],
//         price: "₹55,000",
//         highlights: [
//           "Spotify SEO case studies",
//           "Live audits",
//           "Content calendars",
//           "Enterprise SEO",
//         ],
//         liveSessions: 5,
//         totalLessons: 85,
//         projects: 3,
//       },
//       {
//         id: 9,
//         title: "Performance Marketing",
//         instructor: "Ex-Swiggy",
//         duration: "8 weeks",
//         students: "2,600+",
//         rating: 4.9,
//         level: "Advanced",
//         description:
//           "Paid acquisition at scale. Facebook, Google, creative testing & LTV optimization.",
//         modules: [
//           "Facebook Ads",
//           "Google Ads",
//           "Creative Strategy",
//           "LTV Optimization",
//           "Scaling",
//         ],
//         price: "₹47,000",
//         highlights: [
//           "Swiggy ad case studies",
//           "Live campaign builds",
//           "Creative testing",
//           "ROAS frameworks",
//         ],
//         liveSessions: 5,
//         totalLessons: 72,
//         projects: 4,
//       },
//     ],
//   };

//   const features = [
//     {
//       icon: Target,
//       title: "Project-Based Learning",
//       description: "Build real-world projects that showcase your skills",
//     },
//     {
//       icon: Users,
//       title: "Expert Mentorship",
//       description: "Learn from professionals at top tech companies",
//     },
//     {
//       icon: Trophy,
//       title: "Career Support",
//       description: "Get help with resumes, interviews & job referrals",
//     },
//     {
//       icon: Zap,
//       title: "Live Sessions",
//       description: "Interactive workshops with industry experts",
//     },
//   ];

//   const stats = [
//     { value: "50K+", label: "Active Learners" },
//     { value: "95%", label: "Success Rate" },
//     { value: "100+", label: "Expert Mentors" },
//     { value: "4.9★", label: "Average Rating" },
//   ];

//   const mentorBenefits = [
//     { icon: Award, text: "1:1 mentorship and small cohort learning" },
//     { icon: TrendingUp, text: "Project reviews with detailed feedback" },
//     { icon: Users, text: "Peer community for accountability and networking" },
//   ];

//   const careerSupport = [
//     {
//       icon: Target,
//       title: "Portfolio Support",
//       description: "Turn your projects into case studies hiring managers love",
//     },
//     {
//       icon: Award,
//       title: "Interview Prep",
//       description:
//         "Mock interviews, feedback and guidance on role expectations",
//     },
//     {
//       icon: Users,
//       title: "Referrals & Network",
//       description: "Warm intros to hiring teams and community-led referrals",
//     },
//   ];

//   const getLevelColor = (level) =>
//     ({
//       Beginner:
//         "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
//       Intermediate: "bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/20",
//       Advanced:
//         "bg-[#1E293B]/10 text-[#1E293B] dark:bg-white/10 dark:text-white border border-[#1E293B]/20 dark:border-white/20",
//     })[level] || "bg-gray-100 text-gray-700";

//   /* ── Presentational-only helpers for the redesigned course cards ──
//      These do not touch any API/data-fetching logic — they simply
//      derive display values (initials, strike-through price, discount
//      badge) from the existing course fields. */
//   const getInitials = (name = "") =>
//     name
//       .replace(/^Ex-/i, "")
//       .split(" ")
//       .filter(Boolean)
//       .slice(0, 2)
//       .map((w) => w[0])
//       .join("")
//       .toUpperCase() || "IN";

//   const getPricing = (price) => {
//     const current = parseInt(String(price).replace(/[^\d]/g, ""), 10) || 0;
//     const original = Math.round((current * 1.35) / 1000) * 1000;
//     const discount =
//       original > current
//         ? Math.round(((original - current) / original) * 100)
//         : 0;
//     return {
//       current: `₹${current.toLocaleString("en-IN")}`,
//       original: `₹${original.toLocaleString("en-IN")}`,
//       discount,
//     };
//   };

//   // UI-only toggle for the "Read More" link on course-card descriptions.
//   const toggleDescription = (id) => {
//     setExpandedDescriptions((prev) => {
//       const next = new Set(prev);
//       next.has(id) ? next.delete(id) : next.add(id);
//       return next;
//     });
//   };

//   const toggleWishlist = async (id) => {
//     // Not logged in → don't call the API, just prompt login
//         if (!user) {
//       openLoginModal();
//       return;
//     }

//     // Optimistic UI update
//     setWishlist((prev) => {
//       const next = new Set(prev);
//       next.has(id) ? next.delete(id) : next.add(id);
//       return next;
//     });

//     try {
//       const { data } = await courseService.toggleWishlist(id);
//       // Reconcile with server truth
//       setWishlist((prev) => {
//         const next = new Set(prev);
//         if (data.wishlisted) next.add(id);
//         else next.delete(id);
//         return next;
//       });
//     } catch (err) {
//       // Roll back the optimistic update on failure
//       setWishlist((prev) => {
//         const next = new Set(prev);
//         next.has(id) ? next.delete(id) : next.add(id);
//         return next;
//       });
//             if (err?.response?.status === 401) {
//         openLoginModal();
//       } else {
//         console.error("Wishlist toggle failed", err);
//       }
//     }
//   };

//   // Adjust this to match whatever base URL the rest of courseService already
//   // uses for uploaded files (check courseService.js for an existing constant
//   // before hardcoding this — do not guess blindly in production).
//   const API_BASE_URL =
//     courseService.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "";

//   const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

//   const resolveImageUrl = (raw) => {
//     if (!isNonEmptyString(raw)) return "";
//     const trimmed = raw.trim();
//     if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("data:")) {
//       return trimmed; // already absolute
//     }
//     const base = API_BASE_URL.replace(/\/$/, "");
//     return `${base}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`; // relative → prepend base
//   };

//   const mapCompany = (c) => {
//     const rawSrc =
//       c.uploadedLogo ||
//       c.logoUrl ||
//       c.logo ||
//       c.image ||
//       c.imageUrl ||
//       c.logoPath ||
//       c.fileUrl ||
//       c.thumbnail ||
//       c.icon ||
//       c.imageURL ||
//       c.companyLogo ||
//       c.logoImage ||
//       c.picture ||
//       c.photo ||
//       c.mediaUrl ||
//       c.assetUrl ||
//       "";

//     const name = c.name || c.companyName || c.title || "";
//     const finalSrc = resolveImageUrl(rawSrc);

//     console.log("DEBUG company logo mapping →", {
//       name,
//       logo: c.logo,
//       logoUrl: c.logoUrl,
//       finalImageSource: finalSrc,
//     });

//     return {
//       src: finalSrc,
//       name,
//       desc: c.description || c.desc || c.about || "",
//     };
//   };

//   const findCategory = (data, ...aliases) => {
//     if (!data || typeof data !== "object") return [];
//     const keys = Object.keys(data);
//     const normalize = (s) => s.toLowerCase().replace(/[\s_-]/g, "");

//     // Pass 1: exact match
//     for (const alias of aliases) {
//       const target = normalize(alias);
//       const foundKey = keys.find((k) => normalize(k) === target);
//       if (foundKey && Array.isArray(data[foundKey])) return data[foundKey];
//     }

//     // Pass 2: fuzzy — key contains the alias, or alias contains the key
//     for (const alias of aliases) {
//       const target = normalize(alias);
//       const foundKey = keys.find((k) => {
//         const nk = normalize(k);
//         return (
//           Array.isArray(data[k]) && (nk.includes(target) || target.includes(nk))
//         );
//       });
//       if (foundKey) return data[foundKey];
//     }

//     return [];
//   };

//   const techPartnersRaw = findCategory(
//     companyData,
//     "Technology Partner",
//     "Technology Partners",
//     "Tech Partner",
//     "Tech Partners",
//     "technology",
//     "techPartner",
//     "techPartners",
//   );
//   const bizPartnersRaw = findCategory(
//     companyData,
//     "Business Partner",
//     "Business Partners",
//     "business",
//     "businessPartner",
//     "businessPartners",
//     "Partner Business",
//   );
//   const ecosystemRaw = findCategory(
//     companyData,
//     "Texora Product Ecosystem",
//     "Texora Products Ecosystem",
//     "Product Ecosystem",
//     "Texora Product",
//     "Texora Products",
//     "Ecosystem",
//     "products",
//     "texoraProducts",
//   );

//   const techPartners = techPartnersRaw
//     .map(mapCompany)
//     .filter((c) => c.src || c.name);
//   const bizPartners = bizPartnersRaw
//     .map(mapCompany)
//     .filter((c) => c.src || c.name);

//   const ECOSYSTEM_COLOR_CLASSES = {
//     blue: "bg-blue-50 text-blue-600 border-blue-100",
//     orange: "bg-orange-50 text-[#F97316] border-orange-100",
//     purple: "bg-purple-50 text-purple-600 border-purple-100",
//     green: "bg-green-50 text-green-600 border-green-100",
//     rose: "bg-rose-50 text-rose-600 border-rose-100",
//   };

//   const ecosystemProducts = ecosystemRaw.length
//     ? ecosystemRaw.map((c, i) => ({
//         ...mapCompany(c),
//         color: ECOSYSTEM_COLORS[i % ECOSYSTEM_COLORS.length],
//       }))
//     : null;

//   // ── Featured Programs: auto-rotate categories (UI only) ──────────────────
//   // Every 4s the active category tab moves to the next one (product → design
//   // → growth → product …). It pauses while the mouse is over the section,
//   // for 12s after the user clicks a tab themselves, while the browser tab is
//   // hidden, and is off for users who prefer reduced motion.
//   const programsPauseRef = useRef(false);
//   const programsResumeAtRef = useRef(0);
//   const coursesRef = useRef(null);
//   const coursesInViewRef = useRef(false);
//   useEffect(() => {
//     const el = coursesRef.current;
//     if (!el || !("IntersectionObserver" in window)) {
//       coursesInViewRef.current = true;
//       return;
//     }
//     const io = new IntersectionObserver(
//       ([entry]) => {
//         coursesInViewRef.current = entry.isIntersecting;
//       },
//       { threshold: 0.3 },
//     );
//     io.observe(el);
//     return () => io.disconnect();
//   }, []);
//   useEffect(() => {
//     if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
//     const source = programsLoading
//       ? courses
//       : featuredPrograms && Object.values(featuredPrograms).some((a) => a.length > 0)
//         ? featuredPrograms
//         : courses;
//     const keys = Object.keys(source);
//     if (keys.length < 2) return;
//     const id = setInterval(() => {
//       if (!coursesInViewRef.current || programsPauseRef.current || document.hidden || Date.now() < programsResumeAtRef.current) return;
//       setActiveTab((cur) => keys[(keys.indexOf(cur) + 1) % keys.length]);
//     }, 4000);
//     return () => clearInterval(id);
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [programsLoading, featuredPrograms]);

//   return (
//         <div
//       data-theme={theme}
//       className="lms-home min-h-screen overflow-x-clip text-[#1E293B] dark:text-white"
//     >
//       {/* ToraCX-matching background (grid + same light/dark colours) */}
//       <style>{`
//         .lms-home{--bg:#f9fafc;--gridc:#eaebef;background-color:var(--bg);background-image:linear-gradient(var(--gridc) 1px,transparent 1px),linear-gradient(90deg,var(--gridc) 1px,transparent 1px);background-size:30px 30px}
//         .dark .lms-home,.lms-home[data-theme="dark"]{--bg:#12141C;--gridc:#1B1F2B;color-scheme:dark}

//         /* sections ka purana solid bg hata do taaki grid dikhe */
//         .lms-home .bg-\\[\\#F8FAFC\\],
//         .lms-home .dark\\:bg-black{background-color:transparent!important}

//         /* dark mode cards + borders ToraCX jaise */
//         .dark .lms-home .dark\\:bg-gray-900,
//         .lms-home[data-theme="dark"] .dark\\:bg-gray-900{background-color:#1B1E29!important}
//         .dark .lms-home .dark\\:border-gray-800,
//         .lms-home[data-theme="dark"] .dark\\:border-gray-800{border-color:#2D3243!important}
//       `}</style>

//       {/* ── Announcement Banner & Navbar ── */}
//       <ClientOnly>
//         <TexoraFloatingWidget />
//         <AnnouncementBanner />
//         <Navbar
//           theme={theme}
//           toggleTheme={toggleTheme}
//                     setShowLoginModal={(open) =>
//             open ? openLoginModal() : closeAuthModals()
//           }
//         />
//       </ClientOnly>

//       {/* ── Hero ── */}
//             <section className="relative pt-20 sm:pt-24 pb-16 sm:pb-14 px-4 sm:px-6 min-h-[440px] sm:min-h-[400px] lg:min-h-[56svh] flex items-center overflow-hidden bg-[#1E293B]">
//                 {/* Media layer starts below the fixed navbar so heads are never hidden under it */}
//               <div className="hx-media absolute inset-x-0 bottom-0 top-14 sm:top-[62px]" data-pill={heroPill ? "1" : "0"}>
//         <video
//           ref={videoRef}
//           src={videoReady ? (heroVideo?.src || heroVideo) : undefined}
//           preload="auto"
//           disablePictureInPicture
//           autoPlay
//           loop
//           muted
//           playsInline
//           className="absolute inset-0 w-full h-full object-cover"
//           style={{
//             opacity: currentSlide === -1 ? 1 : 0,
//             transition: "opacity 0.6s ease",
//             zIndex: 0,
//             pointerEvents: currentSlide === -1 ? "auto" : "none",
//           }}
//         />
//         {/* Full-bleed background images — cover fills the section, positioned per-image to keep faces in frame */}
//         {heroImages.map((img, index) => (
//           <img
//             key={index}
//             src={img.src}
//             alt={`Hero Student ${index + 1}`}
//             loading={index === 0 ? "eager" : "lazy"}
//             decoding="async"
//             fetchPriority={index === 0 ? "high" : "low"}
//             className="hero-media absolute inset-0 w-full h-full object-cover"
//             style={{
//               "--pm": heroPosMobile[index],
//               "--pd": heroPosDesktop[index],
//               opacity: currentSlide === index ? 1 : 0,
//               transition: "opacity 0.6s ease",
//               zIndex: 0,
//               pointerEvents: currentSlide === index ? "auto" : "none",
//             }}
//           />
//         ))}
//          </div>
//                 {/* Solid dark overlay so text stays readable over any image/video */}
//         <div className="absolute inset-0 bg-black/45 z-[1]" style={{ opacity: heroPill ? 0 : 1, transition: "opacity .8s ease" }} />
//         {/* Directional gradient: top-to-bottom on mobile, left-to-right on desktop */}
//         <div className="absolute inset-0 bg-gradient-to-b sm:bg-gradient-to-r from-black/80 via-black/60 to-black/45 sm:from-black/85 sm:via-black/60 sm:to-black/25 z-[1]" style={{ opacity: heroPill ? 0 : 1, transition: "opacity .8s ease" }} />

//         <div className="max-w-7xl mx-auto relative z-10 w-full">
//           <div
//   className="max-w-2xl text-center lg:text-left"
//   style={{
//     opacity: heroPill ? 0 : 1,
//     transform: heroPill ? "translateY(18px)" : "none",
//     pointerEvents: heroPill ? "none" : "auto",
//     transition: "opacity .6s ease, transform .8s cubic-bezier(.65,0,.35,1)",
//   }}
// >
//             <div className="mb-4 sm:mb-5 inline-flex"></div>
//             <style>{`
//               @keyframes heroTextIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
//               @keyframes heroRollIn { from { transform: translateY(140%); } to { transform: translateY(0); } }
//               @keyframes heroRollOut { from { transform: translateY(0); visibility: visible; } 99% { visibility: visible; } to { transform: translateY(-140%); visibility: hidden; } }
//               @media (prefers-reduced-motion: reduce) { .hero-roll > span { animation: none !important; } }
//                             .hero-media { object-position: var(--pm, center); }
//               @media (min-width: 640px) { .hero-media { object-position: var(--pd, center top); } }
//             `}</style>
//             <ClientOnly
//               fallback={
//                  <h1 className="mb-2 sm:mb-3 leading-[1.15] drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
//                   <span suppressHydrationWarning className="block whitespace-nowrap text-xl min-[400px]:text-2xl sm:text-3xl lg:text-4xl font-normal text-white">
//                     {heroTexts[currentSlide + 1].line1}
//                   </span>
//                   <span suppressHydrationWarning className="block whitespace-nowrap text-xl min-[400px]:text-2xl sm:text-3xl lg:text-4xl font-normal text-[#F97316]">
//                     {heroTexts[currentSlide + 1].line2}
//                   </span>
//                 </h1>
//               }
//             >
//                 <h1 className="mb-2 sm:mb-3 leading-[1.15] drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
//                 <HeroRollText
//                   text={heroTexts[currentSlide + 1].line1}
//                  className="text-xl min-[400px]:text-2xl sm:text-3xl lg:text-4xl font-normal text-white"
//                 />
//                 <HeroRollText
//                   text={heroTexts[currentSlide + 1].line2}
//                   delay={90}
//                   gradient="bg-gradient-to-r from-[#F97316] to-[#FBBF24] bg-clip-text text-transparent"
//                   className="text-xl min-[400px]:text-2xl sm:text-3xl lg:text-4xl font-normal"
//                 />
//               </h1>
//             </ClientOnly>
//                         <p
//               key={`p-${currentSlide}`}
//               suppressHydrationWarning
//             className="text-xs sm:text-sm md:text-base text-white mb-4 sm:mb-5 max-w-xl mx-auto lg:mx-0 leading-snug font-normal line-clamp-3 min-h-[4.5em] sm:min-h-[3.25em]"
//               style={{
//                 animation: "heroTextIn 0.5s ease both",
//                 textShadow: "0 1px 8px rgba(0,0,0,0.6)",
//               }}
//             >
//               {heroTexts[currentSlide + 1].desc}
//             </p>

//             {/* ── Slide-wise CTA buttons ── */}
//             <div
//               key={`cta-${currentSlide}`}
//               className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3"
//               style={{ animation: "heroTextIn 0.5s ease 0.1s both" }}
//             >
//               {(heroCtas[currentSlide + 1] || []).map((cta, i) => (
//                 <button
//                   key={cta.label}
//                   type="button"
//                   onClick={() => {
//                                         if (cta.action === "signup") openSignupModal();
//                     else if (cta.action === "login") openLoginModal();
//                     else if (cta.route) navigate(cta.route);
//                     else if (cta.section) scrollToSection(cta.section);
//                   }}
//                   className={
//                     i === 0
//                       ? "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#F97316] to-[#ea580c] shadow-lg shadow-orange-500/30 hover:-translate-y-0.5 transition-all cursor-pointer"
//                                             : "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-normal text-sm text-white/90 bg-transparent border border-white/25 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
//                   }
//                 >
//                   {cta.label}
//                   <ArrowRight className="w-4 h-4" />
//                 </button>
//               ))}
//             </div>
//           </div>
//         </div>

//         {/* Slide indicator dots — bottom center, over the background */}
//         <HeroFloatingCards show={heroPill} />

// {/* Slide indicator dots — bottom center, over the background */}
// <div
//   className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2.5"
//   style={{ opacity: heroPill ? 0 : 1, pointerEvents: heroPill ? "none" : "auto", transition: "opacity .5s ease" }}
// >
//           <button
//             onClick={() => goToSlide(-1)}
//             aria-label="Show video"
//             style={{
//               width: currentSlide === -1 ? "28px" : "10px",
//               height: "10px",
//               borderRadius: "9999px",
//                             background:
//                 currentSlide === -1 ? "#F97316" : "rgba(255,255,255,0.4)",
//               border: "none",
//               cursor: "pointer",
//               padding: 0,
//               transition: "width 0.35s ease, background 0.35s ease",
//             }}
//           />
//           {heroImages.map((_, index) => (
//             <button
//               key={index}
//               onClick={() => goToSlide(index)}
//               aria-label={`Go to slide ${index + 1}`}
//               style={{
//                 width: currentSlide === index ? "28px" : "10px",
//                 height: "10px",
//                 borderRadius: "9999px",
//                 background:
//                   currentSlide === index ? "#F97316" : "rgba(255,255,255,0.4)",
//                 border: "none",
//                 cursor: "pointer",
//                 padding: 0,
//                 transition: "width 0.35s ease, background 0.35s ease",
//               }}
//             />
//           ))}
//         </div>
//       </section>

//       {/* ── Courses ── */}
//       <section
//         id="courses"
//         ref={coursesRef}
//         style={{ overflowAnchor: "none" }}
//         onMouseEnter={() => { programsPauseRef.current = true; }}
//         onMouseLeave={() => { programsPauseRef.current = false; }}
//         className="py-4 sm:py-5 scroll-mt-20 bg-[#F8FAFC] dark:bg-black"
//       >
//         <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
//           {/* ── Journey selector (Learner / Trainer-Admin / Organization) ── */}
//           <div className="mb-6">
//             <div
//               role="tablist"
//               aria-label="Choose your journey"
//                             className="flex flex-wrap items-center gap-x-1.5 gap-y-2 sm:gap-2 mb-4"
//             >
//               <span className="inline-flex w-fit items-center rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm px-3.5 py-2 text-[11px] font-normal uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 sm:mr-1">
//                 You are exploring as
//               </span>
//               {Object.entries(journeyPanels).map(([key, j]) => {
//                 const active = journey === key;
//                 return (
//                   <button
//                     key={key}
//                     type="button"
//                     role="tab"
//                     aria-selected={active}
//                     onClick={() => setJourney(key)}
//                                         className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border whitespace-nowrap transition-all duration-300 cursor-pointer ${
//                       active
//                         ? "bg-[#F97316] text-white border-[#F97316] shadow-lg shadow-orange-500/30"
//                         : "bg-white dark:bg-gray-900 text-[#1E293B] dark:text-white border-gray-200 dark:border-gray-700 hover:border-[#F97316]/50"
//                     }`}
//                   >
//                     <j.Icon className="w-4 h-4" />
//                     {j.label}
//                   </button>
//                 );
//               })}
//             </div>

//             {(() => {
//               const j = journeyPanels[journey];
//               return (
//                 <div
//                   key={journey}
//                   className="animate-in fade-in-0 duration-500 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] gap-3 items-center bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-3 sm:p-4"
//                 >
//                   <div className="min-w-0">
//                     <h3 className="text-base sm:text-lg font-normal tracking-tight text-[#1E293B] dark:text-white mb-1 truncate">
//                       {j.title}
//                     </h3>
//                     <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-snug mb-2 max-w-2xl">
//                       {j.desc}
//                     </p>
//                     <div className="flex flex-wrap gap-2">
//                       {j.benefits.map((b) => (
//                         <span
//                           key={b.text}
//                           className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-50 dark:bg-white/10 text-xs sm:text-sm font-semibold text-[#1E293B] dark:text-white"
//                         >
//                           <b.Icon className="w-3.5 h-3.5 text-[#F97316]" />
//                           {b.text}
//                         </span>
//                       ))}
//                     </div>
//                   </div>

//                   <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5">
//                     {j.ctas.map((cta, i) => (
//                       <button
//                         key={cta.label}
//                         type="button"
//                         onClick={() => {
//                           if (cta.action === "signup") openSignupModal();
//                           else if (cta.route) navigate(cta.route);
//                           else if (cta.section) scrollToSection(cta.section);
//                         }}
//                         className={
//                           i === 0
//                             ? "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#F97316] to-[#ea580c] shadow-md shadow-orange-500/30 hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
//                             : "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-[#1E293B] dark:text-white bg-transparent border border-gray-300 dark:border-gray-600 hover:border-[#F97316] hover:text-[#F97316] hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
//                         }
//                       >
//                         {cta.label}
//                         <ArrowRight className="w-4 h-4" />
//                       </button>
//                     ))}
//                   </div>
//                 </div>
//               );
//             })()}
//           </div>

//           {(() => {
//             const source = programsLoading
//               ? courses
//               : featuredPrograms &&
//                   Object.values(featuredPrograms).some((a) => a.length > 0)
//                 ? featuredPrograms
//                 : courses;

//             return (
//               <Tabs
//                 value={activeTab}
//                 onValueChange={(v) => {
//                   setActiveTab(v);
//                   programsResumeAtRef.current = Date.now() + 12000; // user picked a tab → pause auto-rotate
//                 }}
//                 className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-6 lg:gap-8 items-start w-full"
//               >
//                 {/* ── Left: category panel ── */}
//                 <div className="min-w-0 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-3 sm:p-4 lg:sticky lg:top-24">
//                  <span className="inline-flex items-center rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm px-3 py-1.5 text-[11px] font-normal uppercase tracking-[0.18em] text-[#6D28D9] dark:text-violet-400 mb-2">
//                     Explore by category
//                   </span>
//                   <h2 className="text-lg sm:text-xl font-normal tracking-tight text-[#1E293B] dark:text-white leading-tight mb-3 whitespace-nowrap">
//                     Featured Programs
//                   </h2>

//                   <TabsList className="flex lg:flex-col w-full h-auto items-stretch justify-start gap-1.5 bg-transparent p-0 overflow-x-auto lg:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
//                     {Object.keys(source).map((tab) => {
//                       const CatIcon = getCategoryIcon(tab);
//                       return (
//                         <TabsTrigger
//                           key={tab}
//                           value={tab}
//                           className="flex items-center justify-start gap-3 rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap flex-shrink-0 lg:w-full text-[#1E293B] dark:text-gray-300 bg-transparent hover:bg-orange-50 dark:hover:bg-white/5 transition-all duration-300 data-[state=active]:bg-[#F97316] data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-orange-500/30"
//                         >
//                           <CatIcon className="w-5 h-5 flex-shrink-0" />
//                           <span className="flex-1 text-left">{tab}</span>
//                           <ChevronRight className="w-4 h-4 opacity-60 hidden lg:block flex-shrink-0" />
//                         </TabsTrigger>
//                       );
//                     })}
//                   </TabsList>
//                 </div>

//                 {/* ── Right: popular programs grid ── */}
//                 <div className="min-w-0 grid">
//                   {Object.entries(source).map(([category, categoryCourses]) => (
//                     <TabsContent
//                       key={category}
//                       value={category}
//                       forceMount
//                       style={{ display: "block" }}
//                       className="mt-0 col-start-1 row-start-1 transition-opacity duration-500 data-[state=inactive]:opacity-0 data-[state=inactive]:invisible data-[state=inactive]:pointer-events-none"
//                     >
//                       <div className="flex items-center gap-4 mb-4">
//                         <h3 className="text-xs sm:text-sm font-normal uppercase tracking-[0.18em] text-[#1E293B] dark:text-white whitespace-nowrap">
//                           Popular Programs
//                         </h3>
//                         <div className="flex-1 h-px bg-[#1E293B]/80 dark:bg-white/30" />
//                         <button
//                           type="button"
//                           onClick={() => navigate("/all-courses")}
//                           className="inline-flex items-center gap-1 text-sm font-semibold text-[#F97316] hover:underline bg-transparent border-none p-0 cursor-pointer whitespace-nowrap"
//                         >
//                           View All <ArrowRight className="w-4 h-4" />
//                         </button>
//                       </div>

//                       <ClientOnly>
//                         <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[1360px]:grid-cols-4 gap-4">
//                           {categoryCourses.slice(0, 8).map((course) => {
//                             const badgeLabel = course.isBestseller
//                               ? "Bestseller"
//                               : course.isTrending
//                                 ? "Trending"
//                                 : course.isFeatured
//                                   ? "Featured"
//                                   : course.isPopular
//                                     ? "Popular"
//                                     : course.isRecommended
//                                       ? "Recommended"
//                                       : course.rating >= 4.8
//                                         ? "Bestseller"
//                                         : "Featured";
//                             const lessons =
//                               course.totalLessons || course.modules?.length || 0;
//                             const isWishlisted = wishlist.has(course.id);
//                             const BadgeIcon =
//                               {
//                                 Bestseller: Flame,
//                                 Featured: Star,
//                                 Trending: TrendingUp,
//                                 Popular: Zap,
//                                 Recommended: Award,
//                               }[badgeLabel] || Sparkles;
//                             const goDetails = () =>
//                               navigate(`/course-details/${course.id}`, {
//                                 state: { course },
//                               });

//                             return (
//                               <div
//                                 key={course.id}
//                                 onClick={goDetails}
//                                 className="group relative flex flex-col min-w-0 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-xl hover:shadow-slate-300/40 dark:hover:shadow-black/40 hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden cursor-pointer"
//                               >
//                                                               {/* Thumbnail - Fully Responsive, No Cropping */}
//                                 <div className="relative w-full h-28 sm:h-32 md:h-36 lg:h-40 overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#1E293B] via-[#334155] to-[#F97316] flex-shrink-0">
//                                   {course.thumbnailUrl || course.bannerUrl ? (
//                                     <img
//                                       src={course.thumbnailUrl || course.bannerUrl}
//                                       alt={course.title}
//                                       loading="lazy"
//                                       decoding="async"
//                                       className="absolute inset-0 w-full h-full object-contain object-center"
//                                     />
//                                   ) : (
//                                     <div className="absolute inset-0 flex items-center justify-center">
//                                       <GraduationCap
//                                         className="w-14 h-14 text-white/25"
//                                         strokeWidth={1.25}
//                                       />
//                                     </div>
//                                   )}

//                                   <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
//                                     <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide bg-white/95 text-orange-600 px-2.5 py-1 rounded-full shadow-sm">
//                                       <BadgeIcon className="w-3 h-3 fill-current" />
//                                       {badgeLabel}
//                                     </span>
//                                     <button
//                                       type="button"
//                                       aria-label={
//                                         isWishlisted
//                                           ? "Remove from wishlist"
//                                           : "Add to wishlist"
//                                       }
//                                       onClick={(e) => {
//                                         e.stopPropagation();
//                                         toggleWishlist(course.id);
//                                       }}
//                                       className="flex items-center justify-center w-8 h-8 rounded-full bg-white/95 shadow-sm hover:scale-110 active:scale-95 transition-transform duration-200"
//                                     >
//                                       <Heart
//                                         className={`w-4 h-4 transition-colors ${
//                                           isWishlisted
//                                             ? "fill-[#F97316] text-[#F97316]"
//                                             : "text-[#1E293B]"
//                                         }`}
//                                       />
//                                     </button>
//                                   </div>

//                                   <div className="absolute bottom-2.5 left-2.5 max-w-[70%]">
//                                     <span
//                                       className={`inline-block max-w-full truncate align-bottom text-xs font-semibold px-2.5 py-1 rounded-full shadow-sm ${getLevelColor(course.level)} bg-white/95 dark:bg-white/95`}
//                                     >
//                                       {course.level}
//                                     </span>
//                                   </div>
//                                 </div>

//                                 {/* Body */}
//                                 <div className="flex flex-col flex-1 min-w-0 p-3 pt-2.5">
//                                   <span className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C] mb-1 truncate">
//                                     {category}
//                                   </span>
//                                   <h3 className="text-sm font-normal text-[#1E293B] dark:text-white leading-snug line-clamp-2 min-h-[2.5em] mb-2 group-hover:text-[#F97316] transition-colors">
//                                     {course.title}
//                                   </h3>

//                                   <div className="grid grid-cols-4 gap-1 text-center mb-2">
//                                     <div className="flex flex-col items-center gap-0.5 min-w-0">
//                                       <PlayCircle className="w-4 h-4 text-[#F97316] flex-shrink-0" />
//                                       <span className="text-xs font-semibold text-[#1E293B] dark:text-gray-200 truncate w-full">
//                                         {lessons ?? "—"}
//                                       </span>
//                                       <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate w-full">
//                                         Lessons
//                                       </span>
//                                     </div>
//                                     <div className="flex flex-col items-center gap-0.5 min-w-0">
//                                       <Users className="w-4 h-4 text-[#F97316] flex-shrink-0" />
//                                       <span className="text-xs font-semibold text-[#1E293B] dark:text-gray-200 truncate w-full">
//                                         {course.students ?? "—"}
//                                       </span>
//                                       <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate w-full">
//                                         Learners
//                                       </span>
//                                     </div>
//                                     <div className="flex flex-col items-center gap-0.5 min-w-0">
//                                       <Clock className="w-4 h-4 text-[#F97316] flex-shrink-0" />
//                                       <span className="text-xs font-semibold text-[#1E293B] dark:text-gray-200 truncate w-full">
//                                         {course.duration ?? "—"}
//                                       </span>
//                                       <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate w-full">
//                                         Duration
//                                       </span>
//                                     </div>
//                                     <div className="flex flex-col items-center gap-0.5 min-w-0">
//                                       <Star className="w-4 h-4 text-[#F97316] flex-shrink-0" />
//                                       <span className="text-xs font-semibold text-[#1E293B] dark:text-gray-200 truncate w-full">
//                                         {course.rating ?? "—"}
//                                       </span>
//                                       <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate w-full">
//                                         Rating
//                                       </span>
//                                     </div>
//                                   </div>

//                                   <button
//                                     type="button"
//                                     onClick={(e) => {
//                                       e.stopPropagation();
//                                       goDetails();
//                                     }}
//                                     className="mt-auto inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] bg-transparent border-none py-1.5 cursor-pointer"
//                                   >
//                                     View Details
//                                     <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
//                                   </button>
//                                 </div>
//                               </div>
//                             );
//                           })}
//                         </div>
//                       </ClientOnly>
//                     </TabsContent>
//                   ))}
//                 </div>
//               </Tabs>
//             );
//           })()}
//         </div>
//       </section>

//       {/* ── ILM ORA Platform hub (AI Companion / Workspace / Calendry) ── */}
//       <ProductHubSection navigate={navigate} />
//       {/* ── Stats ── */}
//       {/* <section className="py-6 sm:py-8 px-6 bg-white dark:bg-gray-900/50">
//         <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
//           {stats.map((stat, i) => (
//             <div
//               key={i}
//               className="bg-[#F6EDE6] dark:bg-gray-900 rounded-2xl p-4 sm:p-5 text-center border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all"
//             >
//               <div className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-[#F97316] mb-1.5">
//                 {stat.value}
//               </div>
//               <p className="text-gray-600 dark:text-gray-300 font-medium">
//                 {stat.label}
//               </p>
//             </div>
//           ))}
//         </div>
//       </section> */}
//       {/* ── WatchNow ── */}
//       <ClientOnly>
//         <WatchNowSection />
//       </ClientOnly>

//       {/* ── Mentors (testimonials — backend-connected) ── */}
//       <section
//         id="mentors"
//         className="py-4 sm:py-5 px-4 sm:px-6 scroll-mt-20 bg-[#F8FAFC] dark:bg-black overflow-x-hidden"
//       >
//         <div className="max-w-[1200px] mx-auto">
//           <div className="text-center mb-3 relative left-1/2 -translate-x-1/2 w-screen max-w-none rounded-none border-y border-x-0 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm px-4 sm:px-6 py-2.5 overflow-hidden">
//             <h2 className="text-base sm:text-xl md:text-2xl font-normal tracking-tight mb-1 text-[#1E293B] dark:text-white leading-tight truncate">
//               What Our <span className="text-[#F97316]">Learners</span> Have To
//               Say
//             </h2>
//             <div className="flex items-center justify-center gap-2 text-gray-500 dark:text-gray-300 text-xs sm:text-sm font-normal whitespace-nowrap">
//               <Star className="w-4 h-4 sm:w-[18px] sm:h-[18px] fill-[#F97316] text-[#F97316]" />
//               <span className="text-[#111827] dark:text-white font-normal">
//                 4.9
//               </span>
//               <span className="text-gray-400">•</span>
//               <span>Thousands of Happy Learners</span>
//             </div>
//           </div>

//           <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
//             {mentorBenefits.map((item, i) => (
//               <div
//                 key={i}
//                 className="h-full flex items-center justify-between gap-2 bg-white dark:bg-gray-900 rounded-2xl p-2.5 border border-[#ECECEC] dark:border-gray-800 shadow-[0_10px_35px_rgba(0,0,0,0.08)] hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
//               >
//                 <div className="order-2 w-7 h-7 bg-[#1E293B] dark:bg-[#F97316] rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm">
//                   <item.icon className="w-3.5 h-3.5 text-white" />
//                 </div>
//                 <p className="flex-1 min-w-0 truncate text-gray-700 dark:text-gray-300 font-normal text-xs sm:text-sm leading-snug">
//                   {item.text}
//                 </p>
//               </div>
//             ))}
//           </div>

//           <MentorTestimonialCarousel testimonials={testimonials} />
//         </div>
//       </section>

//       {/* ── Career Support ── */}
//       <section
//         id="successstories"
//         className="py-4 sm:py-5 px-4 sm:px-6 lg:px-10 scroll-mt-20 bg-[#F8FAFC] dark:bg-black"
//       >
//         <div className="max-w-7xl mx-auto">
//           <div className="text-center mb-3 relative left-1/2 -translate-x-1/2 w-screen max-w-none rounded-none border-y border-x-0 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm px-4 sm:px-6 py-2.5 overflow-hidden">
//             <h2 className="text-base sm:text-xl md:text-2xl font-normal tracking-tight mb-1 text-[#1E293B] dark:text-white truncate">
//               Career Support That{" "}
//               <span className="text-[#F97316]">Delivers Results</span>
//             </h2>
//             <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
//               Get help with interview prep, portfolios, referrals and role
//               mapping
//             </p>
//           </div>
//           <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mb-4">
//             {careerSupport.map((item, i) => (
//               <div
//                 key={i}
//                 className="group grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-0.5 items-center bg-white dark:bg-gray-900 rounded-2xl p-2.5 border border-gray-200 dark:border-gray-800 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all"
//               >
//                 <div className="col-start-2 row-start-1 w-7 h-7 bg-[#1E293B] dark:bg-[#F97316] rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
//                   <item.icon className="w-3.5 h-3.5 text-white" />
//                 </div>
//                 <h3 className="col-start-1 row-start-1 text-sm sm:text-base font-normal tracking-tight text-[#1E293B] dark:text-white mb-0.5 truncate">
//                   {item.title}
//                 </h3>
//                 <p className="col-span-2 row-start-2 text-[11px] min-[1440px]:text-xs font-normal text-slate-600 dark:text-slate-300 leading-snug truncate">
//                   {item.description}
//                 </p>
//               </div>
//             ))}
//           </div>

//           {/* ── Wide banner CTA ── */}
//           <div className="bg-white dark:bg-gray-900 rounded-3xl relative overflow-hidden border border-[#F97316]/20 shadow-xl">
//             <div className="flex flex-col lg:flex-row items-stretch">
//               {/* ── Left: full-bleed image, fixed height, cropped to fill ── */}
//               <div className="w-full lg:w-[220px] xl:w-[240px] h-24 sm:h-28 lg:h-auto flex-shrink-0 overflow-hidden">
//                 <img
//                   src={ctaStudent.src}
//                   alt="Student ready to transform their career"
//                   className="w-full h-full object-cover object-top"
//                 />
//               </div>

//               {/* ── Middle: Content ── */}
//               <div className="flex-1 flex flex-col justify-center items-center text-center lg:items-start lg:text-left px-5 sm:px-8 py-3">
//                 <h3 className="text-base sm:text-lg lg:text-xl font-normal tracking-tight mb-1 text-[#1E293B] dark:text-white leading-tight">
//                   Ready to Transform Your Career?
//                 </h3>
//                 <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-snug max-w-xl">
//                   Join 5000+ professionals who've already taken the leap with
//                   our project-based programs and expert mentorship.
//                 </p>
//               </div>

//               {/* ── Right: CTA button ── */}
//               <div className="flex items-center justify-center lg:justify-end px-5 sm:px-8 pb-4 lg:pb-0 lg:pr-8">
//                 <button
//                   onClick={() => scrollToSection("courses")}
//                   className="flex items-center gap-2 bg-[#1E293B] hover:bg-[#334155] text-white font-semibold px-5 py-2.5 rounded-xl text-sm shadow-md hover:shadow-lg transition-all hover:scale-105 whitespace-nowrap"
//                 >
//                   Explore Courses <ArrowRight className="w-4 h-4" />
//                 </button>
//               </div>
//             </div>
//           </div>
//         </div>
//       </section>

//       <RelatedLinks colors={relatedLinksColors(theme === "dark")} links={SITE_LINKS} />

//       {/* ── Features ── */}
//       <section className="py-4 sm:py-5 px-4 sm:px-6 bg-[#F8FAFC] dark:bg-black">
//         <div className="max-w-7xl mx-auto">
//           <div className="text-center mb-3 relative left-1/2 -translate-x-1/2 w-screen max-w-none rounded-none border-y border-x-0 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm px-4 sm:px-6 py-2.5 overflow-hidden">
//             <h2 className="text-base sm:text-xl md:text-2xl font-normal tracking-tight mb-1 text-[#1E293B] dark:text-white truncate">
//               Why Choose
//               <span className="ml-2">
//                 <span className="text-green-600">ILM</span>{" "}
//                 <span className="text-[#F97316]">ORA</span>
//               </span>
//             </h2>
//             <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
//               Everything you need to accelerate your career growth
//             </p>
//           </div>
//           <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
//             {features.map((feature, i) => (
//               <div
//                 key={i}
//                 className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-0.5 items-center bg-white dark:bg-gray-900 rounded-2xl p-2.5 border border-gray-200 dark:border-gray-800 shadow-md hover:shadow-lg hover:-translate-y-1 transition-all group"
//               >
//                 <div className="col-start-2 row-start-1 w-7 h-7 bg-[#1E293B] dark:bg-[#F97316] rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
//                   <feature.icon className="w-3.5 h-3.5 text-white" />
//                 </div>
//                 <h3 className="col-start-1 row-start-1 text-sm sm:text-base font-normal tracking-tight text-[#1E293B] dark:text-white mb-0.5 truncate">
//                   {feature.title}
//                 </h3>
//                 <p className="col-span-2 row-start-2 text-[11px] min-[1440px]:text-xs font-normal text-slate-600 dark:text-slate-300 leading-snug truncate">
//                   {feature.description}
//                 </p>
//               </div>
//             ))}
//           </div>
//         </div>
//       </section>

//       <section id="partners" className="py-4 sm:py-5 px-4 sm:px-6 relative overflow-hidden bg-[#F8FAFC] dark:bg-black scroll-mt-20">
//         <div className="max-w-7xl mx-auto">
//           <div className="text-center relative left-1/2 -translate-x-1/2 w-screen max-w-none rounded-none border-y border-x-0 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm px-4 sm:px-6 py-2.5 overflow-hidden" style={{ marginBottom: 12 }}>
//             <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 font-normal truncate">
//               TRUSTED BY LEADING ORGANIZATIONS
//             </p>

//             <h2 className="text-base sm:text-xl md:text-2xl font-normal tracking-tight text-[#1E293B] dark:text-white mt-1 truncate">
//               Top Global <span className="text-[#F97316]">Companies</span>
//             </h2>

//             <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
//               We collaborate with leading technology providers and business
//               organizations to deliver innovative digital solutions.
//             </p>
//           </div>

//           <TopCompaniesCarousel
//             logos={[
//               ...techPartners,
//               ...bizPartners,
//               ...(ecosystemProducts || []),
//             ]}
//           />
//         </div>
//       </section>

//       {/* ── Footer ── */}
//             <ClientOnly>
//         <Footer scrollToSection={scrollToSection} />
//       </ClientOnly>

//       {/* ── Login / Signup / Forgot popups (shared, from PublicLayout) ── */}
//       <PublicAuthModals />
//     </div>
//   );
// }






































"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  PublicAuthModals,
  openLoginModal,
  openSignupModal,
  closeAuthModals,
} from "./components/PublicLayout";
import SplitText from "../../components/SplitText";
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  ChevronLeft,
  ChevronRight,
  Check,
  ClipboardList,
  Clock,
  Flame,
  GraduationCap,
  Heart,
  Lightbulb,
  Mic,
  MessageSquare,
  Quote,
  PlayCircle,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Wand2,
  Zap,
  BarChart3,
  CalendarClock,
  FileText,
  Shield,
  Video,
  Cloud,
  Globe,
  Layers,
  Code2,
  Smartphone,
  Settings,
  PenTool,
  Brain,
  Eye,
    Search,
  Compass,
  Telescope,
  Play,
  Megaphone,
  Activity,
} from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { useNavigate } from "@/lib/routerCompat";
import heroVideo from "../../assets/hero-1.mp4";
import heroStudent2 from "../../assets/hero-student-2.webp";
import heroStudent3 from "../../assets/hero-student-3.webp";
import hero4 from "../../assets/hero-4.webp";
import hero5 from "../../assets/hero-5.webp";
import hero6 from "../../assets/hero-6.webp";
import hero7 from "../../assets/hero-7.webp";
import hero8 from "../../assets/hero-8.webp";
import heroStudent from "../../assets/hero-student.webp";
import aiChatImg from "../../assets/AI Companion/AI_Chat.webp";
import aiWriteImg from "../../assets/AI Companion/Help_Me_Write.webp";
import aiNotesImg from "../../assets/AI Companion/Live_Notes.webp";
import aiWorkflowsImg from "../../assets/AI Companion/Workflows.webp";
import workspacePreviewImg from "../../assets/WorkspacePreview.webp";
import workspaceDashboardImg from "../../assets/Dashboard.webp";
import workspaceHostImg from "../../assets/Host Controller.webp";
import workspaceRecordingsImg from "../../assets/RecordingsNotes.webp";
import workspaceStartJoinImg from "../../assets/StartJoin.webp";
import wbDrawingImg from "../../assets/white board/Drawing Tools Dashboard Illustration.webp";
import wbDiagramsImg from "../../assets/white board/Diagrams & Mind Maps Dashboard.webp";
import wbTemplatesImg from "../../assets/white board/Templates Gallery Dashboard UI.webp";
import wbCollabImg from "../../assets/white board/Pastel Live Collaboration Whiteboard.webp";
import wbPresentImg from "../../assets/white board/present-mode.webp";
import ctaStudent from "../../assets/cta-student.webp";
import lsJourneyImg from "../../assets/life-skills-webp/life-skills-learning-journey.webp";
import lsCoachImg from "../../assets/life-skills-webp/life-skills-ai-coach.webp";
import lsPracticeImg from "../../assets/life-skills-webp/Screenshot_20261024-005713.webp";
import lsOwnImg from "../../assets/life-skills-webp/Screenshot_20261024-005946.webp";
import lsPlanImg from "../../assets/life-skills-webp/Screenshot_20261024-005851.webp";
// Futurism + Storyline previews (same files those pages already use)
import futHeroImg from "../../assets/ILMORA_Futurism_SVGs/01_hero_future_vision.webp";
import futJourneyImg from "../../assets/ILMORA_Futurism_SVGs/02_journey_10_steps.webp";
import futRoadmapImg from "../../assets/ILMORA_Futurism_SVGs/03_roadmap_6_levels.webp";
import futPlanImg from "../../assets/ILMORA_Futurism_SVGs/06_future_plan_preview.webp";
import futQuizImg from "../../assets/ILMORA_Futurism_SVGs/07_quiz_interface.webp";

import Navbar from "./components/Navbar";
import AnnouncementBanner from "./components/AnnouncementBanner";

import { courseService } from "../../services/courseService";
import { useLandingStatuses, useStartLanding } from "../../services/landingIntent";
import { subscribeNewsletter } from "../../services/notificationService";
import TexoraFloatingWidget from "./components/TexoraFloatingWidget";
import HorizontalCarousel from "./components/HorizontalCarousel";
import CategoryTabScroller from "./components/CategoryTabScroller";
import WatchNowSection from "./components/WatchNow";
import Footer from "./components/Footer";
import RelatedLinks, { SITE_LINKS, relatedLinksColors } from "./components/RelatedLinks";

// Renders children only after mounting in the browser (avoids hydration mismatch)
function ClientOnly({ children, fallback = null }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  return mounted ? children : fallback;
}



/* ── Fallback data for the "Top Global Companies" section ──
   Used only while the backend call is loading or if it returns nothing. */
const FALLBACK_TECH_PARTNERS = [
  { src: "/aws.png", name: "AWS", desc: "Amazon Web Services" },
  { src: "/Google.jpg", name: "Google Cloud", desc: "Google Cloud Platform" },
  { src: "/Amazone.jpg", name: "Amazon AWS", desc: "Amazon Web Services" },
  {
    src: "/Micrososft.jpg",
    name: "Microsoft Azure",
    desc: "Microsoft Cloud Platform",
  },
];

const FALLBACK_BIZ_PARTNERS = [
  { src: "/Picture1.jpg", name: "Texora AI", desc: "AI & Digital Solutions" },
  {
    src: "/UFS-Logo.jpg",
    name: "UFS Network",
    desc: "Unified Consultancy Services",
  },
];

const ECOSYSTEM_COLORS = ["blue", "orange", "purple", "green", "rose"];

const FALLBACK_ECOSYSTEM = [
  {
    name: "TORA CX",
    color: "blue",
    desc: "Customer experience platform",
    Icon: null,
    svgPath: (
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    ),
  },
  {
    name: "UNIFIED CRM",
    color: "orange",
    desc: "AI-driven CRM for sales",
    Icon: Users,
  },
  {
    name: "ILM ORA",
    color: "purple",
    desc: "LMS with AI learning paths",
    Icon: GraduationCap,
  },
  {
    name: "INNOVORA AI",
    color: "green",
    desc: "AI-powered innovation suite",
    Icon: Lightbulb,
  },
  {
    name: "TASK ORBIT",
    color: "rose",
    desc: "AI-powered task management",
    Icon: ClipboardList,
  },
];

// MentorTestimonialCarousel — horizontally scrollable testimonial cards with
// arrow navigation + dot pagination. Purely presentational; consumes the
// same `testimonials` array/state already loaded from the backend — no
// data-fetching or business logic here.
// ─────────────────────────────────────────────────────────────────────────────

// Small avatar helper: shows the backend image in a circular frame,
// falls back to initials if there's no image or the image fails to load.
function MentorAvatar({ name, image, size = "w-9 h-9", showBadge = false }) {
  const [imgError, setImgError] = useState(false);
  const initials = (name || "").charAt(0).toUpperCase();

  return (
    <div className={`relative ${size} flex-shrink-0`}>
      <div
        className={`${size} rounded-full overflow-hidden bg-[#1E293B] dark:bg-[#F97316] flex items-center justify-center text-white font-bold`}
      >
        {image && !imgError ? (
          <img
            src={image}
            alt={name}
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      {showBadge && (
        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#22C55E] border-2 border-white dark:border-gray-900 flex items-center justify-center">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-2.5 h-2.5 sm:w-3 sm:h-3"
          >
            <path
              d="M5 13l4 4L19 7"
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      )}
    </div>
  );
}

function MentorTestimonialCarousel({ testimonials }) {
  const scrollerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  // UI-only: tracks which cards have "Read More" expanded. Does not touch
  // backend data, carousel/scroll logic, or pagination logic below.
  const [expandedCards, setExpandedCards] = useState({});
  const toggleExpanded = (i) =>
    setExpandedCards((prev) => (prev[i] ? {} : { [i]: true }));

  const scrollToIndex = (index) => {
    const el = scrollerRef.current;
    if (!el) return;
    const card = el.children[index];
    if (card) {
      el.scrollTo({
        left: card.offsetLeft - el.offsetLeft,
        behavior: "smooth",
      });
    }
    setActiveIndex(index);
  };

  const handlePrev = () => scrollToIndex(Math.max(activeIndex - 1, 0));
  const handleNext = () =>
    scrollToIndex(Math.min(activeIndex + 1, testimonials.length - 1));

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    let closest = 0;
    let closestDist = Infinity;
    Array.from(el.children).forEach((child, i) => {
      const dist = Math.abs(child.offsetLeft - el.scrollLeft - el.offsetLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closest = i;
      }
    });
    setActiveIndex(closest);
  };

  if (!testimonials || testimonials.length === 0) return null;

  return (
    <div className="w-full">
      <style>{`
        .mentor-scroll::-webkit-scrollbar { display: none; }
        .mentor-scroll { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes mentorFadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      <div className="relative flex items-center gap-3 sm:gap-4 lg:gap-6">
        {/* Prev arrow — outside the card, desktop/tablet */}
        <button
          onClick={handlePrev}
          aria-label="Previous testimonial"
          disabled={activeIndex === 0}
          className="hidden sm:flex flex-shrink-0 w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-[0_8px_20px_rgba(0,0,0,0.08)] items-center justify-center hover:bg-[#F97316] hover:border-[#F97316] group transition-all duration-300 disabled:opacity-30 disabled:pointer-events-none"
        >
          <ChevronLeft className="w-5 h-5 text-[#1E293B] dark:text-white group-hover:text-white transition-colors" />
        </button>

        {/* Scroller */}
        <div
          ref={scrollerRef}
          onScroll={handleScroll}
          style={{ scrollSnapType: "x mandatory", scrollPaddingLeft: 6 }}
          className="mentor-scroll flex items-start overflow-x-auto flex-1 min-w-0 gap-6 px-1.5 pt-3 pb-5 -mt-3 -mb-5"
        >
          {testimonials.map((t, i) => {
            const isExpanded = !!expandedCards[i];
            return (
              <div
                key={i}
                style={{ scrollSnapAlign: "start" }}
                className={`w-full min-w-0 flex-shrink-0 transition-all duration-500 ease-out ${
                  isExpanded
                    ? "md:w-[calc(66.666%-12px)] lg:w-[calc(50%-12px)]"
                    : "sm:w-[calc(50%-12px)] md:w-[calc(33.333%-16px)] lg:w-[calc(25%-18px)]"
                }`}
              >
                <div
                  className={`relative h-full bg-white dark:bg-gray-900 rounded-[22px] border p-4 flex flex-col transition-all duration-300 ease-out hover:-translate-y-1.5 ${
                    isExpanded
                      ? "border-[#F97316] ring-2 ring-[#F97316] shadow-[0_18px_38px_rgba(249,115,22,0.18)]"
                      : "border-[#ECECEC] dark:border-gray-800 shadow-[0_8px_24px_rgba(17,24,39,0.06)] hover:shadow-[0_18px_38px_rgba(17,24,39,0.12)]"
                  }`}
                  style={{ animation: "mentorFadeIn 0.4s ease both" }}
                >
                  {/* Quote icon — top-left, solid orange */}
                  <Quote
                    className="w-7 h-7 text-[#F97316] mb-2 flex-shrink-0"
                    fill="currentColor"
                    strokeWidth={0}
                  />

                  {/* Testimonial text */}
                  <p
                    className="text-gray-600 dark:text-gray-300 text-[14px] sm:text-[15px] flex-1"
                    style={{
                      lineHeight: "170%",
                      whiteSpace: "pre-wrap",
                      overflowWrap: "break-word",
                      wordBreak: "break-word",
                      display: "-webkit-box",
                      WebkitBoxOrient: "vertical",
                      WebkitLineClamp: isExpanded ? "unset" : 6,
                      overflow: isExpanded ? "visible" : "hidden",
                    }}
                  >
                    {t.text}
                  </p>

                  {t.text && t.text.length > 160 && (
                    <button
                      type="button"
                      onClick={() => toggleExpanded(i)}
                      className="mt-2 inline-flex items-center gap-2 text-[13px] font-bold text-[#F97316] hover:underline bg-transparent border-none p-0 cursor-pointer text-left w-fit"
                    >
                      {isExpanded ? "Read Less" : "Read More"}
                      <ArrowRight
                        className={`w-3.5 h-3.5 transition-transform duration-300 ${
                          isExpanded ? "-rotate-90" : ""
                        }`}
                      />
                    </button>
                  )}

                  {/* LinkedIn + date row */}
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[#F1F1F1] dark:border-gray-800 text-xs text-gray-400">
                    <span className="inline-flex items-center gap-1 text-[#0A66C2] font-semibold">
                      <svg
                        viewBox="0 0 24 24"
                        className="w-3.5 h-3.5"
                        fill="currentColor"
                      >
                        <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.38-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z" />
                      </svg>
                      LinkedIn
                    </span>
                    {t.date && (
                      <>
                        <span className="text-gray-300">•</span>
                        <span>{t.date}</span>
                      </>
                    )}
                  </div>

                  {/* Bottom profile row */}
                  <div className="flex items-center gap-3 mt-3">
                    <MentorAvatar
                      name={t.name}
                      image={t.image}
                      size="w-12 h-12"
                      showBadge
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-[#1E293B] dark:text-white text-sm leading-snug truncate">
                        {t.name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 leading-snug truncate">
                        {t.role}
                      </p>
                      {t.experience && (
                        <p className="text-[11px] text-gray-400 dark:text-gray-500 leading-snug mt-0.5">
                          {t.experience}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Next arrow — outside the card, desktop/tablet */}
        <button
          onClick={handleNext}
          aria-label="Next testimonial"
          disabled={activeIndex === testimonials.length - 1}
          className="hidden sm:flex flex-shrink-0 w-11 h-11 lg:w-12 lg:h-12 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-[0_8px_20px_rgba(0,0,0,0.08)] items-center justify-center hover:bg-[#F97316] hover:border-[#F97316] group transition-all duration-300 disabled:opacity-30 disabled:pointer-events-none"
        >
          <ChevronRight className="w-5 h-5 text-[#1E293B] dark:text-white group-hover:text-white transition-colors" />
        </button>
      </div>

      {/* Arrows on mobile — sit below the card instead of overlapping it */}
      <div className="flex sm:hidden items-center justify-center gap-4 mt-4">
        <button
          onClick={handlePrev}
          aria-label="Previous testimonial"
          disabled={activeIndex === 0}
          className="w-10 h-10 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-md flex items-center justify-center disabled:opacity-30"
        >
          <ChevronLeft className="w-4 h-4 text-[#1E293B] dark:text-white" />
        </button>
        <button
          onClick={handleNext}
          aria-label="Next testimonial"
          disabled={activeIndex === testimonials.length - 1}
          className="w-10 h-10 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-md flex items-center justify-center disabled:opacity-30"
        >
          <ChevronRight className="w-4 h-4 text-[#1E293B] dark:text-white" />
        </button>
      </div>

      {/* Dot pagination */}
      <div className="flex items-center justify-center gap-2 mt-3 sm:mt-4">
        {testimonials.map((_, i) => (
          <button
            key={i}
            onClick={() => scrollToIndex(i)}
            aria-label={`Go to testimonial ${i + 1}`}
            style={{
              width: activeIndex === i ? "24px" : "8px",
              height: "8px",
              borderRadius: "9999px",
              background: activeIndex === i ? "#F97316" : "#CBD5E1",
              border: "none",
              cursor: "pointer",
              padding: 0,
              transition: "width 300ms ease, background 300ms ease",
            }}
          />
        ))}
      </div>
    </div>
  );
}

function TopCompaniesCarousel({ logos }) {
  const [duration, setDuration] = useState(30);
  const [brokenSrcs, setBrokenSrcs] = useState(new Set());

  // Responsive speed: desktop 30-35s, tablet 25-30s, mobile 20-25s
  useEffect(() => {
    const calcDuration = () => {
      const w = window.innerWidth;
      if (w >= 1024) setDuration(32);
      else if (w >= 768) setDuration(27);
      else setDuration(22);
    };
    calcDuration();
    window.addEventListener("resize", calcDuration);
    return () => window.removeEventListener("resize", calcDuration);
  }, []);

  if (!logos || logos.length === 0) return null;

  // Always duplicate — required for a seamless CSS loop at translate(-50%)
  const infiniteLogos = [...logos, ...logos];

  return (
    <div className="relative max-w-[1400px] mx-auto">
      <style>{`
        @keyframes ilmora-marquee {
          0%   { transform: translate3d(0,0,0); }
          100% { transform: translate3d(-50%,0,0); }
        }
        .ilmora-marquee-track {
          display: flex;
          width: max-content;
          align-items: center;
          animation: ilmora-marquee var(--marquee-duration, 30s) linear infinite;
          will-change: transform;
          transform: translate3d(0,0,0);
        }
        /* Pause on hover — desktop only, matches spec */
        @media (hover: hover) and (pointer: fine) {
          .ilmora-marquee-viewport:hover .ilmora-marquee-track {
            animation-play-state: paused;
          }
        }
      `}</style>

      <div
        className="ilmora-marquee-viewport bg-white dark:bg-[#111827] rounded-[18px] sm:rounded-[20px] lg:rounded-[22px] border border-gray-100 dark:border-white/[0.08] h-[72px] sm:h-[80px] lg:h-[88px] flex items-center overflow-hidden shadow-[0_15px_40px_rgba(15,23,42,0.08)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
        style={{
          paddingLeft: 40,
          paddingRight: 40,
          "--marquee-duration": `${duration}s`,
        }}
      >
        <div className="ilmora-marquee-track h-full">
          {infiniteLogos
            .filter((logo) => logo?.name || logo?.src)
            .map((logo, i) => {
              const isBroken = logo.src && brokenSrcs.has(logo.src);
              const showImage = Boolean(logo.src) && !isBroken;
              const initials = (logo.name || "?")
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0])
                .join("")
                .toUpperCase();

              return (
                <div
                  key={`${logo.name}-${i}`}
                  className="flex items-center justify-center h-full flex-shrink-0 px-4 sm:px-6 transition-transform duration-300 hover:scale-105"
                  style={{ width: 160 }}
                  title={logo.desc || logo.name}
                >
                  {showImage ? (
                    <img
                      src={logo.src}
                      alt={logo.name}
                      loading="lazy"
                      className="max-h-[36px] sm:max-h-[40px] max-w-full object-contain"
                      onError={() =>
                        setBrokenSrcs((prev) => new Set(prev).add(logo.src))
                      }
                    />
                  ) : (
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#1E293B] dark:bg-[#F97316] flex items-center justify-center text-white font-bold text-sm sm:text-base flex-shrink-0">
                      {initials}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AiCompanionTeaser — preview card for the AI Companion product. Chips and
// dots switch between the four feature screenshots (auto-rotates every 3.5s,
// pauses on hover). Clicking the preview or CTA opens /ai-companion.
// ─────────────────────────────────────────────────────────────────────────────
function AiCompanionTeaser({ navigate }) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [activeFeature, setActiveFeature] = useState(0);
  const [paused, setPaused] = useState(false);

  const features = [
    { icon: MessageSquare, label: "AI Chat", img: aiChatImg },
    { icon: Wand2, label: "Help Me Write", img: aiWriteImg },
    { icon: Mic, label: "Live Notes", img: aiNotesImg },
    { icon: Zap, label: "Workflows", img: aiWorkflowsImg },
  ];
  const activeImg = features[activeFeature].img;

  // Auto-rotate every 3.5s; pauses while the user hovers the preview
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setActiveFeature((p) => (p + 1) % features.length);
    }, 3500);
    return () => clearInterval(t);
  }, [activeFeature, paused]);

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: py * -8, ry: px * 10 });
  };
  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const goToAiCompanion = () => navigate("/ai-companion");

  return (
    <section
      id="ai-companion"
      className="relative pt-4 pb-8 sm:pt-6 sm:pb-10 px-6 scroll-mt-20 overflow-hidden bg-[#F6EDE6] dark:bg-black"
    >
      <style>{`
        @keyframes aicFloat { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-10px); } }
        @keyframes aicFade { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
        .aic-img-float { animation: aicFloat 5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .aic-img-float { animation: none !important; }
        }
      `}</style>

      {/* ambient background glow — static, low-cost */}
      <div
        className="absolute -top-24 -left-24 w-[380px] h-[380px] rounded-full blur-2xl pointer-events-none opacity-40"
        style={{ background: "radial-gradient(circle, rgba(249,115,22,0.35), transparent 70%)" }}
      />
      <div
        className="absolute bottom-0 right-0 w-[420px] h-[420px] rounded-full blur-2xl pointer-events-none opacity-25"
        style={{ background: "radial-gradient(circle, rgba(59,130,246,0.3), transparent 70%)" }}
      />

      <div className="max-w-6xl mx-auto relative grid lg:grid-cols-2 items-center gap-10 lg:gap-12">
        {/* left: copy + chips + CTA */}
        <div className="text-center lg:text-left">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-[#1E293B] dark:text-white mb-4 leading-tight">
            Meet Your <br className="hidden lg:block" />
            <span className="text-[#F97316]">AI Companion</span>
          </h2>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-md mx-auto lg:mx-0 mb-6 leading-relaxed">
            Chat, write, transcribe meetings and automate workflows — one AI
            sidebar that follows you across every course and session.
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mb-8">
            {features.map((f, i) => (
              <button
                type="button"
                key={f.label}
                onClick={() => setActiveFeature(i)}
                aria-pressed={activeFeature === i}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all duration-300 cursor-pointer ${
                  activeFeature === i
                    ? "bg-[#F97316] text-white border-[#F97316] shadow-lg shadow-orange-500/30"
                    : "bg-white dark:bg-transparent text-[#1E293B] dark:text-white border-[#1E293B]/10 hover:border-[#F97316]/40"
                }`}
                style={
                  activeFeature === i
                    ? undefined
                    : { boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }
                }
              >
                <f.icon
                  className={`w-3.5 h-3.5 ${
                    activeFeature === i ? "text-white" : "text-[#F97316]"
                  }`}
                />
                {f.label}
              </button>
            ))}
          </div>

          <button
            onClick={goToAiCompanion}
            className="inline-flex items-center justify-center gap-2 bg-[#EA580C] text-white font-semibold px-6 py-3.5 rounded-xl text-sm sm:text-base whitespace-nowrap hover:bg-[#C2410C] transition-all hover:scale-105 shadow-lg"
          >
            Explore AI Companion <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* right: switching preview image + dots */}
        <div className="w-full">
          <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => {
              resetTilt();
              setPaused(false);
            }}
            onClick={goToAiCompanion}
            role="button"
            tabIndex={0}
            aria-label="Open AI Companion"
            onKeyDown={(e) => e.key === "Enter" && goToAiCompanion()}
            className="aic-img-float relative cursor-pointer select-none"
            style={{
              transformStyle: "preserve-3d",
              transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: "transform 0.15s ease-out",
            }}
          >
            <img
              key={activeFeature}
              src={activeImg.src || activeImg}
              alt={`AI Companion — ${features[activeFeature].label}`}
              loading="lazy"
              decoding="async"
              className="w-full h-auto rounded-2xl shadow-2xl"
              style={{ animation: "aicFade 0.35s ease both" }}
            />
          </div>

          {/* Dot pagination */}
          <div className="flex items-center justify-center gap-2 mt-5">
            {features.map((f, i) => (
              <button
                type="button"
                key={f.label}
                onClick={() => setActiveFeature(i)}
                aria-label={`Show ${f.label}`}
                style={{
                  width: activeFeature === i ? "28px" : "10px",
                  height: "10px",
                  borderRadius: "9999px",
                  background: activeFeature === i ? "#F97316" : "rgba(30,41,59,0.25)",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                  transition: "width 0.35s ease, background 0.35s ease",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CalendarShowcase — "ILM ORA Calendry" tab content (ported from ilmorameet.jsx)
// ─────────────────────────────────────────────────────────────────────────────
const CAL_FEATURES = [
  {
    key: "video",
    Icon: Video,
    label: "Live sessions",
    badge: "Scheduling",
    heading: "Book a seat with the world’s best mentors",
    desc: "Giving you complete control over your calendar, ILM ORA makes it the easiest and most flexible way to find your next live class.",
    linkText: "Learn more",
    duration: 7200,
  },
  {
    key: "spark",
    Icon: Sparkles,
    label: "AI-matched mentors",
    badge: "AI matching",
    heading: "Get matched to the right mentor, instantly",
    desc: "Texora AI reads your goal and current level, then recommends the class and mentor most likely to move you forward this week.",
    linkText: "See how matching works",
    duration: 3200,
  },
  {
    key: "shield",
    Icon: Shield,
    label: "Verified credentials",
    badge: "Credentials",
    heading: "A certificate employers can actually check",
    desc: "Every certificate carries a verifiable link, so anyone you share it with can confirm it in seconds.",
    linkText: "View a sample certificate",
    duration: 3200,
  },
  {
    key: "chat",
    Icon: MessageSquare,
    label: "Live chat support",
    badge: "Support",
    heading: "Help is one message away",
    desc: "Stuck mid-assignment or unsure which track fits? Message a mentor or our support team and get a real answer, fast.",
    linkText: "Message support",
    duration: 3200,
  },
];

const CAL_DATE = 24;
const CAL_SLOT = "2:00 PM";
// October 2026 starts on a Thursday → 4 blank cells before day 1
const CAL_BLANKS = 4;
const CAL_TODAY = 3;

function CalAvatar({ initials, from, to, size = "w-10 h-10" }) {
  return (
    <span
      className={`${size} rounded-full flex-shrink-0 flex items-center justify-center text-[12px] font-bold text-[#1E293B]`}
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
    >
      {initials}
    </span>
  );
}

function CalendarShowcase({ onLearnMore }) {
  const [reduce, setReduce] = useState(false);
  const [active, setActive] = useState(0);
  const [pickedDate, setPickedDate] = useState(null);
  const [pickedSlot, setPickedSlot] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [cursor, setCursor] = useState({ x: 24, y: 24, show: false });

  const visualRef = useRef(null);
  const dateElRef = useRef(null);
  const slotElRef = useRef(null);
  const confirmElRef = useRef(null);

  const current = CAL_FEATURES[active];
  const isVideoActive = active === 0;

  useEffect(() => {
    setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // Auto-advance through the 4 panels (each has its own dwell time)
  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => {
      setActive((i) => (i + 1) % CAL_FEATURES.length);
    }, CAL_FEATURES[active].duration);
    return () => clearTimeout(t);
  }, [reduce, active]);

  // Fake-cursor demo — only while the calendar panel is on screen
  useEffect(() => {
    if (reduce) {
      setPickedDate(CAL_DATE);
      setPickedSlot(CAL_SLOT);
      return;
    }
    if (!isVideoActive) {
      setPickedDate(null);
      setPickedSlot(null);
      setConfirming(false);
      setCursor((c) => ({ ...c, show: false }));
      return;
    }

    let cancelled = false;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    const moveCursorTo = (el) => {
      if (!el || !visualRef.current) return;
      const target = el.getBoundingClientRect();
      const box = visualRef.current.getBoundingClientRect();
      setCursor({
        x: target.left - box.left + target.width / 2,
        y: target.top - box.top + target.height / 2,
        show: true,
      });
    };

    async function run() {
      setPickedDate(null);
      setPickedSlot(null);
      setConfirming(false);
      setCursor({ x: 24, y: 24, show: false });
      await wait(500);
      if (cancelled) return;

      moveCursorTo(dateElRef.current);
      await wait(650);
      if (cancelled) return;
      setPickedDate(CAL_DATE);
      await wait(550);
      if (cancelled) return;

      moveCursorTo(slotElRef.current);
      await wait(650);
      if (cancelled) return;
      setPickedSlot(CAL_SLOT);
      await wait(550);
      if (cancelled) return;

      moveCursorTo(confirmElRef.current);
      await wait(650);
      if (cancelled) return;
      setConfirming(true);
      await wait(900);
      if (cancelled) return;

      setCursor((c) => ({ ...c, show: false }));
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [isVideoActive, reduce]);

  return (
    <div className="max-w-5xl mx-auto relative pt-6">
      <style>{`
        @keyframes calFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        @keyframes calIn { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: none; } }
        @keyframes calClick { 0% { transform: scale(1); } 35% { transform: scale(.72); } 100% { transform: scale(1); } }
        .cal-float { animation: calFloat 3.2s ease-in-out infinite; }
        .cal-in { animation: calIn .5s cubic-bezier(.22,1,.36,1) both; }
        .cal-cursor { position:absolute; left:0; top:0; pointer-events:none; opacity:0; z-index:5;
          transition: transform .65s cubic-bezier(.22,1,.36,1), opacity .3s ease;
          filter: drop-shadow(0 3px 6px rgba(0,0,0,.35)); }
        .cal-cursor.show { opacity:1; }
        .cal-cursor.click svg { animation: calClick .5s ease; }
        @media (prefers-reduced-motion: reduce) { .cal-float, .cal-in { animation: none !important; } }
      `}</style>

      <div
        className="relative rounded-[22px] px-3 sm:px-6 pt-8 pb-4 sm:pb-5"
        style={{
          background:
            "linear-gradient(150deg,#1E293B 0%,#334155 55%,#9A3412 100%)",
          boxShadow: "0 40px 80px -30px rgba(208,106,26,.45)",
        }}
      >
        {/* Floating icons */}
        <div
          className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 flex gap-2 sm:gap-3.5 z-10"
          role="tablist"
          aria-label="ILM ORA calendar features"
        >
          {CAL_FEATURES.map(({ Icon, label }, i) => {
            const isActive = active === i;
            return (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={isActive}
                title={label}
                onClick={() => setActive(i)}
                style={{ animationDelay: `${i * 0.35}s` }}
                className={`group relative rounded-full flex items-center justify-center border-none cursor-pointer shadow-lg transition-all duration-200 ${
                  reduce ? "" : "cal-float"
                } ${
                  isActive
                    ? "w-9 h-9 sm:w-11 sm:h-11 bg-[#1a1a2e] text-white ring-2 ring-white/55"
                    : "w-8 h-8 sm:w-10 sm:h-10 bg-white text-gray-500 hover:text-[#1E293B]"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span
                  className={`absolute left-1/2 top-[calc(100%+10px)] -translate-x-1/2 whitespace-nowrap bg-[#1a1a2e] text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg pointer-events-none transition-opacity duration-200 ${
                    isActive ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid md:grid-cols-2 gap-3 sm:gap-4 mt-5">
          {/* left: glass info panel */}
          <div
            key={`info-${current.key}`}
            className="cal-in flex flex-col justify-center rounded-[18px] p-4 sm:p-5 text-white bg-white/15 backdrop-blur-md border border-white/35"
          >
            <span className="inline-flex self-start bg-white/25 text-[12px] font-semibold px-3 py-1 rounded-full mb-4">
              {current.badge}
            </span>
            <h3 className="text-base sm:text-lg lg:text-xl font-normal leading-tight mb-2 text-white">
              {current.heading}
            </h3>
            <p className="text-xs sm:text-sm text-white/85 mb-3 max-w-md">
              {current.desc}
            </p>
            <button
              type="button"
              onClick={onLearnMore}
              className="inline-flex items-center gap-1.5 w-fit font-semibold text-white bg-transparent border-0 border-b-2 border-white/60 hover:border-white pb-0.5 cursor-pointer transition-colors"
            >
              {current.linkText} <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* right: visual */}
          <div
            ref={visualRef}
            key={`visual-${current.key}`}
            className="cal-in relative"
            aria-hidden="true"
          >
            {current.key === "video" && (
              <div className="bg-white rounded-[18px] p-3 shadow-2xl text-[#1E293B] text-sm">
                <div className="flex items-center justify-between font-semibold mb-2">
                  <span>October 2026</span>
                  <span className="flex gap-1.5">
                    <i className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </i>
                    <i className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                      <ChevronRight className="w-3.5 h-3.5" />
                    </i>
                  </span>
                </div>
                <div className="grid grid-cols-7 text-center text-[11px] text-gray-500 mb-1.5">
                  {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                    <span key={i}>{d}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-0.5 mb-2">
                  {Array.from({ length: CAL_BLANKS }).map((_, i) => (
                    <span key={`b${i}`} />
                  ))}
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => {
                    const isToday = d === CAL_TODAY;
                    const isPicked = d === pickedDate;
                    return (
                      <span
                        key={d}
                        ref={d === CAL_DATE ? dateElRef : null}
                        className={`h-6 flex items-center justify-center rounded-md text-[11px] transition-colors duration-200 ${
                          isPicked
                            ? "bg-[#F97316] text-white font-semibold"
                            : isToday
                              ? "border-[1.5px] border-[#F97316] font-semibold"
                              : ""
                        }`}
                      >
                        {d}
                      </span>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-1.5 mb-2">
                  {["10:00 AM", CAL_SLOT, "4:30 PM"].map((s) => (
                    <span
                      key={s}
                      ref={s === CAL_SLOT ? slotElRef : null}
                      className={`rounded-lg px-2 py-1 text-[11px] text-center font-medium border-[1.5px] transition-colors duration-200 ${
                        s === pickedSlot
                          ? "border-[#F97316] bg-orange-50 text-[#d06a1a]"
                          : "border-gray-200"
                      }`}
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <div
                  ref={confirmElRef}
                  className={`text-center text-white text-xs font-semibold py-2 rounded-lg transition-all duration-200 ${
                    confirming ? "bg-[#0E7A5F] scale-[.97]" : "bg-[#1a1a2e]"
                  }`}
                >
                  {confirming ? "Seat confirmed" : "Confirm seat"}
                </div>
              </div>
            )}

            {current.key === "spark" && (
              <div className="bg-white rounded-[18px] p-4 shadow-2xl text-[#1E293B] flex flex-col gap-3 h-full justify-center">
                <span className="inline-flex self-start bg-orange-50 text-[#d06a1a] text-[12px] font-semibold px-2.5 py-1 rounded-full">
                  Texora AI match
                </span>
                <div className="flex items-center gap-3 border-[1.5px] border-gray-200 rounded-xl px-3.5 py-3">
                  <CalAvatar initials="MR" from="#FFE8A3" to="#FFC7B8" />
                  <div>
                    <b className="block text-[15px] leading-snug">Meera Rao</b>
                    <small className="text-gray-500 text-[12px]">
                      Product mentor · 98% fit for your goal
                    </small>
                  </div>
                </div>
                <div className="flex items-center gap-3 border-[1.5px] border-gray-200 rounded-xl px-3.5 py-3">
                  <CalAvatar initials="AS" from="#9BE7D6" to="#CFE0FF" />
                  <div>
                    <b className="block text-[15px] leading-snug">
                      Writing Specs Engineers Read
                    </b>
                    <small className="text-gray-500 text-[12px]">
                      Recommended next class, Sunday 11:00
                    </small>
                  </div>
                </div>
                <div className="text-center text-white font-semibold py-3 rounded-xl bg-[#F97316]">
                  View match
                </div>
              </div>
            )}

            {current.key === "shield" && (
              <div className="bg-white rounded-[22px] p-6 shadow-2xl text-[#1E293B] flex flex-col items-center justify-center text-center gap-2 h-full">
                <small className="text-gray-500">Certificate of completion</small>
                <h4 className="text-xl font-normal">Product Management</h4>
                <div className="font-semibold text-base">Ananya Sharma</div>
                <small className="text-gray-500">
                  completed all sessions and assignments
                </small>
                <span className="inline-flex items-center gap-2 mt-2 bg-white rounded-2xl px-3.5 py-2 shadow-md text-[13px] font-semibold text-[#0E7A5F]">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  Verified credential
                </span>
              </div>
            )}

            {current.key === "chat" && (
              <div className="bg-white rounded-[22px] p-6 shadow-2xl text-[#1E293B] flex flex-col gap-3 h-full justify-center">
                <div className="flex items-end gap-2">
                  <CalAvatar initials="RK" from="#C3B3FF" to="#CFE0FF" size="w-7 h-7" />
                  <span className="bg-[#EEF3FF] rounded-[14px_14px_14px_4px] px-3 py-2 text-[13px] leading-snug max-w-[82%]">
                    Which metric should I pick for onboarding?
                  </span>
                </div>
                <div className="flex items-end gap-2">
                  <CalAvatar initials="MR" from="#FFE8A3" to="#FFC7B8" size="w-7 h-7" />
                  <span className="bg-[#E6F8F3] rounded-[14px_14px_14px_4px] px-3 py-2 text-[13px] leading-snug max-w-[82%]">
                    Start with activation rate in week one.
                  </span>
                </div>
                <div className="text-center text-white font-semibold py-3 rounded-xl bg-[#F97316]">
                  Ask a mentor
                </div>
              </div>
            )}

            {!reduce && isVideoActive && (
              <div
                className={`cal-cursor${cursor.show ? " show" : ""}${confirming ? " click" : ""}`}
                style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
              >
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                  <path
                    d="M2 1.5 19 9.2l-6.9 1.6L9 19 2 1.5Z"
                    fill="#1a1a2e"
                    stroke="#fff"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function WorkspaceTeaser({
  navigate,
  to = "/workspace",
  calendarTo = "/calendar", // apna real Calendar route yahan daalo
}) {
  const goToWorkspace = () => navigate(to);
  const [activeFeature, setActiveFeature] = useState(0);

  const workspaceFeatures = [
    { icon: CalendarClock, label: "Start & Join", img: workspaceStartJoinImg },
    { icon: Video, label: "Workshop", img: workspacePreviewImg },
    { icon: Shield, label: "Host Controls", img: workspaceHostImg },
    { icon: BarChart3, label: "Dashboard", img: workspaceDashboardImg },
    { icon: FileText, label: "Recordings & Notes", img: workspaceRecordingsImg },
  ];
  const activeImg = workspaceFeatures[activeFeature].img;

  // Top tab bar (image 1 jaisa). "workspace" yahan active tab hai.
  const [activeTopTab, setActiveTopTab] = useState("workspace");
  const topTabs = [
    { key: "workspace", label: "ILM ORA Workspace", icon: Users, onClick: () => setActiveTopTab("workspace") },
    { key: "calendar", label: "ILM ORA Calendry", icon: CalendarClock, onClick: () => setActiveTopTab("calendar") },
  ];

  // Auto-rotate every 3.5s; resets whenever user clicks a chip
  useEffect(() => {
    const t = setInterval(() => {
      setActiveFeature((p) => (p + 1) % workspaceFeatures.length);
    }, 3500);
    return () => clearInterval(t);
  }, [activeFeature]);

  return (
    <section
      id="workspace-teaser"
      className="relative pt-0 pb-6 sm:pb-8 px-6 scroll-mt-20 overflow-hidden bg-[#1E293B] dark:bg-gray-900"
    >
      <div
        className="absolute -top-24 -right-24 w-[380px] h-[380px] rounded-full blur-2xl pointer-events-none opacity-40"
        style={{
          background:
            "radial-gradient(circle, rgba(249,115,22,0.35), transparent 70%)",
        }}
      />

      {/* ── Top tab bar ── */}
      <div className="max-w-6xl mx-auto relative">
        <div className="flex items-center justify-center md:justify-start gap-6 sm:gap-10 border-b border-white/10 mb-5 sm:mb-6">
          {topTabs.map((tab) => {
            const isActive = activeTopTab === tab.key;
            return (
              <button
                type="button"
                key={tab.key}
                onClick={tab.onClick}
                aria-current={isActive ? "page" : undefined}
                className={`relative inline-flex items-center gap-2 px-2 sm:px-4 md:first:pl-0 py-3 text-sm sm:text-base font-semibold whitespace-nowrap transition-colors duration-300 cursor-pointer bg-transparent border-none ${
                  isActive ? "text-[#F97316]" : "text-white hover:text-[#F97316]"
                }`}
              >
                <tab.icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                {tab.label}
                <span
                  className={`absolute left-0 right-0 -bottom-px h-[2px] rounded-full bg-[#F97316] transition-opacity duration-300 ${
                    isActive ? "opacity-100" : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {activeTopTab === "calendar" && (
        <CalendarShowcase onLearnMore={() => navigate(calendarTo)} />
      )}

      <div
        className={`max-w-6xl mx-auto relative items-center gap-10 lg:gap-12 ${
          activeTopTab === "calendar" ? "hidden" : "grid lg:grid-cols-2"
        }`}
      >
        {/* left: copy + chips + CTA */}
        <div className="text-center lg:text-left">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-white mb-4 leading-tight">
            Your Complete <br className="hidden lg:block" />
            <span className="text-[#F97316]">Meeting Workspace</span>
          </h2>

          <p className="text-base sm:text-lg text-slate-300 max-w-md mx-auto lg:mx-0 mb-6 leading-relaxed">
            Schedule, host and review live sessions — everything before, during
            and after the meeting, together in one place.
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mb-8">
            {workspaceFeatures.map((f, i) => (
              <button
                type="button"
                key={f.label}
                onClick={() => setActiveFeature(i)}
                aria-pressed={activeFeature === i}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold text-white border transition-all duration-300 cursor-pointer ${
                  activeFeature === i
                    ? "bg-[#F97316] border-[#F97316] shadow-lg shadow-orange-500/30"
                    : "bg-white/10 border-white/15 hover:bg-white/20"
                }`}
              >
                <f.icon
                  className={`w-3.5 h-3.5 ${
                    activeFeature === i ? "text-white" : "text-[#F97316]"
                  }`}
                />
                {f.label}
              </button>
            ))}
          </div>

          <button
            onClick={goToWorkspace}
            className="inline-flex items-center justify-center gap-2 bg-[#EA580C] text-white font-semibold px-6 py-3.5 rounded-xl text-sm sm:text-base whitespace-nowrap hover:bg-[#C2410C] transition-all hover:scale-105 shadow-lg"
          >
            Explore Workspace <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* right: meeting-window preview image + dots */}
        <div>
          <div
            onClick={goToWorkspace}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && goToWorkspace()}
            aria-label="Open ILM ORA Meetings workspace"
            className="cursor-pointer select-none hover:-translate-y-1 transition-transform duration-300"
          >
            <style>{`@keyframes wsFade { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }`}</style>
            <img
              key={activeFeature}
              src={activeImg.src || activeImg}
              alt={`ILM ORA Meetings — ${workspaceFeatures[activeFeature].label}`}
              loading="lazy"
              decoding="async"
              className="w-full h-auto rounded-2xl shadow-2xl"
              style={{ animation: "wsFade 0.35s ease both" }}
            />
          </div>

          {/* Dot pagination */}
          <div className="flex items-center justify-center gap-2 mt-5">
            {workspaceFeatures.map((f, i) => (
              <button
                type="button"
                key={f.label}
                onClick={() => setActiveFeature(i)}
                aria-label={`Show ${f.label}`}
                style={{
                  width: activeFeature === i ? "28px" : "10px",
                  height: "10px",
                  borderRadius: "9999px",
                  background:
                    activeFeature === i ? "#F97316" : "rgba(255,255,255,0.4)",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                  transition: "width 0.35s ease, background 0.35s ease",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PersonalityPreview — code-drawn illustrations for the Personality Development
// tab in the platform hub (no image files needed). index = active feature chip.
// ─────────────────────────────────────────────────────────────────────────────
function PersonalityPreview({ index = 0 }) {
  const TEAL = "#0e8fa8";
  const ORG = "#f97316";
  const titles = [
    "How to identify personality",
    "Internal foundation",
    "External foundation",
    "Your 30-day journey",
    "Quick self-check",
  ];
  const orbit = [
    [MessageSquare, "Communication", ORG],
    [Eye, "Body language", ORG],
    [Users, "Behaviour", ORG],
    [Heart, "Emotions", TEAL],
    [TrendingUp, "Confidence", TEAL],
    [Target, "Consistency", TEAL],
  ];
  const internal = [
    [Brain, "Self-awareness & mindset"],
    [Heart, "Emotional balance"],
    [TrendingUp, "Confidence & resilience"],
    [Shield, "Integrity & discipline"],
    [Target, "Personal responsibility"],
  ];
  const external = [
    [MessageSquare, "Communication"],
    [Eye, "Body language"],
    [Heart, "Respect & empathy"],
    [Star, "Dressing & hygiene"],
    [Sparkles, "Etiquette"],
    [Users, "Leadership"],
  ];
  const stages = [
    ["Know", "Days 1–7", "#0e8fa8"],
    ["Express", "Days 8–14", "#f97316"],
    ["Balance", "Days 15–21", "#22c55e"],
    ["Execute", "Days 22–30", "#c2410c"],
  ];
  const checks = [
    ["Self-Awareness", 78],
    ["Communication", 64],
    ["Emotional Balance", 52],
    ["Confidence", 70],
    ["Discipline", 45],
  ];

  return (
    <div
      className="w-full max-w-[520px] mx-auto rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[300px] sm:h-[320px]"
      style={{
        background: "linear-gradient(150deg,#1E293B 0%,#334155 60%,#9A3412 100%)",
        animation: "hubFade 0.35s ease both",
      }}
    >
      <div className="mx-4 mt-3 w-fit rounded-full bg-white dark:bg-white/15 dark:text-white shadow-sm px-3 py-1 text-[11px] font-normal uppercase tracking-[0.18em] text-slate-700">
        {titles[index]}
      </div>

      <div className="flex-1 min-h-0 p-3 sm:p-4 flex items-center justify-center">
        {index === 0 && (
          <svg viewBox="0 0 520 300" className="w-full h-full" role="img" aria-label="Six signals around a person">
            {orbit.map(([, , c], i) => {
              const a = ((210 + i * 60) * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1="260" y1="150"
                  x2={260 + 190 * Math.cos(a)} y2={150 + 100 * Math.sin(a)}
                  stroke={c} strokeWidth="2" strokeDasharray="5 5" strokeOpacity=".8"
                />
              );
            })}
            <circle cx="260" cy="150" r="52" fill="rgba(249,115,22,.2)" />
            <circle cx="260" cy="150" r="42" fill="#12141c" />
            <Brain x={244} y={132} size={32} color="#fb923c" strokeWidth={2} />
            <text x="260" y="186" textAnchor="middle" fontSize="11" fontWeight="600" fill="#fff">Personality</text>
            {orbit.map(([Icon, label, c], i) => {
              const a = ((210 + i * 60) * Math.PI) / 180;
              const x = 260 + 190 * Math.cos(a);
              const y = 150 + 100 * Math.sin(a);
              return (
                <g key={label}>
                  <circle cx={x} cy={y} r="22" fill={c} stroke="#fff" strokeOpacity=".9" strokeWidth="3" />
                  <Icon x={x - 11} y={y - 11} size={22} color="#fff" strokeWidth={2} />
                  <text x={x} y={y + 40} textAnchor="middle" fontSize="12" fontWeight="600" fill="#fff">{label}</text>
                </g>
              );
            })}
          </svg>
        )}

        {index === 1 && (
          <div className="w-full flex flex-col gap-2">
            {internal.map(([Icon, label]) => (
              <div key={label} className="flex items-center gap-3 rounded-xl bg-white/10 border border-white/15 px-3 py-2">
                <span className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: TEAL }}>
                  <Icon className="w-4 h-4 text-white" />
                </span>
                <span className="text-sm font-semibold text-white">{label}</span>
              </div>
            ))}
          </div>
        )}

        {index === 2 && (
          <div className="w-full grid grid-cols-2 gap-2">
            {external.map(([Icon, label]) => (
              <div key={label} className="flex items-center gap-2.5 rounded-xl bg-white/10 border border-white/15 px-3 py-3">
                <span className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: ORG }}>
                  <Icon className="w-4 h-4 text-white" />
                </span>
                <span className="text-[13px] font-semibold text-white leading-tight">{label}</span>
              </div>
            ))}
          </div>
        )}

        {index === 3 && (
          <div className="w-full">
            <div className="grid grid-cols-4 gap-2 mb-4">
              {stages.map(([name, days, c], i) => (
                <div key={name} className="rounded-xl bg-white/10 border border-white/15 p-2.5 text-center" style={{ borderTop: `3px solid ${c}` }}>
                  <div className="text-xl font-bold text-white">{i + 1}</div>
                  <div className="text-xs font-semibold text-white">{name}</div>
                  <div className="text-[10px] text-white/70 mt-0.5">{days}</div>
                </div>
              ))}
            </div>
            <div className="h-3 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full w-full rounded-full" style={{ background: "linear-gradient(90deg,#0e8fa8,#f97316,#22c55e,#c2410c)" }} />
            </div>
            <p className="text-center text-xs text-white/80 mt-3">One small task a day for 30 days</p>
          </div>
        )}

        {index === 4 && (
          <div className="w-full flex flex-col gap-3">
            {checks.map(([label, v]) => (
              <div key={label}>
                <div className="flex justify-between text-xs font-semibold text-white mb-1">
                  <span>{label}</span>
                  <span className="text-white/70">{v}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${v}%`, background: "linear-gradient(90deg,#0e8fa8,#f97316)" }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
// StorylinePreview — code-drawn illustrations for the Storyline tab in the
// platform hub (no image files needed). index = active feature chip.
// ─────────────────────────────────────────────────────────────────────────────
function StorylinePreview({ index = 0 }) {
  const TEAL = "#0e8fa8";
  const ORG = "#f97316";
  const titles = [
    "The story flow",
    "6 learning levels",
    "6 steps to a storyline",
    "Storyline builder",
    "Quick checklist",
  ];
  const flow = ["Idea", "Events", "People", "Challenge", "Ending", "Message"];
  const levels = ["The basics", "Structure", "Characters", "Plot", "Advanced techniques", "Review"];
  const steps = [
    "Define the purpose",
    "Outline the events",
    "Add motivation",
    "Add obstacles",
    "Resolve it",
    "Improve it",
  ];
  const builder = [
    ["Purpose & audience", "Topic · audience · message"],
    ["Character & goal", "Who · wants what · why"],
    ["Events & obstacles", "Beginning · middle · obstacle"],
    ["Turning point & ending", "Decision · ending · lesson"],
  ];
  const checks = [
    "Audience and main message are clear",
    "Events follow a logical order",
    "Goal and challenge matter to the character",
    "Ending points to a meaningful next step",
    "Visuals support the story",
  ];

  return (
    <div
      className="w-full max-w-[520px] mx-auto rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[300px] sm:h-[320px]"
      style={{
        background: "linear-gradient(150deg,#1E293B 0%,#334155 60%,#9A3412 100%)",
        animation: "hubFade 0.35s ease both",
      }}
    >
      <div className="mx-4 mt-3 w-fit rounded-full bg-white shadow-sm px-3 py-1 text-[11px] font-normal uppercase tracking-[0.18em] text-slate-700">
        {titles[index]}
      </div>

      <div className="flex-1 min-h-0 p-3 sm:p-4 flex items-center justify-center">
        {index === 0 && (
          <div className="w-full grid grid-cols-3 gap-2">
            {flow.map((label, i) => (
              <div key={label} className="rounded-xl bg-white/10 border border-white/15 p-3 text-center" style={{ borderTop: `3px solid ${i % 2 ? ORG : TEAL}` }}>
                <div className="text-xl font-bold text-white">{i + 1}</div>
                <div className="text-xs sm:text-sm font-semibold text-white">{label}</div>
              </div>
            ))}
          </div>
        )}

        {index === 1 && (
          <div className="w-full grid grid-cols-2 gap-2">
            {levels.map((label, i) => (
              <div key={label} className="flex items-center gap-2.5 rounded-xl bg-white/10 border border-white/15 px-3 py-3">
                <span className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold text-white" style={{ background: i % 2 ? ORG : TEAL }}>
                  {i + 1}
                </span>
                <span className="text-[13px] font-semibold text-white leading-tight">{label}</span>
              </div>
            ))}
          </div>
        )}

        {index === 2 && (
          <div className="w-full flex flex-col gap-1.5">
            {steps.map((label, i) => (
              <div key={label} className="flex items-center gap-3 rounded-xl bg-white/10 border border-white/15 px-3 py-1.5">
                <span className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-[11px] font-bold text-white" style={{ background: ORG }}>
                  {i + 1}
                </span>
                <span className="text-sm font-semibold text-white">{label}</span>
              </div>
            ))}
          </div>
        )}

        {index === 3 && (
          <div className="w-full grid grid-cols-2 gap-2">
            {builder.map(([title, sub], i) => (
              <div key={title} className="rounded-xl bg-white/10 border border-white/15 p-3" style={{ borderTop: `3px solid ${i % 2 ? ORG : TEAL}` }}>
                <div className="text-[13px] font-bold text-white leading-tight mb-1.5">{title}</div>
                <div className="h-2 rounded-full bg-white/20 mb-1.5" />
                <div className="h-2 w-2/3 rounded-full bg-white/20 mb-2" />
                <div className="text-[10px] text-white/70">{sub}</div>
              </div>
            ))}
          </div>
        )}

        {index === 4 && (
          <div className="w-full flex flex-col gap-2">
            {checks.map((label) => (
              <div key={label} className="flex items-center gap-3 rounded-xl bg-white/10 border border-white/15 px-3 py-2">
                <span className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-white" style={{ background: "#22c55e" }}>
                  ✓
                </span>
                <span className="text-[13px] font-semibold text-white leading-tight">{label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ProductHubSection — "ILM ORA Platform" hub: left grouped product navigation,
// middle copy + feature chips + CTA, right preview (screenshot / code-drawn
// preview / demo video) with dots. Pure UI, no backend.
// To use a real screenshot or video for any product, set `img` on a feature or
// `video: { src, poster }` on the product — nothing else needs to change.
// ─────────────────────────────────────────────────────────────────────────────

// Demo-video player: thumbnail + play button; native controls (play / pause /
// seek / fullscreen) once started. Responsive 16:9.
function HubVideo({ src, poster, title, accent }) {
  const [started, setStarted] = useState(false);
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative w-full max-w-[560px] mx-auto aspect-video rounded-2xl overflow-hidden shadow-2xl bg-slate-900"
      style={{ animation: "hubFade 0.35s ease both" }}
    >
      {started ? (
        <video
          src={src}
          poster={poster}
          controls
          autoPlay
          playsInline
          preload="metadata"
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <>
          {poster ? (
            <img
              src={poster.src || poster}
              alt={`${title} demo video`}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{ background: `linear-gradient(135deg, ${accent}, #0F172A)` }}
            />
          )}
          <div className="absolute inset-0 bg-black/25" />
          <button
            type="button"
            onClick={() => setStarted(true)}
            aria-label={`Play ${title} demo video`}
            className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-[#F97316] text-white flex items-center justify-center shadow-xl shadow-orange-500/40 hover:scale-110 transition-transform cursor-pointer border-none"
          >
            <Play className="w-7 h-7 ml-1" fill="currentColor" />
          </button>
          <span className="absolute left-3 bottom-3 rounded-full bg-black/55 text-white text-[11px] font-semibold px-3 py-1">
            {title} · Demo
          </span>
        </>
      )}
    </div>
  );
}

// Code-drawn product window, used when a feature has no screenshot yet.
function GenericMockPreview({ product, activeFeature }) {
  const accent = product.color;
  const feature = product.features[activeFeature] || product.features[0];
  return (
    <div
      className="w-full max-w-[560px] mx-auto rounded-2xl overflow-hidden shadow-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900"
      style={{ animation: "hubFade 0.35s ease both" }}
    >
      <div className="flex items-center gap-1.5 bg-[#0F172A] px-3 py-2">
        <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
        <span className="ml-2 text-[11px] text-slate-300 truncate">{product.label}</span>
      </div>
      <div className="flex min-h-[250px] sm:min-h-[300px]">
        <div className="w-[36%] border-r border-gray-100 dark:border-gray-800 p-2 space-y-1">
          {product.features.map((f, i) => (
            <div
              key={f.label}
              className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[10px] sm:text-[11px] font-semibold"
              style={
                i === activeFeature
                  ? { background: `${accent}1F`, color: accent }
                  : undefined
              }
            >
              <f.icon className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{f.label}</span>
            </div>
          ))}
        </div>
        <div className="flex-1 min-w-0 p-3 sm:p-4">
          <div className="text-xs sm:text-sm font-bold text-[#1E293B] dark:text-white">{feature.label}</div>
          <div className="mt-0.5 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
            {feature.desc}
          </div>
          <div aria-hidden="true" className="mt-3 grid grid-cols-3 gap-2">
            {[70, 45, 85].map((w, i) => (
              <div key={i} className="rounded-lg border border-gray-100 dark:border-gray-800 p-2">
                <div className="h-1.5 w-8 rounded-full bg-gray-200 dark:bg-gray-700" />
                <div className="mt-2 h-3.5 rounded" style={{ width: `${w}%`, background: `${accent}55` }} />
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="mt-3 space-y-2">
            {[100, 82, 64, 90].map((w, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full flex-shrink-0" style={{ background: `${accent}33` }} />
                <div className="h-2 rounded-full bg-gray-100 dark:bg-gray-800" style={{ width: `${w}%` }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// Realistic code-drawn product dashboards (sample data). Jab asli screenshots
// ready ho jayein to feature me `img` set kar do — ye screens apne aap hat jayenge.
// ─────────────────────────────────────────────────────────────────────────────
const MOCK_CSS = `
@keyframes mockGrow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes mockIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@keyframes mockDraw{to{stroke-dashoffset:0}}
@keyframes mockWidth{from{width:0}}
@keyframes mockPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(1.7)}}
@keyframes mockBlink{0%,49%{opacity:1}50%,100%{opacity:0}}
@keyframes mockCursor{0%{left:72%;top:58%}22%{left:38%;top:26%}48%{left:62%;top:74%}74%{left:82%;top:32%}100%{left:72%;top:58%}}
@media (prefers-reduced-motion: reduce){.mk-a{animation:none!important}path.mk-a{stroke-dashoffset:0!important}}
`;
const mkIn = (i = 0) => ({ animation: `mockIn .5s ease ${0.07 * i}s both` });

function MkCard({ title, right, children, className = "", i = 0 }) {
  return (
    <div className={`mk-a flex min-h-0 min-w-0 flex-col rounded-xl border border-slate-100 bg-white p-2.5 shadow-sm ${className}`} style={mkIn(i)}>
      {(title || right) && (
        <div className="mb-1.5 flex items-center justify-between">
          <span className="truncate text-[10px] sm:text-[11px] font-bold text-slate-800">{title}</span>
          {right && <span className="ml-2 flex-shrink-0 text-[9px] text-slate-400">{right}</span>}
        </div>
      )}
      {children}
    </div>
  );
}
function MkStat({ label, value, delta, color, i = 0 }) {
  return (
    <div className="mk-a min-w-0 rounded-xl border border-slate-100 bg-white p-2 shadow-sm" style={mkIn(i)}>
      <div className="truncate text-[9px] text-slate-500">{label}</div>
      <div className="mt-0.5 truncate text-sm sm:text-base font-bold leading-tight text-slate-800">{value}</div>
      {delta && <div className="truncate text-[8px] sm:text-[9px] font-semibold" style={{ color }}>{delta}</div>}
    </div>
  );
}
function MkBars({ data, labels, color, h = 84 }) {
  return (
    <div>
      <div className="flex items-end gap-1.5" style={{ height: h }}>
        {data.map((v, i) => (
          <div key={i} className="mk-a flex-1 rounded-t-md" style={{ height: `${v}%`, background: i === data.length - 1 ? color : `${color}55`, transformOrigin: "bottom", animation: `mockGrow .6s ease ${0.06 * i}s both` }} />
        ))}
      </div>
      <div className="mt-1 flex gap-1.5">
        {labels.map((l) => (<span key={l} className="flex-1 text-center text-[8px] text-slate-400">{l}</span>))}
      </div>
    </div>
  );
}
function MkLine({ points, color, h = 70 }) {
  const w = 240, n = points.length, step = w / (n - 1);
  const xy = points.map((v, i) => `${(i * step).toFixed(1)},${(h - 4 - (v / 100) * (h - 12)).toFixed(1)}`);
  const line = "M" + xy.join(" L");
  const gid = "mkg" + color.slice(1) + n;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full" style={{ height: h }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#${gid})`} className="mk-a" style={{ animation: "mockIn .8s ease .3s both" }} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" pathLength="1000" strokeDasharray="1000" strokeDashoffset="1000" className="mk-a" style={{ animation: "mockDraw 1.2s ease .1s forwards" }} />
    </svg>
  );
}
function MkDonut({ segs, size = 72, label, sub }) {
  let acc = 0;
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 42 42" className="-rotate-90" width={size} height={size}>
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#F1F5F9" strokeWidth="5" />
        {segs.map((s, i) => {
          const el = (
            <circle key={i} cx="21" cy="21" r="15.9155" fill="none" stroke={s.c} strokeWidth="5" strokeDasharray={`${s.v} ${100 - s.v}`} strokeDashoffset={-acc} className="mk-a" style={{ animation: `mockIn .6s ease ${0.12 * i}s both` }} />
          );
          acc += s.v;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[12px] font-bold leading-none text-slate-800">{label}</span>
        {sub && <span className="mt-0.5 text-[7px] text-slate-400">{sub}</span>}
      </div>
    </div>
  );
}
function MkLegend({ segs }) {
  return (
    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
      {segs.map((s) => (
        <span key={s.t} className="flex items-center gap-1 text-[8px] text-slate-500">
          <i className="h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: s.c }} />
          <span className="truncate">{s.t}</span>
        </span>
      ))}
    </div>
  );
}
const MkPill = ({ t, c }) => (
  <span className="inline-block whitespace-nowrap rounded-full px-1.5 py-0.5 text-[8px] sm:text-[9px] font-semibold" style={{ background: `${c}1A`, color: c }}>{t}</span>
);
const MkAvatar = ({ n, c, s = 22 }) => (
  <span className="flex flex-shrink-0 items-center justify-center rounded-full text-[8px] font-bold text-white" style={{ width: s, height: s, background: c }}>
    {n.split(" ").map((x) => x[0]).join("").slice(0, 2)}
  </span>
);
const MkBar = ({ v, c }) => (
  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
    <div className="mk-a h-full rounded-full" style={{ width: `${v}%`, background: c, animation: "mockWidth .8s ease both" }} />
  </div>
);
const MkBtn = ({ a, t }) => (
  <span className="rounded-lg px-2 py-1 text-[9px] font-semibold text-white" style={{ background: a }}>{t}</span>
);
const MkHead = ({ title, children }) => (
  <div className="mb-2 flex items-center justify-between gap-2">
    <span className="truncate text-xs sm:text-sm font-bold text-slate-800">{title}</span>
    <div className="flex flex-shrink-0 items-center gap-1.5">{children}</div>
  </div>
);
const MkSearch = ({ t }) => (
  <span className="hidden sm:flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[9px] text-slate-400">
    <Search className="h-2.5 w-2.5" />{t}
  </span>
);
const MkCheck = ({ done, c }) => (
  <span className="flex h-3.5 w-3.5 flex-shrink-0 items-center justify-center rounded-full border" style={done ? { background: c, borderColor: c, color: "#fff" } : { borderColor: "#CBD5E1" }}>
    {done && <Check className="h-2 w-2" strokeWidth={3.5} />}
  </span>
);

/* ── Quiz (Cybersecurity + CNAPP) ── */
function MkQuiz({ a, tag, n, total, q, opts, sel }) {
  return (
    <div className="flex h-full flex-col gap-2">
      <MkHead title={tag}>
        <MkPill t="00:24" c="#F59E0B" />
        <MkPill t={`Question ${n} of ${total}`} c={a} />
      </MkHead>
      <MkBar v={(n / total) * 100} c={a} />
      <MkCard i={1} className="flex-1">
        <div className="text-[11px] sm:text-xs font-bold leading-snug text-slate-800">{q}</div>
        <div className="mt-2 grid gap-1.5">
          {opts.map((o, i) => (
            <div key={o} className="mk-a flex items-center gap-2 rounded-lg border px-2 py-1.5 text-[10px] sm:text-[11px]" style={{ ...mkIn(i + 2), ...(i === sel ? { borderColor: a, background: `${a}12`, color: "#0F172A", fontWeight: 600 } : { borderColor: "#E2E8F0", color: "#475569" }) }}>
              <span className="flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border text-[8px] font-bold" style={i === sel ? { background: a, borderColor: a, color: "#fff" } : { borderColor: "#CBD5E1" }}>{"ABCD"[i]}</span>
              {o}
            </div>
          ))}
        </div>
      </MkCard>
      <div className="flex justify-end"><MkBtn a={a} t="Next question →" /></div>
    </div>
  );
}

/* ── HR Hub ── */
function HrDash({ a }) {
  const dept = [{ v: 42, c: a, t: "Engineering" }, { v: 24, c: "#16A34A", t: "Sales" }, { v: 20, c: "#F59E0B", t: "Operations" }, { v: 14, c: "#8B5CF6", t: "HR" }];
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="grid grid-cols-4 gap-2">
        <MkStat i={0} label="Employees" value="248" delta="+12 this month" color="#16A34A" />
        <MkStat i={1} label="Present today" value="231" delta="93% attendance" color="#16A34A" />
        <MkStat i={2} label="On leave" value="9" delta="3 pending" color="#F59E0B" />
        <MkStat i={3} label="Open roles" value="7" delta="2 urgent" color="#DC2626" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-5 gap-2">
        <MkCard i={4} className="col-span-3" title="Headcount growth" right="Last 7 months">
          <MkBars color={a} data={[58, 63, 70, 74, 82, 90, 100]} labels={["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]} h={92} />
        </MkCard>
        <MkCard i={5} className="col-span-2" title="By department">
          <div className="flex flex-col items-center gap-2">
            <MkDonut segs={dept} label="248" sub="total" size={68} />
            <MkLegend segs={dept} />
          </div>
        </MkCard>
      </div>
    </div>
  );
}
function HrEmployees({ a }) {
  const rows = [
    ["Aarav Mehta", "Sr. Engineer", "Engineering", "Active", "#16A34A", "#2563EB"],
    ["Priya Sharma", "HR Executive", "HR", "Active", "#16A34A", "#EC4899"],
    ["Rohan Verma", "Sales Lead", "Sales", "On leave", "#F59E0B", "#F97316"],
    ["Neha Singh", "UI Designer", "Design", "Probation", "#8B5CF6", "#10B981"],
    ["Karan Patel", "Accountant", "Finance", "Active", "#16A34A", "#0EA5E9"],
  ];
  return (
    <div className="flex h-full flex-col">
      <MkHead title="Employees"><MkSearch t="Search employees…" /><MkBtn a={a} t="+ Add employee" /></MkHead>
      <MkCard i={1} className="flex-1 !p-0">
        <div className="grid grid-cols-[1.6fr_1fr_.8fr] border-b border-slate-100 px-2.5 py-1.5 text-[8px] font-bold uppercase tracking-wide text-slate-400">
          <span>Employee</span><span>Department</span><span>Status</span>
        </div>
        {rows.map((r, i) => (
          <div key={r[0]} className="mk-a grid grid-cols-[1.6fr_1fr_.8fr] items-center border-b border-slate-50 px-2.5 py-1.5 last:border-0" style={mkIn(i + 2)}>
            <span className="flex min-w-0 items-center gap-1.5">
              <MkAvatar n={r[0]} c={r[5]} />
              <span className="min-w-0"><span className="block truncate text-[10px] font-semibold text-slate-800">{r[0]}</span><span className="block truncate text-[8px] text-slate-400">{r[1]}</span></span>
            </span>
            <span className="truncate text-[9px] text-slate-500">{r[2]}</span>
            <span><MkPill t={r[3]} c={r[4]} /></span>
          </div>
        ))}
      </MkCard>
    </div>
  );
}
function HrAttendance({ a }) {
  const cells = Array.from({ length: 31 }, (_, i) => {
    if (i % 7 >= 5) return "#E2E8F0";
    const l = (i * 7 + 3) % 5;
    return l === 0 ? `${a}55` : l === 4 ? `${a}99` : a;
  });
  const reqs = [["Sneha Rao", "Casual · 2 days"], ["Vikram Das", "Sick · 1 day"], ["Pooja Nair", "Earned · 3 days"]];
  return (
    <div className="grid h-full grid-cols-5 gap-2">
      <MkCard i={0} className="col-span-3" title="December attendance" right="93% present">
        <div className="grid grid-cols-7 gap-1">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (<span key={i} className="text-center text-[8px] text-slate-400">{d}</span>))}
          {cells.map((c, i) => (<span key={i} className="mk-a aspect-square rounded-[4px]" style={{ background: c, animation: `mockIn .4s ease ${i * 0.015}s both` }} />))}
        </div>
        <div className="mt-2 space-y-1">
          <div className="flex justify-between text-[8px] text-slate-500"><span>Casual leave</span><span>8 / 12</span></div>
          <MkBar v={66} c={a} />
        </div>
      </MkCard>
      <MkCard i={1} className="col-span-2" title="Leave requests" right="3 pending">
        <div className="space-y-2">
          {reqs.map((r, i) => (
            <div key={r[0]} className="mk-a flex items-center gap-1.5" style={mkIn(i + 2)}>
              <MkAvatar n={r[0]} c={["#EC4899", "#0EA5E9", "#F59E0B"][i]} s={20} />
              <span className="min-w-0 flex-1"><span className="block truncate text-[9px] font-semibold text-slate-800">{r[0]}</span><span className="block truncate text-[8px] text-slate-400">{r[1]}</span></span>
              <span className="flex h-4 w-4 items-center justify-center rounded-md bg-emerald-50 text-emerald-600"><Check className="h-2.5 w-2.5" strokeWidth={3} /></span>
            </div>
          ))}
        </div>
      </MkCard>
    </div>
  );
}
function HrPayroll({ a }) {
  const slips = [["Aarav Mehta", "₹1,25,000"], ["Priya Sharma", "₹68,500"], ["Karan Patel", "₹54,200"]];
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="grid grid-cols-3 gap-2">
        <MkStat i={0} label="Net payroll · Dec" value="₹42.8L" delta="+3.1% vs Nov" color="#16A34A" />
        <MkStat i={1} label="Processed" value="231 / 248" delta="93% complete" color={a} />
        <MkStat i={2} label="Next run" value="30 Dec" delta="In 29 days" color="#F59E0B" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-5 gap-2">
        <MkCard i={3} className="col-span-3" title="Payroll trend" right="6 months"><MkLine points={[40, 46, 44, 58, 66, 78]} color={a} h={96} /></MkCard>
        <MkCard i={4} className="col-span-2" title="Recent payslips">
          <div className="space-y-2">
            {slips.map((s) => (
              <div key={s[0]} className="flex items-center justify-between gap-1">
                <span className="min-w-0"><span className="block truncate text-[9px] font-semibold text-slate-800">{s[0]}</span><span className="block text-[8px] text-slate-400">{s[1]}</span></span>
                <MkPill t="Paid" c="#16A34A" />
              </div>
            ))}
          </div>
        </MkCard>
      </div>
    </div>
  );
}

/* ── Digital Marketing Hub ── */
function DmModules({ a }) {
  const mods = [["01", "SEO Fundamentals", 2], ["02", "Content Marketing", 2], ["03", "Social Media", 2], ["04", "Google Ads", 1], ["05", "Email Marketing", 0], ["06", "Web Analytics", 0]];
  return (
    <div className="flex h-full flex-col gap-2">
      <MkCard i={0}>
        <div className="mb-1.5 flex items-end justify-between"><span className="text-[11px] font-bold text-slate-800">Your progress</span><span className="text-[10px] font-bold" style={{ color: a }}>9 / 21 modules</span></div>
        <MkBar v={43} c={a} />
      </MkCard>
      <div className="grid flex-1 grid-cols-2 content-start gap-2">
        {mods.map((m, i) => (
          <div key={m[0]} className="mk-a flex items-center gap-2 rounded-xl border border-slate-100 bg-white p-2 shadow-sm" style={mkIn(i + 1)}>
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg text-[9px] font-bold" style={m[2] ? { background: `${a}1A`, color: a } : { background: "#F1F5F9", color: "#94A3B8" }}>{m[0]}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[10px] font-semibold text-slate-800">{m[1]}</span>
              <span className="block text-[8px] text-slate-400">{m[2] === 2 ? "Completed" : m[2] === 1 ? "In progress · 60%" : "Up next"}</span>
            </span>
            {m[2] === 2 && <MkCheck done c={a} />}
          </div>
        ))}
      </div>
    </div>
  );
}
function DmLabs({ a }) {
  const tasks = [["Set campaign goal", true], ["Create ad group", true], ["Write ad copy", false], ["Launch & track results", false]];
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="grid grid-cols-3 gap-2">
        <MkStat i={0} label="Impressions" value="1.2L" delta="+18%" color="#16A34A" />
        <MkStat i={1} label="Click-through" value="3.8%" delta="+0.6%" color="#16A34A" />
        <MkStat i={2} label="Conversions" value="4.2%" delta="+1.1%" color="#16A34A" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-5 gap-2">
        <MkCard i={3} className="col-span-3" title="Campaign performance" right="Lab · 7 days"><MkLine points={[22, 30, 28, 45, 52, 60, 78]} color={a} h={100} /></MkCard>
        <MkCard i={4} className="col-span-2" title="Lab tasks">
          <div className="space-y-2">
            {tasks.map((t) => (<div key={t[0]} className="flex items-center gap-1.5"><MkCheck done={t[1]} c={a} /><span className="truncate text-[9px] text-slate-600" style={t[1] ? { textDecoration: "line-through", color: "#94A3B8" } : undefined}>{t[0]}</span></div>))}
          </div>
        </MkCard>
      </div>
    </div>
  );
}
function DmProject({ a }) {
  const cols = [
    ["To do", "#94A3B8", ["Competitor research", "Brand keyword list"]],
    ["In progress", "#F59E0B", ["Set up Google Ads", "Plan content calendar"]],
    ["Done", "#16A34A", ["Audit website SEO", "Define target audience"]],
  ];
  return (
    <div className="flex h-full flex-col gap-2">
      <MkHead title="Project: Brand launch campaign"><MkPill t="Week 3 of 6" c={a} /></MkHead>
      <div className="grid flex-1 grid-cols-3 gap-2">
        {cols.map((c, ci) => (
          <div key={c[0]} className="rounded-xl bg-slate-100/70 p-1.5">
            <div className="mb-1.5 flex items-center gap-1 px-1 text-[9px] font-bold text-slate-600"><i className="h-1.5 w-1.5 rounded-full" style={{ background: c[1] }} />{c[0]}</div>
            <div className="space-y-1.5">
              {c[2].map((t, i) => (
                <div key={t} className="mk-a rounded-lg border border-slate-100 bg-white p-1.5 shadow-sm" style={mkIn(ci * 2 + i)}>
                  <div className="text-[9px] font-semibold leading-snug text-slate-800">{t}</div>
                  <div className="mt-1.5"><MkBar v={[0, 55, 100][ci]} c={c[1]} /></div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── ILM ORA Cybersecurity ── */
function CySvc({ a }) {
  const svcs = [[Search, "Vulnerability Assessment", "Scan apps & networks", "Active", "#16A34A"], [Target, "Penetration Testing", "Simulated attacks", "Scheduled", "#F59E0B"], [ClipboardList, "Compliance Audit", "Policy & controls review", "Active", "#16A34A"], [Zap, "Incident Response", "24×7 response readiness", "Active", "#16A34A"]];
  return (
    <div className="flex h-full flex-col gap-2">
      <MkHead title="Security services"><MkPill t="Score 82 / 100" c={a} /></MkHead>
      <div className="grid flex-1 grid-cols-2 content-start gap-2">
        {svcs.map((s, i) => {
          const Ic = s[0];
          return (
          <div key={s[1]} className="mk-a rounded-xl border border-slate-100 bg-white p-2.5 shadow-sm" style={mkIn(i)}>
            <div className="flex items-center justify-between"><span className="flex h-6 w-6 items-center justify-center rounded-lg" style={{ background: `${a}1A`, color: a }}><Ic className="h-3 w-3" /></span><MkPill t={s[3]} c={s[4]} /></div>
            <div className="mt-1.5 text-[10px] font-bold text-slate-800">{s[1]}</div>
            <div className="text-[8px] text-slate-400">{s[2]}</div>
          </div>
          );
        })}
      </div>
      <MkBar v={82} c={a} />
    </div>
  );
}
function CyTrain({ a }) {
  const cs = [["Network Security Basics", "18 / 25 lessons", 72], ["Ethical Hacking", "10 / 25 lessons", 40], ["Cloud Security", "4 / 26 lessons", 15]];
  return (
    <div className="grid h-full grid-cols-5 gap-2">
      <div className="col-span-3 space-y-2">
        {cs.map((c, i) => (
          <MkCard key={c[0]} i={i}>
            <div className="flex items-center justify-between"><span className="truncate text-[10px] font-bold text-slate-800">{c[0]}</span><span className="text-[9px] font-bold" style={{ color: a }}>{c[2]}%</span></div>
            <div className="mb-1.5 text-[8px] text-slate-400">{c[1]}</div>
            <MkBar v={c[2]} c={a} />
          </MkCard>
        ))}
      </div>
      <MkCard i={3} className="col-span-2" title="Learning path">
        <div className="space-y-2.5">
          {["Foundations", "Defensive skills", "Offensive skills", "Certification"].map((s, i) => (
            <div key={s} className="flex items-center gap-1.5"><MkCheck done={i < 2} c={a} /><span className="truncate text-[9px] text-slate-600">{s}</span></div>
          ))}
        </div>
      </MkCard>
    </div>
  );
}
const CyQuiz = ({ a }) => (
  <MkQuiz a={a} tag="Free Security Quiz" n={4} total={10} sel={0} q="Which of these is a common sign of a phishing email?" opts={["Urgent request for your password", "A message from a known colleague", "A newsletter you subscribed to", "A calendar invite from your team"]} />
);

/* ── Texora SecOps ── */
function SoOverview({ a }) {
  const svc = [["Firewall", "Healthy", "#16A34A"], ["Endpoint protection", "Healthy", "#16A34A"], ["Log pipeline", "Degraded", "#F59E0B"], ["Vulnerability scanner", "Healthy", "#16A34A"]];
  return (
    <div className="grid h-full grid-cols-5 gap-2">
      <div className="col-span-3 flex flex-col gap-2">
        <MkCard i={0} title="Security posture">
          <div className="flex items-center gap-3">
            <MkDonut segs={[{ v: 87, c: a }]} label="87" sub="/ 100" size={74} />
            <div className="grid flex-1 grid-cols-2 gap-1.5">
              {[["Assets", "1,284"], ["Open alerts", "23"], ["Critical", "3"], ["MTTR", "42m"]].map((s) => (<div key={s[0]} className="rounded-lg bg-slate-50 px-1.5 py-1"><div className="text-[8px] text-slate-400">{s[0]}</div><div className="text-[11px] font-bold text-slate-800">{s[1]}</div></div>))}
            </div>
          </div>
        </MkCard>
        <MkCard i={1} className="flex-1" title="Posture trend" right="30 days"><MkLine points={[55, 58, 57, 66, 72, 80, 87]} color={a} h={54} /></MkCard>
      </div>
      <MkCard i={2} className="col-span-2" title="Service status">
        <div className="space-y-2.5">
          {svc.map((s) => (<div key={s[0]} className="flex items-center justify-between gap-1"><span className="truncate text-[9px] text-slate-600">{s[0]}</span><MkPill t={s[1]} c={s[2]} /></div>))}
        </div>
      </MkCard>
    </div>
  );
}
function SoMonitor({ a }) {
  const feed = [["10:42:08", "Failed login burst · srv-auth-02", "High", "#F97316"], ["10:41:35", "New admin role granted", "Medium", "#F59E0B"], ["10:40:12", "Port scan blocked · edge-fw-01", "Low", "#16A34A"], ["10:38:56", "Malware quarantined · LT-0142", "Critical", "#DC2626"]];
  return (
    <div className="flex h-full flex-col gap-2">
      <MkHead title="Live monitoring">
        <span className="flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[9px] font-bold text-red-600"><i className="mk-a h-1.5 w-1.5 rounded-full bg-red-500" style={{ animation: "mockPulse 1.4s ease infinite" }} />LIVE</span>
      </MkHead>
      <MkCard i={0} title="Events per minute" right="Last 30 min"><MkLine points={[30, 36, 33, 48, 42, 60, 55, 72, 64, 80]} color={a} h={62} /></MkCard>
      <MkCard i={1} className="flex-1" title="Event feed">
        <div className="space-y-1.5">
          {feed.map((f, i) => (
            <div key={f[0]} className="mk-a flex items-center gap-2" style={mkIn(i + 2)}>
              <span className="flex-shrink-0 font-mono text-[8px] text-slate-400">{f[0]}</span>
              <span className="min-w-0 flex-1 truncate text-[9px] text-slate-700">{f[1]}</span>
              <MkPill t={f[2]} c={f[3]} />
            </div>
          ))}
        </div>
      </MkCard>
    </div>
  );
}
function SoAudit({ a }) {
  const log = [["10:42", "admin.ravi", "Policy updated", "Success", "#16A34A"], ["10:31", "svc-backup", "Snapshot exported", "Success", "#16A34A"], ["10:12", "j.mehta", "Role change request", "Review", "#F59E0B"], ["09:58", "unknown", "Login attempt", "Blocked", "#DC2626"]];
  return (
    <div className="grid h-full grid-cols-5 gap-2">
      <MkCard i={0} className="col-span-3 !p-0" title={null}>
        <div className="border-b border-slate-100 px-2.5 py-1.5 text-[10px] font-bold text-slate-800">Audit log</div>
        {log.map((l, i) => (
          <div key={l[0]} className="mk-a grid grid-cols-[.5fr_1fr_1.3fr_.8fr] items-center gap-1 border-b border-slate-50 px-2.5 py-1.5 last:border-0" style={mkIn(i + 1)}>
            <span className="font-mono text-[8px] text-slate-400">{l[0]}</span>
            <span className="truncate text-[9px] font-semibold text-slate-700">{l[1]}</span>
            <span className="truncate text-[9px] text-slate-500">{l[2]}</span>
            <MkPill t={l[3]} c={l[4]} />
          </div>
        ))}
      </MkCard>
      <MkCard i={2} className="col-span-2" title="Compliance">
        <div className="space-y-2.5">
          {[["ISO 27001", 92], ["SOC 2", 85], ["GDPR", 78]].map((c) => (<div key={c[0]}><div className="mb-0.5 flex justify-between text-[8px] text-slate-500"><span>{c[0]}</span><span className="font-bold" style={{ color: a }}>{c[1]}%</span></div><MkBar v={c[1]} c={a} /></div>))}
        </div>
      </MkCard>
    </div>
  );
}

/* ── ILM ORA CNAPP ── */
function CnProtect({ a }) {
  const sev = [{ v: 11, c: "#DC2626", t: "Critical" }, { v: 24, c: "#F97316", t: "High" }, { v: 40, c: "#F59E0B", t: "Medium" }, { v: 25, c: "#16A34A", t: "Low" }];
  const res = [["prod-eks-cluster", "3 critical", "#DC2626"], ["api-gateway", "2 high", "#F97316"], ["orders-db", "1 medium", "#F59E0B"], ["static-assets", "Clean", "#16A34A"]];
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="grid grid-cols-3 gap-2">
        <MkStat i={0} label="Workloads" value="312" delta="across 4 clouds" color={a} />
        <MkStat i={1} label="Findings" value="48" delta="-9 this week" color="#16A34A" />
        <MkStat i={2} label="Critical" value="5" delta="Fix first" color="#DC2626" />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-5 gap-2">
        <MkCard i={3} className="col-span-2" title="By severity">
          <div className="flex flex-col items-center gap-2"><MkDonut segs={sev} label="48" sub="findings" size={66} /><MkLegend segs={sev} /></div>
        </MkCard>
        <MkCard i={4} className="col-span-3" title="Riskiest resources">
          <div className="space-y-2">
            {res.map((r) => (<div key={r[0]} className="flex items-center justify-between gap-1"><span className="flex min-w-0 items-center gap-1.5"><Cloud className="h-3 w-3 flex-shrink-0 text-slate-400" /><span className="truncate font-mono text-[9px] text-slate-700">{r[0]}</span></span><MkPill t={r[1]} c={r[2]} /></div>))}
          </div>
        </MkCard>
      </div>
    </div>
  );
}
function CnLabs({ a }) {
  const lines = ["$ kubectl get pods -n prod", "api-7c9d   1/1   Running", "$ trivy image api:latest", "Total: 7 (CRITICAL: 1, HIGH: 2)", "$ _"];
  const tasks = [["Scan the image", true], ["Fix vulnerable package", false], ["Apply network policy", false], ["Verify the fix", false]];
  return (
    <div className="grid h-full grid-cols-5 gap-2">
      <div className="col-span-3 flex flex-col overflow-hidden rounded-xl bg-[#0B1220] shadow-sm">
        <div className="flex items-center gap-1 border-b border-white/10 px-2.5 py-1.5 text-[9px] text-slate-400"><Code2 className="h-3 w-3" />lab-terminal</div>
        <div className="space-y-1.5 p-2.5 font-mono text-[9px] leading-snug">
          {lines.map((l, i) => (
            <div key={i} className="mk-a" style={{ ...mkIn(i + 1), color: l.startsWith("$") ? "#7DD3FC" : l.includes("CRITICAL") ? "#FCA5A5" : "#94A3B8" }}>
              {l}{i === lines.length - 1 && <span className="mk-a ml-0.5 inline-block h-2.5 w-1 translate-y-0.5 bg-sky-300" style={{ animation: "mockBlink 1s steps(1) infinite" }} />}
            </div>
          ))}
        </div>
      </div>
      <MkCard i={2} className="col-span-2" title="Lab tasks" right="1 / 4">
        <div className="space-y-2">
          {tasks.map((t) => (<div key={t[0]} className="flex items-center gap-1.5"><MkCheck done={t[1]} c={a} /><span className="truncate text-[9px] text-slate-600">{t[0]}</span></div>))}
        </div>
        <div className="mt-auto pt-2"><MkBar v={25} c={a} /></div>
      </MkCard>
    </div>
  );
}
const CnQuiz = ({ a }) => (
  <MkQuiz a={a} tag="CNAPP Quiz" n={3} total={8} sel={0} q="Which control limits a container's access to the host system?" opts={["Runtime security policies", "Larger container images", "Public registry access", "Disabling all logging"]} />
);

const MOCK_PRODUCTS = {
  hrhub: {
    title: "HR Hub", slug: "ilmora.app / hr-hub",
    nav: [[BarChart3, "Dashboard"], [Users, "Employees"], [Clock, "Attendance"], [FileText, "Payroll"], [Target, "Recruitment"], [Settings, "Settings"]],
    screens: [
      { nav: "Dashboard", toast: "12 new hires joined", Comp: HrDash },
      { nav: "Employees", toast: "Profile updated", Comp: HrEmployees },
      { nav: "Attendance", toast: "Leave approved", Comp: HrAttendance },
      { nav: "Payroll", toast: "Payroll processed", Comp: HrPayroll },
    ],
  },
  digitalmarketing: {
    title: "Marketing Hub", slug: "ilmora.app / digital-marketing",
    nav: [[BarChart3, "Overview"], [BookOpen, "Modules"], [Target, "Labs"], [Trophy, "Project"], [Award, "Certificate"]],
    screens: [
      { nav: "Modules", toast: "Module 3 completed", Comp: DmModules },
      { nav: "Labs", toast: "Campaign goal set", Comp: DmLabs },
      { nav: "Project", toast: "Task moved to Done", Comp: DmProject },
    ],
  },
  security: {
    title: "Cybersecurity", slug: "ilmora.app / security",
    nav: [[Shield, "Overview"], [Layers, "Services"], [GraduationCap, "Training"], [ClipboardList, "Quiz"], [FileText, "Reports"]],
    screens: [
      { nav: "Services", toast: "Scan completed", Comp: CySvc },
      { nav: "Training", toast: "Lesson completed", Comp: CyTrain },
      { nav: "Quiz", toast: "Correct answer!", Comp: CyQuiz },
    ],
  },
  secops: {
    title: "Texora SecOps", slug: "texora.ai / secops",
    nav: [[Shield, "Overview"], [Activity, "Monitoring"], [ClipboardList, "Audit"], [Layers, "Assets"], [Settings, "Settings"]],
    screens: [
      { nav: "Overview", toast: "Posture score up 5", Comp: SoOverview },
      { nav: "Monitoring", toast: "Threat blocked", Comp: SoMonitor },
      { nav: "Audit", toast: "Report exported", Comp: SoAudit },
    ],
  },
  cnapp: {
    title: "CNAPP", slug: "ilmora.app / cnapp",
    nav: [[Cloud, "Overview"], [Shield, "Protection"], [Code2, "Labs"], [ClipboardList, "Quiz"], [Settings, "Settings"]],
    screens: [
      { nav: "Overview", toast: "2 findings fixed", Comp: CnProtect },
      { nav: "Labs", toast: "Image scan done", Comp: CnLabs },
      { nav: "Quiz", toast: "Correct answer!", Comp: CnQuiz },
    ],
  },
};

function MockWindow({ cfg, accent, screen }) {
  const S = screen.Comp;
  return (
    <div className="relative" style={{ animation: "hubFade 0.35s ease both" }}>
      <style>{MOCK_CSS}</style>
      <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-2xl">
        <div className="flex items-center gap-1.5 bg-[#0F172A] px-3 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
          <span className="ml-2 flex-1 truncate rounded-md bg-white/10 px-2 py-0.5 text-center text-[10px] text-slate-300">{cfg.slug}</span>
        </div>
        <div className="flex h-[320px] bg-slate-50 text-slate-800 sm:h-[345px]">
          <div className="hidden w-[118px] flex-shrink-0 flex-col gap-0.5 border-r border-slate-100 bg-white p-2 sm:flex">
            <div className="mb-2 flex items-center gap-1.5 px-1">
              <span className="h-5 w-5 flex-shrink-0 rounded-md" style={{ background: accent }} />
              <span className="truncate text-[11px] font-bold">{cfg.title}</span>
            </div>
            {cfg.nav.map(([Icon, label]) => {
              const on = label === screen.nav;
              return (
                <div key={label} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[10px] font-semibold" style={on ? { background: `${accent}1A`, color: accent } : { color: "#64748B" }}>
                  <Icon className="h-3 w-3 flex-shrink-0" />
                  <span className="truncate">{label}</span>
                </div>
              );
            })}
          </div>
          <div className="relative min-w-0 flex-1 overflow-hidden p-2.5 sm:p-3">
            <S a={accent} />
            <svg viewBox="0 0 16 16" className="mk-a pointer-events-none absolute z-10 h-4 w-4 drop-shadow" style={{ left: "72%", top: "58%", animation: "mockCursor 7s ease-in-out 1s infinite" }}>
              <path d="M2 1l11 6-5 1.5L6 14z" fill="#0F172A" stroke="#fff" strokeWidth="1" />
            </svg>
          </div>
        </div>
      </div>
      <span className="hub-pill pointer-events-none absolute -bottom-3 right-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-800 shadow-xl sm:-right-3" style={{ animationDelay: ".5s" }}>
        <span className="flex h-4 w-4 items-center justify-center rounded-full text-white" style={{ background: accent }}>
          <Check className="h-2.5 w-2.5" strokeWidth={3} />
        </span>
        {screen.toast}
      </span>
    </div>
  );
}

// Product-wise realistic dashboard; screen na ho to generic window.
function ProductMockPreview({ product, activeFeature }) {
  const cfg = MOCK_PRODUCTS[product.key];
  const screen = cfg && cfg.screens[activeFeature];
  if (cfg && screen) return <MockWindow cfg={cfg} accent={product.color} screen={screen} />;
  return <GenericMockPreview product={product} activeFeature={activeFeature} />;
}

const HUB_PRODUCTS = [
    // ── Tools ──
    {
      key: "ai",
      group: "Tools",
      label: "ILM ORA AI Companion",
      color: "#6366F1",
      icon: MessageSquare,
      badge: "NEW · POWERED BY AI",
      line1: "Meet Your",
      line2: "AI Companion",
      desc: "Chat, write, summarize meetings and automate workflows — one AI assistant that helps you across every course and session.",
      cta: "Explore AI Companion",
      to: "/ai-companion",
      video: null, // { src, poster } — demo video milne par yahan daalo
      features: [
        { icon: MessageSquare, label: "AI Chat", desc: "Ask about any course or topic and get clear answers instantly.", img: aiChatImg },
        { icon: Wand2, label: "Help Me Write", desc: "Draft, rewrite and polish your notes, emails and assignments.", img: aiWriteImg },
        { icon: Mic, label: "Live Notes", desc: "Capture and summarize what happens in a session as it goes.", img: aiNotesImg },
        { icon: Zap, label: "Workflows", desc: "Automate repeat tasks so follow-ups take care of themselves.", img: aiWorkflowsImg },
      ],
    },
    {
      key: "whiteboard",
      group: "Tools",
      label: "ILM ORA Whiteboard",
      color: "#EC4899",
      icon: PenTool,
      badge: "VISUAL COLLABORATION",
      line1: "Think, Draw & Teach",
      line2: "Smart Whiteboard",
      desc: "Sketch ideas, build flowcharts and mind maps, and collaborate live on one canvas.",
      cta: "Explore Whiteboard",
      to: "/whiteboard", // agar landing page ka route alag hai to yahan badal dena
      video: null,
      features: [
        { icon: PenTool, label: "Drawing Tools", desc: "Sketch ideas freely and explain them visually.", img: wbDrawingImg },
        { icon: Lightbulb, label: "Diagrams & Mind Maps", desc: "Build flowcharts and mind maps to organize your thinking.", img: wbDiagramsImg },
        { icon: FileText, label: "Templates", desc: "Start from ready-made templates instead of a blank canvas.", img: wbTemplatesImg },
        { icon: Users, label: "Live Collaboration", desc: "Work together on one canvas, in real time.", img: wbCollabImg },
        { icon: Video, label: "Present Mode", desc: "Walk a class or team through your board.", img: wbPresentImg },
      ],
    },
    // ── Collaboration ──
    {
      key: "calendar",
      group: "Collaboration",
      label: "ILM ORA Calendry",
      color: "#F59E0B",
      icon: CalendarClock,
      badge: "SMART SCHEDULING",
      line1: "Book Your Seat With",
      line2: "Top Mentors",
      desc: "Complete control over your calendar — find, book and manage your next live class in a few clicks.",
      cta: "Explore Calendar",
      to: "/calendry",
      video: null,
      // TODO: apne calendar ke screenshots yahan replace kar dena
      features: [
        { icon: CalendarClock, label: "Scheduling", desc: "Find, book and manage your next live class.", img: workspaceStartJoinImg },
        { icon: FileText, label: "Recordings & Notes", desc: "Keep recordings and notes with the session they belong to.", img: workspaceRecordingsImg },
      ],
    },
    {
      key: "workspace",
      group: "Collaboration",
      label: "ILM ORA Workspace",
      color: "#0EA5E9",
      icon: Users,
      badge: "LIVE SESSIONS",
      line1: "Your Complete",
      line2: "Meeting Workspace",
      desc: "Schedule, host and review live sessions — everything before, during and after the meeting, together in one place.",
      cta: "Explore Workspace",
      to: "/workspace",
      video: null,
      features: [
        { icon: CalendarClock, label: "Start & Join", desc: "Start a session or join one in a click, with no setup in between.", img: workspaceStartJoinImg },
        { icon: Video, label: "Workshop", desc: "Run live workshops with your whole group on one screen.", img: workspacePreviewImg },
        { icon: Shield, label: "Host Controls", desc: "Manage participants and the room as the host.", img: workspaceHostImg },
        { icon: BarChart3, label: "Dashboard", desc: "See your upcoming and past sessions at a glance.", img: workspaceDashboardImg },
        { icon: FileText, label: "Recordings & Notes", desc: "Come back to recordings and notes after the meeting ends.", img: workspaceRecordingsImg },
      ],
    },
    // ── Business Hubs ── (img: null → code-drawn preview; screenshot milne par img daalo)
    {
      key: "hrhub",
      group: "Business Hubs",
      label: "HR Hub",
      color: "#2563EB",
      icon: Users,
      badge: "HR MANAGEMENT",
      line1: "Run Your People",
      line2: "From One HR Hub",
      desc: "HR management and training in one place — employees, attendance, leave and payroll together.",
      cta: "Explore HR Hub",
      to: "/Hr-Hub",
      video: null,
      features: [
        { icon: BarChart3, label: "HR Dashboard", desc: "See your people data at a glance.", img: null },
        { icon: Users, label: "Employee Management", desc: "Keep employee records and profiles organized in one place.", img: null },
        { icon: Clock, label: "Attendance & Leave", desc: "Track attendance and manage leave requests.", img: null },
        { icon: FileText, label: "Payroll", desc: "Manage payroll alongside the rest of your HR data.", img: null },
      ],
    },
    {
      key: "digitalmarketing",
      group: "Business Hubs",
      label: "Digital Marketing Hub",
      color: "#16A34A",
      icon: Megaphone,
      badge: "21 MODULES · LABS",
      line1: "Learn Marketing By",
      line2: "Doing Real Work",
      desc: "Learn digital marketing through 21 modules, hands-on labs and a real project.",
      cta: "Explore Digital Marketing Hub",
      to: "/digital-marketing-hub",
      video: null,
      features: [
        { icon: BookOpen, label: "21 Modules", desc: "Work through 21 structured modules.", img: null },
        { icon: Target, label: "Hands-on Labs", desc: "Practise what you learn in guided labs.", img: null },
        { icon: Trophy, label: "Real Project", desc: "Apply your skills on a real project.", img: null },
      ],
    },
    // ── Security & Monitoring ──
    {
      key: "security",
      group: "Security & Monitoring",
      label: "ILM ORA Cybersecurity",
      color: "#DC2626",
      icon: Shield,
      badge: "SECURITY",
      line1: "Security Services,",
      line2: "Training & Quiz",
      desc: "Security services, training and a free quiz — ILM ORA Cybersecurity brings them together in one place.",
      cta: "Explore Cybersecurity",
      to: "/security/overview",
      video: null,
      features: [
        { icon: Shield, label: "Security Services", desc: "Explore the security services on offer.", img: null },
        { icon: GraduationCap, label: "Training", desc: "Build security skills through training.", img: null },
        { icon: ClipboardList, label: "Free Quiz", desc: "Test what you know with a free quiz.", img: null },
      ],
    },
    {
      key: "secops",
      group: "Security & Monitoring",
      label: "Texora SecOps",
      color: "#F97316",
      icon: Activity,
      badge: "MONITORING & AUDIT",
      line1: "Security Operations,",
      line2: "In One View",
      desc: "Security services, monitoring and audit — together in one view.",
      cta: "Explore Texora SecOps",
      to: "/texorasecops",
      video: null,
      features: [
        { icon: Shield, label: "Security Services", desc: "Manage your security services in one place.", img: null },
        { icon: Activity, label: "Monitoring", desc: "Keep an eye on activity as it happens.", img: null },
        { icon: ClipboardList, label: "Audit", desc: "Review and audit from the same view.", img: null },
      ],
    },
    {
      key: "cnapp",
      group: "Security & Monitoring",
      label: "ILM ORA CNAPP",
      color: "#0284C7",
      icon: Cloud,
      badge: "CLOUD-NATIVE PROTECTION",
      line1: "Protect Your",
      line2: "Cloud-Native Apps",
      desc: "Cloud-native application protection, with hands-on labs and a quiz.",
      cta: "Explore CNAPP",
      to: "/cnapp",
      video: null,
      features: [
        { icon: Cloud, label: "App Protection", desc: "Protect cloud-native applications.", img: null },
        { icon: Target, label: "Labs", desc: "Practise in hands-on labs.", img: null },
        { icon: ClipboardList, label: "Quiz", desc: "Check your understanding with a quiz.", img: null },
      ],
    },
    // ── Growth & Life Skills ──
    {
      key: "personality",
      group: "Growth & Life Skills",
      label: "ILM ORA Personality Development",
      color: "#8B5CF6",
      icon: Brain,
      badge: "SELF GROWTH",
      line1: "Know Your Personality.",
      line2: "Improve It. Prove It.",
      desc: "Learn how personality is identified, build your inner and outer foundation, follow a 30-day plan and take a quick self-check.",
      cta: "Explore Personality Development",
      to: "/personality-development",
      video: null,
      // img: null → PersonalityPreview illustration dikhta hai
      features: [
        { icon: Search, label: "Identify Personality", desc: "Learn how personality is identified and where you stand.", img: null },
        { icon: Brain, label: "Internal Foundation", desc: "Build the inner habits and mindset your growth rests on.", img: null },
        { icon: Sparkles, label: "External Foundation", desc: "Work on how you present yourself and communicate.", img: null },
        { icon: Target, label: "30-Day Plan", desc: "Follow a day-by-day plan to practise and improve.", img: null },
        { icon: ClipboardList, label: "Self-Check", desc: "Take a quick self-check to see how far you've come.", img: null },
      ],
    },
    {
      key: "lifeskills",
      group: "Growth & Life Skills",
      label: "ILM ORA Life Skills",
      color: "#10B981",
      icon: Compass,
      badge: "FUTURE-READY SKILLS",
      line1: "Build Skills For",
      line2: "Study, Work & Life",
      desc: "Pick a skill, learn it, practise real situations with an AI coach or on your own, and get a clear one-week plan for what to do next.",
      cta: "Explore Life Skills",
      to: "/life-skills",
      video: null,
      features: [
        { icon: Compass, label: "Learning Journey", desc: "Pick a skill and follow a clear path to learn it.", img: lsJourneyImg },
        { icon: MessageSquare, label: "AI Coach", desc: "Practise real situations with an AI coach.", img: lsCoachImg },
        { icon: Mic, label: "Practice", desc: "Rehearse real situations step by step.", img: lsPracticeImg },
        { icon: BookOpen, label: "On Your Own", desc: "Prefer to go solo? Practise without a coach.", img: lsOwnImg },
        { icon: ClipboardList, label: "Your Plan", desc: "Get a clear one-week plan for what to do next.", img: lsPlanImg },
      ],
    },
    {
      key: "futurism",
      group: "Growth & Life Skills",
      label: "ILM ORA Futurism",
      color: "#06B6D4",
      icon: Telescope,
      badge: "FUTURE THINKING",
      line1: "See What's Next.",
      line2: "Plan For It.",
      desc: "Spot signals, understand trends, compare scenarios and finish with a one-page Future Plan you can copy or print.",
      cta: "Explore Futurism",
      to: "/futurism", // agar Futurism page ka route alag hai to yahan badal dena
      video: null,
      features: [
        { icon: Eye, label: "Future Vision", desc: "Spot signals and see where things are heading.", img: futHeroImg },
        { icon: Compass, label: "10-Step Journey", desc: "Move through ten guided steps, one at a time.", img: futJourneyImg },
        { icon: Layers, label: "6 Levels", desc: "Understand trends and scenarios level by level.", img: futRoadmapImg },
        { icon: FileText, label: "Future Plan", desc: "Finish with a one-page plan you can copy or print.", img: futPlanImg },
        { icon: ClipboardList, label: "Quiz", desc: "Check what you've learned with a short quiz.", img: futQuizImg },
      ],
    },
    {
      key: "storyline",
      group: "Growth & Life Skills",
      label: "ILM ORA Storyline",
      color: "#F43F5E",
      icon: BookOpen,
      badge: "STORYTELLING SKILLS",
      line1: "Turn Ideas Into",
      line2: "Stories That Stick",
      desc: "Learn story structure, characters and plot, then build and review your own storyline step by step.",
      cta: "Explore Storyline",
      to: "/storyline", // agar Storyline page ka route alag hai to yahan badal dena
      video: null,
      // img: null → StorylinePreview illustration dikhta hai
      features: [
        { icon: Compass, label: "Story Flow", desc: "See how a story moves from opening to ending.", img: null },
        { icon: Layers, label: "6 Levels", desc: "Learn structure, characters and plot level by level.", img: null },
        { icon: Target, label: "6 Steps", desc: "Build your own storyline in six simple steps.", img: null },
        { icon: PenTool, label: "Story Builder", desc: "Write and shape your story in one place.", img: null },
        { icon: ClipboardList, label: "Checklist", desc: "Review your storyline against a final checklist.", img: null },
      ],
    },
  ];

// Homepage sections — navbar ke mega menus ke hisaab se. Abhi sirf "Product"
// dikh raha hai (show: true). Feature / Career Tracks ka section agle step me
// on karna ho to unka `show` true kar do — data (HUB_PRODUCTS) ready hai.
const HUB_SECTIONS = [
  {
    id: "hub-product",
    show: true,
    groups: ["Collaboration", "Business Hubs", "Security & Monitoring"],
    title: "ILM ORA Products",
    subtitle: "Collaboration, business hubs and security — pick a product, preview it and open it with one click.",
  },
  {
    id: "hub-feature",
    show: false,
    groups: ["Tools"],
    title: "ILM ORA Features",
    subtitle: "Pick a tool, preview its features and open it with one click.",
  },
  {
    id: "hub-career",
    show: false,
    groups: ["Growth & Life Skills"],
    title: "ILM ORA Career Tracks & Growth",
    subtitle: "Build personality, life skills, future thinking and storytelling.",
  },
];

function ProductHubSection({ navigate, groups, sectionId, title, subtitle }) {
  const [activeProduct, setActiveProduct] = useState(0);
  const [activeFeature, setActiveFeature] = useState(0);
  const [paused, setPaused] = useState(false);
  const [mode, setMode] = useState("preview"); // "preview" | "video"

  const products = HUB_PRODUCTS.filter((p) => groups.includes(p.group));

  const product = products[activeProduct];
  const feature = product.features[activeFeature] || product.features[0];
  const accent = product.color;
  const showVideo = mode === "video" && !!product.video;

  const selectProduct = (i) => {
    setActiveProduct(i);
    setActiveFeature(0);
  };

  // Product badalne par hamesha preview mode se shuru
  useEffect(() => {
    setMode("preview");
  }, [activeProduct]);

  // Section sirf tab rotate hoga jab screen par dikh raha ho
  const hubRef = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = hubRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Auto-rotate: features pehle, last feature ke baad agla product.
  // Calendry tab me (jisme apna showcase hai) 12s baad agla product.
  // Demo video dekhte waqt rotate nahi hoga.
  useEffect(() => {
    if (paused || !inView || showVideo) return;
    const isCalendar = product.key === "calendar";
    const delay = isCalendar ? 12000 : 3500;
    const t = setTimeout(() => {
      if (document.hidden) return;
      if (isCalendar) {
        setActiveProduct((p) => (p + 1) % products.length);
        setActiveFeature(0);
        return;
      }
      if (activeFeature >= product.features.length - 1) {
        setActiveProduct((p) => (p + 1) % products.length);
        setActiveFeature(0);
      } else {
        setActiveFeature((p) => p + 1);
      }
    }, delay);
    return () => clearTimeout(t);
  }, [activeProduct, activeFeature, paused, inView, showVideo]);

  return (
    <section
      ref={hubRef}
      id={sectionId}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative py-3 sm:py-5 px-4 sm:px-6 scroll-mt-20 overflow-hidden bg-[#F8FAFC] dark:bg-black"
    >
      <style>{`
        @keyframes hubFade { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
        @keyframes hubPillIn { from { opacity: 0; transform: translateY(10px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
        .hub-pill { animation: hubPillIn 0.45s ease both; }
        @media (prefers-reduced-motion: reduce) { .hub-pill { animation: none; } }
      `}</style>

      <div className="text-center mb-2 sm:mb-3 relative left-1/2 -translate-x-1/2 w-screen max-w-none rounded-none border-y border-x-0 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm px-4 sm:px-6 py-2.5 overflow-hidden">
        <h2 className="text-base sm:text-xl md:text-2xl font-normal tracking-tight text-[#1E293B] dark:text-white truncate">
          Explore <span className="text-[#F97316]">{title}</span>
        </h2>
        <p className="mt-0.5 text-[11px] sm:text-sm text-slate-600 dark:text-slate-300 truncate">
          {subtitle}
        </p>
      </div>

      <div className="max-w-[1400px] mx-auto grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)_minmax(0,1.2fr)] xl:grid-cols-[270px_minmax(0,1fr)_minmax(0,1.35fr)] gap-3 lg:gap-5 xl:gap-6 items-start">
        {/* ── Left: grouped product navigation ── */}
        <div className="min-w-0">
          <div
            role="tablist"
            aria-label="ILM ORA products"
            className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {products.map((p, i) => {
              const isActive = activeProduct === i;
              const showGroup = i === 0 || products[i - 1].group !== p.group;
              return (
                <Fragment key={p.key}>
                  {showGroup && (
                    <span className="hidden lg:block px-2.5 pt-2.5 pb-0.5 text-[10px] font-bold tracking-widest uppercase text-slate-400 dark:text-slate-500">
                      {p.group}
                    </span>
                  )}
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-pressed={isActive}
                    onClick={() => selectProduct(i)}
                    className={`group flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left whitespace-nowrap flex-shrink-0 lg:w-full transition-all duration-300 cursor-pointer border-none ${
                      isActive
                        ? "bg-[#F97316] text-white shadow-md shadow-orange-500/30"
                        : "bg-transparent text-[#1E293B] dark:text-white hover:bg-[#F97316] hover:text-white hover:shadow-md hover:shadow-orange-500/30"
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-300 ${
                        isActive
                          ? "bg-white/25 text-white"
                          : "bg-gray-100 dark:bg-white/10 text-[#1E293B] dark:text-white group-hover:bg-white/25 group-hover:text-white"
                      }`}
                    >
                      <p.icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-semibold text-[13px] flex-1 truncate">{p.label}</span>
                    <ChevronRight className="w-4 h-4 opacity-60 hidden lg:block flex-shrink-0" />
                  </button>
                </Fragment>
              );
            })}
          </div>
        </div>

        {/* ── Middle: copy + feature chips + key capability + CTA ── */}
        <div
          key={product.key}
          className={`min-w-0 text-center lg:text-left lg:pt-6 ${
            product.key === "calendar" ? "hidden" : ""
          }`}
          style={{ animation: "hubFade 0.35s ease both" }}
        >
          <span
            className="inline-block rounded-full px-3 py-1 text-[10px] sm:text-[11px] font-bold tracking-wider mb-2"
            style={{ background: `${accent}1A`, color: accent }}
          >
            {product.badge}
          </span>

          <h2 className="w-full rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm px-3 py-2 text-sm sm:text-base font-normal tracking-tight text-[#1E293B] dark:text-white leading-snug mb-2 truncate">
            {product.line1} <span className="text-[#F97316]">{product.line2}</span>
          </h2>

          <p className="w-full rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm px-3 py-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-3 leading-snug">
            {product.desc}
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5 mb-3">
            {product.features.map((f, i) => (
              <button
                type="button"
                key={f.label}
                onClick={() => setActiveFeature(i)}
                aria-pressed={activeFeature === i}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border transition-all duration-300 cursor-pointer ${
                  activeFeature === i
                    ? "bg-[#F97316] text-white border-[#F97316] shadow-md shadow-orange-500/30"
                    : "bg-white dark:bg-white/10 text-[#1E293B] dark:text-white border-gray-100 dark:border-white/15 hover:border-[#F97316]/40"
                }`}
              >
                <f.icon className={`w-3.5 h-3.5 ${activeFeature === i ? "text-white" : ""}`} />
                {f.label}
              </button>
            ))}
          </div>

          {/* Key capability — active feature ka short overview */}
          <div
            key={`${product.key}-${activeFeature}`}
            aria-live="polite"
            className="w-full flex items-start gap-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm px-3 py-2.5 mb-3 text-left"
            style={{ animation: "hubFade 0.3s ease both" }}
          >
            <span
              className="mt-0.5 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ background: accent, color: "#fff" }}
            >
              <Check className="w-3 h-3" strokeWidth={3} />
            </span>
            <span className="min-w-0">
              <span className="block text-xs sm:text-sm font-semibold text-[#1E293B] dark:text-white">
                {feature.label}
              </span>
              <span className="block mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-snug">
                {feature.desc}
              </span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate(product.to)}
            className="inline-flex items-center justify-center gap-1.5 bg-[#F97316] text-white font-semibold px-4 py-2 rounded-lg text-xs sm:text-sm whitespace-nowrap hover:bg-[#EA580C] transition-all hover:scale-105 shadow-md shadow-orange-500/30"
          >
            {product.cta} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* ── Calendar showcase (sirf Calendry tab me) ── */}
        {product.key === "calendar" && (
          <div className="lg:col-span-2 min-w-0">
            <CalendarShowcase onLearnMore={() => navigate(product.to)} />
          </div>
        )}

        {/* ── Right: preview / demo video + dots ── */}
        <div className={`min-w-0 ${product.key === "calendar" ? "hidden" : ""}`}>
          {product.video && (
            <div className="flex items-center justify-center gap-1.5 mb-3">
              {[
                { id: "preview", label: "Preview" },
                { id: "video", label: "Demo video" },
              ].map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  aria-pressed={mode === m.id}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition-colors ${
                    mode === m.id
                      ? "bg-[#F97316] text-white border-[#F97316]"
                      : "bg-white dark:bg-white/10 text-[#1E293B] dark:text-white border-gray-200 dark:border-white/15"
                  }`}
                >
                  {m.id === "video" && <Play className="w-3 h-3" fill="currentColor" />}
                  {m.label}
                </button>
              ))}
            </div>
          )}

          {showVideo ? (
            <HubVideo
              key={product.key}
              src={product.video.src}
              poster={product.video.poster}
              title={product.label}
              accent={accent}
            />
          ) : (
                        <div
              onClick={() =>
                setActiveFeature((p) => (p + 1) % product.features.length)
              }
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              className="relative cursor-pointer select-none"
            >
              {feature.img ? (
                <img
                  key={`${product.key}-${activeFeature}`}
                  src={feature.img.src || feature.img}
                  alt={`${product.label} — ${feature.label}`}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-auto max-w-[520px] mx-auto rounded-2xl shadow-2xl"
                  style={{ animation: "hubFade 0.35s ease both" }}
                />
              ) : product.key === "storyline" ? (
                <StorylinePreview key={`${product.key}-${activeFeature}`} index={activeFeature} />
              ) : product.key === "personality" ? (
                <PersonalityPreview key={`${product.key}-${activeFeature}`} index={activeFeature} />
              ) : (
                <ProductMockPreview
                  key={`${product.key}-${activeFeature}`}
                  product={product}
                  activeFeature={activeFeature}
                />
              )}

              <span
                key={`pill-${product.key}-${activeFeature}`}
                className="hub-pill pointer-events-none absolute left-1 sm:-left-3 top-4 inline-flex items-center gap-2 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-lg px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-[#1E293B] dark:text-white"
              >
                <feature.icon className="w-3.5 h-3.5" style={{ color: accent }} />
                {feature.label}
              </span>
            </div>
          )}

          <div className="flex items-center justify-center gap-2 mt-3">
            {product.features.map((f, i) => (
              <button
                type="button"
                key={f.label}
                onClick={() => setActiveFeature(i)}
                aria-label={`Show ${f.label}`}
                style={{
                  width: activeFeature === i ? "28px" : "10px",
                  height: "10px",
                  borderRadius: "9999px",
                  background: activeFeature === i ? "#F97316" : "rgba(100,116,139,0.35)",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                  transition: "width 0.35s ease, background 0.35s ease",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// WorkshopsShowcase — "Explore ILM ORA Workshops" (5 steps, code-drawn screens)
// Koi image/video import nahi. Mk* helpers aur MOCK_CSS upar already defined hain.
// ─────────────────────────────────────────────────────────────────────────────
const WORKSHOPS_ROUTE = "/Ilmora-workshops"; // apna real workshops route

function WkCatalog({ a }) {
  const cats = ["All", "AI", "Development", "Design", "Security"];
  const items = [
    ["Build AI agents from scratch", "AI", "Live", "₹2,999", "#F97316"],
    ["Prompt engineering masterclass", "AI", "Free", "Free", "#16A34A"],
    ["Full-stack web apps launchpad", "Development", "Live", "₹3,499", "#F97316"],
  ];
  return (
    <div className="flex h-full flex-col gap-2">
      <MkHead title="Explore workshops"><MkSearch t="Search by title or topic" /></MkHead>
      <div className="flex gap-1.5 overflow-hidden">
        {cats.map((c, i) => (
          <span key={c} className="mk-a whitespace-nowrap rounded-full border px-2 py-0.5 text-[9px] font-semibold" style={{ ...mkIn(i), ...(i === 1 ? { background: a, borderColor: a, color: "#fff" } : { borderColor: "#E2E8F0", color: "#64748B" }) }}>{c}</span>
        ))}
      </div>
      <div className="grid flex-1 grid-cols-3 content-start gap-2">
        {items.map((it, i) => (
          <div key={it[0]} className="mk-a overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm" style={mkIn(i + 2)}>
            <div className="h-12" style={{ background: `linear-gradient(135deg, ${a}33, #0F172A)` }} />
            <div className="p-2">
              <div className="mb-1 flex items-center justify-between"><span className="text-[8px] font-bold" style={{ color: a }}>{it[1]}</span><MkPill t={it[2]} c={it[4]} /></div>
              <div className="line-clamp-2 text-[10px] font-bold leading-snug text-slate-800">{it[0]}</div>
              <div className="mt-1.5 flex items-center justify-between"><span className="text-[10px] font-bold text-slate-800">{it[3]}</span><span className="text-[8px] text-slate-400">View details</span></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WkRegister({ a }) {
  return (
    <div className="grid h-full grid-cols-5 gap-2">
      <MkCard i={0} className="col-span-2" title="Full-stack web apps launchpad">
        <div className="space-y-1.5 text-[9px] text-slate-500">
          <div className="flex items-center gap-1.5"><Users className="h-3 w-3" style={{ color: a }} />Live online session</div>
          <div className="flex items-center gap-1.5"><Clock className="h-3 w-3" style={{ color: a }} />3h · Intermediate</div>
          <div className="flex items-center gap-1.5"><Award className="h-3 w-3" style={{ color: a }} />Certificate included</div>
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-2"><span className="text-[9px] text-slate-400">1 seat</span><span className="text-sm font-bold text-slate-800">₹3,499</span></div>
      </MkCard>
      <MkCard i={1} className="col-span-3" title="Enter your email" right="Step 1 of 2">
        <div className="space-y-2">
          <div className="rounded-lg border px-2 py-1.5 text-[10px] text-slate-700" style={{ borderColor: a }}>aarav@example.com</div>
          <div className="rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] text-slate-400">Full name</div>
          <div className="rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] text-slate-400">Mobile number</div>
          <div className="rounded-lg py-1.5 text-center text-[10px] font-semibold text-white" style={{ background: a }}>Continue</div>
        </div>
      </MkCard>
    </div>
  );
}

function WkLive({ a }) {
  const agenda = [["Welcome and setup", true], ["Core patterns", true], ["Hands-on build", false], ["Review and Q&A", false]];
  return (
    <div className="grid h-full grid-cols-5 gap-2">
      <div className="col-span-3 grid grid-cols-2 overflow-hidden rounded-xl bg-[#0F172A] shadow-sm">
        <div className="relative flex flex-col items-center justify-center border-r border-white/10">
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/40 px-1.5 py-0.5 text-[8px] font-bold text-white"><i className="mk-a h-1.5 w-1.5 rounded-full bg-red-500" style={{ animation: "mockPulse 1.4s ease infinite" }} />LIVE</span>
          <MkAvatar n="Shareef" c={a} s={36} />
          <span className="absolute bottom-2 left-2 text-[8px] text-white/80">Instructor</span>
        </div>
        <div className="relative flex flex-col items-center justify-center">
          <MkAvatar n="Aarav Mehta" c="#8B5CF6" s={36} />
          <span className="absolute bottom-2 left-2 text-[8px] text-white/80">You</span>
        </div>
      </div>
      <MkCard i={1} className="col-span-2" title="Session agenda" right="Live">
        <div className="space-y-2">
          {agenda.map((x, i) => (
            <div key={x[0]} className="mk-a flex items-center gap-1.5" style={mkIn(i + 1)}>
              <MkCheck done={x[1]} c={a} />
              <span className="truncate text-[9px] text-slate-600">{x[0]}</span>
            </div>
          ))}
        </div>
        <div className="mt-auto rounded-lg bg-slate-50 px-2 py-1 text-[8px] text-slate-500">Ask your question in the live Q&A…</div>
      </MkCard>
    </div>
  );
}

function WkBuild({ a }) {
  const tasks = [["Console app", true], ["OOP design", true], ["GitHub repo", true], ["REST API", false], ["Database schema", false], ["Postman collection", false]];
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="grid grid-cols-3 gap-2">
        <MkStat i={0} label="Projects" value="10+" delta="Built live" color={a} />
        <MkStat i={1} label="Live days" value="Sat · Sun" delta="Weekend builds" color="#16A34A" />
        <MkStat i={2} label="Self-paced" value="Mon–Fri" delta="2–3 hrs a day" color="#F59E0B" />
      </div>
      <MkCard i={3} className="flex-1" title="Your project checklist" right="3 / 6 done">
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          {tasks.map((t) => (
            <div key={t[0]} className="flex items-center gap-1.5"><MkCheck done={t[1]} c={a} /><span className="truncate text-[9px] text-slate-600" style={t[1] ? { textDecoration: "line-through", color: "#94A3B8" } : undefined}>{t[0]}</span></div>
          ))}
        </div>
        <div className="mt-auto pt-2"><MkBar v={50} c={a} /></div>
      </MkCard>
    </div>
  );
}

function WkCert({ a }) {
  const qr = Array.from({ length: 49 }, (_, i) => (i * 7 + (i % 5) * 3) % 3 !== 0);
  return (
    <div className="flex h-full items-center justify-center">
      <div className="mk-a w-full max-w-[330px] rounded-xl border-2 bg-white p-3 text-center shadow-md" style={{ borderColor: a, ...mkIn(0) }}>
        <div className="text-[8px] uppercase tracking-widest text-slate-400">Certificate of completion</div>
        <div className="mt-1 text-sm font-bold text-slate-800">Java Full-Stack Workshop</div>
        <div className="text-[10px] text-slate-500">awarded to <b className="text-slate-800">Aarav Mehta</b></div>
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-left">
          <div>
            <div className="text-[8px] text-slate-400">Certificate ID</div>
            <div className="font-mono text-[9px] font-bold text-slate-700">ILM-XXXXXX</div>
            <MkPill t="Verified credential" c="#16A34A" />
          </div>
          <div className="grid grid-cols-7 gap-px rounded bg-white p-0.5">
            {qr.map((on, i) => <i key={i} className="h-1.5 w-1.5" style={{ background: on ? "#0F172A" : "#F1F5F9" }} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

const WK_STEPS = [
  {
    label: "Explore", title: "Find a workshop", short: "Search by topic, level, price or date.",
    color: "#8B5CF6", icon: Search, Screen: WkCatalog,
    crumb: "Workshops · Explore", pill: "Browse workshops", toast: "22+ workshops available",
    heading: "Find the right workshop in minutes.",
    lead: "Browse live and on-demand workshops across AI, development, design, business, security and more. Every card shows the instructor, format, duration and seats left.",
    points: [
      ["Search and filter", "By topic, level, price, or upcoming dates."],
      ["Live or on-demand", "Join a session with the instructor, or watch whenever it suits you."],
      ["Free and paid options", "Start with a free session, move to a bootcamp when ready."],
    ],
  },
  {
    label: "Register", title: "Reserve your seat", short: "Sign up with just your email.",
    color: "#F59E0B", icon: ClipboardList, Screen: WkRegister,
    crumb: "Workshops · Register", pill: "Quick registration", toast: "Seat reserved",
    heading: "Register in about a minute.",
    lead: "Enter your email, confirm your details and your seat is saved to My learning. Your join link or recordings unlock there after you enrol.",
    points: [
      ["No long forms", "Email, name and mobile number are all we ask for."],
      ["Saved to My learning", "Join links, recordings and certificates stay in one place."],
      ["Reminders", "Get notified before your live session starts."],
    ],
  },
  {
    label: "Learn live", title: "Live sessions", short: "Learn with working instructors.",
    color: "#EF4444", icon: Video, Screen: WkLive,
    crumb: "Live session · Hands-on build", pill: "Live with your instructor", toast: "Session recording on",
    heading: "Learn live, ask in real time.",
    lead: "Join the session with your instructor, follow a clear agenda and get your questions answered as you build. Missed it? Recordings appear in My learning.",
    points: [
      ["Live Q&A", "Ask your own questions during the session."],
      ["Clear agenda", "Setup, core ideas, hands-on build, then review."],
      ["Recordings and notes", "Rewatch the session after you register."],
    ],
  },
  {
    label: "Build", title: "Real projects", short: "10+ projects across the programme.",
    color: "#16A34A", icon: Code2, Screen: WkBuild,
    crumb: "My learning · Projects", pill: "Build, don't just watch", toast: "Project completed",
    heading: "Build something you can show.",
    lead: "Weekend live build days, self-paced lessons from Monday to Friday and a capstone you deploy and present. Leave with working output and a GitHub profile.",
    points: [
      ["Live build days", "Saturday and Sunday sessions with your instructor."],
      ["Self-paced in between", "2 to 3 hours a day, on your schedule."],
      ["Capstone and deploy", "A full-stack project with a live link to share."],
    ],
  },
  {
    label: "Certify", title: "Get certified", short: "Verified certificate with QR.",
    color: "#06B6D4", icon: Award, Screen: WkCert,
    crumb: "My learning · Certificate", pill: "Verified by ILM ORA", toast: "Certificate issued",
    heading: "Your skills, on record.",
    lead: "Once your completion is confirmed by your instructor, you receive an ILM ORA certificate with a unique ID and QR code that anyone can check online.",
    points: [
      ["Unique certificate ID", "Every certificate can be traced to your record."],
      ["QR verification", "Employers verify it in seconds."],
      ["Share anywhere", "Add it to LinkedIn or your resume."],
    ],
  },
];

function WorkshopsShowcase({ navigate }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const ref = useRef(null);
  const step = WK_STEPS[active];
  const Screen = step.Screen;
  const accent = "#F97316";

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) { setInView(true); return; }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !inView) return;
    const t = setTimeout(() => {
      if (document.hidden) return;
      setActive((p) => (p + 1) % WK_STEPS.length);
    }, 5000);
    return () => clearTimeout(t);
  }, [active, paused, inView]);

  return (
    <section
      ref={ref}
      id="workshops-hub"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative py-3 sm:py-5 px-4 sm:px-6 scroll-mt-20 overflow-hidden bg-[#F8FAFC] dark:bg-black"
    >
      <style>{MOCK_CSS}{`@keyframes wkFade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}`}</style>

      {/* Heading strip */}
      <div className="text-center mb-3 relative left-1/2 -translate-x-1/2 w-screen max-w-none rounded-none border-y border-x-0 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm px-4 sm:px-6 py-2.5 overflow-hidden">
        <h2 className="text-base sm:text-xl md:text-2xl font-normal tracking-tight text-[#1E293B] dark:text-white truncate">
          Explore <span className="text-[#F97316]">ILM ORA Workshops</span>
        </h2>
        <p className="mt-0.5 text-[11px] sm:text-sm text-slate-600 dark:text-slate-300 truncate">
          From finding a workshop to holding a verified certificate — five simple steps.
        </p>
      </div>

      <div className="max-w-[1400px] mx-auto">
        {/* Top: 5 step cards */}
        <div role="tablist" aria-label="Workshop journey" className="grid grid-cols-2 md:grid-cols-5 gap-2 sm:gap-3 mb-4 sm:mb-5">
          {WK_STEPS.map((s, i) => {
            const on = i === active;
            return (
              <button
                key={s.label}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setActive(i)}
                style={{ borderTopColor: s.color }}
                className={`text-left rounded-xl border-t-[3px] px-3 py-2.5 transition-all duration-300 cursor-pointer border-x-0 border-b-0 ${
                  on
                    ? "bg-white dark:bg-gray-900 shadow-lg -translate-y-0.5"
                    : "bg-white/60 dark:bg-white/5 hover:bg-white dark:hover:bg-gray-900 shadow-sm"
                } ${i === WK_STEPS.length - 1 ? "col-span-2 md:col-span-1" : ""}`}
              >
                <span className="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{s.label}</span><span>{i + 1}</span>
                </span>
                <span className="mt-1 block text-sm sm:text-base font-semibold" style={{ color: on ? "#F97316" : undefined }}>
                  <span className={on ? "" : "text-[#1E293B] dark:text-white"}>{s.title}</span>
                </span>
                <span className="mt-0.5 block text-[10px] sm:text-xs leading-snug text-slate-500 dark:text-slate-400 line-clamp-2">{s.short}</span>
              </button>
            );
          })}
        </div>

        {/* Bottom: left mock window, right copy */}
        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-5 lg:gap-8 items-center">
          <div className="min-w-0 rounded-2xl bg-gradient-to-br from-orange-50 via-white to-slate-100 dark:from-white/5 dark:via-gray-900 dark:to-gray-900 p-4 sm:p-6 border border-gray-100 dark:border-gray-800">
            <div key={`win-${active}`} className="relative" style={{ animation: "wkFade 0.4s ease both" }}>
              <div className="overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-2xl">
                <div className="flex items-center gap-1.5 bg-white px-3 py-2 border-b border-slate-100">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />
                  <span className="ml-2 truncate text-[10px] text-slate-500">{step.crumb}</span>
                </div>
                <div className="relative h-[260px] sm:h-[300px] overflow-hidden bg-slate-50 p-2.5 sm:p-3 text-slate-800">
                  <Screen a={accent} />
                  <svg viewBox="0 0 16 16" className="mk-a pointer-events-none absolute z-10 h-4 w-4 drop-shadow" style={{ left: "72%", top: "58%", animation: "mockCursor 7s ease-in-out 1s infinite" }}>
                    <path d="M2 1l11 6-5 1.5L6 14z" fill="#0F172A" stroke="#fff" strokeWidth="1" />
                  </svg>
                </div>
              </div>

              <span className="pointer-events-none absolute left-1 sm:-left-3 top-4 inline-flex items-center gap-2 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-lg px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-[#1E293B] dark:text-white">
                <step.icon className="w-3.5 h-3.5" style={{ color: step.color }} />
                {step.pill}
              </span>
              <span className="hub-pill pointer-events-none absolute -bottom-3 right-2 sm:-right-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-800 shadow-xl">
                <span className="flex h-4 w-4 items-center justify-center rounded-full text-white" style={{ background: step.color }}>
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
                {step.toast}
              </span>
            </div>
          </div>

          <div key={`copy-${active}`} className="min-w-0" style={{ animation: "wkFade 0.4s ease both" }}>
            <h3 className="text-xl sm:text-2xl lg:text-3xl font-semibold leading-tight tracking-tight text-[#1E293B] dark:text-white">
              {step.heading}
            </h3>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">{step.lead}</p>

            <ul className="mt-4 divide-y divide-gray-200 dark:divide-white/10 border-t border-gray-200 dark:border-white/10">
              {step.points.map(([t, d]) => (
                <li key={t} className="flex items-start gap-3 py-3">
                  <Check className="w-4 h-4 mt-1 flex-shrink-0 text-[#16A34A]" strokeWidth={3} />
                  <span>
                    <span className="block text-sm sm:text-base font-semibold text-[#1E293B] dark:text-white">{t}</span>
                    <span className="block mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-snug">{d}</span>
                  </span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => navigate(WORKSHOPS_ROUTE)}
              className="mt-4 inline-flex items-center justify-center gap-1.5 bg-[#F97316] text-white font-semibold px-4 py-2 rounded-lg text-xs sm:text-sm whitespace-nowrap hover:bg-[#EA580C] transition-all hover:scale-105 shadow-md shadow-orange-500/30"
            >
              Explore Workshops <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

const getCategoryIcon = (name = "") => {
  const n = name.toLowerCase();
  if (/full\s?stack|web/.test(n)) return Layers;
  if (/data|analytic/.test(n)) return BarChart3;
  if (/\bai\b|machine|\bml\b/.test(n)) return Bot;
  if (/cloud/.test(n)) return Cloud;
  if (/mobile|android|ios/.test(n)) return Smartphone;
  if (/devops|tool/.test(n)) return Settings;
  if (/security|cyber/.test(n)) return Shield;
  if (/design|ux|ui/.test(n)) return PenTool;
  if (/program|code|develop/.test(n)) return Code2;
  return BookOpen;
};
// ─────────────────────────────────────────────────────────────────────────────
// Hero "pill" mode — video shrinks into an oval and floating UI cards fly in.
// ─────────────────────────────────────────────────────────────────────────────
function HeroFloat({ show, from = "left", delay = 0, bob = 0, className = "", children }) {
  const off = {
    left: "translate3d(-70px,0,0) scale(.96)",
    right: "translate3d(70px,0,0) scale(.96)",
    up: "translate3d(0,-40px,0) scale(.96)",
    down: "translate3d(0,40px,0) scale(.96)",
    zoom: "scale(.7)",
  }[from];
  const d = show ? delay : 0;
  return (
    <div
      className={`absolute ${className}`}
      style={{
        opacity: show ? 1 : 0,
        transform: show ? "none" : off,
        transition: `opacity .55s ease ${d}ms, transform .85s cubic-bezier(.22,1,.36,1) ${d}ms`,
        willChange: "transform, opacity",
      }}
    >
      <div className="hx-bob" style={{ animationDelay: `${bob}s` }}>
        {children}
      </div>
    </div>
  );
}

const HX_PANEL =
  "rounded-xl bg-white text-[#1E293B] border border-[#F97316]/40 shadow-[0_12px_30px_rgba(15,23,42,0.18)]";
const HX_BARS = [8, 14, 22, 12, 18, 24, 10, 20, 14, 22, 9, 16, 24, 12, 18, 10];

function HeroFloatingCards({ show }) {
  return (
    <>
      <style>{`
        .hx-media { clip-path: inset(0% 0% 0% 0% round 0px); transition: clip-path 1s cubic-bezier(.65,0,.35,1); will-change: clip-path; }
        .hx-media[data-pill="1"] { clip-path: inset(10% 14% 10% 14% round 260px); }
        @media (max-width: 639px) { .hx-media[data-pill="1"] { clip-path: inset(24% 4% 24% 4% round 260px); } }
        @keyframes hxBob { 0%,100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-8px) rotate(.4deg); } }
        @keyframes hxBar { 0%,100% { transform: scaleY(.3); } 50% { transform: scaleY(1); } }
        .hx-bob { animation: hxBob 4.5s ease-in-out infinite; }
        .hx-bar { width: 3px; border-radius: 3px; background: #F97316; transform-origin: center; animation: hxBar 1s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { .hx-bob, .hx-bar { animation: none !important; } }
      `}</style>

           <div className="pointer-events-none absolute inset-0 z-10 block" aria-hidden="true">
        {/* AI Companion */}
        <HeroFloat show={show} from="left" delay={700} bob={0} className="left-2 top-[14%] w-[150px] md:left-[7%] md:top-[24%] md:w-[230px]">
          <div className={`${HX_PANEL} p-2 md:p-3`}>
            <div className="flex items-center gap-1.5 md:gap-2 mb-1 md:mb-1.5">
              <span className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-[#F97316]/15 flex items-center justify-center">
                <Bot className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" />
              </span>
              <span className="text-[11px] md:text-[12px] font-bold">AI Companion</span>
              <span className="relative ml-auto flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
              </span>
            </div>
            <p className="text-[9.5px] md:text-[11px] leading-snug text-slate-600 line-clamp-2 md:line-clamp-none">
              Here’s your recap. I’ll summarise today’s class and plan your next steps.
            </p>
          </div>
        </HeroFloat>

        {/* Mentor Copilot */}
        <HeroFloat show={show} from="right" delay={850} bob={0.6} className="right-2 top-[21%] w-[138px] md:right-[9%] md:top-[17%] md:w-[215px]">
          <div className={`${HX_PANEL} p-2 md:p-3`}>
            <div className="flex items-center gap-1.5 md:gap-2">
              <span className="text-[11px] md:text-[12px] font-bold flex items-center gap-1 md:gap-1.5">
                <Sparkles className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" /> Mentor Copilot
              </span>
              <span
                className="ml-auto w-5 h-5 md:w-7 md:h-7 rounded-full flex items-center justify-center text-[8px] md:text-[10px] font-bold"
                style={{ background: "linear-gradient(135deg,#FFE8A3,#FFC7B8)" }}
              >
                MR
              </span>
            </div>
            <div className="mt-1.5 md:mt-2 flex items-center gap-1 md:gap-1.5 rounded-lg bg-slate-100 px-1.5 md:px-2 py-1 md:py-1.5 text-[8.5px] md:text-[10px] font-semibold text-slate-600">
              <FileText className="w-2.5 h-2.5 md:w-3 md:h-3 flex-shrink-0" /> <span className="truncate">REVIEW PROJECT FEEDBACK</span>
            </div>
          </div>
        </HeroFloat>

        {/* Class booked */}
        <HeroFloat show={show} from="right" delay={1050} bob={1.1} className="right-3 top-[46%] md:right-[17%] md:top-[40%]">
          <div className={`${HX_PANEL} px-2 py-1 md:px-3 md:py-1.5 flex items-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] font-semibold`}>
            <CalendarClock className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" /> Class booked
          </div>
        </HeroFloat>

        {/* Certificate issued */}
        <HeroFloat show={show} from="right" delay={1200} bob={1.6} className="right-8 top-[54%] md:right-[10%] md:top-[49%]">
          <div className={`${HX_PANEL} px-2 py-1 md:px-3 md:py-1.5 flex items-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] font-semibold`}>
            <Award className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" /> Certificate issued
          </div>
        </HeroFloat>

        {/* Live Notes */}
        <HeroFloat show={show} from="left" delay={1000} bob={0.9} className="left-2 bottom-[22%] w-[150px] md:left-[10%] md:bottom-[24%] md:w-[250px]">
          <div className={`${HX_PANEL} p-2 md:p-3`}>
            <div className="flex items-center gap-1.5 md:gap-2 mb-0.5 md:mb-1">
              <Mic className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" />
              <span className="text-[11px] md:text-[12px] font-bold">Live Notes</span>
            </div>
            <p className="text-[9.5px] md:text-[11px] leading-snug text-slate-600 line-clamp-2 md:line-clamp-none">
              Transcribing your session and tagging key moments…
            </p>
          </div>
        </HeroFloat>

        {/* Waveform + Improving */}
        <HeroFloat show={show} from="down" delay={1300} bob={0.3} className="right-2 bottom-[12%] md:right-[20%] md:bottom-[17%]">
          <div className="flex items-center gap-1.5 md:gap-3">
            <div className={`${HX_PANEL} px-2 md:px-3 py-1.5 md:py-2 flex items-center gap-[2px] md:gap-[3px] h-[28px] md:h-[34px]`}>
              {HX_BARS.map((h, i) => (
                <span
                  key={i}
                  className={`hx-bar ${i > 9 ? "hidden md:block" : ""}`}
                  style={{ height: h, animationDelay: `${i * 0.07}s` }}
                />
              ))}
            </div>
            <span className="inline-flex items-center gap-1 md:gap-1.5 rounded-lg bg-[#16a34a] text-white text-[10px] md:text-[11px] font-semibold px-2 py-1.5 md:px-3 md:py-2 shadow-lg">
              <TrendingUp className="w-3 h-3 md:w-3.5 md:h-3.5" /> Improving
            </span>
          </div>
        </HeroFloat>

        {/* Notes saved */}
        <HeroFloat show={show} from="up" delay={1450} bob={1.4} className="left-6 bottom-[13%] md:left-[17%] md:bottom-[13%]">
          <div className={`${HX_PANEL} px-2 py-1 md:px-3 md:py-1.5 flex items-center gap-1 md:gap-1.5 text-[10px] md:text-[11px] font-semibold`}>
            <Zap className="w-3 h-3 md:w-3.5 md:h-3.5 text-[#F97316]" /> Notes saved
          </div>
        </HeroFloat>
      </div>
    </>
  );
}
function HeroRollText({ text, className = "", gradient = "", delay = 0 }) {
  const [shown, setShown] = useState(text);
  const [leaving, setLeaving] = useState(null);

  // text changed → old text starts leaving, new text takes its place (same render)
  if (text !== shown) {
    setLeaving(shown);
    setShown(text);
  }

  useEffect(() => {
    if (leaving === null) return;
    const t = setTimeout(() => setLeaving(null), 600 + delay);
    return () => clearTimeout(t);
  }, [leaving, delay]);

  const changing = leaving !== null;

  return (
    <span
      className={`hero-roll relative block overflow-hidden ${className}`}
      // room for descenders (g, y, j) so the clip never cuts them
      style={{ paddingBottom: "0.22em", marginBottom: "-0.22em" }}
    >
      {changing && (
        <span
          key={`out-${leaving}`}
          aria-hidden="true"
          className={`absolute left-0 top-0 inline-block whitespace-nowrap ${gradient}`}
          style={{ animation: `heroRollOut 0.3s cubic-bezier(.5,0,.75,0) ${delay}ms both` }}
        >
          {leaving}
        </span>
      )}
      <span
        key={`in-${shown}`}
        className={`inline-block whitespace-nowrap ${gradient}`}
        style={{ animation: `heroRollIn 0.45s cubic-bezier(.2,.8,.2,1) ${changing ? delay + 250 : 0}ms both` }}
      >
        {shown}
      </span>
    </span>
  );
}

export default function LMSHomepage({ theme, toggleTheme }) {
  const [activeTab, setActiveTab] = useState("product");
  const [featuredPrograms, setFeaturedPrograms] = useState({});
  const [programsLoading, setProgramsLoading] = useState(true);
  const [wishlist, setWishlist] = useState(new Set());
  // UI-only: which course-card descriptions are expanded via "Read More".
  // Presentational state only — no data-fetching or business logic.
  const [expandedDescriptions, setExpandedDescriptions] = useState(new Set());

  // ── Mentors (testimonials) — now backend-connected ──
  const [testimonials, setTestimonials] = useState([]);

  // ── Top Global Companies — now backend-connected ──
  const [companyData, setCompanyData] = useState(null);
  const [companiesLoading, setCompaniesLoading] = useState(true);

  const [user, setUser] = useState(null);
  
  const [journey, setJourney] = useState("learner");

      const heroImages = [
    heroStudent,
    heroStudent2,
    heroStudent3,
    hero4,
    hero5,
    hero6,
    hero7,
    hero8,
  ];
  // object-position per image: mobile / desktop
  const heroPosMobile = ["center", "45% center", "16% center", "center", "center", "center", "center", "center"];
  const heroPosDesktop = ["center 3%", "center 20%", "center 9%", "center 25%", "center", "center 15%", "center 35%", "center 10%"];
  // Index = currentSlide + 1  ->  0: video, 1: student, 2: high-five, 3: team, 4-8: hero-4 to hero-8
  const heroTexts = [
    {
      line1: "Empower Your",
      line2: "Learning Journey",
      desc: "Master in-demand skills through AI-powered learning, live sessions, certifications, and expert-led programs designed for students, professionals, trainers, and organizations.",
    },
    {
      line1: "Your Skills Journey",
      line2: "Starts Here",
      desc: "Learn at your own pace with AI-powered courses, live classes, and certifications built for students ready to take the first step.",
    },
    {
      line1: "Celebrate Every",
      line2: "Career Win",
      desc: "From your first job to your next promotion, our programs and career support help you reach goals worth celebrating.",
    },
    {
      line1: "Learn Together",
      line2: "With Expert Mentors",
      desc: "Join small cohorts, get project reviews from industry mentors, and grow with a community that keeps you accountable.",
    },
    {
      line1: "Build Skills That",
      line2: "Get You Hired",
      desc: "Hands-on projects, live mentor feedback, and verified certificates that help you stand out and step confidently into your dream role.",
    },
    {
      line1: "Learn Anytime,",
      line2: "Anywhere",
      desc: "Access live classes, recorded sessions, and AI-powered study tools on any device, so learning fits around your schedule.",
    },
    {
      line1: "Grow With a",
      line2: "Community That Cares",
      desc: "Connect with peers, share ideas, and stay motivated together with a supportive network of learners and mentors.",
    },
    {
      line1: "Turn Knowledge Into",
      line2: "Real Results",
      desc: "Apply what you learn through real-world projects and assessments that prove your skills to top employers.",
    },
    {
      line1: "Your Future Career",
      line2: "Starts Today",
      desc: "Take the next step with expert-led programs, career support, and certifications designed to open new doors.",
    },
  ];

  // Slide-wise CTA buttons. Index = currentSlide + 1 (same order as heroTexts).
  // route   -> navigate(route)  (alag page)
  // section -> scroll to section (jab tak uska alag page nahi bana)
  // action  -> "signup" / "login" modal
  // Jis button ka page ban jaye, uske `section` ki jagah `route: "/your-page"` likh do.
  const heroCtas = [
    // 0: Empower Your Learning Journey
    [
      { label: "Explore Programs", route: "/all-courses" },
      { label: "For Trainers & Teams", section: "product-hub" },
    ],
    // 1: Your Skills Journey Starts Here
    [
      { label: "Start Learning Free", action: "signup" },
      { label: "Browse Courses", route: "/all-courses" },
    ],
    // 2: Celebrate Every Career Win
    [
      { label: "Get Career Support", section: "successstories" }, // TODO: career page route
      { label: "Meet Our Mentors", section: "mentors" }, // TODO: mentors page route
    ],
    // 3: Learn Together With Expert Mentors
    [
      { label: "Meet Your Mentors", section: "mentors" }, // TODO: mentors page route
      { label: "Join a Cohort", route: "/all-courses" },
    ],
    // 4: Build Skills That Get You Hired
    [
      { label: "View Job-Ready Programs", route: "/all-courses" },
      { label: "Career Support", section: "successstories" }, // TODO: career page route
    ],
    // 5: Learn Anytime, Anywhere
    [
      { label: "Try AI Companion", route: "/ai-companion" },
      { label: "Host Live Classes", section: "product-hub" },
    ],
    // 6: Grow With a Community That Cares
    [
      { label: "Join the Community", action: "signup" },
      { label: "Hear From Learners", section: "mentors" }, // TODO: mentors page route
    ],
    // 7: Turn Knowledge Into Real Results
    [
      { label: "See Success Stories", section: "successstories" }, // TODO: stories page route
      { label: "Explore Programs", route: "/all-courses" },
    ],
    // 8: Your Future Career Starts Today
    [
      { label: "Get Started", action: "signup" },
      { label: "Browse All Courses", route: "/all-courses" },
    ],
  ];
  // Featured Programs journey classification.
  // route -> navigate(route) | section -> scroll to section
  const journeyPanels = {
    learner: {
      label: "Learner",
      Icon: GraduationCap,
      title: "Learn job-ready skills from industry mentors",
      desc: "Pick a category, compare programs and start learning with live sessions, projects and verified certificates.",
      benefits: [
        { Icon: Target, text: "Project-based learning" },
        { Icon: Users, text: "Live mentor sessions" },
        { Icon: Award, text: "Verified certificates" },
      ],
            ctas: [
        { label: "See Student Dashboard", route: "/student-hub" },
      ],
    },
    trainer: {
      label: "Trainer",
      Icon: Video,
      title: "Run live classes and manage every batch in one place",
      desc: "Host sessions, control the room, share recordings and notes, and keep your batches organised.",
      benefits: [
        { Icon: Video, text: "Host live classes" },
        { Icon: Shield, text: "Host controls & dashboard" },
        { Icon: FileText, text: "Recordings & notes" },
      ],
            ctas: [
        { label: "See Trainer Dashboard", route: "/trainer-hub" },
      ],
    },
    org: {
      label: "Organization",
      Icon: Users,
      title: "Manage your team's learning and live sessions in one place",
      desc: "Organise batches, host live sessions and keep recordings and notes together in one admin dashboard for your whole team.",
      benefits: [
        { Icon: BarChart3, text: "Central admin dashboard" },
        { Icon: Shield, text: "Host controls" },
        { Icon: FileText, text: "Recordings & notes" },
      ],
      ctas: [
        { label: "See Admin Dashboard", route: "/manager-hub" },
       
        // TODO: demo/contact page ban jaye to yaha "Request Demo" route daal dena
      ],
    },
  };
  const [currentSlide, setCurrentSlide] = useState(0);
  // Perf: don't fetch the hero video until the browser is idle, so it never
  // competes with the LCP image/text for bandwidth on first paint.
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef(null);
  useEffect(() => {
    const idle =
      window.requestIdleCallback || ((cb) => setTimeout(cb, 0));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const id = idle(() => setVideoReady(true));
    return () => cancel(id);
  }, []);

  // Mobile browsers pause/skip autoplay on hidden or late-src videos, so force play
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !videoReady) return;
    v.muted = true;
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  }, [videoReady, currentSlide]);
  const carouselTimerRef = useRef(null);
  

  // ── Hero "pill" cycle: full-bleed video ⇄ oval video + floating cards ──
  const [heroPill, setHeroPill] = useState(false);
  const heroSectionRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let inView = true;
    const el = heroSectionRef.current;

    const io =
      el && "IntersectionObserver" in window
        ? new IntersectionObserver(
            ([e]) => {
              inView = e.isIntersecting;
            },
            { threshold: 0.3 }
          )
        : null;

    if (io) io.observe(el);

    let t;

    const schedule = (next) => {
      t = setTimeout(() => {
        if (document.hidden || !inView) return schedule(next);

        setHeroPill(next);
        schedule(!next);
      }, next ? 4200 : 5200);
    };

    schedule(true);

    return () => {
      clearTimeout(t);
      io && io.disconnect();
    };
  }, []);

 
  const navigate = useNavigate();

  // Start / Choose on a Featured program card: shared flow in services/landingIntent.js.
  // One batched "Coming soon" status call for every API card on the page (contract C).
  const { start: startLanding, busyId: startingLandingId } = useStartLanding({
    navigate,
    openLogin: openLoginModal,
  });
  const landingStatusOf = useLandingStatuses(
    Object.values(featuredPrograms)
      .flat()
      .filter((c) => c.fromApi)
      .map((c) => c.id),
  );

  const startCarouselTimer = () => {
    clearInterval(carouselTimerRef.current);
    carouselTimerRef.current = setInterval(() => {
      setCurrentSlide((prev) => {
        if (prev === -1) return 0;
        if (prev >= heroImages.length - 1) return -1;
        return prev + 1;
      });
    }, 3500);
  };

  useEffect(() => {
    startCarouselTimer();
    return () => clearInterval(carouselTimerRef.current);
  }, []);

  const goToSlide = (index) => {
    setCurrentSlide(index);
    startCarouselTimer();
  };

  /* ── Load real featured programs from the backend (courseService) ──
     Falls back to the static `courses` object below if the API call
     fails or returns no programs in any category. Includes the fuller
     backend field mapping: thumbnails, banners, instructor photos,
     LinkedIn, video URL, and only shows Published programs. */
  useEffect(() => {
    async function loadPrograms() {
      try {
        const { data } = await courseService.getFeaturedProgramsSummary();
        const grouped = {};

        data.forEach((p) => {
          const cat = (p.category || "Other").trim();

          if (!grouped[cat]) {
            grouped[cat] = [];
          }

          grouped[cat].push({
            id: p.id,
            title: p.title,
            instructor: p.instructorRole || p.instructorName,
            instructorFull: p.instructorName,
            instructorTitle: p.instructorRole || "",
            duration: `${p.durationWeeks} weeks`,
            students: p.studentsEnrolled,
            rating: p.rating,
            level: p.level,
            description: p.shortDescription,
            modules: [],
            price: `₹${Number(p.price).toLocaleString("en-IN")}`,
            thumbnailUrl: p.thumbnailUrl || "",
            bannerUrl: p.bannerUrl || "",
            instructorPhotoUrl: p.instructorPhotoUrl || "",
            instructorLinkedIn: p.instructorLinkedIn || "",
            videoUrl: p.videoUrl || "",
            highlights: [],
            learningOutcomes: [],
            totalLessons: p.lessons,
            projects: p.projects,
            syllabusWeeks: [],
            enrollmentUrl: p.enrollmentUrl || "",
            // id above is the FeaturedProgram id (courses.landing_course_id points to it);
            // the hard-coded fallback cards below have no such id, so they get no Start.
            fromApi: true,
            liveSessions: p.liveSessions ?? "—",
            // ── NEW: real badge flags from superadmin, plus discount pricing.
            // Falls back to undefined/false if the backend hasn't been
            // redeployed with the extended summary DTO yet, so this is safe
            // to ship ahead of the backend if needed. ──
            isFeatured: !!p.isFeatured,
            isTrending: !!p.isTrending,
            isBestseller: !!p.isBestseller,
            isPopular: !!p.isPopular,
            isRecommended: !!p.isRecommended,
            isComingSoon: !!p.isComingSoon,
            originalPrice: p.originalPrice
              ? `₹${Number(p.originalPrice).toLocaleString("en-IN")}`
              : "",
            discountPercent: p.discountPercent || 0,
          });
        });

        // Only use API data if we actually got programs
        const hasPrograms = Object.values(grouped).some(
          (arr) => arr.length > 0,
        );
        if (hasPrograms) {
          setFeaturedPrograms(grouped);

          const firstCategory = Object.keys(grouped)[0];

          if (firstCategory) {
            setActiveTab(firstCategory);
          }
        }
        // else featuredPrograms stays empty → fallback to hardcoded courses
      } catch (err) {
        console.error("Failed to load featured programs", err);
      } finally {
        setProgramsLoading(false);
      }
    }
    loadPrograms();
  }, []);

  /* ── Load real mentor feedback (testimonials) from the backend ── */
  useEffect(() => {
    async function loadMentorFeedback() {
      try {
        const { data } = await courseService.getActiveMentorFeedbacks();
        const mapped = data.map((m) => {
          console.log("Feedback:", m.feedbackMessage);

          return {
            name: m.candidateName,
            role: `${m.designation} @ ${m.company}`,
            text: m.feedbackMessage,
            image: m.profileImage || m.image || m.imageUrl || m.photo || null,
          };
        });
        setTestimonials(mapped);
      } catch (err) {
        console.error("Failed to load mentor feedback", err);
      }
    }
    loadMentorFeedback();
  }, []);

  /* ── Load real companies (tech / business partners + product ecosystem) ── */
  useEffect(() => {
    async function loadCompanies() {
      try {
        const { data } = await courseService.getActiveCompanies();
        setCompanyData(data);
      } catch (err) {
        console.error("Failed to load companies", err);
      } finally {
        setCompaniesLoading(false);
      }
    }
    loadCompanies();
  }, []);

  useEffect(() => {
    const userData = sessionStorage.getItem("user");
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch {
        sessionStorage.removeItem("user");
      }
    }
  }, []);

  

  useEffect(() => {
    const handler = (e) => {
      const { tab } = e.detail || {};
      if (tab) setActiveTab(tab);
    };
    window.addEventListener("mm-course-tab", handler);
    return () => window.removeEventListener("mm-course-tab", handler);
  }, []);

  const scrollToSection = (sectionId, tabName = null) => {
    if (window.location.pathname !== "/") {
      navigate("/");
      setTimeout(() => {
        if (tabName) setActiveTab(tabName);
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    } else {
      if (tabName) setActiveTab(tabName);
      document
        .getElementById(sectionId)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  

  /* ── Hidden subscriber-admin trigger (callable from elsewhere if needed) ── */
  const openNewsletterAdmin = () => {
    document.getElementById("newsletter-admin-trigger")?.click();
  };

  const courses = {
    product: [
      {
        id: 1,
        title: "Product Management Mastery",
        instructor: "Ex-Google PM",
        duration: "8 weeks",
        students: "2,500+",
        rating: 4.9,
        level: "Intermediate",
        description:
          "Master product lifecycle from ideation to launch. Learn roadmapping, prioritization, stakeholder management & metrics that matter.",
        modules: [
          "Discovery & Research",
          "Roadmapping",
          "Prioritization Frameworks",
          "Launch Strategy",
          "Metrics & Analytics",
        ],
        price: "₹49,000",
        highlights: [
          "Live sessions with Google PMs",
          "Real case studies",
          "1:1 mentorship",
          "Job referral support",
        ],
        liveSessions: 5,
        totalLessons: 81,
        projects: 3,
      },
      {
        id: 2,
        title: "Product Analytics",
        instructor: "Ex-Amazon",
        duration: "6 weeks",
        students: "1,800+",
        rating: 4.8,
        level: "Advanced",
        description:
          "Data-driven product decisions. Master A/B testing, cohort analysis, funnel optimization & retention strategies.",
        modules: [
          "SQL for Product Managers",
          "Experimentation",
          "Funnel Analysis",
          "Retention Metrics",
          "Customer Segmentation",
        ],
        price: "₹39,000",
        highlights: [
          "Amazon case studies",
          "Live SQL projects",
          "Advanced Mixpanel",
          "Retention frameworks",
        ],
        liveSessions: 4,
        totalLessons: 60,
        projects: 2,
      },
      {
        id: 3,
        title: "Product Strategy",
        instructor: "Ex-Meta",
        duration: "10 weeks",
        students: "2,100+",
        rating: 4.9,
        level: "Advanced",
        description:
          "Strategic frameworks for product success. Positioning, competitive analysis, growth strategies & portfolio management.",
        modules: [
          "Market Analysis",
          "Competitive Strategy",
          "Growth Playbooks",
          "Portfolio Management",
          "Pricing Strategy",
        ],
        price: "₹59,000",
        highlights: [
          "Meta growth case studies",
          "Strategy templates",
          "Live workshops",
          "Executive simulations",
        ],
        liveSessions: 6,
        totalLessons: 90,
        projects: 4,
      },
    ],
    design: [
      {
        id: 4,
        title: "UI/UX Design Bootcamp",
        instructor: "Ex-Airbnb Designer",
        duration: "12 weeks",
        students: "3,200+",
        rating: 5.0,
        level: "Beginner",
        description:
          "Complete UI/UX journey from research to prototype. Figma mastery, design systems & portfolio projects.",
        modules: [
          "User Research",
          "Wireframing",
          "Prototyping",
          "Design Systems",
          "Portfolio Building",
        ],
        price: "₹69,000",
        highlights: [
          "Airbnb case studies",
          "Figma certification",
          "Live design reviews",
          "Job ready portfolio",
        ],
        liveSessions: 8,
        totalLessons: 110,
        projects: 5,
      },
      {
        id: 5,
        title: "Design Systems",
        instructor: "Ex-Netflix",
        duration: "8 weeks",
        students: "1,500+",
        rating: 4.8,
        level: "Advanced",
        description:
          "Build scalable design systems like Netflix. Components, tokens, documentation & developer handoff.",
        modules: [
          "Component Libraries",
          "Design Tokens",
          "Documentation",
          "Dev Handoff",
          "Scale Patterns",
        ],
        price: "₹45,000",
        highlights: [
          "Netflix system breakdown",
          "Figma + Storybook",
          "Live system audits",
          "Enterprise patterns",
        ],
        liveSessions: 4,
        totalLessons: 70,
        projects: 3,
      },
      {
        id: 6,
        title: "User Research Pro",
        instructor: "Ex-Microsoft",
        duration: "6 weeks",
        students: "1,900+",
        rating: 4.7,
        level: "Intermediate",
        description:
          "Research methods that drive product decisions. Interviews, surveys, usability testing & synthesis.",
        modules: [
          "Interview Techniques",
          "Survey Design",
          "Usability Testing",
          "Synthesis Methods",
          "Stakeholder Reports",
        ],
        price: "₹35,000",
        highlights: [
          "Microsoft research frameworks",
          "Live user testing",
          "Report templates",
          "Stakeholder presentations",
        ],
        liveSessions: 3,
        totalLessons: 55,
        projects: 2,
      },
    ],
    growth: [
      {
        id: 7,
        title: "Growth Marketing",
        instructor: "Ex-Uber Growth",
        duration: "8 weeks",
        students: "2,800+",
        rating: 4.9,
        level: "Intermediate",
        description:
          "Growth loops, viral mechanics & acquisition strategies that scale businesses.",
        modules: [
          "Growth Frameworks",
          "Viral Loops",
          "Acquisition Channels",
          "Experimentation",
          "Scaling",
        ],
        price: "₹49,000",
        highlights: [
          "Uber growth case studies",
          "Live experiments",
          "Channel deep dives",
          "Scaling frameworks",
        ],
        liveSessions: 5,
        totalLessons: 75,
        projects: 3,
      },
      {
        id: 8,
        title: "SEO & Content Strategy",
        instructor: "Ex-Spotify",
        duration: "10 weeks",
        students: "2,300+",
        rating: 4.8,
        level: "Intermediate",
        description:
          "Organic growth mastery. Technical SEO, content systems & link building at scale.",
        modules: [
          "Technical SEO",
          "Content Systems",
          "Link Building",
          "Analytics",
          "Scaling Organic",
        ],
        price: "₹55,000",
        highlights: [
          "Spotify SEO case studies",
          "Live audits",
          "Content calendars",
          "Enterprise SEO",
        ],
        liveSessions: 5,
        totalLessons: 85,
        projects: 3,
      },
      {
        id: 9,
        title: "Performance Marketing",
        instructor: "Ex-Swiggy",
        duration: "8 weeks",
        students: "2,600+",
        rating: 4.9,
        level: "Advanced",
        description:
          "Paid acquisition at scale. Facebook, Google, creative testing & LTV optimization.",
        modules: [
          "Facebook Ads",
          "Google Ads",
          "Creative Strategy",
          "LTV Optimization",
          "Scaling",
        ],
        price: "₹47,000",
        highlights: [
          "Swiggy ad case studies",
          "Live campaign builds",
          "Creative testing",
          "ROAS frameworks",
        ],
        liveSessions: 5,
        totalLessons: 72,
        projects: 4,
      },
    ],
  };

  const features = [
    {
      icon: Target,
      title: "Project-Based Learning",
      description: "Build real-world projects that showcase your skills",
    },
    {
      icon: Users,
      title: "Expert Mentorship",
      description: "Learn from professionals at top tech companies",
    },
    {
      icon: Trophy,
      title: "Career Support",
      description: "Get help with resumes, interviews & job referrals",
    },
    {
      icon: Zap,
      title: "Live Sessions",
      description: "Interactive workshops with industry experts",
    },
  ];

  const stats = [
    { value: "50K+", label: "Active Learners" },
    { value: "95%", label: "Success Rate" },
    { value: "100+", label: "Expert Mentors" },
    { value: "4.9★", label: "Average Rating" },
  ];

  const mentorBenefits = [
    { icon: Award, text: "1:1 mentorship and small cohort learning" },
    { icon: TrendingUp, text: "Project reviews with detailed feedback" },
    { icon: Users, text: "Peer community for accountability and networking" },
  ];

  const careerSupport = [
    {
      icon: Target,
      title: "Portfolio Support",
      description: "Turn your projects into case studies hiring managers love",
    },
    {
      icon: Award,
      title: "Interview Prep",
      description:
        "Mock interviews, feedback and guidance on role expectations",
    },
    {
      icon: Users,
      title: "Referrals & Network",
      description: "Warm intros to hiring teams and community-led referrals",
    },
  ];

  const getLevelColor = (level) =>
    ({
      Beginner:
        "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
      Intermediate: "bg-[#F97316]/10 text-[#F97316] border border-[#F97316]/20",
      Advanced:
        "bg-[#1E293B]/10 text-[#1E293B] dark:bg-white/10 dark:text-white border border-[#1E293B]/20 dark:border-white/20",
    })[level] || "bg-gray-100 text-gray-700";

  /* ── Presentational-only helpers for the redesigned course cards ──
     These do not touch any API/data-fetching logic — they simply
     derive display values (initials, strike-through price, discount
     badge) from the existing course fields. */
  const getInitials = (name = "") =>
    name
      .replace(/^Ex-/i, "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "IN";

  const getPricing = (price) => {
    const current = parseInt(String(price).replace(/[^\d]/g, ""), 10) || 0;
    const original = Math.round((current * 1.35) / 1000) * 1000;
    const discount =
      original > current
        ? Math.round(((original - current) / original) * 100)
        : 0;
    return {
      current: `₹${current.toLocaleString("en-IN")}`,
      original: `₹${original.toLocaleString("en-IN")}`,
      discount,
    };
  };

  // UI-only toggle for the "Read More" link on course-card descriptions.
  const toggleDescription = (id) => {
    setExpandedDescriptions((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleWishlist = async (id) => {
    // Not logged in → don't call the API, just prompt login
        if (!user) {
      openLoginModal();
      return;
    }

    // Optimistic UI update
    setWishlist((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

    try {
      const { data } = await courseService.toggleWishlist(id);
      // Reconcile with server truth
      setWishlist((prev) => {
        const next = new Set(prev);
        if (data.wishlisted) next.add(id);
        else next.delete(id);
        return next;
      });
    } catch (err) {
      // Roll back the optimistic update on failure
      setWishlist((prev) => {
        const next = new Set(prev);
        next.has(id) ? next.delete(id) : next.add(id);
        return next;
      });
            if (err?.response?.status === 401) {
        openLoginModal();
      } else {
        console.error("Wishlist toggle failed", err);
      }
    }
  };

  // Adjust this to match whatever base URL the rest of courseService already
  // uses for uploaded files (check courseService.js for an existing constant
  // before hardcoding this — do not guess blindly in production).
  const API_BASE_URL =
    courseService.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "";

  const isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;

  const resolveImageUrl = (raw) => {
    if (!isNonEmptyString(raw)) return "";
    const trimmed = raw.trim();
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("data:")) {
      return trimmed; // already absolute
    }
    const base = API_BASE_URL.replace(/\/$/, "");
    return `${base}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`; // relative → prepend base
  };

  const mapCompany = (c) => {
    const rawSrc =
      c.uploadedLogo ||
      c.logoUrl ||
      c.logo ||
      c.image ||
      c.imageUrl ||
      c.logoPath ||
      c.fileUrl ||
      c.thumbnail ||
      c.icon ||
      c.imageURL ||
      c.companyLogo ||
      c.logoImage ||
      c.picture ||
      c.photo ||
      c.mediaUrl ||
      c.assetUrl ||
      "";

    const name = c.name || c.companyName || c.title || "";
    const finalSrc = resolveImageUrl(rawSrc);

    console.log("DEBUG company logo mapping →", {
      name,
      logo: c.logo,
      logoUrl: c.logoUrl,
      finalImageSource: finalSrc,
    });

    return {
      src: finalSrc,
      name,
      desc: c.description || c.desc || c.about || "",
    };
  };

  const findCategory = (data, ...aliases) => {
    if (!data || typeof data !== "object") return [];
    const keys = Object.keys(data);
    const normalize = (s) => s.toLowerCase().replace(/[\s_-]/g, "");

    // Pass 1: exact match
    for (const alias of aliases) {
      const target = normalize(alias);
      const foundKey = keys.find((k) => normalize(k) === target);
      if (foundKey && Array.isArray(data[foundKey])) return data[foundKey];
    }

    // Pass 2: fuzzy — key contains the alias, or alias contains the key
    for (const alias of aliases) {
      const target = normalize(alias);
      const foundKey = keys.find((k) => {
        const nk = normalize(k);
        return (
          Array.isArray(data[k]) && (nk.includes(target) || target.includes(nk))
        );
      });
      if (foundKey) return data[foundKey];
    }

    return [];
  };

  const techPartnersRaw = findCategory(
    companyData,
    "Technology Partner",
    "Technology Partners",
    "Tech Partner",
    "Tech Partners",
    "technology",
    "techPartner",
    "techPartners",
  );
  const bizPartnersRaw = findCategory(
    companyData,
    "Business Partner",
    "Business Partners",
    "business",
    "businessPartner",
    "businessPartners",
    "Partner Business",
  );
  const ecosystemRaw = findCategory(
    companyData,
    "Texora Product Ecosystem",
    "Texora Products Ecosystem",
    "Product Ecosystem",
    "Texora Product",
    "Texora Products",
    "Ecosystem",
    "products",
    "texoraProducts",
  );

  const techPartners = techPartnersRaw
    .map(mapCompany)
    .filter((c) => c.src || c.name);
  const bizPartners = bizPartnersRaw
    .map(mapCompany)
    .filter((c) => c.src || c.name);

  const ECOSYSTEM_COLOR_CLASSES = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    orange: "bg-orange-50 text-[#F97316] border-orange-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
    green: "bg-green-50 text-green-600 border-green-100",
    rose: "bg-rose-50 text-rose-600 border-rose-100",
  };

  const ecosystemProducts = ecosystemRaw.length
    ? ecosystemRaw.map((c, i) => ({
        ...mapCompany(c),
        color: ECOSYSTEM_COLORS[i % ECOSYSTEM_COLORS.length],
      }))
    : null;

  // ── Featured Programs: auto-rotate categories (UI only) ──────────────────
  // Every 4s the active category tab moves to the next one (product → design
  // → growth → product …). It pauses while the mouse is over the section,
  // for 12s after the user clicks a tab themselves, while the browser tab is
  // hidden, and is off for users who prefer reduced motion.
  const programsPauseRef = useRef(false);
  const programsResumeAtRef = useRef(0);
  const coursesRef = useRef(null);
  const coursesInViewRef = useRef(false);
  useEffect(() => {
    const el = coursesRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      coursesInViewRef.current = true;
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        coursesInViewRef.current = entry.isIntersecting;
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const source = programsLoading
      ? courses
      : featuredPrograms && Object.values(featuredPrograms).some((a) => a.length > 0)
        ? featuredPrograms
        : courses;
    const keys = Object.keys(source);
    if (keys.length < 2) return;
    const id = setInterval(() => {
      if (!coursesInViewRef.current || programsPauseRef.current || document.hidden || Date.now() < programsResumeAtRef.current) return;
      setActiveTab((cur) => keys[(keys.indexOf(cur) + 1) % keys.length]);
    }, 4000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programsLoading, featuredPrograms]);

  return (
        <div
      data-theme={theme}
      className="lms-home min-h-screen overflow-x-clip text-[#1E293B] dark:text-white"
    >
      {/* ToraCX-matching background (grid + same light/dark colours) */}
      <style>{`
        .lms-home{--bg:#f9fafc;--gridc:#eaebef;background-color:var(--bg);background-image:linear-gradient(var(--gridc) 1px,transparent 1px),linear-gradient(90deg,var(--gridc) 1px,transparent 1px);background-size:30px 30px}
        .dark .lms-home,.lms-home[data-theme="dark"]{--bg:#12141C;--gridc:#1B1F2B;color-scheme:dark}

        /* sections ka purana solid bg hata do taaki grid dikhe */
        .lms-home .bg-\\[\\#F8FAFC\\],
        .lms-home .dark\\:bg-black{background-color:transparent!important}

        /* dark mode cards + borders ToraCX jaise */
        .dark .lms-home .dark\\:bg-gray-900,
        .lms-home[data-theme="dark"] .dark\\:bg-gray-900{background-color:#1B1E29!important}
        .dark .lms-home .dark\\:border-gray-800,
        .lms-home[data-theme="dark"] .dark\\:border-gray-800{border-color:#2D3243!important}
      `}</style>

      {/* ── Announcement Banner & Navbar ── */}
      <ClientOnly>
        <TexoraFloatingWidget />
        <AnnouncementBanner />
        <Navbar
          theme={theme}
          toggleTheme={toggleTheme}
                    setShowLoginModal={(open) =>
            open ? openLoginModal() : closeAuthModals()
          }
        />
      </ClientOnly>

      {/* ── Hero ── */}
            <section className="relative pt-20 sm:pt-24 pb-16 sm:pb-14 px-4 sm:px-6 min-h-[440px] sm:min-h-[400px] lg:min-h-[56svh] flex items-center overflow-hidden bg-[#1E293B]">
                {/* Media layer starts below the fixed navbar so heads are never hidden under it */}
              <div className="hx-media absolute inset-x-0 bottom-0 top-14 sm:top-[62px]" data-pill={heroPill ? "1" : "0"}>
        <video
          ref={videoRef}
          src={videoReady ? (heroVideo?.src || heroVideo) : undefined}
          preload="auto"
          disablePictureInPicture
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
          style={{
            opacity: currentSlide === -1 ? 1 : 0,
            transition: "opacity 0.6s ease",
            zIndex: 0,
            pointerEvents: currentSlide === -1 ? "auto" : "none",
          }}
        />
        {/* Full-bleed background images — cover fills the section, positioned per-image to keep faces in frame */}
        {heroImages.map((img, index) => (
          <img
            key={index}
            src={img.src}
            alt={`Hero Student ${index + 1}`}
            loading={index === 0 ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={index === 0 ? "high" : "low"}
            className="hero-media absolute inset-0 w-full h-full object-cover"
            style={{
              "--pm": heroPosMobile[index],
              "--pd": heroPosDesktop[index],
              opacity: currentSlide === index ? 1 : 0,
              transition: "opacity 0.6s ease",
              zIndex: 0,
              pointerEvents: currentSlide === index ? "auto" : "none",
            }}
          />
        ))}
         </div>
                {/* Solid dark overlay so text stays readable over any image/video */}
        <div className="absolute inset-0 bg-black/45 z-[1]" style={{ opacity: heroPill ? 0 : 1, transition: "opacity .8s ease" }} />
        {/* Directional gradient: top-to-bottom on mobile, left-to-right on desktop */}
        <div className="absolute inset-0 bg-gradient-to-b sm:bg-gradient-to-r from-black/80 via-black/60 to-black/45 sm:from-black/85 sm:via-black/60 sm:to-black/25 z-[1]" style={{ opacity: heroPill ? 0 : 1, transition: "opacity .8s ease" }} />

        <div className="max-w-7xl mx-auto relative z-10 w-full">
          <div
  className="max-w-2xl text-center lg:text-left"
  style={{
    opacity: heroPill ? 0 : 1,
    transform: heroPill ? "translateY(18px)" : "none",
    pointerEvents: heroPill ? "none" : "auto",
    transition: "opacity .6s ease, transform .8s cubic-bezier(.65,0,.35,1)",
  }}
>
            <div className="mb-4 sm:mb-5 inline-flex"></div>
            <style>{`
              @keyframes heroTextIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
              @keyframes heroRollIn { from { transform: translateY(140%); } to { transform: translateY(0); } }
              @keyframes heroRollOut { from { transform: translateY(0); visibility: visible; } 99% { visibility: visible; } to { transform: translateY(-140%); visibility: hidden; } }
              @media (prefers-reduced-motion: reduce) { .hero-roll > span { animation: none !important; } }
                            .hero-media { object-position: var(--pm, center); }
              @media (min-width: 640px) { .hero-media { object-position: var(--pd, center top); } }
            `}</style>
            <ClientOnly
              fallback={
                 <h1 className="mb-2 sm:mb-3 leading-[1.15] drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
                  <span suppressHydrationWarning className="block whitespace-nowrap text-xl min-[400px]:text-2xl sm:text-3xl lg:text-4xl font-normal text-white">
                    {heroTexts[currentSlide + 1].line1}
                  </span>
                  <span suppressHydrationWarning className="block whitespace-nowrap text-xl min-[400px]:text-2xl sm:text-3xl lg:text-4xl font-normal text-[#F97316]">
                    {heroTexts[currentSlide + 1].line2}
                  </span>
                </h1>
              }
            >
                <h1 className="mb-2 sm:mb-3 leading-[1.15] drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
                <HeroRollText
                  text={heroTexts[currentSlide + 1].line1}
                 className="text-xl min-[400px]:text-2xl sm:text-3xl lg:text-4xl font-normal text-white"
                />
                <HeroRollText
                  text={heroTexts[currentSlide + 1].line2}
                  delay={90}
                  gradient="bg-gradient-to-r from-[#F97316] to-[#FBBF24] bg-clip-text text-transparent"
                  className="text-xl min-[400px]:text-2xl sm:text-3xl lg:text-4xl font-normal"
                />
              </h1>
            </ClientOnly>
                        <p
              key={`p-${currentSlide}`}
              suppressHydrationWarning
            className="text-xs sm:text-sm md:text-base text-white mb-4 sm:mb-5 max-w-xl mx-auto lg:mx-0 leading-snug font-normal line-clamp-3 min-h-[4.5em] sm:min-h-[3.25em]"
              style={{
                animation: "heroTextIn 0.5s ease both",
                textShadow: "0 1px 8px rgba(0,0,0,0.6)",
              }}
            >
              {heroTexts[currentSlide + 1].desc}
            </p>

            {/* ── Slide-wise CTA buttons ── */}
            <div
              key={`cta-${currentSlide}`}
              className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3"
              style={{ animation: "heroTextIn 0.5s ease 0.1s both" }}
            >
              {(heroCtas[currentSlide + 1] || []).map((cta, i) => (
                <button
                  key={cta.label}
                  type="button"
                  onClick={() => {
                                        if (cta.action === "signup") openSignupModal();
                    else if (cta.action === "login") openLoginModal();
                    else if (cta.route) navigate(cta.route);
                    else if (cta.section) scrollToSection(cta.section);
                  }}
                  className={
                    i === 0
                      ? "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#F97316] to-[#ea580c] shadow-lg shadow-orange-500/30 hover:-translate-y-0.5 transition-all cursor-pointer"
                                            : "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-normal text-sm text-white/90 bg-transparent border border-white/25 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
                  }
                >
                  {cta.label}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Slide indicator dots — bottom center, over the background */}
        <HeroFloatingCards show={heroPill} />

{/* Slide indicator dots — bottom center, over the background */}
<div
  className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2.5"
  style={{ opacity: heroPill ? 0 : 1, pointerEvents: heroPill ? "none" : "auto", transition: "opacity .5s ease" }}
>
          <button
            onClick={() => goToSlide(-1)}
            aria-label="Show video"
            style={{
              width: currentSlide === -1 ? "28px" : "10px",
              height: "10px",
              borderRadius: "9999px",
                            background:
                currentSlide === -1 ? "#F97316" : "rgba(255,255,255,0.4)",
              border: "none",
              cursor: "pointer",
              padding: 0,
              transition: "width 0.35s ease, background 0.35s ease",
            }}
          />
          {heroImages.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              aria-label={`Go to slide ${index + 1}`}
              style={{
                width: currentSlide === index ? "28px" : "10px",
                height: "10px",
                borderRadius: "9999px",
                background:
                  currentSlide === index ? "#F97316" : "rgba(255,255,255,0.4)",
                border: "none",
                cursor: "pointer",
                padding: 0,
                transition: "width 0.35s ease, background 0.35s ease",
              }}
            />
          ))}
        </div>
      </section>

      {/* ── Courses ── */}
      <section
        id="courses"
        ref={coursesRef}
        style={{ overflowAnchor: "none" }}
        onMouseEnter={() => { programsPauseRef.current = true; }}
        onMouseLeave={() => { programsPauseRef.current = false; }}
        className="py-4 sm:py-5 scroll-mt-20 bg-[#F8FAFC] dark:bg-black"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
          {/* ── Journey selector (Learner / Trainer-Admin / Organization) ── */}
          <div className="mb-6">
            <div
              role="tablist"
              aria-label="Choose your journey"
                            className="flex flex-wrap items-center gap-x-1.5 gap-y-2 sm:gap-2 mb-4"
            >
              <span className="inline-flex w-fit items-center rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm px-3.5 py-2 text-[11px] font-normal uppercase tracking-[0.18em] text-slate-600 dark:text-slate-300 sm:mr-1">
                You are exploring as
              </span>
              {Object.entries(journeyPanels).map(([key, j]) => {
                const active = journey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setJourney(key)}
                                        className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border whitespace-nowrap transition-all duration-300 cursor-pointer ${
                      active
                        ? "bg-[#F97316] text-white border-[#F97316] shadow-lg shadow-orange-500/30"
                        : "bg-white dark:bg-gray-900 text-[#1E293B] dark:text-white border-gray-200 dark:border-gray-700 hover:border-[#F97316]/50"
                    }`}
                  >
                    <j.Icon className="w-4 h-4" />
                    {j.label}
                  </button>
                );
              })}
            </div>

            {(() => {
              const j = journeyPanels[journey];
              return (
                <div
                  key={journey}
                  className="animate-in fade-in-0 duration-500 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] gap-3 items-center bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-3 sm:p-4"
                >
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-normal tracking-tight text-[#1E293B] dark:text-white mb-1 truncate">
                      {j.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-snug mb-2 max-w-2xl">
                      {j.desc}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {j.benefits.map((b) => (
                        <span
                          key={b.text}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-50 dark:bg-white/10 text-xs sm:text-sm font-semibold text-[#1E293B] dark:text-white"
                        >
                          <b.Icon className="w-3.5 h-3.5 text-[#F97316]" />
                          {b.text}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5">
                    {j.ctas.map((cta, i) => (
                      <button
                        key={cta.label}
                        type="button"
                        onClick={() => {
                          if (cta.action === "signup") openSignupModal();
                          else if (cta.route) navigate(cta.route);
                          else if (cta.section) scrollToSection(cta.section);
                        }}
                        className={
                          i === 0
                            ? "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#F97316] to-[#ea580c] shadow-md shadow-orange-500/30 hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                            : "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-[#1E293B] dark:text-white bg-transparent border border-gray-300 dark:border-gray-600 hover:border-[#F97316] hover:text-[#F97316] hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
                        }
                      >
                        {cta.label}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {(() => {
            const source = programsLoading
              ? courses
              : featuredPrograms &&
                  Object.values(featuredPrograms).some((a) => a.length > 0)
                ? featuredPrograms
                : courses;

            return (
              <Tabs
                value={activeTab}
                onValueChange={(v) => {
                  setActiveTab(v);
                  programsResumeAtRef.current = Date.now() + 12000; // user picked a tab → pause auto-rotate
                }}
                className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-6 lg:gap-8 items-start w-full"
              >
                {/* ── Left: category panel ── */}
                <div className="min-w-0 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-3 sm:p-4 lg:sticky lg:top-24">
                 <span className="inline-flex items-center rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm px-3 py-1.5 text-[11px] font-normal uppercase tracking-[0.18em] text-[#6D28D9] dark:text-violet-400 mb-2">
                    Explore by category
                  </span>
                  <h2 className="text-lg sm:text-xl font-normal tracking-tight text-[#1E293B] dark:text-white leading-tight mb-3 whitespace-nowrap">
                    Featured Programs
                  </h2>

                  <TabsList className="flex lg:flex-col w-full h-auto items-stretch justify-start gap-1.5 bg-transparent p-0 overflow-x-auto lg:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {Object.keys(source).map((tab) => {
                      const CatIcon = getCategoryIcon(tab);
                      return (
                        <TabsTrigger
                          key={tab}
                          value={tab}
                          className="flex items-center justify-start gap-3 rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap flex-shrink-0 lg:w-full text-[#1E293B] dark:text-gray-300 bg-transparent hover:bg-orange-50 dark:hover:bg-white/5 transition-all duration-300 data-[state=active]:bg-[#F97316] data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-orange-500/30"
                        >
                          <CatIcon className="w-5 h-5 flex-shrink-0" />
                          <span className="flex-1 text-left">{tab}</span>
                          <ChevronRight className="w-4 h-4 opacity-60 hidden lg:block flex-shrink-0" />
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                </div>

                {/* ── Right: popular programs grid ── */}
                <div className="min-w-0 grid">
                  {Object.entries(source).map(([category, categoryCourses]) => (
                    <TabsContent
                      key={category}
                      value={category}
                      forceMount
                      style={{ display: "block" }}
                      className="mt-0 col-start-1 row-start-1 transition-opacity duration-500 data-[state=inactive]:opacity-0 data-[state=inactive]:invisible data-[state=inactive]:pointer-events-none"
                    >
                      <div className="flex items-center gap-4 mb-4">
                        <h3 className="text-xs sm:text-sm font-normal uppercase tracking-[0.18em] text-[#1E293B] dark:text-white whitespace-nowrap">
                          Popular Programs
                        </h3>
                        <div className="flex-1 h-px bg-[#1E293B]/80 dark:bg-white/30" />
                        <button
                          type="button"
                          onClick={() => navigate("/all-courses")}
                          className="inline-flex items-center gap-1 text-sm font-semibold text-[#F97316] hover:underline bg-transparent border-none p-0 cursor-pointer whitespace-nowrap"
                        >
                          View All <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>

                      <ClientOnly>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[1360px]:grid-cols-4 gap-4">
                          {categoryCourses.slice(0, 8).map((course) => {
                            const badgeLabel = course.isBestseller
                              ? "Bestseller"
                              : course.isTrending
                                ? "Trending"
                                : course.isFeatured
                                  ? "Featured"
                                  : course.isPopular
                                    ? "Popular"
                                    : course.isRecommended
                                      ? "Recommended"
                                      : course.rating >= 4.8
                                        ? "Bestseller"
                                        : "Featured";
                            const lessons =
                              course.totalLessons || course.modules?.length || 0;
                            const isWishlisted = wishlist.has(course.id);
                            const BadgeIcon =
                              {
                                Bestseller: Flame,
                                Featured: Star,
                                Trending: TrendingUp,
                                Popular: Zap,
                                Recommended: Award,
                              }[badgeLabel] || Sparkles;
                            const goDetails = () =>
                              navigate(`/course-details/${course.id}`, {
                                state: { course },
                              });

                            return (
                              <div
                                key={course.id}
                                onClick={goDetails}
                                className="group relative flex flex-col min-w-0 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-xl hover:shadow-slate-300/40 dark:hover:shadow-black/40 hover:-translate-y-1 transition-all duration-300 ease-out overflow-hidden cursor-pointer"
                              >
                                                              {/* Thumbnail - Fully Responsive, No Cropping */}
                                <div className="relative w-full h-28 sm:h-32 md:h-36 lg:h-40 overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#1E293B] via-[#334155] to-[#F97316] flex-shrink-0">
                                  {course.thumbnailUrl || course.bannerUrl ? (
                                    <img
                                      src={course.thumbnailUrl || course.bannerUrl}
                                      alt={course.title}
                                      loading="lazy"
                                      decoding="async"
                                      className="absolute inset-0 w-full h-full object-contain object-center"
                                    />
                                  ) : (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                      <GraduationCap
                                        className="w-14 h-14 text-white/25"
                                        strokeWidth={1.25}
                                      />
                                    </div>
                                  )}

                                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide bg-white/95 text-orange-600 px-2.5 py-1 rounded-full shadow-sm">
                                      <BadgeIcon className="w-3 h-3 fill-current" />
                                      {badgeLabel}
                                    </span>
                                    <button
                                      type="button"
                                      aria-label={
                                        isWishlisted
                                          ? "Remove from wishlist"
                                          : "Add to wishlist"
                                      }
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleWishlist(course.id);
                                      }}
                                      className="flex items-center justify-center w-8 h-8 rounded-full bg-white/95 shadow-sm hover:scale-110 active:scale-95 transition-transform duration-200"
                                    >
                                      <Heart
                                        className={`w-4 h-4 transition-colors ${
                                          isWishlisted
                                            ? "fill-[#F97316] text-[#F97316]"
                                            : "text-[#1E293B]"
                                        }`}
                                      />
                                    </button>
                                  </div>

                                  <div className="absolute bottom-2.5 left-2.5 max-w-[70%]">
                                    <span
                                      className={`inline-block max-w-full truncate align-bottom text-xs font-semibold px-2.5 py-1 rounded-full shadow-sm ${getLevelColor(course.level)} bg-white/95 dark:bg-white/95`}
                                    >
                                      {course.level}
                                    </span>
                                  </div>
                                </div>

                                {/* Body */}
                                <div className="flex flex-col flex-1 min-w-0 p-3 pt-2.5">
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#EA580C] mb-1 truncate">
                                    {category}
                                  </span>
                                  <h3 className="text-sm font-normal text-[#1E293B] dark:text-white leading-snug line-clamp-2 min-h-[2.5em] mb-2 group-hover:text-[#F97316] transition-colors">
                                    {course.title}
                                  </h3>

                                  <div className="grid grid-cols-4 gap-1 text-center mb-2">
                                    <div className="flex flex-col items-center gap-0.5 min-w-0">
                                      <PlayCircle className="w-4 h-4 text-[#F97316] flex-shrink-0" />
                                      <span className="text-xs font-semibold text-[#1E293B] dark:text-gray-200 truncate w-full">
                                        {lessons ?? "—"}
                                      </span>
                                      <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate w-full">
                                        Lessons
                                      </span>
                                    </div>
                                    <div className="flex flex-col items-center gap-0.5 min-w-0">
                                      <Users className="w-4 h-4 text-[#F97316] flex-shrink-0" />
                                      <span className="text-xs font-semibold text-[#1E293B] dark:text-gray-200 truncate w-full">
                                        {course.students ?? "—"}
                                      </span>
                                      <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate w-full">
                                        Learners
                                      </span>
                                    </div>
                                    <div className="flex flex-col items-center gap-0.5 min-w-0">
                                      <Clock className="w-4 h-4 text-[#F97316] flex-shrink-0" />
                                      <span className="text-xs font-semibold text-[#1E293B] dark:text-gray-200 truncate w-full">
                                        {course.duration ?? "—"}
                                      </span>
                                      <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate w-full">
                                        Duration
                                      </span>
                                    </div>
                                    <div className="flex flex-col items-center gap-0.5 min-w-0">
                                      <Star className="w-4 h-4 text-[#F97316] flex-shrink-0" />
                                      <span className="text-xs font-semibold text-[#1E293B] dark:text-gray-200 truncate w-full">
                                        {course.rating ?? "—"}
                                      </span>
                                      <span className="text-[10px] text-gray-500 dark:text-gray-400 truncate w-full">
                                        Rating
                                      </span>
                                    </div>
                                  </div>

                                  <div className="mt-auto flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      goDetails();
                                    }}
                                    className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] bg-transparent border-none py-1.5 cursor-pointer"
                                  >
                                    View Details
                                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                  </button>
                                  {/* Start free / Coming soon. Only for programs loaded from the
                                      backend: course.id is the FeaturedProgram id. Same size in
                                      every state, so nothing shifts when status arrives. */}
                                  {course.fromApi &&
                                    (() => {
                                      const st = landingStatusOf(course.id);
                                      const startingThis = startingLandingId === Number(course.id);
                                      return st === "soon" ? (
                                        <button
                                          type="button"
                                          disabled
                                          aria-disabled="true"
                                          onClick={(e) => e.stopPropagation()}
                                          className="inline-flex items-center justify-center min-w-[96px] rounded-lg px-3 py-1.5 text-xs font-bold bg-gray-200 text-gray-500 dark:bg-gray-800 dark:text-gray-400 cursor-not-allowed"
                                        >
                                          Coming soon
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={startingThis || st === "loading"}
                                          aria-busy={startingThis}
                                          aria-label={`Start ${course.title} free`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            startLanding(course.id, course.title);
                                          }}
                                          className="inline-flex items-center justify-center min-w-[96px] rounded-lg px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-[#F97316] to-[#ea580c] hover:brightness-105 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
                                        >
                                          {startingThis ? "Enrolling..." : "Start free"}
                                        </button>
                                      );
                                    })()}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </ClientOnly>
                    </TabsContent>
                  ))}
                </div>
              </Tabs>
            );
          })()}
        </div>
      </section>

      {/* ── ILM ORA Platform hub (AI Companion / Workspace / Calendry) ── */}
      <div id="product-hub" className="scroll-mt-20">
        {HUB_SECTIONS.filter((s) => s.show).map((s) => (
          <ProductHubSection
            key={s.id}
            navigate={navigate}
            groups={s.groups}
            sectionId={s.id}
            title={s.title}
            subtitle={s.subtitle}
          />
        ))}
      </div>
        {/* ── Explore ILM ORA Workshops ── */}
      <WorkshopsShowcase navigate={navigate} />
      {/* ── Stats ── */}
      {/* <section className="py-6 sm:py-8 px-6 bg-white dark:bg-gray-900/50">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <div
              key={i}
              className="bg-[#F6EDE6] dark:bg-gray-900 rounded-2xl p-4 sm:p-5 text-center border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all"
            >
              <div className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-[#F97316] mb-1.5">
                {stat.value}
              </div>
              <p className="text-gray-600 dark:text-gray-300 font-medium">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section> */}
      {/* ── WatchNow ── */}
      <ClientOnly>
        <WatchNowSection />
      </ClientOnly>

      {/* ── Mentors (testimonials — backend-connected) ── */}
      <section
        id="mentors"
        className="py-4 sm:py-5 px-4 sm:px-6 scroll-mt-20 bg-[#F8FAFC] dark:bg-black overflow-x-hidden"
      >
        <div className="max-w-[1200px] mx-auto">
          <div className="text-center mb-3 relative left-1/2 -translate-x-1/2 w-screen max-w-none rounded-none border-y border-x-0 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm px-4 sm:px-6 py-2.5 overflow-hidden">
            <h2 className="text-base sm:text-xl md:text-2xl font-normal tracking-tight mb-1 text-[#1E293B] dark:text-white leading-tight truncate">
              What Our <span className="text-[#F97316]">Learners</span> Have To
              Say
            </h2>
            <div className="flex items-center justify-center gap-2 text-gray-500 dark:text-gray-300 text-xs sm:text-sm font-normal whitespace-nowrap">
              <Star className="w-4 h-4 sm:w-[18px] sm:h-[18px] fill-[#F97316] text-[#F97316]" />
              <span className="text-[#111827] dark:text-white font-normal">
                4.9
              </span>
              <span className="text-gray-400">•</span>
              <span>Thousands of Happy Learners</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
            {mentorBenefits.map((item, i) => (
              <div
                key={i}
                className="h-full flex items-center justify-between gap-2 bg-white dark:bg-gray-900 rounded-2xl p-2.5 border border-[#ECECEC] dark:border-gray-800 shadow-[0_10px_35px_rgba(0,0,0,0.08)] hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
              >
                <div className="order-2 w-7 h-7 bg-[#1E293B] dark:bg-[#F97316] rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm">
                  <item.icon className="w-3.5 h-3.5 text-white" />
                </div>
                <p className="flex-1 min-w-0 truncate text-gray-700 dark:text-gray-300 font-normal text-xs sm:text-sm leading-snug">
                  {item.text}
                </p>
              </div>
            ))}
          </div>

          <MentorTestimonialCarousel testimonials={testimonials} />
        </div>
      </section>

      {/* ── Career Support ── */}
      <section
        id="successstories"
        className="py-4 sm:py-5 px-4 sm:px-6 lg:px-10 scroll-mt-20 bg-[#F8FAFC] dark:bg-black"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-3 relative left-1/2 -translate-x-1/2 w-screen max-w-none rounded-none border-y border-x-0 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm px-4 sm:px-6 py-2.5 overflow-hidden">
            <h2 className="text-base sm:text-xl md:text-2xl font-normal tracking-tight mb-1 text-[#1E293B] dark:text-white truncate">
              Career Support That{" "}
              <span className="text-[#F97316]">Delivers Results</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
              Get help with interview prep, portfolios, referrals and role
              mapping
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 mb-4">
            {careerSupport.map((item, i) => (
              <div
                key={i}
                className="group grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-0.5 items-center bg-white dark:bg-gray-900 rounded-2xl p-2.5 border border-gray-200 dark:border-gray-800 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all"
              >
                <div className="col-start-2 row-start-1 w-7 h-7 bg-[#1E293B] dark:bg-[#F97316] rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                  <item.icon className="w-3.5 h-3.5 text-white" />
                </div>
                <h3 className="col-start-1 row-start-1 text-sm sm:text-base font-normal tracking-tight text-[#1E293B] dark:text-white mb-0.5 truncate">
                  {item.title}
                </h3>
                <p className="col-span-2 row-start-2 text-[11px] min-[1440px]:text-xs font-normal text-slate-600 dark:text-slate-300 leading-snug truncate">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          {/* ── Wide banner CTA ── */}
          <div className="bg-white dark:bg-gray-900 rounded-3xl relative overflow-hidden border border-[#F97316]/20 shadow-xl">
            <div className="flex flex-col lg:flex-row items-stretch">
              {/* ── Left: full-bleed image, fixed height, cropped to fill ── */}
              <div className="w-full lg:w-[220px] xl:w-[240px] h-24 sm:h-28 lg:h-auto flex-shrink-0 overflow-hidden">
                <img
                  src={ctaStudent.src}
                  alt="Student ready to transform their career"
                  className="w-full h-full object-cover object-top"
                />
              </div>

              {/* ── Middle: Content ── */}
              <div className="flex-1 flex flex-col justify-center items-center text-center lg:items-start lg:text-left px-5 sm:px-8 py-3">
                <h3 className="text-base sm:text-lg lg:text-xl font-normal tracking-tight mb-1 text-[#1E293B] dark:text-white leading-tight">
                  Ready to Transform Your Career?
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-snug max-w-xl">
                  Join 5000+ professionals who've already taken the leap with
                  our project-based programs and expert mentorship.
                </p>
              </div>

              {/* ── Right: CTA button ── */}
              <div className="flex items-center justify-center lg:justify-end px-5 sm:px-8 pb-4 lg:pb-0 lg:pr-8">
                <button
                  onClick={() => scrollToSection("courses")}
                  className="flex items-center gap-2 bg-[#1E293B] hover:bg-[#334155] text-white font-semibold px-5 py-2.5 rounded-xl text-sm shadow-md hover:shadow-lg transition-all hover:scale-105 whitespace-nowrap"
                >
                  Explore Courses <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <RelatedLinks colors={relatedLinksColors(theme === "dark")} links={SITE_LINKS} />

      {/* ── Features ── */}
      <section className="py-4 sm:py-5 px-4 sm:px-6 bg-[#F8FAFC] dark:bg-black">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-3 relative left-1/2 -translate-x-1/2 w-screen max-w-none rounded-none border-y border-x-0 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm px-4 sm:px-6 py-2.5 overflow-hidden">
            <h2 className="text-base sm:text-xl md:text-2xl font-normal tracking-tight mb-1 text-[#1E293B] dark:text-white truncate">
              Why Choose
              <span className="ml-2">
                <span className="text-green-600">ILM</span>{" "}
                <span className="text-[#F97316]">ORA</span>
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
              Everything you need to accelerate your career growth
            </p>
          </div>
          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {features.map((feature, i) => (
              <div
                key={i}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-0.5 items-center bg-white dark:bg-gray-900 rounded-2xl p-2.5 border border-gray-200 dark:border-gray-800 shadow-md hover:shadow-lg hover:-translate-y-1 transition-all group"
              >
                <div className="col-start-2 row-start-1 w-7 h-7 bg-[#1E293B] dark:bg-[#F97316] rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                  <feature.icon className="w-3.5 h-3.5 text-white" />
                </div>
                <h3 className="col-start-1 row-start-1 text-sm sm:text-base font-normal tracking-tight text-[#1E293B] dark:text-white mb-0.5 truncate">
                  {feature.title}
                </h3>
                <p className="col-span-2 row-start-2 text-[11px] min-[1440px]:text-xs font-normal text-slate-600 dark:text-slate-300 leading-snug truncate">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="partners" className="py-4 sm:py-5 px-4 sm:px-6 relative overflow-hidden bg-[#F8FAFC] dark:bg-black scroll-mt-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center relative left-1/2 -translate-x-1/2 w-screen max-w-none rounded-none border-y border-x-0 bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800 shadow-sm px-4 sm:px-6 py-2.5 overflow-hidden" style={{ marginBottom: 12 }}>
            <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 font-normal truncate">
              TRUSTED BY LEADING ORGANIZATIONS
            </p>

            <h2 className="text-base sm:text-xl md:text-2xl font-normal tracking-tight text-[#1E293B] dark:text-white mt-1 truncate">
              Top Global <span className="text-[#F97316]">Companies</span>
            </h2>

            <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">
              We collaborate with leading technology providers and business
              organizations to deliver innovative digital solutions.
            </p>
          </div>

          <TopCompaniesCarousel
            logos={[
              ...techPartners,
              ...bizPartners,
              ...(ecosystemProducts || []),
            ]}
          />
        </div>
      </section>

      {/* ── Footer ── */}
            <ClientOnly>
        <Footer scrollToSection={scrollToSection} />
      </ClientOnly>

      {/* ── Login / Signup / Forgot popups (shared, from PublicLayout) ── */}
      <PublicAuthModals />
    </div>
  );
}