"use client";

import { useState } from "react";
import {
  Target, Wrench, Lightbulb, GripVertical, Pencil, Trash2, Plus, X,
} from "lucide-react";
import TagInput from "./TagInput";
import ImageUploadField from "./ImageUploadField";
import ConfirmDialog from "./ConfirmDialog";
import { checkText, isDuplicate } from "../utils/validators";

const SKILL_EXAMPLES = ["React", "Node.js", "MongoDB", "Git", "Docker", "TypeScript", "SQL", "AWS"];
const DIFFICULTY_OPTIONS = ["Beginner", "Intermediate", "Advanced"];

const OUTCOME_MAX = 200; // backend: each learning outcome <= 200
const SKILL_MAX = 50;
const PROJECT_TITLE_MAX = 100;
const PROJECT_DESC_MAX = 255;

const emptyProject = { title: "", description: "", image: null, difficulty: "Beginner" };

const EXAMPLES = [
  "Product Strategy", "Product Analytics", "Market Research",
  "Product Roadmapping", "User Research", "Agile Methodologies",
  "Stakeholder Management", "Go-to-Market Strategy",
];

const ProjectCard = ({ project, index, onUpdate, onDelete }) => {
  const [touched, setTouched] = useState(false);
  const set = (field, val) => onUpdate({ ...project, [field]: val });
  const titleErr = touched
    ? checkText(project.title, { label: "Project title", min: 3, max: PROJECT_TITLE_MAX })
    : "";
  const descErr = touched
    ? checkText(project.description, { label: "Description", min: 10, max: PROJECT_DESC_MAX })
    : "";
  return (
    <div className="border border-gray-200 rounded-xl p-3 bg-white space-y-2.5" onBlur={() => setTouched(true)}>
      <div className="text-[11px] font-bold text-indigo-600 uppercase tracking-wide">Project #{index + 1}</div>
      <div className="flex gap-3">
        <div className="w-24 flex-shrink-0">
          <ImageUploadField label="Project Image" fieldName="project-image" value={project.image} onChange={(val) => set("image", val)} aspect="aspect-square" />
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <label className="block text-[10px] font-semibold text-gray-500 mb-0.5 uppercase tracking-wide">Project Title <span className="text-red-500">*</span></label>
            <input
              type="text" value={project.title} maxLength={PROJECT_TITLE_MAX}
              onChange={(e) => set("title", e.target.value)} placeholder="Project title"
              className={`w-full px-2.5 py-1.5 border rounded-lg text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500 bg-white ${titleErr ? "border-red-400" : "border-gray-200"}`}
            />
            {titleErr && <p className="text-[10px] text-red-500 mt-0.5">{titleErr}</p>}
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-gray-500 mb-0.5 uppercase tracking-wide">Difficulty</label>
            <select
              value={project.difficulty} onChange={(e) => set("difficulty", e.target.value)}
              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              {DIFFICULTY_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div>
        <label className="block text-[10px] font-semibold text-gray-500 mb-0.5 uppercase tracking-wide">Project Description <span className="text-red-500">*</span></label>
        <textarea
          value={project.description} maxLength={PROJECT_DESC_MAX}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Brief project description..." rows={2}
          className={`w-full px-2.5 py-1.5 border rounded-lg text-xs outline-none focus:ring-2 focus:ring-indigo-500 resize-none bg-white ${descErr ? "border-red-400" : "border-gray-200"}`}
        />
        <div className="flex justify-between">
          <span className="text-[10px] text-red-500">{descErr}</span>
          <span className="text-[10px] text-gray-400">{(project.description || "").length}/{PROJECT_DESC_MAX}</span>
        </div>
      </div>
      <button type="button" onClick={onDelete} className="inline-flex items-center gap-1 text-xs text-red-500 hover:text-red-600 font-medium">
        <Trash2 size={12} /> Remove Project
      </button>
    </div>
  );
};

export default function LearningOutcomes({ data, onChange }) {
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editError, setEditError] = useState("");
  const [newText, setNewText] = useState("");
  const [addError, setAddError] = useState("");
  const [adding, setAdding] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // {type, id}
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);

  const items = data.learningOutcomes || [];
  const setItems = (updated) => onChange({ ...data, learningOutcomes: updated });
  const texts = items.map((i) => i.text);

  const skills = data.skills || [];
  const setSkills = (updated) => onChange({ ...data, skills: updated });

  const projects = data.projects || [];
  const setProjects = (updated) => onChange({ ...data, projects: updated });
  const addProject = () => setProjects([...projects, { id: Date.now(), ...emptyProject }]);
  const updateProject = (id, project) => setProjects(projects.map((p) => (p.id === id ? project : p)));

  const validateText = (value, skipIdx = -1) => {
    const msg = checkText(value, { label: "Learning point", min: 3, max: OUTCOME_MAX });
    if (msg) return msg;
    if (isDuplicate(texts, value, skipIdx)) return "This learning point is already added";
    return "";
  };

  const handleAdd = () => {
    const err = validateText(newText);
    if (err) return setAddError(err);
    setItems([...items, { id: Date.now(), text: newText.trim() }]);
    setNewText(""); setAddError(""); setAdding(false);
  };

  const editingItem = items.find((i) => i.id === editingId);
  const editUnchanged = !!editingItem && editText.trim() === (editingItem.text || "").trim();

  const handleSaveEdit = (id) => {
    if (editUnchanged) return;
    const idx = items.findIndex((i) => i.id === id);
    const err = validateText(editText, idx);
    if (err) return setEditError(err);
    setItems(items.map((i) => (i.id === id ? { ...i, text: editText.trim() } : i)));
    setEditingId(null); setEditError("");
  };

  const confirmDelete = () => {
    if (deleteTarget?.type === "outcome") setItems(items.filter((i) => i.id !== deleteTarget.id));
    if (deleteTarget?.type === "project") setProjects(projects.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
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

  const deleteLabel =
    deleteTarget?.type === "project"
      ? projects.find((p) => p.id === deleteTarget.id)?.title || "this project"
      : items.find((i) => i.id === deleteTarget?.id)?.text;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-gray-100">
        <div>
          <h3 className="text-sm font-bold text-gray-800">Learning Outcomes</h3>
          <p className="text-xs text-gray-500">What students will gain from this program</p>
        </div>
        <button
          onClick={() => { setAdding(true); setEditingId(null); setAddError(""); }}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
        ><Plus size={13} /> Add Point</button>
      </div>

      {adding && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3">
          <div className="flex gap-2">
            <input
              autoFocus type="text" value={newText} maxLength={OUTCOME_MAX}
              onChange={(e) => { setNewText(e.target.value); if (addError) setAddError(""); }}
              onKeyDown={(e) => { if (e.key === "Enter") handleAdd(); if (e.key === "Escape") { setAdding(false); setNewText(""); setAddError(""); } }}
              placeholder="e.g. Product Strategy"
              className={`flex-1 px-2.5 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white ${addError ? "border-red-400" : "border-indigo-200"}`}
            />
            <button onClick={handleAdd} className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700">Add</button>
            <button onClick={() => { setAdding(false); setNewText(""); setAddError(""); }} className="px-2.5 py-2 border border-indigo-200 rounded-lg text-indigo-600 hover:bg-white" aria-label="Cancel"><X size={14} /></button>
          </div>
          <p className="text-xs mt-1.5 flex justify-between">
            <span className={addError ? "text-red-500" : "text-indigo-400"}>{addError || "Press Enter to add • Escape to cancel"}</span>
            <span className="text-indigo-400">{newText.length}/{OUTCOME_MAX}</span>
          </p>
        </div>
      )}

      {items.length === 0 && !adding ? (
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">
          <Target size={30} className="mx-auto mb-2 text-rose-500" />
          <h4 className="font-semibold text-gray-700 mb-1 text-sm">No learning points yet</h4>
          <p className="text-xs text-gray-400 mb-3">Add what students will gain from this program</p>
          <button onClick={() => setAdding(true)} className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium">Add First Point</button>
        </div>
      ) : (
        <div className="space-y-1.5">
          {items.map((item, idx) => (
            <div
              key={item.id} draggable={editingId !== item.id}
              onDragStart={() => setDragging(idx)} onDragEnter={() => setOver(idx)}
              onDragEnd={handleDragEnd} onDragOver={(e) => e.preventDefault()}
              className={`flex items-center gap-3 p-2.5 bg-gray-50 hover:bg-indigo-50/50 rounded-xl border border-gray-200 group transition-all ${over === idx && dragging !== idx ? "border-t-2 border-indigo-400" : ""}`}
            >
              <GripVertical size={14} className="text-gray-300 group-hover:text-gray-400 flex-shrink-0 cursor-grab" />
              <div className="w-5 h-5 bg-emerald-500 text-white rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold" title={`Learning point #${idx + 1}`}>{idx + 1}</div>
              {editingId === item.id ? (
                <div className="flex-1 min-w-0">
                  <div className="flex gap-2">
                    <input
                      autoFocus type="text" value={editText} maxLength={OUTCOME_MAX}
                      onChange={(e) => { setEditText(e.target.value); if (editError) setEditError(""); }}
                      onKeyDown={(e) => { if (e.key === "Enter") handleSaveEdit(item.id); if (e.key === "Escape") { setEditingId(null); setEditError(""); } }}
                      className={`flex-1 min-w-0 px-2 py-1 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white ${editError ? "border-red-400" : "border-indigo-300"}`}
                    />
                    <button onClick={() => handleSaveEdit(item.id)} disabled={editUnchanged} title={editUnchanged ? "No changes to save" : undefined} className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed">Save</button>
                    <button onClick={() => { setEditingId(null); setEditError(""); }} className="px-2 py-1 border border-gray-200 rounded-lg text-gray-600 hover:bg-white" aria-label="Cancel"><X size={14} /></button>
                  </div>
                  {editError && <p className="text-xs text-red-500 mt-1">{editError}</p>}
                </div>
              ) : (
                <span className="flex-1 min-w-0 text-sm text-gray-800 font-medium break-words">{item.text}</span>
              )}
              {editingId !== item.id && (
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <button onClick={() => { setEditingId(item.id); setEditText(item.text); setEditError(""); setAdding(false); }} className="p-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-100" aria-label="Edit"><Pencil size={14} /></button>
                  <button onClick={() => setDeleteTarget({ type: "outcome", id: item.id })} className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-100" aria-label="Delete"><Trash2 size={14} /></button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
        <p className="text-xs font-semibold text-amber-800 mb-2 flex items-center gap-1.5"><Lightbulb size={13} /> Quick Add</p>
        <div className="flex flex-wrap gap-1.5">
          {EXAMPLES.filter((e) => !isDuplicate(texts, e)).map((ex) => (
            <button key={ex} onClick={() => setItems([...items, { id: Date.now(), text: ex }])} className="px-2 py-0.5 bg-white border border-amber-300 text-amber-700 rounded-full text-xs font-medium hover:bg-amber-100 transition-colors">+ {ex}</button>
          ))}
        </div>
      </div>

      {/* Skills */}
      <div className="pt-3 border-t border-gray-100">
        <h3 className="text-sm font-bold text-gray-800 mb-1">Skills</h3>
        <p className="text-xs text-gray-500 mb-2">Technologies and skills students will practice</p>
        <TagInput
          value={skills} onChange={setSkills} placeholder="e.g. React"
          suggestions={SKILL_EXAMPLES} maxLength={SKILL_MAX} numbered
          colorClass="bg-violet-50 text-violet-700 border-violet-200"
          validate={(t) => checkText(t, { label: "Skill", min: 2, max: SKILL_MAX })}
        />
      </div>

      {/* Projects */}
      <div className="pt-3 border-t border-gray-100">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h3 className="text-sm font-bold text-gray-800">Projects</h3>
            <p className="text-xs text-gray-500">Hands-on projects included in this program</p>
          </div>
          <button onClick={addProject} className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"><Plus size={13} /> Add Project</button>
        </div>
        {projects.length === 0 ? (
          <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center">
            <Wrench size={24} className="mx-auto mb-1.5 text-gray-400" />
            <p className="text-xs text-gray-400">No projects yet. Add hands-on projects for this program.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {projects.map((project, pIdx) => (
              <ProjectCard key={project.id} index={pIdx} project={project} onUpdate={(p) => updateProject(project.id, p)} onDelete={() => setDeleteTarget({ type: "project", id: project.id })} />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title={deleteTarget?.type === "project" ? "Remove this project?" : "Delete this learning point?"}
        message={deleteLabel}
        confirmLabel={deleteTarget?.type === "project" ? "Remove" : "Delete"}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
