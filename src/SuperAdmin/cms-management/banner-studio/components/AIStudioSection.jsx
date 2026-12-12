"use client";

import React, { useState } from "react";
import { Icon } from "./Icons.jsx";
// ── Real backend, not a client-side mock anymore ──────────────────────────
// ADJUST THIS PATH to wherever courseService.js actually lives relative to
// this file, e.g. '../../services/courseService' or
// '../../../services/courseService'.
import { courseService } from "../../../../services/courseService";

export default function AIStudioSection({ onUseBanner }) {
  const PROMPT_MAX = 500;
  const PROMPT_MIN = 10;
  const CUSTOM_MAX = 60;
  const [prompt, setPrompt] = useState("");
  const [attempted, setAttempted] = useState(false);
  const CUSTOM_VALUE = "__custom__";

  const [audience, setAudience] = useState("");
  const [audienceCustom, setAudienceCustom] = useState("");

  const [theme, setTheme] = useState("");
  const [themeCustom, setThemeCustom] = useState("");

  const [bannerType, setBannerType] = useState("");
  const [bannerTypeCustom, setBannerTypeCustom] = useState("");

  const [style, setStyle] = useState("");
  const [styleCustom, setStyleCustom] = useState("");

  // Resolves whichever field to what actually gets sent to the backend —
  // the free-typed value when "Other" is picked, otherwise the dropdown value.
  const resolve = (value, custom) =>
    value === CUSTOM_VALUE ? custom.trim() : value;
  const [status, setStatus] = useState("idle"); // idle | generating | generated | error
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const fieldErrors = {
    prompt:
      prompt.trim().length === 0
        ? "Please describe the banner you want."
        : prompt.trim().length < PROMPT_MIN
          ? `Please write at least ${PROMPT_MIN} characters.`
          : "",
    audience: !resolve(audience, audienceCustom) ? "Please select an audience." : "",
    theme: !resolve(theme, themeCustom) ? "Please select a theme." : "",
    bannerType: !resolve(bannerType, bannerTypeCustom) ? "Please select a banner type." : "",
    style: !resolve(style, styleCustom) ? "Please select a style." : "",
  };
  const hasErrors = Object.values(fieldErrors).some(Boolean);
  const err = (k) =>
    attempted && fieldErrors[k] ? (
      <span className="bs-field-error">{fieldErrors[k]}</span>
    ) : null;

  const handleGenerate = async () => {
    setAttempted(true);
    if (hasErrors) return;
    setStatus("generating");
    setErrorMsg(null);
    try {
      const { data } = await courseService.generateBannerWithAI({
        prompt,
        audience: resolve(audience, audienceCustom),
        theme: resolve(theme, themeCustom),
        bannerType: resolve(bannerType, bannerTypeCustom),
        style: resolve(style, styleCustom),
      });
      // Backend may wrap the result ({ data: {...} }) or return it flat —
      // handle both without throwing.
      const generated = data?.data ?? data;
      setResult(generated);
      setStatus("generated");
    } catch (err) {
      console.error("AI banner generation failed", err);
      setErrorMsg("Failed to generate banner. Please try again.");
      setStatus("idle");
    }
  };

  const handleUseBanner = () => {
    if (!result) return;
    // Pass the full AI result up — BannerStudioPage decides how to persist
    // it (courseService.saveAiGeneratedBanner).
    onUseBanner?.(result);
  };

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <div className="eyebrow">
            <Icon.Sparkles size={13} /> AI Studio
          </div>
          <h2>Generate a banner with AI</h2>
          <div className="sub">
            Describe what you need — ILM ORA's AI drafts the copy, layout and
            CTA instantly.
          </div>
        </div>
      </div>

      <div className="ai-panel">
        <div className="ai-grid">
          <div>
            <div className="field">
              <label>Prompt <span className="req">*</span></label>
              <textarea
                value={prompt}
                maxLength={PROMPT_MAX}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. A bold promo banner announcing our new AI Engineering bootcamp with a strong call to enroll"
              />
              <div className="bs-counter-row">
                {err("prompt") || <span />}
                <span className={`bs-counter${prompt.length >= PROMPT_MAX ? " max" : ""}`}>
                  {prompt.length}/{PROMPT_MAX}
                </span>
              </div>
            </div>
            <div className="ai-form-grid">
              <div className="field">
                <label>Audience <span className="req">*</span></label>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                >
                  <option value="" disabled>Select audience</option>
                  <option>Working Professionals</option>
                  <option>College Students</option>
                  <option>Career Switchers</option>
                  <option>Enterprise L&D Teams</option>
                  <option>Freshers / Recent Graduates</option>
                  <option>Homemakers Returning to Work</option>
                  <option>Freelancers</option>
                  <option value={CUSTOM_VALUE}>Other — type your own…</option>
                </select>
                {audience === CUSTOM_VALUE && (
                  <input
                    type="text"
                    className="mt-2"
                    placeholder="e.g. Non-tech founders learning to code"
                    value={audienceCustom}
                    maxLength={CUSTOM_MAX}
                    onChange={(e) => setAudienceCustom(e.target.value)}
                  />
                )}
                {audience === CUSTOM_VALUE && (
                  <span className="bs-counter">{audienceCustom.length}/{CUSTOM_MAX}</span>
                )}
                {err("audience")}
              </div>

              <div className="field">
                <label>Theme <span className="req">*</span></label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                >
                  <option value="" disabled>Select theme</option>
                  <option>AI &amp; Machine Learning</option>
                  <option>Web Development</option>
                  <option>Data Science</option>
                  <option>Cloud &amp; DevOps</option>
                  <option>Cybersecurity</option>
                  <option>UI/UX Design</option>
                  <option>Digital Marketing</option>
                  <option>Product Management</option>
                  <option value={CUSTOM_VALUE}>Other — type your own…</option>
                </select>
                {theme === CUSTOM_VALUE && (
                  <input
                    type="text"
                    className="mt-2"
                    placeholder="e.g. Blockchain & Web3 Development"
                    value={themeCustom}
                    maxLength={CUSTOM_MAX}
                    onChange={(e) => setThemeCustom(e.target.value)}
                  />
                )}
                {theme === CUSTOM_VALUE && (
                  <span className="bs-counter">{themeCustom.length}/{CUSTOM_MAX}</span>
                )}
                {err("theme")}
              </div>

              <div className="field">
                <label>Banner Type <span className="req">*</span></label>
                <select
                  value={bannerType}
                  onChange={(e) => setBannerType(e.target.value)}
                >
                  <option value="" disabled>Select banner type</option>
                  <option>Course Promotion</option>
                  <option>Seasonal Sale</option>
                  <option>Webinar / Event</option>
                  <option>New Launch</option>
                  <option>Early Bird Offer</option>
                  <option>Last Chance / Deadline</option>
                  <option>Free Trial / Demo</option>
                  <option value={CUSTOM_VALUE}>Other — type your own…</option>
                </select>
                {bannerType === CUSTOM_VALUE && (
                  <input
                    type="text"
                    className="mt-2"
                    placeholder="e.g. Alumni referral bonus announcement"
                    value={bannerTypeCustom}
                    maxLength={CUSTOM_MAX}
                    onChange={(e) => setBannerTypeCustom(e.target.value)}
                  />
                )}
                {bannerType === CUSTOM_VALUE && (
                  <span className="bs-counter">{bannerTypeCustom.length}/{CUSTOM_MAX}</span>
                )}
                {err("bannerType")}
              </div>

              <div className="field">
                <label>Style <span className="req">*</span></label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                >
                  <option value="" disabled>Select style</option>
                  <option>Bold &amp; Modern</option>
                  <option>Minimal &amp; Clean</option>
                  <option>Playful &amp; Vibrant</option>
                  <option>Corporate &amp; Trustworthy</option>
                  <option>Dark &amp; Premium</option>
                  <option>Warm &amp; Friendly</option>
                  <option>Futuristic &amp; Tech</option>
                  <option value={CUSTOM_VALUE}>Other — type your own…</option>
                </select>
                {style === CUSTOM_VALUE && (
                  <input
                    type="text"
                    className="mt-2"
                    placeholder="e.g. Retro 90s neon aesthetic"
                    value={styleCustom}
                    maxLength={CUSTOM_MAX}
                    onChange={(e) => setStyleCustom(e.target.value)}
                  />
                )}
                {style === CUSTOM_VALUE && (
                  <span className="bs-counter">{styleCustom.length}/{CUSTOM_MAX}</span>
                )}
                {err("style")}
              </div>
            </div>
            <button
              className="btn btn-primary ai-generate-btn"
              onClick={handleGenerate}
              disabled={status === "generating"}
            >
              {status === "generating" ? (
                <>
                  <span className="bs-spinner" /> Generating…
                </>
              ) : (
                <>
                  <Icon.Wand size={16} /> Generate with AI
                </>
              )}
            </button>
            {errorMsg && (
              <div style={{ color: "#c0392b", fontSize: 13, marginTop: 8 }}>
                {errorMsg}
              </div>
            )}
          </div>

          <div className="ai-result">
            <div className="ai-result-head">
              <span>
                <Icon.Sparkles size={14} /> AI Preview
              </span>
              <span style={{ color: "var(--bs-muted-2, var(--bs-muted))" }}>
                {status === "idle"
                  ? "Idle"
                  : status === "generating"
                    ? "Generating…"
                    : "Generated"}
              </span>
            </div>
            <div className="ai-preview-stage">
              {status === "idle" && (
                <div className="ai-placeholder">
                  <Icon.Image size={34} />
                  <p>
                    Your AI-generated banner will appear here. Fill the prompt
                    and click Generate.
                  </p>
                </div>
              )}
              {status === "generating" && (
                <div className="ai-loading">
                  <div className="ai-dots">
                    <span />
                    <span />
                    <span />
                  </div>
                  <p>Drafting copy, layout &amp; CTA…</p>
                </div>
              )}
              {status === "generated" && result && (
                <div style={{ width: "100%" }}>
                  <div
                    className="mock-banner"
                    style={
                      result.desktopImageUrl
                        ? {
                            backgroundImage: `url(${result.desktopImageUrl})`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                          }
                        : undefined
                    }
                  >
                    <div className="mock-eyebrow">
                      {result.eyebrow ?? theme}
                    </div>
                    <div className="mock-title">{result.title}</div>
                    <div className="mock-sub">
                      {result.sub ?? result.subtitle}
                    </div>
                    <span className="mock-cta">
                      <Icon.ArrowUp size={13} />{" "}
                      {result.cta ?? result.ctaText ?? "Enroll Now"}
                    </span>
                  </div>
                  <div className="gen-caption">
                    Generated for {audience} · {style} style
                  </div>
                  {onUseBanner && (
                    <button
                      className="btn btn-secondary btn-sm btn-block"
                      style={{ marginTop: 12 }}
                      onClick={handleUseBanner}
                    >
                      <Icon.Plus size={14} /> Add to Banners
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
