"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  ChevronDown,
  Code2,
  FileText,
  GraduationCap,
  LogOut,
  Sparkles,
  Users,
  LayoutDashboard,
  PenTool,
  CalendarCheck,
  X,
  Award,
  Cloud,
  Globe,
    Layers,
  Lock,
  LayoutGrid,
  Laptop,
  Bot,
  Headset,
  Brain,
  Lightbulb,
  BookOpen,
  Calendar,
  Atom,
  Plus,
  MessageSquare,
  Building2,
    User,
  Megaphone,
  ShieldCheck,
  Activity,
} from "lucide-react";

/* ─────────────────────────────────────────────────────────────────
   FULL-SCREEN MOBILE MENU
───────────────────────────────────────────────────────────────── */
export default function MobileFullScreenMenu({
  onClose,
  navLinks,
  navButtons,
  user,
  navigate,
  handleLogout,
  setShowLoginModal,
  productMenuItems,
  productRoutes,
  certMenuItems = [],
    certRoutes = {},
  careerItems = [],
}) {
  const [ilmoraFeatureOpen, setIlmoraFeatureOpen] = useState(false);
    const [productOpen, setProductOpen] = useState(false);
    const [certOpen, setCertOpen] = useState(false);
  const [careerOpen, setCareerOpen] = useState(false);
  const [coursesOpen, setCoursesOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // ILM ORA Feature items — same 8 items/order as the desktop Navbar
  // compact grid dropdown. Kept local to this component since routes
  // for a few keys (whiteboard, aiCompanion, resume, studyPlan) come
  // from the `productRoutes` prop, same as before.
  const HUB_ITEMS = [
    { key: "student", route: "/student-hub", icon: GraduationCap, color: "#16a34a", title: "Student Hub", desc: "AI-Powered Learning & Career Growth" },
    { key: "trainer", route: "/trainer-hub", icon: Users, color: "#2563eb", title: "Trainer Hub", desc: "Training Management & Mentorship" },
    { key: "admin", route: "/manager-hub", icon: BarChart3, color: "#9333ea", title: "Manager Hub", desc: "Analytics, Performance & Team Development" },
    { key: "whiteboard", route: productRoutes.whiteboard, icon: PenTool, color: "#f97316", title: "Whiteboard", desc: "Draw, Design & Collaborate Visually" },
    { key: "aiCompanion", route: productRoutes.aiCompanion, icon: Sparkles, color: "#9333ea", title: "AI Companion", desc: "Your personal AI tutor, 24/7" },
    { key: "resume", route: productRoutes.resume, icon: FileText, color: "#16a34a", title: "AI Resume Builder", desc: "Build a job-ready resume with AI" },
    { key: "codingLab", route: "/coding-lab", icon: Code2, color: "#0891b2", title: "Coding Lab", desc: "Practice, Code & Build Real Projects" },
    { key: "studyPlan", route: productRoutes.studyPlan, icon: CalendarCheck, color: "#f97316", title: "Study Plan", desc: "Personalized Study Plans & Progress Tracking" },
  ];

     // All Courses items — same list/routes as the desktop mega menu.
  const COURSE_ITEMS = [
    { key: "all", title: "All Courses", route: "/all-courses", icon: LayoutGrid, color: "#f97316" },
    { key: "school-boards", title: "School Boards", route: "/board", icon: GraduationCap, color: "#22c55e" },
    { key: "neet", title: "Competitive Exams – NEET", route: "/competitive/neet", icon: Plus, color: "#ef4444" },
    { key: "jee", title: "Competitive Exams – JEE", route: "/competitive/jee", icon: Atom, color: "#a855f7" },
    { key: "fde-academy", title: "FDE Academy", route: "/fde-academy", icon: BookOpen, color: "#3b82f6" },
    { key: "ilm-ora-talk", title: "ILM ORA Talk", route: "/talk", icon: MessageSquare, color: "#f97316" },
    { key: "study-abroad", title: "Study Abroad", route: "/study-abroad", icon: Globe, color: "#06b6d4" },
    { key: "ilm-ora-gulf", title: "ILM ORA Gulf", route: "/gulf", icon: Building2, color: "#22c55e" },
  ];

  // Career Tracks icons/colors — keyed by item.key coming from Navbar's CAREER_TRACK_ITEMS
  const CAREER_STYLE = {
    "all-career": { icon: LayoutGrid, color: "#22c55e" },
    "development-engineering": { icon: Laptop, color: "#f97316" },
    "ai-agent-ai": { icon: Bot, color: "#3b82f6" },
    "contact-center": { icon: Headset, color: "#a855f7" },
    "personality-development": { icon: User, color: "#f97316" },
    "iq-test": { icon: Brain, color: "#22c55e" },
    "life-skills-ai": { icon: GraduationCap, color: "#a855f7" },
    "life-skills-own": { icon: BookOpen, color: "#06b6d4" },
    "life-skills-storyline": { icon: FileText, color: "#3b82f6" },
    "life-skills-futurism": { icon: Lightbulb, color: "#f97316" },
    law: { icon: Building2, color: "#f97316" },
  };

  // Headings for each accordion (same names as the desktop mega menu)
  const COURSE_GROUPS = ["Courses", "Programs"];
  const COURSE_GROUP = {
    all: "Courses", "school-boards": "Courses", neet: "Courses", jee: "Courses",
    "fde-academy": "Programs", "ilm-ora-talk": "Programs", "study-abroad": "Programs", "ilm-ora-gulf": "Programs",
  };
  const HUB_GROUPS = ["Hubs", "Tools"];
  const HUB_GROUP = {
    student: "Hubs", trainer: "Hubs", admin: "Hubs",
    whiteboard: "Tools", aiCompanion: "Tools", resume: "Tools", codingLab: "Tools", studyPlan: "Tools",
  };
  const PRODUCT_GROUPS = ["Collaboration", "Business Hubs", "Security & Monitoring"];
  const PRODUCT_GROUP = {
    meet: "Collaboration", workspace: "Collaboration",
    hrhub: "Business Hubs", digitalMarketing: "Business Hubs",
   security: "Security & Monitoring", observability: "Security & Monitoring", cnapp: "Security & Monitoring",
  };
    const CAREER_GROUPS = ["Career Tracks", "Personal Growth", "Life Skills", "Assessments", "Legal", "Development & Engineering", "Artificial Intelligence", "Customer Experience", "Contact Center Solutions"];

  const AccordionSection = ({ label, isOpen, onToggle, children }) => (
    <div style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
      <button
        onClick={onToggle}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "15px 20px",
          border: "none",
          background: "transparent",
          cursor: "pointer",
          textAlign: "left",
          fontSize: 15,
          fontWeight: 600,
          color: "#ffffff",
        }}
      >
        {label}
        <span
          style={{
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.2s ease",
            display: "flex",
            alignItems: "center",
            color: "#9CA3AF",
          }}
        >
          <ChevronDown size={16} />
        </span>
      </button>
      {isOpen && (
        <div
          style={{
            background: "#232323", // ⬅ matches navbar dropdown color
            borderTop: "1px solid rgba(255,255,255,0.08)",
            padding: "10px 12px",
          }}
        >
          {children}
        </div>
      )}
    </div>
    );

  // 2-column grid wrapper shared by every accordion
  const TILE_GRID = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 };

  // Section heading inside an accordion (same idea as the desktop mega-menu
  // column headings: PRODUCT / CAREER TRACKS / LIFE SKILLS ...)
  const GroupHeading = ({ children, first }) => (
    <p
      style={{
        margin: first ? "2px 2px 8px" : "16px 2px 8px",
        fontSize: 10.5,
        fontWeight: 700,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: "#9CA3AF",
      }}
    >
      {children}
    </p>
  );

  // Compact card — same look as the ILM ORA Feature tiles
  // (small icon + title, optional one-line description below).
  const MenuTile = ({ Icon, color, title, desc, onClick }) => (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 4,
        padding: 10,
        minWidth: 0,
        borderRadius: 10,
        border: "1px solid rgba(255,255,255,0.05)",
        background: "#1A1A1A",
        cursor: "pointer",
        textAlign: "left",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
        {Icon && <Icon size={16} style={{ color, flexShrink: 0 }} />}
        <span
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            color: "#ffffff",
            lineHeight: 1.2,
          }}
        >
          {title}
        </span>
      </div>
      {desc && (
        <span style={{ fontSize: 10.5, color: "#9CA3AF", lineHeight: 1.35 }}>
          {desc}
        </span>
      )}
    </button>
  );

  // Renders items under their headings, in the order given by `groups`.
  // Groups with no items are skipped.
  const GroupedTiles = ({ items, groups, getGroup, renderTile }) => {
    let shown = 0;
    return groups.map((g) => {
      const list = items.filter((it) => getGroup(it) === g);
      if (list.length === 0) return null;
      const first = shown === 0;
      shown += 1;
      return (
        <div key={g}>
          <GroupHeading first={first}>{g}</GroupHeading>
          <div style={TILE_GRID}>{list.map(renderTile)}</div>
        </div>
      );
    });
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        // ⬅ same dark family as navbar (#1F1D1F) + footer (#191818)
        background: "linear-gradient(180deg, #1F1D1F 0%, #191818 100%)",
        zIndex: 99999,
        overflowY: "auto",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* ── Header ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 20px",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          background: "#1F1D1F", // ⬅ same as navbar bg
          position: "sticky",
          top: 0,
          zIndex: 10,
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontSize: 26,
            fontWeight: 800,
            fontFamily: "serif",
            lineHeight: 1,
          }}
        >
          <span style={{ color: "#16a34a" }}>ILM</span>
          <span style={{ color: "#f97316", marginLeft: 4 }}>ORA</span>
        </span>
        <button
          onClick={onClose}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#3a3a3a";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "#2A2A2A";
          }}
          style={{
            border: "none",
            background: "#2A2A2A",
            borderRadius: 10,
            width: 36,
            height: 36,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            color: "#ffffff",
            transition: "background 0.2s ease",
          }}
          aria-label="Close menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* ── Body ── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          padding: "12px 0 32px",
        }}
      >
                {/* ── All Courses Accordion — same items as the desktop mega menu ── */}
        <AccordionSection
          label="All Courses"
          isOpen={coursesOpen}
          onToggle={() => setCoursesOpen((p) => !p)}
        >
          <GroupedTiles
            items={COURSE_ITEMS}
            groups={COURSE_GROUPS}
            getGroup={(i) => COURSE_GROUP[i.key] || "Programs"}
            renderTile={(item) => (
              <MenuTile
                key={item.key}
                Icon={item.icon}
                color={item.color}
                title={item.title}
                onClick={() => {
                  navigate(item.route);
                  onClose();
                }}
              />
            )}
          />
        </AccordionSection>

        {/* Divider */}
        <div
          style={{
            height: 1,
            background: "rgba(255,255,255,0.08)",
            margin: "4px 20px 4px",
          }}
        />
        {/* Nav buttons */}
        {navButtons.map((btn) => (
          <button
            key={btn.text}
            onClick={() => {
              btn.action();
              onClose();
            }}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              padding: "15px 20px",
              border: "none",
              borderBottom: "1px solid rgba(255,255,255,0.08)",
              background: "transparent",
              cursor: "pointer",
              textAlign: "left",
              fontSize: 15,
              fontWeight: 600,
              color: "#ffffff",
            }}
          >
            {btn.text}
          </button>
        ))}

        {/* ── ILM ORA Feature Accordion — compact 2-column card grid,
            same visual language as the desktop Navbar dropdown. ── */}
        <AccordionSection
          label="ILM ORA Feature"
          isOpen={ilmoraFeatureOpen}
          onToggle={() => setIlmoraFeatureOpen((p) => !p)}
        >
          <GroupedTiles
            items={HUB_ITEMS}
            groups={HUB_GROUPS}
            getGroup={(i) => HUB_GROUP[i.key] || "Tools"}
            renderTile={(item) => (
              <MenuTile
                key={item.key}
                Icon={item.icon}
                color={item.color}
                title={item.title}
                desc={item.desc}
                onClick={() => {
                  navigate(item.route);
                  onClose();
                }}
              />
            )}
          />
        </AccordionSection>

        {/* ── Product Accordion ── */}
        <AccordionSection
          label="Product"
          isOpen={productOpen}
          onToggle={() => setProductOpen((p) => !p)}
        >
          <GroupedTiles
            items={productMenuItems}
            groups={PRODUCT_GROUPS}
            getGroup={(i) => PRODUCT_GROUP[i.key] || "Collaboration"}
            renderTile={(item) => {
              const iconMap = {
                Cloud,
                Users,
                FileText,
                LayoutDashboard,
                Sparkles,
                CalendarCheck,
                Megaphone,
                ShieldCheck,
                Activity,
              };
              const colorMap = {
                meet: "#f97316",
                workspace: "#9333ea",
                hrhub: "#2563eb",
                digitalMarketing: "#16a34a",
                security: "#dc2626",
                observability: "#f97316",
                cnapp: "#0ea5e9",
              };
              const Icon = iconMap[item.icon] || LayoutGrid;
              const color = colorMap[item.key] || "#f97316";

              return (
                <MenuTile
                  key={item.key}
                  Icon={Icon}
                  color={color}
                  title={item.title}
                  desc={item.description}
                  onClick={() => {
                    navigate(productRoutes[item.key]);
                    onClose();
                  }}
                />
              );
            }}
          />
        </AccordionSection>
                <button
          onClick={() => {
            navigate("/workshops");
            onClose();
          }}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            padding: "15px 20px",
            border: "none",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
            background: "transparent",
            cursor: "pointer",
            textAlign: "left",
            fontSize: 15,
            fontWeight: 600,
            color: "#ffffff",
          }}
        >
          Workshops
        </button>
       

       

                {/* ── Career Tracks Accordion (replaces Skills) ── */}
        <AccordionSection
          label="Career Tracks"
          isOpen={careerOpen}
          onToggle={() => setCareerOpen((p) => !p)}
        >
                   <GroupedTiles
            items={careerItems.filter(
              (i) => !["development-engineering", "ai-agent-ai", "contact-center", "contact-center-platform"].includes(i.key)
            )}
            groups={CAREER_GROUPS}
            getGroup={(i) => i.group}
            renderTile={(item) => {
              const st = CAREER_STYLE[item.key] || { icon: LayoutGrid, color: "#f97316" };
              return (
                <MenuTile
                  key={item.key}
                  Icon={st.icon}
                  color={st.color}
                  title={item.title}
                  onClick={() => {
                    navigate(item.route);
                    onClose();
                  }}
                />
              );
            }}
          />
        </AccordionSection>

        {/* ── Skills Accordion — commented out for now
        <AccordionSection
          label="Skills"
          isOpen={certOpen}
          onToggle={() => setCertOpen((p) => !p)}
        >
          {certMenuItems.map((item) => {
            const certIconMap = { Award, Layers, Cloud, Globe };
            const certColors = {
              aws: "#f97316",
              microsoft: "#3b82f6",
              cloud: "#0ea5e9",
              google: "#22c55e",
            };
                        const Icon = certIconMap[item.icon];
            const color = certColors[item.key] || "#f97316";
            const isSoon = !!item.comingSoon;

            return (
              <button
                key={item.key}
                type="button"
                disabled={isSoon}
                aria-disabled={isSoon}
                onClick={() => {
                  if (isSoon) return;
                  navigate(certRoutes[item.key]);
                  onClose();
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 12,
                  padding: "12px 12px",
                  border: "none",
                  borderRadius: 10,
                  background: isSoon ? "rgba(249,115,22,0.10)" : "transparent",
                  cursor: isSoon ? "not-allowed" : "pointer",
                  textAlign: "left",
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    background: `${color}1f`,
                    borderRadius: 8,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {Icon && <Icon size={18} style={{ color }} />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: isSoon ? "rgba(255,255,255,0.6)" : "#ffffff",
                      margin: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    {item.title}
                    {isSoon && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          color: "#F97316",
                          border: "1px solid rgba(249,115,22,0.5)",
                          background: "rgba(249,115,22,0.10)",
                          borderRadius: 999,
                          padding: "2px 8px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        Coming Soon
                      </span>
                    )}
                  </p>
                  <p
                    style={{
                      fontSize: 12,
                      color: "#9CA3AF",
                      margin: "2px 0 0",
                    }}
                  >
                    {item.description}
                  </p>
                </div>
                {isSoon && (
                  <Lock size={16} style={{ color: "#9CA3AF", flexShrink: 0, marginTop: 2 }} />
                )}
              </button>
            );
          })}
                </AccordionSection>
        */}
        {/* Divider */}
        <div
          style={{
            height: 1,
            background: "rgba(255,255,255,0.08)",
            margin: "12px 20px",
          }}
        />

                {/* Auth section */}
                <div style={{ padding: "0 16px" }}>
          {user ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 16px",
                  background: "#232323", // ⬅ matches dropdown/footer family
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 14,
                  marginBottom: 4,
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    background: "#F97316",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 14,
                    flexShrink: 0,
                  }}
                >
                  {user.name?.charAt(0) || "U"}
                </div>
                <div style={{ minWidth: 0 }}>
                  <p
                    style={{
                      fontWeight: 600,
                      fontSize: 14,
                      color: "#ffffff",
                      margin: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {user.name || "User"}
                  </p>
                  <p
                    style={{
                      fontSize: 12,
                      color: "#9CA3AF",
                      margin: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {user.email}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  navigate("/my-learning");
                  onClose();
                }}
                style={{
                  width: "100%",
                  padding: "13px",
                  borderRadius: 14,
                  border: "1px solid rgba(255,255,255,0.08)",
                  background: "#2A2A2A",
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: 15,
                  cursor: "pointer",
                }}
              >
                Go to Dashboard
              </button>
              <button
                onClick={() => {
                  handleLogout();
                  onClose();
                }}
                style={{
                  width: "100%",
                  padding: "13px",
                  borderRadius: 14,
                  border: "1.5px solid #fecaca",
                  background: "transparent",
                  color: "#dc2626",
                  fontWeight: 600,
                  fontSize: 15,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <LogOut size={16} /> Logout
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                onClose();
                setShowLoginModal(true);
              }}
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: 14,
                border: "none",
                // ⬅ same orange gradient CTA as navbar's desktop "Get Started"
                background: "linear-gradient(135deg,#F97316,#EA580C)",
                color: "#fff",
                fontWeight: 700,
                fontSize: 15,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                boxShadow: "0 8px 20px rgba(249,115,22,0.3)",
              }}
            >
              <Sparkles size={16} /> Get Started
            </button>
          )}
        </div>
      </div>
    </div>
  );
}