export default function sitemap() {
  const base = "https://ilmora.texora.ai";

  const entries = [
    { path: "/", priority: 1.0 },
    { path: "/all-courses", priority: 0.9 },

    { path: "/student-hub", priority: 0.8 },
    { path: "/trainer-hub", priority: 0.8 },
    { path: "/manager-hub", priority: 0.8 },
    { path: "/resume-builder", priority: 0.8 },

    { path: "/study-abroad", priority: 0.7 },
    { path: "/gulf", priority: 0.7 },
    { path: "/calendry", priority: 0.7 },
    { path: "/talk", priority: 0.6 },
    { path: "/career", priority: 0.6 },
    { path: "/fde-academy", priority: 0.6 },
    { path: "/workspace", priority: 0.6 },

    { path: "/workshops", priority: 0.7 },

    { path: "/board", priority: 0.6 },
    { path: "/board/9", priority: 0.6 },
    { path: "/board/9/math", priority: 0.6 },
    { path: "/board/9/ai", priority: 0.6 },

    { path: "/about", priority: 0.6 },
    { path: "/pricing", priority: 0.6 },
    { path: "/careers", priority: 0.5 },
    { path: "/contact", priority: 0.5 },
    { path: "/faq", priority: 0.5 },
    { path: "/help-center", priority: 0.5 },

    { path: "/ai-companion", priority: 0.6 },
    { path: "/whiteboard", priority: 0.6 },
    { path: "/coding-lab", priority: 0.6 },
    { path: "/study-plan", priority: 0.6 },

    // Hubs and programs (URLs match folder names, case-sensitive)
    { path: "/Hr-Hub", priority: 0.7 },
    { path: "/digital-marketing-hub", priority: 0.7 },
    { path: "/futurism", priority: 0.6 },
    { path: "/ilmoralaw", priority: 0.6 },
    { path: "/iq-test", priority: 0.6 },
    { path: "/life-skills", priority: 0.6 },
    { path: "/life-skills/ai", priority: 0.6 },
    { path: "/personality-development", priority: 0.6 },
    { path: "/storyline", priority: 0.5 },
    { path: "/syllabus", priority: 0.5 },
    { path: "/toracx-agentic-cx", priority: 0.6 },
    { path: "/watch-now", priority: 0.6 },

    { path: "/projectmanagement", priority: 0.6 },
    { path: "/security", priority: 0.6 },
    { path: "/texorasecops", priority: 0.6 },
    { path: "/development-engineering-platform/overview", priority: 0.6 },
    { path: "/contact-sales", priority: 0.6 },
    { path: "/request-demo", priority: 0.6 },

    { path: "/privacy-policy", priority: 0.3 },
    { path: "/terms-of-service", priority: 0.3 },
  ];

  return entries.map((e) => ({
    url: `${base}${e.path}`,
    priority: e.priority,
  }));
}