"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Star, Upload, User, Crop, Trash2 } from "lucide-react";
import { courseService } from "../../../services/courseService"; // adjust path
const EMPTY_FORM = {
  candidateName: "",
  designation: "",
  company: "",
  rating: 5,
  feedbackMessage: "",
  profileImage: "",
  status: "",
  isFeatured: false,
};

// ── Field limits + validation ────────────────────────────────
const LIMITS = {
  candidateName: { label: "Candidate name", min: 2, max: 50, kind: "name" },
  designation: { label: "Designation", min: 2, max: 60, kind: "text" },
  company: { label: "Company name", min: 2, max: 60, kind: "text" },
  feedbackMessage: { label: "Feedback message", min: 20, max: 500, kind: "text" },
};

const looksRandom = (v) => {
  const t = v.toLowerCase().replace(/\s+/g, "");
  if (/(.)\1{3,}/.test(t)) return true; // qqqq, aaaaa
  if (/(qwert|asdfg|zxcvb|12345|qazws)/.test(t)) return true; // keyboard mash
  // a long word with no vowels at all (e.g. "bcdfgh")
  return v
    .toLowerCase()
    .split(/\s+/)
    .some((w) => /^[a-z]{5,}$/.test(w) && !/[aeiouy]/.test(w));
};

const checkField = (key, raw) => {
  const { label, min, max, kind } = LIMITS[key];
  const v = String(raw ?? "").trim();
  if (!v) return `${label} is required`;
  if (v.length < min) return `${label} must be at least ${min} characters`;
  if (v.length > max) return `${label} must be at most ${max} characters`;
  if (kind === "name") {
    if (!/^[\p{L}][\p{L}\s.'’-]*$/u.test(v))
      return `${label} can only contain letters, spaces and . ' -`;
  } else if (!/\p{L}/u.test(v)) {
    return `${label} must contain letters`;
  }
  if (looksRandom(v)) return `Please enter a valid ${label.toLowerCase()}`;
  if (key === "feedbackMessage" && v.split(/\s+/).length < 4)
    return "Please write a meaningful feedback (at least 4 words)";
  return "";
};

// ── Circular image cropper (drag to move, slider to zoom) ────
const CROP_VIEW = 260;
const CROP_OUT = 400;

const ImageCropper = ({ src, onCancel, onApply, dark }) => {
  const [nat, setNat] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const imgRef = useRef(null);
  const drag = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const base = nat ? Math.max(CROP_VIEW / nat.w, CROP_VIEW / nat.h) : 1;
  const scale = base * zoom;

  const clamp = (p, sc) => {
    if (!nat) return p;
    const mx = Math.max(0, (nat.w * sc - CROP_VIEW) / 2);
    const my = Math.max(0, (nat.h * sc - CROP_VIEW) / 2);
    return {
      x: Math.min(mx, Math.max(-mx, p.x)),
      y: Math.min(my, Math.max(-my, p.y)),
    };
  };

  const onZoom = (z) => {
    setZoom(z);
    setPos((p) => clamp(p, base * z));
  };

  const down = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, p: pos };
  };
  const move = (e) => {
    if (!drag.current) return;
    setPos(
      clamp(
        {
          x: drag.current.p.x + (e.clientX - drag.current.x),
          y: drag.current.p.y + (e.clientY - drag.current.y),
        },
        scale,
      ),
    );
  };
  const up = () => {
    drag.current = null;
  };

  const apply = () => {
    if (!nat || !imgRef.current) return;
    const w = nat.w * scale;
    const h = nat.h * scale;
    const left = CROP_VIEW / 2 + pos.x - w / 2;
    const top = CROP_VIEW / 2 + pos.y - h / 2;
    const canvas = document.createElement("canvas");
    canvas.width = CROP_OUT;
    canvas.height = CROP_OUT;
    canvas
      .getContext("2d")
      .drawImage(
        imgRef.current,
        -left / scale,
        -top / scale,
        CROP_VIEW / scale,
        CROP_VIEW / scale,
        0,
        0,
        CROP_OUT,
        CROP_OUT,
      );
    canvas.toBlob(
      (blob) => {
        if (blob) onApply(new File([blob], "mentor.jpg", { type: "image/jpeg" }));
      },
      "image/jpeg",
      0.9,
    );
  };

  const left = nat ? CROP_VIEW / 2 + pos.x - (nat.w * scale) / 2 : 0;
  const top = nat ? CROP_VIEW / 2 + pos.y - (nat.h * scale) / 2 : 0;

  return createPortal(
    <div className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Crop photo"
        className={`w-full max-w-sm rounded-2xl shadow-2xl p-5 ${
          dark ? "bg-[#0f0f1a] border border-white/10 text-white" : "bg-white text-gray-900"
        }`}
      >
        <h3 className="font-semibold text-base mb-1">Crop photo</h3>
        <p className={`text-xs mb-4 ${dark ? "text-slate-400" : "text-gray-500"}`}>
          Drag to reposition, use the slider to zoom.
        </p>
        <div
          className="relative mx-auto overflow-hidden bg-black select-none touch-none cursor-move rounded-xl"
          style={{ width: CROP_VIEW, height: CROP_VIEW, maxWidth: "100%" }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <img
            ref={imgRef}
            src={src}
            alt="Crop"
            draggable={false}
            onLoad={(e) => setNat({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
            style={{
              position: "absolute",
              maxWidth: "none",
              left,
              top,
              width: nat ? nat.w * scale : "auto",
              height: nat ? nat.h * scale : "auto",
              visibility: nat ? "visible" : "hidden",
            }}
          />
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              boxShadow: "0 0 0 999px rgba(0,0,0,0.55)",
              border: "2px solid rgba(255,255,255,0.9)",
            }}
          />
        </div>
        <div className="flex items-center gap-3 mt-4">
          <span className="text-xs">Zoom</span>
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={zoom}
            onChange={(e) => onZoom(Number(e.target.value))}
            className="flex-1 accent-violet-600"
            aria-label="Zoom"
          />
        </div>
        <div className="flex gap-3 mt-5">
          <button
            type="button"
            onClick={onCancel}
            className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
              dark
                ? "border-white/10 text-slate-300 hover:bg-white/5"
                : "border-gray-200 text-gray-700 hover:bg-gray-50"
            }`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={apply}
            disabled={!nat}
            className="flex-1 px-4 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
          >
            Apply
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

const MentorDrawer = ({ isOpen, onClose, onSubmit, editData, mode, dark }) => {
  const DEFAULT_WIDTH = 440;
  const MIN_WIDTH = 360;
  const MAX_WIDTH = 700;

  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const dragRef = useRef({ dragging: false, startX: 0, startW: DEFAULT_WIDTH });

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [imagePreview, setImagePreview] = useState("");
  const [hoveredStar, setHoveredStar] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [cropSrc, setCropSrc] = useState("");
  const fileRef = useRef();
  // Bumped whenever the form is reset, so an upload that finishes late can never
  // write its result into a different mentor's form.
  const formEpoch = useRef(0);
  // API values can be null — never call .length / .trim() on them directly
  const v = (k) => form[k] ?? "";

  useEffect(() => {
    if (isOpen) {
      formEpoch.current += 1;
      if (editData && (mode === "edit" || mode === "view")) {
        setForm({
          ...EMPTY_FORM,
          ...editData,
          // option values are lower-case ("active" / "inactive")
          status: String(editData.status ?? "").toLowerCase(),
        });
        setImagePreview(editData.profileImage || "");
      } else {
        setForm(EMPTY_FORM);
        setImagePreview("");
      }
      setErrors({});
      setHoveredStar(0);
      setUploading(false);
      setCropSrc((prev) => {
        if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
        return "";
      });
    }
  }, [isOpen, editData, mode]);

  // Drag-to-resize
  useEffect(() => {
    const onMove = (e) => {
      if (!dragRef.current.dragging) return;
      const delta = dragRef.current.startX - e.clientX;
      const newW = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, dragRef.current.startW + delta));
      setWidth(newW);
    };
    const onUp = () => {
      if (dragRef.current.dragging) {
        dragRef.current.dragging = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, []);

  // Esc closes the drawer (the cropper handles its own Esc first)
  useEffect(() => {
    if (!isOpen || cropSrc) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      // let an open confirm dialog (e.g. delete) take the Esc instead of closing the drawer too
      if (document.querySelector('[role="dialog"]')) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, cropSrc, onClose]);

  const onDragStart = (e) => {
    e.preventDefault();
    dragRef.current = { dragging: true, startX: e.clientX, startW: width };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const validate = () => {
    const errs = {};
    Object.keys(LIMITS).forEach((k) => {
      const m = checkField(k, form[k]);
      if (m) errs[k] = m;
    });
    if (!form.status) errs.status = "Please select a status";
    if (uploading) errs.profileImage = "Please wait for the image to finish uploading";
    return errs;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const closeCropper = () => {
    setCropSrc((prev) => {
      if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      return "";
    });
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // allow picking the same file again
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrors((prev) => ({ ...prev, profileImage: "Please upload a valid image file" }));
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, profileImage: "Image size must be under 2MB" }));
      return;
    }

    setErrors((prev) => ({ ...prev, profileImage: "" }));
    setCropSrc(URL.createObjectURL(file)); // open the cropper first
  };

  const uploadCropped = async (file) => {
    closeCropper();
    const epoch = formEpoch.current;
    const stale = () => epoch !== formEpoch.current;

    // Local preview only — never sent to backend
    const reader = new FileReader();
    reader.onload = (ev) => !stale() && setImagePreview(ev.target.result);
    reader.readAsDataURL(file);

    // Real upload — this is what produces the S3 key
    setUploading(true);
    setErrors((prev) => ({ ...prev, profileImage: "" }));
    try {
      const { data } = await courseService.uploadMentorImage(file);
      if (stale()) return;
      if (!data?.key) throw new Error("Upload returned no key");
      setForm((prev) => ({ ...prev, profileImage: data.key })); // S3 key, not base64
    } catch (err) {
      if (stale()) return;
      console.error("Image upload failed", err);
      setErrors((prev) => ({ ...prev, profileImage: "Upload failed. Please try again." }));
      setImagePreview(""); // roll back preview since upload failed
    } finally {
      if (!stale()) setUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setImagePreview("");
    setForm((prev) => ({ ...prev, profileImage: "" }));
    setErrors((prev) => ({ ...prev, profileImage: "" }));
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleCropExisting = async () => {
    try {
      const res = await fetch(imagePreview);
      const blob = await res.blob();
      setCropSrc(URL.createObjectURL(blob));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        profileImage: "This photo can't be cropped here. Please upload a new photo.",
      }));
    }
  };

  const handleSubmit = () => {
    if (uploading) return;
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSubmit({
      ...form,
      candidateName: v("candidateName").trim(),
      designation: v("designation").trim(),
      company: v("company").trim(),
      feedbackMessage: v("feedbackMessage").trim(),
    });
  };

  const isView = mode === "view";
  const title =
    mode === "add" ? "Add New Mentor Feedback" : mode === "edit" ? "Edit Mentor Feedback" : "View Mentor Feedback";

  // Theme helpers (same tokens as the other admin pages)
  const drawerBg = dark ? "bg-[#0f0f1a]" : "bg-white";
  const borderCls = dark ? "border-white/[0.06]" : "border-gray-200";
  const labelCls = dark ? "text-slate-300" : "text-gray-700";
  const footerBg = dark ? "bg-[#0f0f1a]" : "bg-gray-50/70";
  const inputBase = dark
    ? "bg-white/[0.04] border-white/10 text-white placeholder-slate-600 focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20"
    : "bg-white border-gray-200 text-gray-900 placeholder-gray-400 focus:border-violet-400 focus:ring-2 focus:ring-violet-100";
  const inputView = dark
    ? "bg-white/[0.02] text-slate-400 cursor-not-allowed"
    : "bg-gray-50 text-gray-600 cursor-not-allowed";
  const inputErr = dark ? "!border-rose-500/50 bg-rose-500/5" : "!border-rose-400 bg-rose-50/60";
  const errText = dark ? "text-rose-400" : "text-rose-500";
  const charCount = dark ? "text-slate-600" : "text-gray-400";
  const starEmpty = dark ? "text-white/10" : "text-gray-300";
  const featuredBox = dark ? "bg-violet-500/10 border-violet-500/20" : "bg-violet-50 border-violet-100";
  const featuredTitle = dark ? "text-violet-200" : "text-violet-800";
  const featuredSub = dark ? "text-violet-400" : "text-violet-600";
  const cancelBtn = dark
    ? "border border-white/10 text-slate-300 hover:bg-white/5"
    : "border border-gray-200 text-gray-700 hover:bg-gray-50";
  const outlineBtn = dark
    ? "border-white/10 text-slate-300 hover:bg-white/5"
    : "border-gray-200 text-gray-600 hover:bg-gray-50";

  const field = (name, label, placeholder) => (
    <div>
      <label htmlFor={`mentor-${name}`} className={`block text-sm font-semibold mb-1.5 ${labelCls}`}>
        {label} <span className="text-rose-500">*</span>
      </label>
      <input
        id={`mentor-${name}`}
        name={name}
        value={v(name)}
        onChange={handleChange}
        disabled={isView}
        maxLength={LIMITS[name].max}
        placeholder={placeholder}
        className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all ${inputBase} ${errors[name] ? inputErr : ""} ${isView ? inputView : ""}`}
      />
      <div className="flex justify-between mt-1 gap-2">
        {errors[name] ? <p className={`text-xs ${errText}`}>{errors[name]}</p> : <span />}
        <p className={`text-xs flex-shrink-0 ${charCount}`}>
          {v(name).length}/{LIMITS[name].max}
        </p>
      </div>
    </div>
  );

  // Flex child that slides in/out: closed ⇒ width 0 + overflow hidden
  return (
    <div
      style={{ width: isOpen ? `${width}px` : 0, maxWidth: "100vw" }}
      className={`relative flex-shrink-0 flex flex-col h-screen sticky top-0 overflow-hidden transition-[width] duration-300 ease-in-out ${isOpen ? `border-l ${borderCls}` : ""} ${drawerBg}`}
    >
      {/* Inner wrapper keeps content at full width so it doesn't squish during animation */}
      <div style={{ width: `${width}px`, maxWidth: "100vw" }} className="flex flex-col h-full">
        {/* Drag handle */}
        <div
          onMouseDown={onDragStart}
          title="Drag to resize"
          className={`absolute left-0 top-0 w-1.5 h-full cursor-col-resize z-10 group transition-colors ${
            dark ? "hover:bg-violet-500/30" : "hover:bg-violet-400/25"
          }`}
        >
          <div className="absolute top-1/2 -translate-y-1/2 left-0 w-1.5 flex flex-col items-center gap-[3px] opacity-0 group-hover:opacity-70 transition-opacity">
            {[...Array(6)].map((_, i) => (
              <span key={i} className={`w-[3px] h-[3px] rounded-full ${dark ? "bg-violet-400" : "bg-violet-500"}`} />
            ))}
          </div>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 bg-violet-600 flex-shrink-0">
          <div className="min-w-0">
            <h2 className="text-white font-semibold text-base truncate">{title}</h2>
            <p className="text-violet-100/80 text-xs mt-0.5">Landing page testimonial card</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close drawer"
            className="p-2 rounded-xl bg-white/15 text-white hover:bg-white/25 transition-colors flex-shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
          {/* Profile Image */}
          <div>
            <label className={`block text-sm font-semibold mb-2 ${labelCls}`}>Profile Image</label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full overflow-hidden bg-violet-600 flex items-center justify-center flex-shrink-0 border-2 border-violet-100">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <User size={24} className="text-white" />
                )}
              </div>
              {!isView && (
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileRef.current?.click()}
                      className={`flex items-center gap-2 px-4 py-2 border-2 border-dashed rounded-xl text-sm font-medium transition-colors disabled:opacity-60 ${
                        dark
                          ? "border-violet-500/40 text-violet-400 hover:border-violet-400 hover:bg-violet-500/5"
                          : "border-violet-300 text-violet-600 hover:bg-violet-50"
                      }`}
                    >
                      <Upload size={15} />
                      {uploading ? "Uploading..." : imagePreview ? "Change" : "Upload Photo"}
                    </button>
                    {imagePreview && (
                      <>
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={handleCropExisting}
                          title="Crop photo"
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-medium transition-colors disabled:opacity-60 ${outlineBtn}`}
                        >
                          <Crop size={15} /> Crop
                        </button>
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={handleRemoveImage}
                          title="Remove photo"
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-medium transition-colors disabled:opacity-60 ${
                            dark
                              ? "border-rose-500/30 text-rose-400 hover:bg-rose-500/10"
                              : "border-rose-200 text-rose-600 hover:bg-rose-50"
                          }`}
                        >
                          <Trash2 size={15} /> Remove
                        </button>
                      </>
                    )}
                  </div>
                  <p className={`text-xs mt-1 ${charCount}`}>JPG, PNG up to 2MB</p>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                </div>
              )}
            </div>
            {errors.profileImage && <p className={`text-xs mt-1 ${errText}`}>{errors.profileImage}</p>}
          </div>

          {field("candidateName", "Candidate Name", "e.g. Priya Sharma")}
          {field("designation", "Designation", "e.g. Product Manager")}
          {field("company", "Company Name", "e.g. Flipkart")}

          {/* Rating */}
          <div>
            <label className={`block text-sm font-semibold mb-2 ${labelCls}`}>
              Rating <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  disabled={isView}
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  onClick={() => !isView && setForm((prev) => ({ ...prev, rating: star }))}
                  onMouseEnter={() => !isView && setHoveredStar(star)}
                  onMouseLeave={() => !isView && setHoveredStar(0)}
                  className="transition-transform hover:scale-110 disabled:cursor-not-allowed"
                >
                  <Star
                    size={28}
                    className={`transition-colors ${star <= (hoveredStar || form.rating) ? "text-yellow-400 fill-yellow-400" : starEmpty}`}
                  />
                </button>
              ))}
              <span className={`ml-2 text-sm font-medium ${dark ? "text-slate-400" : "text-gray-500"}`}>
                {form.rating ?? 0} / 5
              </span>
            </div>
          </div>

          {/* Feedback Message */}
          <div>
            <label htmlFor="mentor-feedbackMessage" className={`block text-sm font-semibold mb-1.5 ${labelCls}`}>
              Feedback Message <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="mentor-feedbackMessage"
              name="feedbackMessage"
              value={v("feedbackMessage")}
              onChange={handleChange}
              disabled={isView}
              rows={4}
              maxLength={LIMITS.feedbackMessage.max}
              placeholder="Write the testimonial/feedback that will appear on the landing page..."
              className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all resize-none ${inputBase} ${errors.feedbackMessage ? inputErr : ""} ${isView ? inputView : ""}`}
            />
            <div className="flex justify-between mt-1">
              {errors.feedbackMessage ? <p className={`text-xs ${errText}`}>{errors.feedbackMessage}</p> : <span />}
              <p className={`text-xs ${charCount}`}>
                {v("feedbackMessage").length}/{LIMITS.feedbackMessage.max}
              </p>
            </div>
          </div>

          {/* Status */}
          <div>
            <label htmlFor="mentor-status" className={`block text-sm font-semibold mb-1.5 ${labelCls}`}>
              Status <span className="text-rose-500">*</span>
            </label>
            <select
              id="mentor-status"
              name="status"
              value={v("status")}
              onChange={handleChange}
              disabled={isView}
              className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-all ${inputBase} ${errors.status ? inputErr : ""} ${isView ? inputView : ""}`}
            >
              <option value="" disabled>
                Please select status
              </option>
              <option value="active">Active — Visible on Landing Page</option>
              <option value="inactive">Inactive — Hidden from Landing Page</option>
            </select>
            {errors.status && <p className={`text-xs mt-1 ${errText}`}>{errors.status}</p>}
          </div>

          {/* Featured */}
          <div className={`flex items-center justify-between gap-3 p-4 rounded-xl border ${featuredBox}`}>
            <div className="min-w-0">
              <p className={`text-sm font-semibold ${featuredTitle}`}>Featured Feedback</p>
              <p className={`text-xs mt-0.5 ${featuredSub}`}>Highlight this card on the landing page</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
              <input
                type="checkbox"
                name="isFeatured"
                aria-label="Featured feedback"
                checked={!!form.isFeatured}
                onChange={handleChange}
                disabled={isView}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-violet-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600 peer-disabled:opacity-60 peer-disabled:cursor-not-allowed" />
            </label>
          </div>

          {/* Preview */}
          {(v("candidateName") || v("feedbackMessage")) && (
            <div>
              <label
                className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${dark ? "text-slate-500" : "text-gray-400"}`}
              >
                Preview — Landing Page Card
              </label>
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-4 text-white">
                <div className="flex gap-0.5 mb-3">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={12}
                      className={s <= form.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-600"}
                    />
                  ))}
                </div>
                <p className="text-gray-300 text-xs leading-relaxed italic mb-3 break-words">
                  "{v("feedbackMessage") || "Your feedback message will appear here..."}"
                </p>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-violet-600 flex items-center justify-center flex-shrink-0">
                    {imagePreview ? (
                      <img src={imagePreview} alt="preview" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white text-xs font-bold">{v("candidateName").charAt(0) || "M"}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-white text-xs font-semibold truncate">{v("candidateName") || "Candidate Name"}</p>
                    <p className="text-gray-400 text-[10px] truncate">
                      {v("designation") || "Designation"}
                      {v("company") ? ` @ ${v("company")}` : ""}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {!isView && (
          <div className={`px-6 py-4 border-t flex gap-3 flex-shrink-0 ${borderCls} ${footerBg}`}>
            <button
              onClick={onClose}
              className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${cancelBtn}`}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={uploading}
              className="flex-1 px-4 py-2.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm shadow-violet-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {uploading ? "Uploading photo…" : mode === "edit" ? "Update Feedback" : "Add Feedback"}
            </button>
          </div>
        )}
        {cropSrc && <ImageCropper src={cropSrc} dark={dark} onCancel={closeCropper} onApply={uploadCropped} />}
        {isView && (
          <div className={`px-6 py-4 border-t flex-shrink-0 ${borderCls} ${footerBg}`}>
            <button
              onClick={onClose}
              className={`w-full px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${cancelBtn}`}
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MentorDrawer;
