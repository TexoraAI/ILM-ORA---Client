"use client";

import React, { useRef, useState } from "react";
import { Icon } from "./Icons.jsx";

const TOOLS = [
  { key: "bg", label: "Background", icon: "Image" },
  { key: "title", label: "Text", icon: "Type" },
  { key: "cta", label: "Buttons", icon: "Square" },
  { key: "shape", label: "Shapes", icon: "Star" },
  { key: "icons", label: "Icons", icon: "Smile" },
  { key: "images", label: "Images", icon: "Image" },
  { key: "ai", label: "AI Tools", icon: "Wand" },
];

const BG_PRESETS = [
  "linear-gradient(120deg,#0F172A,#1E293B 50%,#14532D)",
  "linear-gradient(120deg,#F97316,#C2410C)",
  "linear-gradient(120deg,#16A34A,#14532D)",
  "linear-gradient(120deg,#1E293B,#F97316)",
];

const LAYER_NAMES = {
  title: "Title text",
  cta: "CTA button",
  bg: "Background",
  shape: "Background shape",
};

function layerName(key) {
  if (LAYER_NAMES[key]) return LAYER_NAMES[key];
  if (String(key).startsWith("extra-")) return "Added element";
  return "Title text";
}

/**
 * BuilderSection — "Design your banner" Canva-style editor.
 * Drag the title/CTA layers around the canvas, tweak background, typography,
 * spacing, alignment, border radius and preview a couple of entrance
 * animations. Purely visual/local state — nothing here is persisted to a
 * banner yet (hook up `onSave` if you want a "Save to banner" action later).
 */
const DEFAULT_TITLE_POS = { top: 8, left: 6 };
const DEFAULT_CTA_POS = { top: 76, left: 6 };
const SAMPLE_TITLE = "Become an AI Engineer";
const SAMPLE_SUBTITLE =
  "Industry-ready training with real projects, mentorship & placement support";
const SAMPLE_CTA = "Enroll Now";

const ICON_CHOICES = ["Star", "Sparkles", "Smile", "Check", "Send", "Layers", "Click", "Calendar"];
const MAX = { name: 60, title: 60, subtitle: 120, cta: 25 };

export default function BuilderSection({
  banners = [],
  onSaveDesign,
  onCreateFromDesign,
  onCreateBanner,
  onOpenAi,
}) {
  const canvasRef = useRef(null);

  const [targetBannerId, setTargetBannerId] = useState("");
  const [saving, setSaving] = useState(false);

  const [activeTool, setActiveTool] = useState("title");
  const [selectedLayer, setSelectedLayer] = useState("title");

  const [titlePos, setTitlePos] = useState(DEFAULT_TITLE_POS);
  const [ctaPos, setCtaPos] = useState(DEFAULT_CTA_POS);

  // Text content (empty = show the sample text; only real edits are saved)
  const [titleText, setTitleText] = useState("");
  const [subtitleText, setSubtitleText] = useState("");
  const [ctaText, setCtaText] = useState("");
  const [newName, setNewName] = useState("");
  const [showBlob, setShowBlob] = useState(true);
  // Extra layers added from the Icons / Images tools: { id, kind, icon|src, pos }
  const [extras, setExtras] = useState([]);
  const extraId = useRef(1);

  const [bg, setBg] = useState(BG_PRESETS[0]);
  const [activeSwatch, setActiveSwatch] = useState(0);

  const [titleSize, setTitleSize] = useState(30);
  const [titleWeight, setTitleWeight] = useState("700");
  const [titleColor, setTitleColor] = useState("#ffffff");

  const [padding, setPadding] = useState(40);
  const [align, setAlign] = useState("left");
  const [canvasRadius, setCanvasRadius] = useState(18);
  const [ctaRadius, setCtaRadius] = useState(30);

  const [animation, setAnimation] = useState("none");
  const [playKey, setPlayKey] = useState(0);

  const selectLayer = (key, tool) => {
    setSelectedLayer(key);
    if (tool) setActiveTool(tool);
  };

  const startDrag = (e, layerKey, pos, setPos) => {
    e.preventDefault();
    selectLayer(layerKey, layerKey);
    const canvasRect = canvasRef.current.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const startLeft = pos.left;
    const startTop = pos.top;

    const onMove = (ev) => {
      const dxPct = ((ev.clientX - startX) / canvasRect.width) * 100;
      const dyPct = ((ev.clientY - startY) / canvasRect.height) * 100;
      setPos({
        left: Math.min(85, Math.max(0, startLeft + dxPct)),
        top: Math.min(80, Math.max(0, startTop + dyPct)),
      });
    };
    const onUp = () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
    };
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
  };

  const toolPanelRef = useRef(null);
  const handleToolClick = (key) => {
    setActiveTool(key);
    // Bring the tool's options into view (they can sit below the canvas on narrow layouts).
    setTimeout(() => {
      toolPanelRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }, 30);
    if (key === "title") selectLayer("title");
    else if (key === "cta") selectLayer("cta");
    else if (key === "bg") selectLayer("bg");
    else if (key === "shape") selectLayer("shape");
  };

  const resetLayout = () => {
    setTitlePos(DEFAULT_TITLE_POS);
    setCtaPos(DEFAULT_CTA_POS);
  };

  const addExtra = (extra) => {
    const id = extraId.current++;
    setExtras((prev) => [
      ...prev,
      { id, pos: { top: 20 + ((id * 9) % 40), left: 62 + ((id * 5) % 20) }, ...extra },
    ]);
    setSelectedLayer(`extra-${id}`);
  };

  const removeExtra = (id) => setExtras((prev) => prev.filter((x) => x.id !== id));

  const setExtraPos = (id) => (pos) =>
    setExtras((prev) => prev.map((x) => (x.id === id ? { ...x, pos } : x)));

  const handleImagePick = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type || !file.type.startsWith("image/")) return;
    if (file.size > 5 * 1024 * 1024) return;
    addExtra({ kind: "image", src: URL.createObjectURL(file) });
  };

  const designPayload = () => {
    const payload = {
      gradient: bg,
      titleSize,
      titleWeight,
      titleColor,
      canvasPadding: padding,
      align,
      canvasRadius,
      ctaRadius,
      animation,
    };
    // Only send text the admin actually typed, so a saved design never
    // overwrites a banner's real copy with the builder's sample text.
    if (titleText.trim()) payload.title = titleText.trim();
    if (subtitleText.trim()) payload.subtitle = subtitleText.trim();
    if (ctaText.trim()) payload.ctaText = ctaText.trim();
    return payload;
  };

  const handleSaveAsNew = async () => {
    setSaving(true);
    try {
      const ok = await onCreateFromDesign?.({
        ...designPayload(),
        name: newName.trim() || titleText.trim() || "Untitled design",
      });
      if (ok) setNewName("");
    } finally {
      setSaving(false);
    }
  };

  const alignMap = { left: "flex-start", center: "center", right: "flex-end" };

  const animClass = animation !== "none" ? `bs-anim-${animation}` : "";

  const handleSaveDesign = async () => {
    if (!targetBannerId) return;
    setSaving(true);
    try {
      await onSaveDesign?.(Number(targetBannerId), designPayload());
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="section">
      <div className="section-head">
        <div>
          <div className="eyebrow green">
            <Icon.Layers size={13} /> Builder
          </div>
          <h2>Design your banner</h2>
          <div className="sub">
            Drag layers, tweak styles on the right — changes reflect on canvas
            instantly.
          </div>
        </div>
        <div
          style={{ fontSize: 12.5, fontWeight: 700, color: "var(--bs-muted)" }}
        >
          Editing: {layerName(selectedLayer)}
        </div>
      </div>

      <div
        className="builder-save-row"
        style={{
          display: "flex",
          gap: 10,
          alignItems: "center",
          flexWrap: "wrap",
          margin: "12px 0 18px",
        }}
      >
        {banners.length === 0 ? (
          <div className="builder-empty-hint">
            <span>No banners yet — create one first, or save this design as a new draft.</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onCreateBanner}>
              <Icon.Plus size={14} /> Create banner
            </button>
          </div>
        ) : (
          <select
            className="select-mini select-chevron"
            style={{ minWidth: 220 }}
            value={targetBannerId}
            onChange={(e) => setTargetBannerId(e.target.value)}
            aria-label="Banner to apply this design to"
          >
            <option value="">Select a banner to apply this design to…</option>
            {banners.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.status})
              </option>
            ))}
          </select>
        )}
        <button
          className="btn btn-primary btn-sm"
          onClick={handleSaveDesign}
          disabled={!targetBannerId || saving}
          title={!targetBannerId ? "Select a banner first, or use “Save as new draft”" : undefined}
        >
          {saving ? (
            <span className="bs-spinner" />
          ) : (
            <>
              <Icon.Check size={14} /> Save Design to Banner
            </>
          )}
        </button>
        <span className="builder-or">or</span>
        <input
          type="text"
          className="builder-name-input"
          placeholder="New banner name"
          value={newName}
          maxLength={MAX.name}
          onChange={(e) => setNewName(e.target.value)}
          aria-label="Name for the new draft banner"
        />
        <button
          className="btn btn-secondary btn-sm"
          onClick={handleSaveAsNew}
          disabled={saving}
        >
          <Icon.Save size={14} /> Save as new draft
        </button>
      </div>

      <div className="builder-grid">
        <div className="tool-rail">
          {TOOLS.map((t) => (
            <button
              key={t.label}
              className={`tool-btn ${activeTool === t.key ? "active" : ""}`}
              onClick={() => handleToolClick(t.key)}
            >
              {Icon[t.icon]({ size: 19 })}
              {t.label}
            </button>
          ))}
        </div>

        <div className="canvas-area">
          <div className="canvas-toolbar">
            <span className="canvas-dims">1920 × 600 px</span>
            <span className="canvas-dims">Drag layers to reposition</span>
          </div>
          <div
            className="banner-canvas"
            ref={canvasRef}
            style={{ background: bg, borderRadius: canvasRadius, padding }}
          >
            {showBlob && <div className="canvas-blob" />}
            <div
              key={`title-${playKey}`}
              className={`layer layer-group ${selectedLayer === "title" ? "selected" : ""} ${animClass}`}
              style={{
                top: `${titlePos.top}%`,
                left: `${titlePos.left}%`,
                alignItems: alignMap[align],
                textAlign: align,
              }}
              onPointerDown={(e) =>
                startDrag(e, "title", titlePos, setTitlePos)
              }
              onClick={() => selectLayer("title", "title")}
            >
              <div
                className="layer-title"
                style={{
                  fontWeight: titleWeight,
                  fontSize: titleSize,
                  color: titleColor,
                }}
              >
                {titleText || SAMPLE_TITLE}
              </div>
              <div className="layer-subtitle">
                {subtitleText || SAMPLE_SUBTITLE}
              </div>
            </div>
            <div
              key={`cta-${playKey}`}
              className={`layer ${selectedLayer === "cta" ? "selected" : ""} ${animClass}`}
              style={{ top: `${ctaPos.top}%`, left: `${ctaPos.left}%` }}
              onPointerDown={(e) => startDrag(e, "cta", ctaPos, setCtaPos)}
              onClick={() => selectLayer("cta", "cta")}
            >
              <span className="layer-cta" style={{ borderRadius: ctaRadius }}>
                <Icon.ArrowUp size={14} /> {ctaText || SAMPLE_CTA}
              </span>
            </div>
            {extras.map((x) => (
              <div
                key={x.id}
                className={`layer ${selectedLayer === `extra-${x.id}` ? "selected" : ""}`}
                style={{ top: `${x.pos.top}%`, left: `${x.pos.left}%` }}
                onPointerDown={(e) => startDrag(e, `extra-${x.id}`, x.pos, setExtraPos(x.id))}
                onClick={() => setSelectedLayer(`extra-${x.id}`)}
              >
                {x.kind === "icon" ? (
                  <span className="layer-icon">{Icon[x.icon]({ size: 34 })}</span>
                ) : (
                  <img className="layer-img" src={x.src} alt="" draggable={false} />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="props-panel">
          <div className="tool-panel" key={activeTool} ref={toolPanelRef}>
            <div className="tool-panel-title">
              {TOOLS.find((t) => t.key === activeTool)?.label || "Tool"}
            </div>

            {activeTool === "bg" && (
              <div className="tool-panel-body">
                <div className="prop-label">Pick a background</div>
                <div className="swatch-row">
                  {BG_PRESETS.map((preset, i) => (
                    <div
                      key={preset}
                      className={`swatch ${activeSwatch === i ? "active" : ""}`}
                      style={{ background: preset }}
                      onClick={() => {
                        setBg(preset);
                        setActiveSwatch(i);
                      }}
                    />
                  ))}
                </div>
                <div className="color-input-row">
                  <input
                    type="color"
                    defaultValue="#0f172a"
                    onChange={(e) => {
                      setBg(e.target.value);
                      setActiveSwatch(-1);
                    }}
                  />
                  <span className="tool-hint">Or pick a solid colour</span>
                </div>
              </div>
            )}

            {activeTool === "title" && (
              <div className="tool-panel-body">
                <label className="tool-field">
                  <span>Headline <em>{titleText.length}/{MAX.title}</em></span>
                  <input
                    type="text"
                    value={titleText}
                    maxLength={MAX.title}
                    placeholder={SAMPLE_TITLE}
                    onChange={(e) => setTitleText(e.target.value)}
                  />
                </label>
                <label className="tool-field">
                  <span>Subtext <em>{subtitleText.length}/{MAX.subtitle}</em></span>
                  <input
                    type="text"
                    value={subtitleText}
                    maxLength={MAX.subtitle}
                    placeholder="Short supporting line"
                    onChange={(e) => setSubtitleText(e.target.value)}
                  />
                </label>
                <div className="tool-hint">Size, weight and colour are under Typography below.</div>
              </div>
            )}

            {activeTool === "cta" && (
              <div className="tool-panel-body">
                <label className="tool-field">
                  <span>Button text <em>{ctaText.length}/{MAX.cta}</em></span>
                  <input
                    type="text"
                    value={ctaText}
                    maxLength={MAX.cta}
                    placeholder={SAMPLE_CTA}
                    onChange={(e) => setCtaText(e.target.value)}
                  />
                </label>
                <div className="prop-label">
                  <span>Button corners</span>
                  <span>{ctaRadius}px</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="40"
                  value={ctaRadius}
                  onChange={(e) => setCtaRadius(Number(e.target.value))}
                />
              </div>
            )}

            {activeTool === "shape" && (
              <div className="tool-panel-body">
                <label className="tool-check">
                  <input
                    type="checkbox"
                    checked={showBlob}
                    onChange={(e) => setShowBlob(e.target.checked)}
                  />
                  Show background glow shape
                </label>
                <div className="prop-label">
                  <span>Canvas corners</span>
                  <span>{canvasRadius}px</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="36"
                  value={canvasRadius}
                  onChange={(e) => setCanvasRadius(Number(e.target.value))}
                />
              </div>
            )}

            {activeTool === "icons" && (
              <div className="tool-panel-body">
                <div className="prop-label">Click an icon to add it</div>
                <div className="icon-pick-grid">
                  {ICON_CHOICES.map((name) => (
                    <button
                      key={name}
                      type="button"
                      className="icon-pick"
                      title={`Add ${name} icon`}
                      onClick={() => addExtra({ kind: "icon", icon: name })}
                    >
                      {Icon[name]({ size: 20 })}
                    </button>
                  ))}
                </div>
                <div className="tool-hint">Drag the icon on the canvas to place it.</div>
              </div>
            )}

            {activeTool === "images" && (
              <div className="tool-panel-body">
                <label className="btn btn-secondary btn-sm btn-block tool-upload">
                  <Icon.Upload size={14} /> Add an image
                  <input type="file" accept="image/*" onChange={handleImagePick} hidden />
                </label>
                <div className="tool-hint">PNG / JPG, up to 5MB. Preview only — images added here are not saved with the design.</div>
              </div>
            )}

            {activeTool === "ai" && (
              <div className="tool-panel-body">
                <div className="tool-hint">
                  Let AI write the headline, subtext and CTA for you, then bring them back here.
                </div>
                <button type="button" className="btn btn-green btn-sm btn-block" onClick={() => onOpenAi && onOpenAi()}>
                  <Icon.Sparkles size={14} /> Open AI Studio
                </button>
              </div>
            )}

            {extras.length > 0 && (
              <div className="extras-list">
                <div className="prop-label">Added elements</div>
                {extras.map((x) => (
                  <div className="extra-row" key={x.id}>
                    <span>{x.kind === "icon" ? `${x.icon} icon` : "Image"}</span>
                    <button type="button" className="extra-del" onClick={() => removeExtra(x.id)} aria-label="Remove element">
                      <Icon.X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button type="button" className="btn btn-ghost btn-sm btn-block" onClick={resetLayout}>
              Reset layout
            </button>
          </div>

          <details className="prop-group" open>
            <summary>Background Settings</summary>
            <div className="prop-body">
              <div className="prop-label">Presets</div>
              <div className="swatch-row">
                {BG_PRESETS.map((preset, i) => (
                  <div
                    key={preset}
                    className={`swatch ${activeSwatch === i ? "active" : ""}`}
                    style={{ background: preset }}
                    onClick={() => {
                      setBg(preset);
                      setActiveSwatch(i);
                    }}
                  />
                ))}
              </div>
              <div className="prop-label">Custom color</div>
              <div className="color-input-row">
                <input
                  type="color"
                  value="#0f172a"
                  onChange={(e) => {
                    setBg(e.target.value);
                    setActiveSwatch(-1);
                  }}
                />
                <span style={{ fontSize: 12, color: "var(--bs-muted)" }}>
                  Pick a solid background
                </span>
              </div>
            </div>
          </details>

          <details className="prop-group" open>
            <summary>Typography</summary>
            <div className="prop-body">
              <div className="prop-row">
                <div className="prop-label">
                  <span>Title size</span>
                  <span>{titleSize}px</span>
                </div>
                <input
                  type="range"
                  min="18"
                  max="44"
                  value={titleSize}
                  onChange={(e) => setTitleSize(Number(e.target.value))}
                />
              </div>
              <div className="prop-row">
                <div className="prop-label">Title weight</div>
                <select
                  className="select-mini"
                  value={titleWeight}
                  onChange={(e) => setTitleWeight(e.target.value)}
                >
                  <option value="600">Semibold</option>
                  <option value="700">Bold</option>
                  <option value="800">Extra Bold</option>
                </select>
              </div>
              <div className="prop-row">
                <div className="prop-label">Title color</div>
                <div className="color-input-row">
                  <input
                    type="color"
                    value={titleColor}
                    onChange={(e) => setTitleColor(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </details>

          <details className="prop-group">
            <summary>Spacing</summary>
            <div className="prop-body">
              <div className="prop-row">
                <div className="prop-label">
                  <span>Canvas padding</span>
                  <span>{padding}px</span>
                </div>
                <input
                  type="range"
                  min="16"
                  max="64"
                  value={padding}
                  onChange={(e) => setPadding(Number(e.target.value))}
                />
              </div>
            </div>
          </details>

          <details className="prop-group">
            <summary>Alignment</summary>
            <div className="prop-body">
              <div className="align-row">
                <button
                  className={`align-btn ${align === "left" ? "active" : ""}`}
                  onClick={() => setAlign("left")}
                >
                  <Icon.AlignLeft size={15} />
                </button>
                <button
                  className={`align-btn ${align === "center" ? "active" : ""}`}
                  onClick={() => setAlign("center")}
                >
                  <Icon.AlignCenter size={15} />
                </button>
                <button
                  className={`align-btn ${align === "right" ? "active" : ""}`}
                  onClick={() => setAlign("right")}
                >
                  <Icon.AlignRight size={15} />
                </button>
              </div>
            </div>
          </details>

          <details className="prop-group">
            <summary>Border Radius</summary>
            <div className="prop-body">
              <div className="prop-row">
                <div className="prop-label">
                  <span>Canvas corners</span>
                  <span>{canvasRadius}px</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="36"
                  value={canvasRadius}
                  onChange={(e) => setCanvasRadius(Number(e.target.value))}
                />
              </div>
              <div className="prop-row">
                <div className="prop-label">
                  <span>Button corners</span>
                  <span>{ctaRadius}px</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="40"
                  value={ctaRadius}
                  onChange={(e) => setCtaRadius(Number(e.target.value))}
                />
              </div>
            </div>
          </details>

          <details className="prop-group">
            <summary>Animations</summary>
            <div className="prop-body">
              <div className="prop-row">
                <select
                  className="select-mini"
                  value={animation}
                  onChange={(e) => setAnimation(e.target.value)}
                >
                  <option value="none">None</option>
                  <option value="fade">Fade In</option>
                  <option value="slide">Slide Up</option>
                  <option value="zoom">Zoom In</option>
                </select>
              </div>
              <button
                className="btn btn-secondary btn-sm btn-block"
                onClick={() => setPlayKey((k) => k + 1)}
                disabled={animation === "none"}
              >
                <Icon.Sparkles size={14} /> Preview animation
              </button>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}
