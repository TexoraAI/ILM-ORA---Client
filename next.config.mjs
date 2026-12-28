/** @type {import('next').NextConfig} */
const nextConfig = {
  // Migration foundation only â€” no redirects/rewrites introduced.
  // Existing route URLs are preserved exactly via the app/ folder structure.
  reactStrictMode: true,
  poweredByHeader: false,
   images: { formats: ["image/avif", "image/webp"] },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000",
          },
        ],
      },
    ];
  },

      async redirects() {
    return [
      // Temporary: certification courses are not live yet
      { source: "/:p(aws|google|microsoft|cisco)", destination: "/all-courses", permanent: false },
      { source: "/:p(Ilmora-cisco|ilmora-microsoft-certification|ilmora-google-certification|ilmora-aws-certification)", destination: "/all-courses", permanent: false },
      { source: "/ilmora-aws-certification/:path*", destination: "/all-courses", permanent: false },

      { source: "/Ilmora-workshops", destination: "/workshops", permanent: true },
      { source: "/ilm-ora-meet", destination: "/calendry", permanent: true },
      { source: "/ilm-ora-gulf/:path*", destination: "/gulf/:path*", permanent: true },
      { source: "/ilm-ora-talk", destination: "/talk", permanent: true },
      { source: "/ilmora-talk", destination: "/talk", permanent: true },
      { source: "/platforms", destination: "/career", permanent: true },
      { source: "/school-class/:path*", destination: "/board/:path*", permanent: true },
      { source: "/ilm-demo", destination: "/onboarding", permanent: true },
    ];
  },

   // Role dashboards: browser me URL /student, /trainer, /admin, /business
  // dikhta hai, lekin content /onboarding (shell) ka render hota hai.
  // beforeFiles zaroori hai taaki app/student/page.jsx pehle match na ho.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/student", destination: "/onboarding" },
        // Trainer: only paths that ilmDemoContentRegistry.js can render. Every
        // other /trainer/* page keeps its own app/trainer route (and layout).
        { source: "/trainer", destination: "/onboarding" },
        {
          source:
            "/trainer/:section(batches|workspace|upload-videos|course-management|trash|assessments|templates|attendance|doubts-management|feedback|live|whiteboard|ai-companion|student-reports|batch-reports|performance|skill-analytics|compiler|study-plan|roadmap-upgraded)",
          destination: "/onboarding",
        },
        { source: "/trainer/batches/:batchId/students", destination: "/onboarding" },
        { source: "/trainer/course/:courseId/modules", destination: "/onboarding" },
        // :id also covers /new
        { source: "/trainer/templates/:id", destination: "/onboarding" },
        { source: "/trainer/roadmap-upgraded/:id", destination: "/onboarding" },
        { source: "/admin", destination: "/onboarding" },
        { source: "/business", destination: "/onboarding" },
        // /admin/workspace, /student/roadmap etc. bhi isi shell me khulenge
        // (login pages ko chhod kar, jaise /admin/login)
        {
          source: "/:role(student|admin|business)/:path((?!login).+)",
          destination: "/onboarding",
        },
      ],
    };
  },

  // Decouples "does the production build succeed" from "is the code
  // lint-clean" so each can be reported independently (see Day 2 report).
  // `next lint` is still run separately to surface real findings â€” most
  // are react/no-unescaped-entities on text that was copied verbatim from
  // the existing app, which never ran this lint rule under Vite.
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Vite handles `import x from "./video.mp4"` as an asset-URL import out of
  // the box; Next's default webpack config has no loader for video files.
  // This adds the equivalent asset/resource rule so the same import syntax
  // used throughout the copied pages (hero-1.mp4, etc.) keeps working.
  webpack(config) {
    config.module.rules.push({
      test: /\.(mp4|webm|ogg)$/i,
      type: "asset/resource",
      generator: {
        filename: "static/media/[name].[hash][ext]",
      },
    });
    return config;
  },
};

export default nextConfig;