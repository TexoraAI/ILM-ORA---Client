import "./globals.css";
import Script from "next/script";
import AppProviders from "@/components/AppProviders";
import TexoraChatLoader from "@/components/TexoraChatLoader";
import InvitationBanner from "@/members/invitations/InvitationBanner";
// SEO baseline reproduced from the existing index.html — nothing invented.
// Per-page metadata (title/description/OG/canonical overrides) is layered
// on top of this in Day 3; this is just the site-wide default.
export const metadata = {
  metadataBase: new URL("https://ilmora.texora.ai"),
  title: "ILM ORA - Intelligent Learning Management",
  description:
    "Master Product, Design, Growth & Marketing with live sessions from industry experts — powered by Texora AI.",
  keywords:
    "ILM ORA, online learning, live classes, product management course, UX design course, growth marketing course, Texora AI",
  authors: [{ name: "Texora Team" }],
  // title, description yahan mat likhna: har page ka apna title/description share preview mein aata hai
  openGraph: {
    siteName: "ILM ORA",
    type: "website",
    images: [
      {
        url: "https://ilmora.texora.ai/og-icon.jpg",
        width: 512,
        height: 512,
        alt: "ILM ORA - Learn Product, Design, Growth & Marketing",
      },
    ],
  },
  twitter: {
    card: "summary",
    images: ["https://ilmora.texora.ai/og-icon.jpg"],
    creator: "@texoraai",
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/images/favIcon/fav-icon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/images/favIcon/fav-icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/images/favIcon/fav-icon-48.png", sizes: "48x48", type: "image/png" },
    ],
    apple: [{ url: "/images/favIcon/fav-icon-180.png", sizes: "180x180" }],
  },
};

// [Phase 1a] Next 14 viewport export (must be separate from `metadata`).
// - viewportFit "cover" lets the page draw under notches; the pt-safe/pb-safe
//   helpers in globals.css then keep content clear of them.
// - Zoom is intentionally NOT disabled (maximumScale/userScalable) - that is
//   an accessibility failure.
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* Poppins — same <link>-based loading as the existing index.html
            (used for the ILM ORA text logo in the footer). */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&family=Sora:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        {/*
          Theme pre-hydration — copied verbatim (logic-for-logic) from the
          existing index.html inline script. Runs before paint/hydration so
          there is no light/dark flash on refresh, matching current behavior
          exactly.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var isDark = localStorage.getItem("theme") === "dark";
                  var root = document.documentElement;
                  if (isDark) {
                    root.classList.add("dark");
                    root.setAttribute("data-theme", "dark");
                  } else {
                    root.classList.remove("dark");
                    root.setAttribute("data-theme", "light");
                  }
                } catch (e) {
                  // localStorage unavailable — default to light, no-op
                }
              })();
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "EducationalOrganization",
              name: "ILM ORA",
              url: "https://ilmora.texora.ai",
              logo: "https://ilmora.texora.ai/images/favIcon/fav-icon-180.png",
              description:
                "ILM ORA offers live, expert-led classes in Product, Design, Growth & Marketing — powered by Texora AI.",
              parentOrganization: {
                "@type": "Organization",
                name: "Texora AI",
                url: "https://texora.ai",
              },
              sameAs: [
                "https://www.linkedin.com/company/texora-ai",
                "https://twitter.com/texoraai",
                                "https://www.instagram.com/texora_ai",
              ],
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "ILM ORA",
              url: "https://ilmora.texora.ai/",
              publisher: { "@type": "Organization", name: "Texora AI", url: "https://texora.ai" },
            }),
          }}
        />
      </head>
           
      <body>
        <AppProviders>{children}</AppProviders>

{/* Route-based Texora Chat Widget */}
<TexoraChatLoader />
<InvitationBanner />


        {/* <Script
          src="https://widget.toracx.texora.ai/widget.js"
          data-organization-id="6ac8af9e340454bd184149a6"
          data-api-key="tcx_218c724563a294fcaf5867824b5fb3bb32ef8e1f711a7e1341f9267aca25fbfe"
          strategy="lazyOnload"
        /> */}

        {/* Google Analytics — ILM ORA GA4 */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-VSSXY4LL8P"
          strategy="afterInteractive"
        />
                <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            window.gtag = function(){window.dataLayer.push(arguments);};
            window.gtag('js', new Date());
            window.gtag('config', 'G-VSSXY4LL8P');
          `}
        </Script>

        {/* Microsoft Clarity Tracking — ILM ORA */}
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "zx2odx9l1d");
          `}
        </Script>
      </body>
    </html>


  );
}