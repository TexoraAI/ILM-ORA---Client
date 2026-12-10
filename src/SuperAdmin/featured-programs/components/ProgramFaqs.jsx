"use client";

import { useState } from "react";
import {
  HelpCircle, GripVertical, Pencil, Trash2, ChevronDown, Plus,
} from "lucide-react";
import TagInput from "./TagInput";
import ImageUploadField from "./ImageUploadField";
import ConfirmDialog from "./ConfirmDialog";
import { checkText, isDuplicate } from "../utils/validators";

const Q_MAX = 200;
const A_MAX = 1000;
const emptyFaq = { question: "", answer: "" };

const inputCls = (err) =>
  `w-full px-2.5 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all ${err ? "border-red-400 bg-red-50" : "border-gray-200"}`;

export default function ProgramFaqs({ data, onChange }) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptyFaq);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(emptyFaq);
  const [expandedId, setExpandedId] = useState(null);
  const [errors, setErrors] = useState({});
  const [deleteId, setDeleteId] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);

  const items = data.faqs || [];
  const setItems = (updated) => onChange({ ...data, faqs: updated });

  const validate = (f, skipIdx = -1) => {
    const e = {};
    const q = checkText(f.question, { label: "Question", min: 5, max: Q_MAX });
    const a = checkText(f.answer, { label: "Answer", min: 10, max: A_MAX });
    if (q) e.question = q;
    else if (isDuplicate(items.map((i) => i.question), f.question, skipIdx))
      e.question = "This question already exists";
    if (a) e.answer = a;
    return e;
  };

  // Typing in a field clears just that field's error (#00436)
  const clearErr = (field) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const n = { ...prev };
      delete n[field];
      return n;
    });

  const handleAdd = () => {
    const e = validate(form);
    if (Object.keys(e).length) return setErrors(e);
    setItems([...items, { id: Date.now(), question: form.question.trim(), answer: form.answer.trim() }]);
    setForm(emptyFaq); setErrors({}); setAdding(false);
  };

  const editingItem = items.find((i) => i.id === editingId);
  const editUnchanged =
    !!editingItem &&
    editForm.question.trim() === (editingItem.question || "").trim() &&
    editForm.answer.trim() === (editingItem.answer || "").trim();

  const handleSaveEdit = (id) => {
    if (editUnchanged) return;
    const idx = items.findIndex((i) => i.id === id);
    const e = validate(editForm, idx);
    if (Object.keys(e).length) return setErrors(e);
    setItems(items.map((i) => i.id === id ? { ...i, question: editForm.question.trim(), answer: editForm.answer.trim() } : i));
    setEditingId(null); setErrors({});
  };

  const confirmDelete = () => {
    setItems(items.filter((i) => i.id !== deleteId));
    if (expandedId === deleteId) setExpandedId(null);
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

  const Counter = ({ value, max }) => (
    <span className="text-xs text-gray-400">{value.length}/{max}</span>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-gray-100">
        <div>
          <h3 className="text-sm font-bold text-gray-800">FAQ Management</h3>
          <p className="text-xs text-gray-500">Answer common questions for prospective students</p>
        </div>
        <button
          onClick={() => { setAdding(true); setEditingId(null); setErrors({}); }}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
        ><Plus size={13} /> Add FAQ</button>
      </div>

      {adding && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <h4 className="font-semibold text-blue-900 text-sm mb-3">Add New FAQ</h4>
          <div className="space-y-2.5">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Question <span className="text-red-500">*</span></label>
              <input
                autoFocus type="text" value={form.question} maxLength={Q_MAX}
                onChange={(e) => { setForm((f) => ({ ...f, question: e.target.value })); clearErr("question"); }}
                placeholder="e.g. Who is this program for?" className={inputCls(errors.question)}
              />
              <div className="flex justify-between mt-1">
                <span className="text-red-500 text-xs">{errors.question}</span>
                <Counter value={form.question} max={Q_MAX} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Answer <span className="text-red-500">*</span></label>
              <textarea
                value={form.answer} maxLength={A_MAX} rows={3}
                onChange={(e) => { setForm((f) => ({ ...f, answer: e.target.value })); clearErr("answer"); }}
                placeholder="Provide a helpful answer..." className={`${inputCls(errors.answer)} resize-none`}
              />
              <div className="flex justify-between mt-1">
                <span className="text-red-500 text-xs">{errors.answer}</span>
                <Counter value={form.answer} max={A_MAX} />
              </div>
            </div>
          </div>
          <div className="flex gap-2 mt-3 justify-end">
            <button onClick={() => { setAdding(false); setForm(emptyFaq); setErrors({}); }} className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs text-gray-600 hover:bg-white">Cancel</button>
            <button onClick={handleAdd} className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700">Add FAQ</button>
          </div>
        </div>
      )}

      {items.length === 0 && !adding ? (
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">
          <HelpCircle size={30} className="mx-auto mb-2 text-indigo-400" />
          <h4 className="font-semibold text-gray-700 mb-1 text-sm">No FAQs yet</h4>
          <p className="text-xs text-gray-400 mb-3">Add frequently asked questions to help students decide</p>
          <button onClick={() => setAdding(true)} className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium">Add First FAQ</button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1 mb-1">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{items.length} FAQ{items.length !== 1 ? "s" : ""}</span>
            <span className="text-xs text-gray-400">Drag to reorder</span>
          </div>
          {items.map((item, idx) => (
            <div
              key={item.id} draggable={editingId !== item.id}
              onDragStart={() => setDragging(idx)} onDragEnter={() => setOver(idx)}
              onDragEnd={handleDragEnd} onDragOver={(e) => e.preventDefault()}
              className={`bg-white border rounded-xl overflow-hidden transition-all ${over === idx && dragging !== idx ? "border-indigo-400 shadow-md" : "border-gray-200"}`}
            >
              {editingId === item.id ? (
                <div className="p-3 space-y-2.5 bg-amber-50">
                  <h4 className="font-semibold text-amber-900 text-xs mb-2">Editing FAQ</h4>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Question</label>
                    <input
                      type="text" value={editForm.question} maxLength={Q_MAX}
                      onChange={(e) => { setEditForm((f) => ({ ...f, question: e.target.value })); clearErr("question"); }}
                      className={inputCls(errors.question)}
                    />
                    <div className="flex justify-between mt-1"><span className="text-red-500 text-xs">{errors.question}</span><Counter value={editForm.question} max={Q_MAX} /></div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Answer</label>
                    <textarea
                      value={editForm.answer} maxLength={A_MAX} rows={3}
                      onChange={(e) => { setEditForm((f) => ({ ...f, answer: e.target.value })); clearErr("answer"); }}
                      className={`${inputCls(errors.answer)} resize-none`}
                    />
                    <div className="flex justify-between mt-1"><span className="text-red-500 text-xs">{errors.answer}</span><Counter value={editForm.answer} max={A_MAX} /></div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button onClick={() => { setEditingId(null); setErrors({}); }} className="px-3 py-1 border border-gray-200 rounded-lg text-xs text-gray-600 hover:bg-white">Cancel</button>
                    <button
                      onClick={() => handleSaveEdit(item.id)} disabled={editUnchanged}
                      title={editUnchanged ? "No changes to save" : undefined}
                      className="px-3 py-1 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >Save</button>
                  </div>
                </div>
              ) : (
                <>
                  <div
                    role="button" tabIndex={0}
                    onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                    onKeyDown={(e) => { if (e.key === "Enter") setExpandedId(expandedId === item.id ? null : item.id); }}
                    className="w-full flex items-center gap-2.5 px-3 py-3 text-left hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <GripVertical size={14} className="text-gray-300 cursor-grab flex-shrink-0" />
                    <div className="w-5 h-5 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">{idx + 1}</div>
                    <span className="flex-1 min-w-0 font-medium text-gray-900 text-sm break-words">{item.question}</span>
                    <div className="flex items-center gap-1 ml-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => { setEditingId(item.id); setEditForm({ question: item.question, answer: item.answer }); setErrors({}); setAdding(false); }}
                        className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-100 transition-colors" aria-label="Edit"
                      ><Pencil size={14} /></button>
                      <button
                        onClick={() => setDeleteId(item.id)}
                        className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-100 transition-colors" aria-label="Delete"
                      ><Trash2 size={14} /></button>
                    </div>
                    <ChevronDown size={14} className={`text-gray-400 ml-1 flex-shrink-0 transition-transform ${expandedId === item.id ? "rotate-180" : ""}`} />
                  </div>
                  {expandedId === item.id && (
                    <div className="px-3 pb-3">
                      <div className="ml-8 pl-3 border-l-2 border-indigo-200">
                        <p className="text-sm text-gray-600 leading-relaxed break-words">{item.answer}</p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* SEO */}
      <div className="pt-3 border-t border-gray-100">
        <h3 className="text-sm font-bold text-gray-800 mb-1">SEO</h3>
        <p className="text-xs text-gray-500 mb-3">Metadata used for search engines and social sharing</p>
        <div className="space-y-2.5">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Meta Title</label>
            <input
              type="text" value={data.metaTitle || ""} maxLength={70}
              onChange={(e) => onChange({ ...data, metaTitle: e.target.value })}
              placeholder="e.g. Product Management Mastery Program | ILM ORA"
              className={inputCls(checkText(data.metaTitle, { label: "Meta title", min: 5, max: 70, required: false }))}
            />
            <div className="flex justify-between mt-0.5">
              <span className="text-xs text-red-500">{checkText(data.metaTitle, { label: "Meta title", min: 5, max: 70, required: false })}</span>
              <span className="text-xs text-gray-400">{(data.metaTitle || "").length}/70</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Meta Description</label>
            <textarea
              value={data.metaDescription || ""} rows={2} maxLength={160}
              onChange={(e) => onChange({ ...data, metaDescription: e.target.value })}
              placeholder="A concise summary shown in search engine results..."
              className={`${inputCls(checkText(data.metaDescription, { label: "Meta description", min: 10, max: 160, required: false }))} resize-none`}
            />
            <div className="flex justify-between mt-0.5">
              <span className="text-xs text-red-500">{checkText(data.metaDescription, { label: "Meta description", min: 10, max: 160, required: false })}</span>
              <span className="text-xs text-gray-400">{(data.metaDescription || "").length}/160</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Keywords</label>
            <TagInput
              value={data.metaKeywords || []}
              onChange={(val) => onChange({ ...data, metaKeywords: val })}
              placeholder="e.g. product management course"
              colorClass="bg-blue-50 text-blue-700 border-blue-200"
              numbered
              validate={(t) => checkText(t, { label: "Keyword", min: 2, max: 50 })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Open Graph Image</label>
            <ImageUploadField
              fieldName="og-image"
              value={data.ogImageUrl}
              onChange={(val) => onChange({ ...data, ogImageUrl: val })}
              aspect="aspect-[1.91/1]"
              hint="Recommended 1200×630px, shown when the page is shared on social media"
            />
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete this FAQ?"
        message={items.find((i) => i.id === deleteId)?.question}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
