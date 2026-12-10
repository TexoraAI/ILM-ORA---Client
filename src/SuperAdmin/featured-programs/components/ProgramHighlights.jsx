"use client";

import { useState } from "react";
import {
  Star, BookOpen, Target, Trophy, Lightbulb, Flame, CheckCircle2,
  GraduationCap, Video, Wrench, FileText, Users, GripVertical, Pencil,
  Trash2, Plus, X, Check, Award,
} from "lucide-react";
import ImageUploadField from "./ImageUploadField";
import ConfirmDialog from "./ConfirmDialog";
import { checkText, checkUrl, isDuplicate } from "../utils/validators";

const ICON_MAP = {
  star: Star, book: BookOpen, target: Target, trophy: Trophy, idea: Lightbulb,
  flame: Flame, check: CheckCircle2, graduation: GraduationCap, video: Video,
  tools: Wrench, notes: FileText, people: Users,
};
const ICON_KEYS = Object.keys(ICON_MAP);
const ICON_LABEL = {
  star: "Star", book: "Book", target: "Target", trophy: "Trophy", idea: "Idea",
  flame: "Flame", check: "Check", graduation: "Graduation", video: "Video",
  tools: "Tools", notes: "Notes", people: "People",
};
// Old data may still carry an emoji; map it to a real icon key.
const LEGACY = {
  "⭐": "star", "📚": "book", "🎯": "target", "🏆": "trophy", "💡": "idea",
  "🔥": "flame", "✅": "check", "🎓": "graduation", "📹": "video",
  "🛠": "tools", "📝": "notes", "🤝": "people",
};
const resolveIcon = (icon) =>
  ICON_MAP[icon] ? icon : LEGACY[icon] || "star";
const HighlightIcon = ({ icon, size = 18, className = "" }) => {
  const C = ICON_MAP[resolveIcon(icon)];
  return <C size={size} className={className} />;
};

const HIGHLIGHT_MAX = 100; // backend: each highlight <= 100
const CERT_TITLE_MAX = 150;
const CERT_URL_MAX = 500;

const EXAMPLES = [
  "81 Lessons", "5 Live Sessions", "3 Industry Projects",
  "Certificate of Completion", "Lifetime Access", "Community Support",
  "Expert Mentorship", "Job Assistance",
];

export default function ProgramHighlights({ data, onChange }) {
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState("");
  const [newIcon, setNewIcon] = useState("star");
  const [addError, setAddError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editIcon, setEditIcon] = useState("star");
  const [editError, setEditError] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);
  const [certUrlTouched, setCertUrlTouched] = useState(false);

  const items = data.highlights || [];
  const setItems = (updated) => onChange({ ...data, highlights: updated });
  const texts = items.map((i) => i.text);

  const validateText = (value, skipIdx = -1) => {
    const msg = checkText(value, { label: "Highlight", min: 3, max: HIGHLIGHT_MAX });
    if (msg) return msg;
    if (isDuplicate(texts, value, skipIdx)) return "This highlight is already added";
    return "";
  };

  const handleAdd = () => {
    const err = validateText(newText);
    if (err) return setAddError(err);
    setItems([...items, { id: Date.now(), text: newText.trim(), icon: newIcon }]);
    setNewText(""); setNewIcon("star"); setAddError(""); setAdding(false);
  };

  const editingItem = items.find((i) => i.id === editingId);
  const editUnchanged =
    !!editingItem &&
    editText.trim() === (editingItem.text || "").trim() &&
    editIcon === resolveIcon(editingItem.icon);

  const handleSaveEdit = (id) => {
    if (editUnchanged) return;
    const idx = items.findIndex((i) => i.id === id);
    const err = validateText(editText, idx);
    if (err) return setEditError(err);
    setItems(items.map((i) => (i.id === id ? { ...i, text: editText.trim(), icon: editIcon } : i)));
    setEditingId(null); setEditError("");
  };

  const confirmDelete = () => {
    setItems(items.filter((i) => i.id !== deleteId));
    setDeleteId(null);
  };

  const handleDragEnd = () => {
    if (dragging !== null && over !== null && dragging !== over) {
      const reordered = [...items];
      const [moved] = reordered.splice(dragging, 1);
      reordered.splice(over, 0, moved);
      setItems(reordered);
    }
    setDragging(null); setOver(null);
  };

  const iconSelect = (value, onSel, cls) => (
    <select value={value} onChange={(e) => onSel(e.target.value)} className={cls} title="Icon">
      {ICON_KEYS.map((k) => <option key={k} value={k}>{ICON_LABEL[k]}</option>)}
    </select>
  );

  const certUrlError = checkUrl(data.certificateVerificationUrl, {
    label: "Verification URL", max: CERT_URL_MAX,
  });
  const certTitleError = checkText(data.certificateTitle, {
    label: "Certificate title", min: 3, max: CERT_TITLE_MAX, required: false,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-gray-100">
        <div>
          <h3 className="text-sm font-bold text-gray-800">Program Highlights</h3>
          <p className="text-xs text-gray-500">Key features shown prominently on the page</p>
        </div>
        <button
          onClick={() => { setAdding(true); setEditingId(null); setAddError(""); }}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
        >
          <Plus size={13} /> Add Highlight
        </button>
      </div>

      {adding && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
          <div className="flex gap-2 flex-wrap">
            {iconSelect(newIcon, setNewIcon, "px-2 py-2 border border-amber-200 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-amber-400")}
            <input
              autoFocus type="text" value={newText} maxLength={HIGHLIGHT_MAX}
              onChange={(e) => { setNewText(e.target.value); if (addError) setAddError(""); }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAdd();
                if (e.key === "Escape") { setAdding(false); setNewText(""); setAddError(""); }
              }}
              placeholder="e.g. 5 Live Sessions"
              className={`flex-1 min-w-[140px] px-2.5 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-amber-400 bg-white ${addError ? "border-red-400" : "border-amber-200"}`}
            />
            <button onClick={handleAdd} className="px-3 py-2 bg-amber-500 text-white rounded-lg text-xs font-medium hover:bg-amber-600">Add</button>
            <button
              onClick={() => { setAdding(false); setNewText(""); setAddError(""); }}
              className="px-2.5 py-2 border border-amber-200 rounded-lg text-amber-700 hover:bg-white" aria-label="Cancel"
            ><X size={14} /></button>
          </div>
          <div className="flex justify-between mt-1.5 text-xs">
            <span className="text-red-500">{addError}</span>
            <span className="text-amber-600">{newText.length}/{HIGHLIGHT_MAX}</span>
          </div>
        </div>
      )}

      {items.length === 0 && !adding ? (
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">
          <Star size={30} className="mx-auto mb-2 text-amber-400" />
          <h4 className="font-semibold text-gray-700 mb-1 text-sm">No highlights yet</h4>
          <p className="text-xs text-gray-400 mb-3">Add program highlights to showcase key features</p>
          <button onClick={() => setAdding(true)} className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium">Add First Highlight</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {items.map((item, idx) => (
            <div
              key={item.id} draggable={editingId !== item.id}
              onDragStart={() => setDragging(idx)} onDragEnter={() => setOver(idx)}
              onDragEnd={handleDragEnd} onDragOver={(e) => e.preventDefault()}
              className={`flex items-center gap-3 p-2.5 rounded-xl border group transition-all
                ${over === idx && dragging !== idx ? "border-indigo-400 bg-indigo-50" : "border-gray-200 bg-gray-50 hover:bg-amber-50/50 hover:border-amber-200"}`}
            >
              <GripVertical size={14} className="text-gray-300 group-hover:text-gray-400 flex-shrink-0 cursor-grab" />
              {editingId === item.id ? (
                <div className="flex-1 min-w-0">
                  <div className="flex gap-2 flex-wrap">
                    {iconSelect(editIcon, setEditIcon, "px-2 py-1 border border-gray-200 rounded-lg text-sm bg-white outline-none")}
                    <input
                      autoFocus type="text" value={editText} maxLength={HIGHLIGHT_MAX}
                      onChange={(e) => { setEditText(e.target.value); if (editError) setEditError(""); }}
                      onKeyDown={(e) => { if (e.key === "Enter") handleSaveEdit(item.id); if (e.key === "Escape") { setEditingId(null); setEditError(""); } }}
                      className={`flex-1 min-w-[100px] px-2 py-1 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white ${editError ? "border-red-400" : "border-indigo-300"}`}
                    />
                    <button
                      onClick={() => handleSaveEdit(item.id)} disabled={editUnchanged}
                      title={editUnchanged ? "No changes to save" : undefined}
                      className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >Save</button>
                    <button onClick={() => { setEditingId(null); setEditError(""); }} className="px-2 py-1 border border-gray-200 rounded-lg text-gray-600 hover:bg-white" aria-label="Cancel"><X size={14} /></button>
                  </div>
                  {editError && <p className="text-xs text-red-500 mt-1">{editError}</p>}
                </div>
              ) : (
                <>
                  <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold flex items-center justify-center flex-shrink-0" title={`Highlight #${idx + 1}`}>{idx + 1}</span>
                  <HighlightIcon icon={item.icon} className="text-amber-500 flex-shrink-0" />
                  <span className="flex-1 min-w-0 text-sm text-gray-800 font-medium break-words">{item.text}</span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                      onClick={() => { setEditingId(item.id); setEditText(item.text); setEditIcon(resolveIcon(item.icon)); setEditError(""); setAdding(false); }}
                      className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-100" aria-label="Edit"
                    ><Pencil size={14} /></button>
                    <button
                      onClick={() => setDeleteId(item.id)}
                      className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-100" aria-label="Delete"
                    ><Trash2 size={14} /></button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3">
        <p className="text-xs font-semibold text-indigo-800 mb-2 flex items-center gap-1.5"><Lightbulb size={13} /> Quick Add</p>
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLES.filter((e) => !isDuplicate(texts, e)).map((ex) => (
            <button
              key={ex}
              onClick={() => setItems([...items, { id: Date.now(), text: ex, icon: ICON_KEYS[items.length % ICON_KEYS.length] }])}
              className="px-2 py-0.5 bg-white border border-indigo-200 text-indigo-700 rounded-full text-xs font-medium hover:bg-indigo-100"
            >+ {ex}</button>
          ))}
        </div>
      </div>

      {/* Certificate */}
      <div className="pt-3 pb-4 border-t border-gray-100">
        <h3 className="text-sm font-bold text-gray-800 mb-1 flex items-center gap-1.5"><Award size={15} /> Certificate</h3>
        <p className="text-xs text-gray-500 mb-3">Completion certificate details shown to students</p>
        <div className="flex flex-col sm:flex-row gap-3 items-start">
          <div className="w-32 flex-shrink-0">
            <ImageUploadField
              label="Certificate Image" fieldName="certificate"
              value={data.certificateImageUrl}
              onChange={(val) => onChange({ ...data, certificateImageUrl: val })}
              aspect="aspect-[4/3]"
            />
          </div>
          <div className="flex-1 min-w-0 w-full space-y-2.5">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">Certificate Title</label>
              <input
                type="text" value={data.certificateTitle || ""} maxLength={CERT_TITLE_MAX}
                onChange={(e) => onChange({ ...data, certificateTitle: e.target.value })}
                placeholder="e.g. Certificate of Completion"
                className={`w-full px-2.5 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${certTitleError ? "border-red-400" : "border-gray-200"}`}
              />
              {certTitleError && <p className="text-xs text-red-500 mt-1">{certTitleError}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">Verification URL</label>
              <input
                type="url" value={data.certificateVerificationUrl || ""} maxLength={CERT_URL_MAX}
                onChange={(e) => onChange({ ...data, certificateVerificationUrl: e.target.value })}
                onBlur={() => setCertUrlTouched(true)}
                placeholder="https://verify.example.com/..."
                className={`w-full px-2.5 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 ${certUrlError && certUrlTouched ? "border-red-400" : "border-gray-200"}`}
              />
              {certUrlError && certUrlTouched && <p className="text-xs text-red-500 mt-1">{certUrlError}</p>}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete this highlight?"
        message={items.find((i) => i.id === deleteId)?.text}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
