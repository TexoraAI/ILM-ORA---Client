"use client";

// import axios from "axios";
// import {
//   FileText,
//   Plus,
//   Trash2,
//   Video,
//   BookOpen,
//   ChevronRight,
//   Upload,
//   List,
//   Pencil,
//   X,
//   Check,
//   AlertCircle,
//   Loader2,
// } from "lucide-react";
// import { useEffect, useRef, useState, useCallback } from "react";
// import { useParams } from "@/lib/routerCompat";
// import videoService from "../services/videoService"; // adjust path as needed
// import fileService from "../services/fileService"; // adjust path as needed

// const API = import.meta.env.VITE_API_BASE_URL || "/api";

// const authHeader = () => ({
//   Authorization: `Bearer ${localStorage.getItem("lms_token")}`,
// });

// /* ─────────────────── HELPER ─────────────────── */
// const extractTitle = (fileName) =>
//   fileName
//     .replace(/\.[^/.]+$/, "")
//     .replace(/[_-]/g, " ")
//     .replace(/\b\w/g, (c) => c.toUpperCase());

// /* ─────────────────── EDIT MODAL ─────────────────── */
// const EditModal = ({ module, onClose, onSaved }) => {
//   const [editTitle, setEditTitle] = useState(module.title || "");
//   const [editFile, setEditFile] = useState(null);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");
//   const [success, setSuccess] = useState("");

//   const handleFileChange = (e) => {
//     const f = e.target.files[0];
//     if (!f) return;
//     setEditFile(f);
//     // Auto-fill title only if user hasn't typed one yet
//     if (!editTitle.trim() || editTitle === module.title) {
//       setEditTitle(extractTitle(f.name));
//     }
//   };

//   const handleSave = async () => {
//     if (!editTitle.trim()) {
//       setError("Lesson title is required");
//       return;
//     }

//     try {
//       setLoading(true);
//       setError("");

//       // ─── Step 1: Upload NEW physical file if one was chosen ───
//       // FIX: We don't have module.fileId (content record only stores the URL,
//       //      not the CourseVideo/CourseFile row ID).
//       //      Solution: upload a new file instead of trying to update by ID.
//       let updatedUrl = module.url;

//       if (editFile) {
//         if (module.contentType === "VIDEO") {
//           // Upload new video → get new stream URL back
//           const res = await videoService.uploadCourseVideo(
//             editFile,
//             module.courseId,
//             module.moduleId ?? 0,
//             module.batchId ?? 0,
//           );
//           updatedUrl = res.data?.url;
//         } else {
//           // Upload new PDF → get new download URL back
//           const res = await fileService.uploadCourseFile(
//             editFile,
//             module.courseId,
//             module.moduleId ?? 0,
//             module.batchId ?? 0,
//           );
//           updatedUrl = res.data?.url;
//         }
//       }

//       // ─── Step 2: Update the content-service record (title + url) ───
//       await axios.put(
//         `${API}/content/${module.id}`,
//         {
//           title: editTitle.trim(),
//           url: updatedUrl,
//           contentType: module.contentType,
//         },
//         { headers: authHeader() },
//       );

//       setSuccess("Module updated successfully!");
//       setTimeout(() => {
//         onSaved({ ...module, title: editTitle.trim(), url: updatedUrl });
//         onClose();
//       }, 800);
//     } catch (err) {
//       console.error("Edit failed:", err);
//       setError(
//         err?.response?.data?.message || "Update failed. Please try again.",
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div
//       className="fixed inset-0 z-50 flex items-center justify-center p-4"
//       style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}
//       onClick={(e) => e.target === e.currentTarget && onClose()}
//     >
//       <div
//         className="relative w-full max-w-md rounded-2xl shadow-2xl overflow-hidden
//                    bg-white dark:bg-[#162040]
//                    border border-slate-200 dark:border-white/10"
//       >
//         {/* Header */}
//         <div
//           className="flex items-center justify-between px-6 py-4
//                      border-b border-slate-100 dark:border-white/10"
//           style={{ background: "linear-gradient(135deg,#1e3a8a,#2563eb)" }}
//         >
//           <div className="flex items-center gap-2">
//             <Pencil className="w-4 h-4 text-white/80" />
//             <span className="text-sm font-bold text-white tracking-wide">
//               Edit Module
//             </span>
//           </div>
//           <button
//             onClick={onClose}
//             className="p-1.5 rounded-lg hover:bg-white/20 transition"
//           >
//             <X className="w-4 h-4 text-white" />
//           </button>
//         </div>

//         {/* Body */}
//         <div className="px-6 py-5 space-y-4">
//           {/* Current file info */}
//           <div
//             className="flex items-center gap-2 px-3 py-2 rounded-xl
//                        bg-slate-50 dark:bg-white/5
//                        border border-slate-200 dark:border-white/10"
//           >
//             {module.contentType === "VIDEO" ? (
//               <Video className="w-4 h-4 text-blue-500 flex-shrink-0" />
//             ) : (
//               <FileText className="w-4 h-4 text-amber-500 flex-shrink-0" />
//             )}
//             <div className="min-w-0">
//               <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
//                 Current File
//               </p>
//               <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
//                 {module.url || "No file"}
//               </p>
//             </div>
//           </div>

//           {/* Lesson Title */}
//           <div className="space-y-1.5">
//             <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
//               Lesson Title <span className="text-red-500">*</span>
//             </label>
//             <input
//               value={editTitle}
//               onChange={(e) => setEditTitle(e.target.value)}
//               placeholder="Enter lesson title"
//               className="w-full rounded-xl px-3 py-2.5 text-sm
//                          bg-slate-50 dark:bg-white/5
//                          border border-slate-200 dark:border-white/10
//                          text-slate-800 dark:text-slate-100
//                          placeholder-slate-400 dark:placeholder-slate-500
//                          focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition"
//             />
//           </div>

//           {/* Replace File */}
//           <div className="space-y-1.5">
//             <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
//               Replace File{" "}
//               <span className="text-slate-300 dark:text-slate-600">
//                 (optional)
//               </span>
//             </label>
//             <label
//               className="flex flex-col items-center justify-center gap-2 px-4 py-4 rounded-xl
//                          border-2 border-dashed border-slate-200 dark:border-white/15
//                          bg-slate-50 dark:bg-white/3
//                          hover:border-blue-400 dark:hover:border-blue-600
//                          hover:bg-blue-50/50 dark:hover:bg-blue-900/10
//                          cursor-pointer transition"
//             >
//               <Upload className="w-5 h-5 text-slate-400 dark:text-slate-500" />
//               <span className="text-xs text-slate-500 dark:text-slate-400 text-center">
//                 {editFile ? (
//                   <span className="text-blue-600 dark:text-blue-400 font-medium">
//                     {editFile.name}
//                   </span>
//                 ) : (
//                   `Click to replace ${module.contentType === "VIDEO" ? "video" : "PDF"}`
//                 )}
//               </span>
//               <input
//                 type="file"
//                 className="hidden"
//                 accept={
//                   module.contentType === "VIDEO"
//                     ? "video/*"
//                     : ".pdf,.doc,.docx,.ppt,.pptx"
//                 }
//                 onChange={handleFileChange}
//               />
//             </label>
//           </div>

//           {/* Messages */}
//           {error && (
//             <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40">
//               <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
//               <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
//             </div>
//           )}
//           {success && (
//             <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/40">
//               <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
//               <p className="text-xs text-green-600 dark:text-green-400">
//                 {success}
//               </p>
//             </div>
//           )}
//         </div>

//         {/* Footer */}
//         <div className="flex gap-3 px-6 pb-5">
//           <button
//             onClick={onClose}
//             disabled={loading}
//             className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold
//                        text-slate-600 dark:text-slate-300
//                        border border-slate-200 dark:border-white/10
//                        bg-slate-50 dark:bg-white/5
//                        hover:border-slate-300 dark:hover:border-white/20
//                        disabled:opacity-50 transition"
//           >
//             Cancel
//           </button>
//           <button
//             onClick={handleSave}
//             disabled={loading}
//             className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl
//                        text-sm font-semibold text-white shadow-md
//                        hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition"
//             style={{ background: "linear-gradient(135deg,#166534,#16a34a)" }}
//           >
//             {loading ? (
//               <>
//                 <Loader2 className="w-4 h-4 animate-spin" /> Saving...
//               </>
//             ) : (
//               <>
//                 <Check className="w-4 h-4" /> Save Changes
//               </>
//             )}
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// };

// /* ─────────────────── MAIN PAGE ─────────────────── */
// export default function TrainerCourseModules() {
//   const { courseId } = useParams();

//   const [modules, setModules] = useState([]);
//   const [title, setTitle] = useState("");
//   const [file, setFile] = useState(null);
//   const [type, setType] = useState("VIDEO");
//   const [loading, setLoading] = useState(false);
//   const [addError, setAddError] = useState("");

//   /* Edit modal */
//   const [editingModule, setEditingModule] = useState(null);

//   /* ── Panel resize ── */
//   const [leftCollapsed, setLeftCollapsed] = useState(false);
//   const [rightWidth, setRightWidth] = useState(300);
//   const isDragging = useRef(false);
//   const containerRef = useRef(null);

//   const onMouseDown = useCallback(() => {
//     isDragging.current = true;
//     document.body.style.cursor = "col-resize";
//     document.body.style.userSelect = "none";
//   }, []);

//   const onMouseMove = useCallback((e) => {
//     if (!isDragging.current || !containerRef.current) return;
//     const rect = containerRef.current.getBoundingClientRect();
//     const fromRight = rect.right - e.clientX;
//     if (fromRight > 220 && fromRight < 520) setRightWidth(fromRight);
//   }, []);

//   const onMouseUp = useCallback(() => {
//     isDragging.current = false;
//     document.body.style.cursor = "";
//     document.body.style.userSelect = "";
//   }, []);

//   useEffect(() => {
//     window.addEventListener("mousemove", onMouseMove);
//     window.addEventListener("mouseup", onMouseUp);
//     return () => {
//       window.removeEventListener("mousemove", onMouseMove);
//       window.removeEventListener("mouseup", onMouseUp);
//     };
//   }, [onMouseMove, onMouseUp]);

//   /* ── Data ── */
//   useEffect(() => {
//     loadModules();
//   }, [courseId]);

//   const loadModules = async () => {
//     try {
//       const res = await axios.get(`${API}/content/course/${courseId}`, {
//         headers: authHeader(),
//       });
//       setModules(res.data);
//     } catch (err) {
//       console.error("Failed to load modules", err);
//     }
//   };

//   /* ── File select with auto-title ── */
//   const handleFileChange = (e) => {
//     const f = e.target.files[0];
//     if (!f) return;
//     setFile(f);
//     if (!title.trim()) setTitle(extractTitle(f.name));
//   };

//   /* ── Upload / Add module ── */
//   const uploadAsset = async () => {
//     if (!title.trim()) {
//       setAddError("Lesson title is required");
//       return;
//     }
//     if (!file) {
//       setAddError(`Please select a ${type === "VIDEO" ? "video" : "PDF"} file`);
//       return;
//     }

//     try {
//       setLoading(true);
//       setAddError("");

//       let fileUrl;
//       if (type === "VIDEO") {
//         const res = await videoService.uploadCourseVideo(file, courseId, 0, 0);
//         fileUrl = res.data?.url;
//       } else {
//         const res = await fileService.uploadCourseFile(file, courseId, 0, 0);
//         fileUrl = res.data?.url;
//       }

//       await axios.post(
//         `${API}/content`,
//         {
//           courseId,
//           title: title.trim(),
//           contentType: type,
//           url: fileUrl,
//           orderIndex: modules.length + 1,
//         },
//         { headers: authHeader() },
//       );

//       setTitle("");
//       setFile(null);
//       loadModules();
//     } catch (err) {
//       console.error(err);
//       setAddError("Upload failed. Please try again.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   /* ── Delete ── */
//   const deleteModule = async (module) => {
//     if (!window.confirm("Delete this module?")) return;
//     try {
//       await axios.delete(`${API}/content/${module.id}`, {
//         headers: authHeader(),
//       });
//       setModules((prev) => prev.filter((m) => m.id !== module.id));
//     } catch (err) {
//       console.error("Delete failed", err);
//     }
//   };

//   /* ── After edit saved ── */
//   const handleModuleSaved = (updated) => {
//     setModules((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
//   };

//   /* ────────────────── RENDER ────────────────── */
//   return (
//     <div className="min-h-screen bg-slate-100 dark:bg-[#0f1b38] flex flex-col">
//       {/* Edit Modal */}
//       {editingModule && (
//         <EditModal
//           module={editingModule}
//           onClose={() => setEditingModule(null)}
//           onSaved={handleModuleSaved}
//         />
//       )}

//       {/* ── Page Title ── */}
//       <div className="px-6 pt-6 pb-4">
//         <div className="flex items-center gap-2 mb-1">
//           <div
//             className="p-2 rounded-lg"
//             style={{ background: "linear-gradient(135deg,#1e3a8a,#1d4ed8)" }}
//           >
//             <BookOpen className="h-4 w-4 text-white" />
//           </div>
//           <span className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
//             Course
//           </span>
//         </div>
//         <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
//           Course Modules
//         </h1>
//         <p className="text-sm text-slate-500 dark:text-slate-400">
//           Add and manage video/PDF lessons for this course
//         </p>
//       </div>

//       {/* ── Stat Row ── */}
//       <div className="px-6 pb-4">
//         <div className="grid grid-cols-3 gap-4">
//           {[
//             {
//               icon: <List size={18} />,
//               value: modules.length,
//               label: "Total Modules",
//               style: "linear-gradient(135deg,#1e3a8a,#2563eb)",
//             },
//             {
//               icon: <Video size={18} />,
//               value: modules.filter((m) => m.contentType === "VIDEO").length,
//               label: "Videos",
//               style: "linear-gradient(135deg,#0369a1,#0ea5e9)",
//             },
//             {
//               icon: <FileText size={18} />,
//               value: modules.filter((m) => m.contentType === "PDF").length,
//               label: "PDFs",
//               style: "linear-gradient(135deg,#92400e,#d97706)",
//             },
//           ].map((s, i) => (
//             <div
//               key={i}
//               className="rounded-xl px-5 py-4 flex flex-col gap-1 text-white shadow-md"
//               style={{ background: s.style }}
//             >
//               <span className="text-white/70">{s.icon}</span>
//               <span className="text-2xl font-extrabold">{s.value}</span>
//               <span className="text-xs text-white/65 uppercase tracking-widest font-semibold">
//                 {s.label}
//               </span>
//             </div>
//           ))}
//         </div>
//       </div>

//       {/* ── 3-Panel Body ── */}
//       <div
//         ref={containerRef}
//         className="flex flex-1 mx-6 mb-6 overflow-hidden rounded-2xl
//                    border border-slate-200 dark:border-white/10
//                    bg-white dark:bg-[#162040] shadow-sm"
//         style={{ height: "calc(100vh - 270px)", minHeight: "420px" }}
//       >
//         {/* ═══ PANEL 1: Content Type (collapsible) ═══ */}
//         <div
//           className="flex-shrink-0 flex flex-col border-r border-slate-100 dark:border-white/10 transition-all duration-300 overflow-hidden"
//           style={{ width: leftCollapsed ? "0px" : "200px" }}
//         >
//           <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 dark:border-white/10">
//             <List className="w-4 h-4 text-blue-500 dark:text-blue-400 flex-shrink-0" />
//             <span className="text-sm font-bold text-slate-700 dark:text-white whitespace-nowrap">
//               Options
//             </span>
//           </div>

//           <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
//             <div>
//               <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">
//                 Content Type
//               </p>
//               <div className="space-y-1">
//                 {["VIDEO", "PDF"].map((t) => (
//                   <button
//                     key={t}
//                     onClick={() => {
//                       setType(t);
//                       setFile(null);
//                       setTitle("");
//                       setAddError("");
//                     }}
//                     className={`w-full text-left text-sm px-3 py-2 rounded-lg transition font-medium flex items-center gap-2
//                       ${
//                         type === t
//                           ? "text-white"
//                           : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
//                       }`}
//                     style={
//                       type === t
//                         ? {
//                             background:
//                               "linear-gradient(135deg,#1e3a8a,#2563eb)",
//                           }
//                         : {}
//                     }
//                   >
//                     {t === "VIDEO" ? (
//                       <Video className="w-3.5 h-3.5" />
//                     ) : (
//                       <FileText className="w-3.5 h-3.5" />
//                     )}
//                     {t === "VIDEO" ? "Video" : "PDF"}
//                   </button>
//                 ))}
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Left collapse handle */}
//         <div
//           onClick={() => setLeftCollapsed(!leftCollapsed)}
//           className="relative flex-shrink-0 w-3 flex items-center justify-center
//                      cursor-pointer group z-10
//                      bg-slate-100 dark:bg-white/5
//                      border-r border-slate-200 dark:border-white/10
//                      hover:bg-blue-100 dark:hover:bg-blue-900/30 transition"
//         >
//           <div
//             className="absolute flex items-center gap-0.5 px-1.5 py-2 rounded-lg
//                        bg-white dark:bg-[#1e3a5f]
//                        border border-slate-300 dark:border-white/20
//                        shadow group-hover:border-blue-400 dark:group-hover:border-blue-600
//                        transition select-none"
//           >
//             {leftCollapsed ? (
//               <ChevronRight className="w-3 h-3 text-slate-400 group-hover:text-blue-500" />
//             ) : (
//               <>
//                 <svg
//                   width="5"
//                   height="10"
//                   viewBox="0 0 6 12"
//                   fill="none"
//                   className="text-slate-400 group-hover:text-blue-500"
//                 >
//                   <path
//                     d="M1 1L0 6L1 11"
//                     stroke="currentColor"
//                     strokeWidth="1.5"
//                     strokeLinecap="round"
//                   />
//                 </svg>
//                 <div className="w-px h-3 bg-slate-300 dark:bg-slate-500 group-hover:bg-blue-400 transition mx-0.5" />
//                 <svg
//                   width="5"
//                   height="10"
//                   viewBox="0 0 6 12"
//                   fill="none"
//                   className="text-slate-400 group-hover:text-blue-500"
//                 >
//                   <path
//                     d="M5 1L6 6L5 11"
//                     stroke="currentColor"
//                     strokeWidth="1.5"
//                     strokeLinecap="round"
//                   />
//                 </svg>
//               </>
//             )}
//           </div>
//         </div>

//         {/* ═══ PANEL 2: Module List ═══ */}
//         <div className="flex-1 flex flex-col overflow-hidden min-w-0">
//           <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-100 dark:border-white/10">
//             <List className="w-4 h-4 text-blue-500 dark:text-blue-400" />
//             <span className="text-sm font-bold text-slate-700 dark:text-white tracking-wide">
//               Modules ({modules.length})
//             </span>
//           </div>

//           <div className="flex-1 overflow-y-auto p-4 space-y-2">
//             {modules.length === 0 && (
//               <div className="flex flex-col items-center justify-center h-full gap-3 opacity-50">
//                 <BookOpen className="w-10 h-10 text-slate-400 dark:text-slate-500" />
//                 <p className="text-sm text-slate-400 dark:text-slate-500">
//                   No modules yet. Add your first lesson!
//                 </p>
//               </div>
//             )}

//             {modules.map((m, idx) => (
//               <div
//                 key={m.id}
//                 className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl
//                            border border-slate-100 dark:border-white/8
//                            bg-slate-50 dark:bg-white/3
//                            hover:border-blue-200 dark:hover:border-blue-700/40
//                            hover:bg-blue-50/50 dark:hover:bg-white/5 transition group"
//               >
//                 <div className="flex items-center gap-3 min-w-0">
//                   {/* Order badge */}
//                   <span
//                     className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
//                     style={{
//                       background: "linear-gradient(135deg,#1e3a8a,#2563eb)",
//                     }}
//                   >
//                     {idx + 1}
//                   </span>

//                   {/* Type icon */}
//                   <div
//                     className={`flex-shrink-0 p-1.5 rounded-lg border
//                     ${
//                       m.contentType === "VIDEO"
//                         ? "bg-blue-100 dark:bg-blue-900/40 border-blue-200 dark:border-blue-700/30"
//                         : "bg-amber-100 dark:bg-amber-900/40 border-amber-200 dark:border-amber-700/30"
//                     }`}
//                   >
//                     {m.contentType === "VIDEO" ? (
//                       <Video className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
//                     ) : (
//                       <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
//                     )}
//                   </div>

//                   <div className="min-w-0">
//                     <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
//                       {m.title}
//                     </p>
//                     <p className="text-xs text-slate-400 truncate">{m.url}</p>
//                   </div>
//                 </div>

//                 {/* Action buttons */}
//                 <div className="flex-shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
//                   <button
//                     onClick={() => setEditingModule(m)}
//                     className="p-1.5 rounded-lg
//                                text-slate-300 dark:text-slate-600
//                                hover:bg-blue-50 dark:hover:bg-blue-900/20
//                                hover:text-blue-500 dark:hover:text-blue-400
//                                border border-transparent
//                                hover:border-blue-200 dark:hover:border-blue-800/40
//                                transition"
//                     title="Edit module"
//                   >
//                     <Pencil className="w-4 h-4" />
//                   </button>

//                   <button
//                     onClick={() => deleteModule(m)}
//                     className="p-1.5 rounded-lg
//                                text-slate-300 dark:text-slate-600
//                                hover:bg-red-50 dark:hover:bg-red-900/20
//                                hover:text-red-500 dark:hover:text-red-400
//                                border border-transparent
//                                hover:border-red-200 dark:hover:border-red-800/40
//                                transition"
//                     title="Delete module"
//                   >
//                     <Trash2 className="w-4 h-4" />
//                   </button>
//                 </div>
//               </div>
//             ))}
//           </div>
//         </div>

//         {/* ═══ Drag Handle between panel 2 & 3 ═══ */}
//         <div
//           onMouseDown={onMouseDown}
//           className="relative flex-shrink-0 w-3 flex items-center justify-center
//                      cursor-col-resize group z-10
//                      bg-slate-100 dark:bg-white/5
//                      border-x border-slate-200 dark:border-white/10
//                      hover:bg-blue-100 dark:hover:bg-blue-900/30 transition"
//         >
//           <div
//             className="absolute flex items-center gap-0.5 px-1.5 py-2 rounded-lg
//                        bg-white dark:bg-[#1e3a5f]
//                        border border-slate-300 dark:border-white/20
//                        shadow group-hover:border-blue-400 dark:group-hover:border-blue-600
//                        transition select-none"
//           >
//             <svg
//               width="5"
//               height="10"
//               viewBox="0 0 6 12"
//               fill="none"
//               className="text-slate-400 dark:text-slate-300 group-hover:text-blue-500 dark:group-hover:text-blue-400"
//             >
//               <path
//                 d="M1 1L0 6L1 11"
//                 stroke="currentColor"
//                 strokeWidth="1.5"
//                 strokeLinecap="round"
//               />
//             </svg>
//             <div className="w-px h-3 bg-slate-300 dark:bg-slate-500 group-hover:bg-blue-400 transition mx-0.5" />
//             <svg
//               width="5"
//               height="10"
//               viewBox="0 0 6 12"
//               fill="none"
//               className="text-slate-400 dark:text-slate-300 group-hover:text-blue-500 dark:group-hover:text-blue-400"
//             >
//               <path
//                 d="M5 1L6 6L5 11"
//                 stroke="currentColor"
//                 strokeWidth="1.5"
//                 strokeLinecap="round"
//               />
//             </svg>
//           </div>
//         </div>

//         {/* ═══ PANEL 3: Add Module Form ═══ */}
//         <div
//           className="flex-shrink-0 flex flex-col border-l border-slate-100 dark:border-white/10"
//           style={{ width: `${rightWidth}px` }}
//         >
//           <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-100 dark:border-white/10">
//             <div
//               className="p-1.5 rounded-lg"
//               style={{ background: "linear-gradient(135deg,#166534,#16a34a)" }}
//             >
//               <Plus className="w-3.5 h-3.5 text-white" />
//             </div>
//             <span className="text-sm font-bold text-slate-700 dark:text-white tracking-wide">
//               Add Module
//             </span>
//           </div>

//           <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
//             {/* Lesson Title */}
//             <div className="space-y-1.5">
//               <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
//                 Lesson Title <span className="text-red-500">*</span>
//               </label>
//               <input
//                 placeholder="e.g., Introduction to React"
//                 value={title}
//                 onChange={(e) => setTitle(e.target.value)}
//                 className="w-full rounded-xl px-3 py-2.5 text-sm
//                            bg-slate-50 dark:bg-white/5
//                            border border-slate-200 dark:border-white/10
//                            text-slate-800 dark:text-slate-100
//                            placeholder-slate-400 dark:placeholder-slate-500
//                            focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition"
//               />
//             </div>

//             {/* Content Type */}
//             <div className="space-y-1.5">
//               <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
//                 Content Type
//               </label>
//               <div className="flex gap-2">
//                 {["VIDEO", "PDF"].map((t) => (
//                   <button
//                     key={t}
//                     onClick={() => {
//                       setType(t);
//                       setFile(null);
//                       setTitle("");
//                       setAddError("");
//                     }}
//                     className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition
//                       ${
//                         type === t
//                           ? "text-white border-transparent"
//                           : "text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:border-blue-300"
//                       }`}
//                     style={
//                       type === t
//                         ? {
//                             background:
//                               "linear-gradient(135deg,#1e3a8a,#2563eb)",
//                           }
//                         : {}
//                     }
//                   >
//                     {t === "VIDEO" ? (
//                       <Video className="w-3.5 h-3.5" />
//                     ) : (
//                       <FileText className="w-3.5 h-3.5" />
//                     )}
//                     {t === "VIDEO" ? "Video" : "PDF"}
//                   </button>
//                 ))}
//               </div>
//             </div>

//             {/* File Upload */}
//             <div className="space-y-1.5">
//               <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
//                 Upload File <span className="text-red-500">*</span>
//               </label>
//               <label
//                 className="flex flex-col items-center justify-center gap-2 px-4 py-5 rounded-xl
//                            border-2 border-dashed border-slate-200 dark:border-white/15
//                            bg-slate-50 dark:bg-white/3
//                            hover:border-blue-400 dark:hover:border-blue-600
//                            hover:bg-blue-50/50 dark:hover:bg-blue-900/10
//                            cursor-pointer transition"
//               >
//                 <Upload className="w-6 h-6 text-slate-400 dark:text-slate-500" />
//                 <span className="text-xs text-slate-500 dark:text-slate-400 text-center">
//                   {file ? (
//                     <span className="text-blue-600 dark:text-blue-400 font-medium">
//                       {file.name}
//                     </span>
//                   ) : (
//                     `Click to upload ${type === "VIDEO" ? "video" : "PDF"}`
//                   )}
//                 </span>
//                 <input
//                   type="file"
//                   className="hidden"
//                   accept={
//                     type === "VIDEO" ? "video/*" : ".pdf,.doc,.docx,.ppt,.pptx"
//                   }
//                   onChange={handleFileChange}
//                 />
//               </label>
//             </div>

//             {/* Error */}
//             {addError && (
//               <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40">
//                 <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
//                 <p className="text-xs text-red-600 dark:text-red-400">
//                   {addError}
//                 </p>
//               </div>
//             )}

//             {/* Submit */}
//             <button
//               onClick={uploadAsset}
//               disabled={loading}
//               className="w-full flex items-center justify-center gap-2
//                          px-4 py-2.5 rounded-xl text-sm font-semibold text-white
//                          shadow-md transition hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
//               style={{ background: "linear-gradient(135deg,#166534,#16a34a)" }}
//             >
//               {loading ? (
//                 <>
//                   <Loader2 className="w-4 h-4 animate-spin" /> Saving...
//                 </>
//               ) : (
//                 <>
//                   <Plus className="w-4 h-4" /> Add Module
//                 </>
//               )}
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }








































import axios from "axios";
import {
  FileText,
  Plus,
  Trash2,
  Video,
  BookOpen,
  Upload,
  List,
  Pencil,
  X,
  Check,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useEffect, useRef, useState, useCallback } from "react";
import { useParams } from "@/lib/routerCompat";
import videoService from "../services/videoService";
import { courseService } from "../services/courseService";
import fileService from "../services/fileService";
import UpgradeModal from "../components/plan/UpgradeModal";
import { parsePlanError } from "../services/planErrorHandler";
import UsageBadge from "../components/plan/UsageBadge";
import ModuleAssessments from "./ModuleAssessments";
import { trashService } from "@/services/trashService";
import CourseStudyPlanTab from "./CourseStudyPlanTab";
import { canManageCourse, describeError, getCourseAttachedItems } from "../services/itemLinkService";

// ─── Global Design System — single source of truth for colors, type,
// spacing, radius, StatCard, PageContainer and Hero. This page now visually
// matches the Trainer Dashboard (Golden Reference) instead of the page-local
// Tailwind classes it used before.
import {
  T,
  FONT_FAMILY,
  FONT_WEIGHT,
  RADIUS,
  CARD_PADDING,
  ACCENT_PURPLE,
  PageContainer,
  Hero,
  StatCard,
} from "@/design-system";

const API = process.env.NEXT_PUBLIC_API_BASE_URL || "/api";
const FF = FONT_FAMILY;

const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("lms_token")}` });

const isDarkMode = () =>
  document.documentElement.classList.contains("dark") ||
  document.documentElement.getAttribute("data-theme") === "dark" ||
  document.body.classList.contains("dark");

const extractTitle = (fileName) =>
  fileName
    .replace(/\.[^/.]+$/, "")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

const getAuthTokenUserId = () => {
  try {
    const token = localStorage.getItem("lms_token");
    if (!token) return null;
    return JSON.parse(atob(token.split(".")[1]))?.userId ?? null;
  } catch {
    return null;
  }
};

// Reads the duration (whole seconds) of a video file in the browser.
// Resolves to null if it cannot be read, so the upload never depends on it.
const readVideoDuration = (file) =>
  new Promise((resolve) => {
    let url = null;
    let done = false;
    const v = document.createElement("video");
    const timer = setTimeout(() => finish(null), 8000);
    const finish = (val) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      v.removeAttribute("src");
      if (url) URL.revokeObjectURL(url);
      resolve(val);
    };
    v.preload = "metadata";
    v.onloadedmetadata = () =>
      finish(Number.isFinite(v.duration) && v.duration > 0 ? Math.round(v.duration) : null);
    v.onerror = () => finish(null);
    try {
      url = URL.createObjectURL(file);
      v.src = url;
    } catch {
      finish(null);
    }
  });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Link an uploaded video/file to its content item. Never throws. On 409
// (a replace may still be releasing the old link) retries up to 3 times.
const linkWithRetry = async (kind, assetId, contentItemId, courseId) => {
  const cid = Number.isFinite(Number(courseId)) ? Number(courseId) : courseId;
  const call = () =>
    kind === "VIDEO"
      ? videoService.linkVideo(assetId, { contentItemId, courseId: cid })
      : fileService.linkFile(assetId, { contentItemId, courseId: cid });
  let res = await call();
  for (let i = 0; i < 3 && !res.ok && res.status === 409; i++) {
    await sleep(1500);
    res = await call();
  }
  return res;
};

// Video upload with the new optional fields; if the server rejects those
// extras (400/415/422) the plain upload is tried once so the old flow still works.
const uploadVideoSafe = async (file, courseId, batchId, extra) => {
  try {
    return await videoService.uploadCourseVideo(file, courseId, null, batchId, extra);
  } catch (err) {
    const st = err?.response?.status;
    if ((st === 400 || st === 415 || st === 422) && !parsePlanError(err)) {
      return await videoService.uploadCourseVideo(file, courseId, null, batchId);
    }
    throw err;
  }
};

/* local layout-only CSS (resizable panel chrome + responsive collapse) */
const LOCAL_STYLES = `
.tcmod-panels{display:flex;flex:1;overflow:hidden;}
.tcmod-p1{flex-shrink:0;display:flex;flex-direction:column;overflow:hidden;transition:width .3s;}
.tcmod-resize{width:12px;flex-shrink:0;display:flex;align-items:center;justify-content:center;cursor:col-resize;transition:background .2s;}
.tcmod-resize-pill{width:3px;height:40px;border-radius:4px;transition:background .2s;}
.tcmod-p2{flex:1;display:flex;flex-direction:column;overflow:hidden;min-width:0;}
.tcmod-p3{flex-shrink:0;display:flex;flex-direction:column;overflow-y:auto;}
.tcmod-row{transition:all .15s;}
.tcmod-row:hover{transform:translateY(-1px);}
.tcmod-spin{width:16px;height:16px;border-radius:50%;animation:tcmod-spin .8s linear infinite;}
@keyframes tcmod-spin{to{transform:rotate(360deg)}}
@media (max-width: 900px){
  .tcmod-panels{flex-direction:column;}
  .tcmod-p1{width:100% !important;border-right:none !important;}
  .tcmod-resize{display:none;}
  .tcmod-p3{width:100% !important;}
}
`;
if (typeof document !== "undefined" && !document.getElementById("tcmod-st")) {
  const s = document.createElement("style");
  s.id = "tcmod-st";
  s.textContent = LOCAL_STYLES;
  document.head.appendChild(s);
}

/* ─────────────────── EDIT MODAL — restyled, logic unchanged ─────────────────── */
const EditModal = ({ module, t, onClose, onSaved, onLinkFailed, userId }) => {
  const [editTitle, setEditTitle] = useState(module.title || "");
  const [editFile, setEditFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [upgradeConfig, setUpgradeConfig] = useState(null);

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setEditFile(f);
    if (!editTitle.trim() || editTitle === module.title) {
      setEditTitle(extractTitle(f.name));
    }
  };

  const handleSave = async () => {
    if (!editTitle.trim()) {
      setError("Lesson title is required");
      return;
    }

    try {
      setLoading(true);
      setError("");

      let updatedUrl = module.url;
      let newAssetId = null;

      if (editFile) {
        if (module.contentType === "VIDEO") {
          const durationSeconds = await readVideoDuration(editFile);
          const res = await uploadVideoSafe(editFile, module.courseId, module.batchId ?? 0, {
            title: editTitle.trim(),
            durationSeconds,
          });
          updatedUrl = res.data?.url;
          newAssetId = res.data?.id ?? null;
        } else {
          const res = await fileService.uploadCourseFile(
            editFile,
            module.courseId,
            null,
            module.batchId ?? 0,
            { title: editTitle.trim() },
          );
          updatedUrl = res.data?.url;
          newAssetId = res.data?.id ?? null;
        }
      }

      await axios.put(
        `${API}/content/${module.id}`,
        { title: editTitle.trim(), url: updatedUrl, contentType: module.contentType },
        { headers: authHeader() },
      );

      // Replacement = upload NEW file + update the item, so the new upload must be
      // linked to this item. A failed link never undoes the saved update.
      let linkFailed = null;
      if (newAssetId !== null) {
        const lr = await linkWithRetry(module.contentType, newAssetId, module.id, module.courseId);
        if (!lr.ok) {
          linkFailed = { kind: module.contentType, assetId: newAssetId, courseId: module.courseId, status: lr.status, message: lr.message };
        }
      }

      setSuccess(
        linkFailed
          ? "Module updated, but it is not linked yet. Use Retry in the list."
          : "Module updated successfully!",
      );
      setTimeout(() => {
        onSaved({ ...module, title: editTitle.trim(), url: updatedUrl });
        if (linkFailed && onLinkFailed) onLinkFailed(module.id, linkFailed);
        onClose();
      }, linkFailed ? 1800 : 800);
    } catch (err) {
      console.error("Edit failed:", err);
      const planError = parsePlanError(err);
      if (planError) {
        setUpgradeConfig({ featureLabel: planError.message });
      } else {
        setError(err?.response?.data?.message || "Update failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const labelStyle = {
    display: "block",
    fontSize: 10,
    fontWeight: FONT_WEIGHT.bold,
    textTransform: "uppercase",
    letterSpacing: "0.1em",
    color: t.textMuted,
    marginBottom: 6,
    fontFamily: FF,
  };
  const inputStyle = {
    width: "100%",
    padding: "10px 13px",
    borderRadius: RADIUS.chip,
    border: `1px solid ${t.border}`,
    background: t.pageBg,
    color: t.text,
    fontFamily: FF,
    fontSize: 13,
    outline: "none",
    boxSizing: "border-box",
  };

  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: t.modalOverlay || "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div style={{ position: "relative", width: "100%", maxWidth: 420, borderRadius: RADIUS.standardCard, overflow: "hidden", background: t.cardBg, border: `1px solid ${t.border}`, boxShadow: t.shadowHov || "0 20px 60px rgba(0,0,0,0.35)" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 24px", background: "linear-gradient(135deg,#1e3a8a,#2563eb)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Pencil size={16} color="rgba(255,255,255,0.85)" />
            <span style={{ fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: "#fff", letterSpacing: "0.02em", fontFamily: FF }}>Edit Module</span>
          </div>
          <button onClick={onClose} style={{ padding: 6, borderRadius: RADIUS.chip, border: "none", background: "rgba(255,255,255,0.15)", cursor: "pointer", display: "flex" }}>
            <X size={16} color="#fff" />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: RADIUS.chip, background: t.pageBg, border: `1px solid ${t.border}` }}>
            {module.contentType === "VIDEO" ? <Video size={16} color="#3b82f6" style={{ flexShrink: 0 }} /> : <FileText size={16} color="#f59e0b" style={{ flexShrink: 0 }} />}
            <div style={{ minWidth: 0 }}>
              <p style={{ fontSize: 10, fontWeight: FONT_WEIGHT.bold, textTransform: "uppercase", letterSpacing: "0.1em", color: t.textMuted, margin: 0, fontFamily: FF }}>Current File</p>
              <p style={{ fontSize: 12, fontWeight: 500, color: t.textSub, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: FF }}>{module.url || "No file"}</p>
            </div>
          </div>

          <div>
            <label style={labelStyle}>Lesson Title <span style={{ color: "#f87171" }}>*</span></label>
            <input style={inputStyle} value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Enter lesson title" />
          </div>

          <div>
            <label style={labelStyle}>Replace File <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0, opacity: 0.7 }}>(optional)</span></label>
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "16px",
                borderRadius: RADIUS.chip,
                border: `2px dashed ${t.border}`,
                background: t.pageBg,
                cursor: "pointer",
              }}
            >
              <Upload size={18} color={t.textMuted} />
              <span style={{ fontSize: 11, color: t.textSub, textAlign: "center", fontFamily: FF }}>
                {editFile ? (
                  <span style={{ color: "#3b82f6", fontWeight: 600 }}>{editFile.name}</span>
                ) : (
                  `Click to replace ${module.contentType === "VIDEO" ? "video" : "PDF"}`
                )}
              </span>
              <input type="file" style={{ display: "none" }} accept={module.contentType === "VIDEO" ? "video/*" : ".pdf,.doc,.docx,.ppt,.pptx"} onChange={handleFileChange} />
            </label>
          </div>

          {error && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: RADIUS.chip, background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.25)" }}>
              <AlertCircle size={14} color="#f87171" style={{ flexShrink: 0 }} />
              <p style={{ fontSize: 11, color: "#f87171", margin: 0, fontFamily: FF }}>{error}</p>
            </div>
          )}
          {success && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: RADIUS.chip, background: "rgba(52,211,153,0.08)", border: "1px solid rgba(52,211,153,0.25)" }}>
              <Check size={14} color="#34d399" style={{ flexShrink: 0 }} />
              <p style={{ fontSize: 11, color: "#34d399", margin: 0, fontFamily: FF }}>{success}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: "flex", gap: 10, padding: "0 24px 20px" }}>
          <button
            onClick={onClose}
            disabled={loading}
            style={{ flex: 1, padding: "10px 16px", borderRadius: RADIUS.button, fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: t.textSub, border: `1px solid ${t.border}`, background: t.pageBg, cursor: "pointer", opacity: loading ? 0.5 : 1, fontFamily: FF }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "10px 16px", borderRadius: RADIUS.button, fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: "#fff", border: "none", background: "linear-gradient(135deg,#166534,#16a34a)", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1, boxShadow: "0 4px 14px rgba(22,163,74,0.3)", fontFamily: FF }}
          >
            {loading ? (<><Loader2 size={14} className="animate-spin" /> Saving...</>) : (<><Check size={14} /> Save Changes</>)}
          </button>
        </div>
      </div>
      {upgradeConfig && (
        <UpgradeModal
          isOpen={!!upgradeConfig}
          onClose={() => setUpgradeConfig(null)}
          planType="individual"
          userId={userId}
          currentPlan="free"
          availableTargetPlans={["pro", "premium"]}
          featureLabel={upgradeConfig.featureLabel}
          onSuccess={() => setUpgradeConfig(null)}
        />
      )}
    </div>
  );
};

/* ─────────────────── MAIN PAGE ─────────────────── */
export default function TrainerCourseModules() {
  const { courseId } = useParams();

  const [modules, setModules] = useState([]);
  const [trashNotice, setTrashNotice] = useState("");
  const [title, setTitle] = useState("");
  const [file, setFile] = useState(null);
  const [type, setType] = useState("VIDEO");
  const [loading, setLoading] = useState(false);
  const [addError, setAddError] = useState("");
  const [editingModule, setEditingModule] = useState(null);
  const [upgradeConfig, setUpgradeConfig] = useState(null);
  const [moduleUsage, setModuleUsage] = useState(null);
  const [storageUsage, setStorageUsage] = useState(null);
  const [thumb, setThumb] = useState(null);
  const [thumbPreview, setThumbPreview] = useState("");
  const [linkIssues, setLinkIssues] = useState({});
  // Phase 4d-4: attached items per module (contentItemId -> items) and the Study plan tab.
  // Only roles that may manage the course see them; a 403 from the server hides them too.
  const [canManage, setCanManage] = useState(false);
  const [attachedByModule, setAttachedByModule] = useState({});
  const [attachedError, setAttachedError] = useState("");
  const [pageTab, setPageTab] = useState("modules"); // modules | plans

  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightWidth, setRightWidth] = useState(320);
  const isDragging = useRef(false);
  const containerRef = useRef(null);

  const [isDark, setIsDark] = useState(isDarkMode);
  useEffect(() => {
    const o = new MutationObserver(() => setIsDark(isDarkMode()));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    o.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    return () => o.disconnect();
  }, []);
  const t = isDark ? T.dark : T.light;

  const onMouseDown = useCallback(() => {
    isDragging.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }, []);
  const onMouseMove = useCallback((e) => {
    if (!isDragging.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const fromRight = rect.right - e.clientX;
    if (fromRight > 240 && fromRight < 540) setRightWidth(fromRight);
  }, []);
  const onMouseUp = useCallback(() => {
    isDragging.current = false;
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
  }, []);
  useEffect(() => {
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [onMouseMove, onMouseUp]);

  useEffect(() => {
    loadModules();
    fetchUsage();
    setCanManage(canManageCourse());
    loadAttached();
  }, [courseId]);

  const loadModules = async () => {
    try {
      const res = await axios.get(`${API}/content/course/${courseId}`, { headers: authHeader() });
      setModules(res.data);
    } catch (err) {
      console.error("Failed to load modules", err);
    }
  };

  // One course-level call for the whole screen. The attached list is a copy fed by events,
  // so after an attach/detach it is read again a moment later as well.
  const loadAttached = async (again = false) => {
    if (!canManageCourse()) return;
    try {
      const data = await getCourseAttachedItems(courseId);
      const map = {};
      (data?.modules || []).forEach((mod) => { map[mod.contentItemId] = mod.items || []; });
      setAttachedByModule(map);
      setAttachedError("");
    } catch (err) {
      const d = describeError(err);
      if (d.forbidden) setCanManage(false);
      else setAttachedError(d.message);
    }
    if (again) setTimeout(() => loadAttached(false), 1500);
  };

  const fetchUsage = async () => {
    try {
      const [moduleRes, videoRes, fileRes] = await Promise.all([
        courseService.getModuleUsage(courseId),
        videoService.getCourseVideoUploadQuota(),
        fileService.getCourseFileUploadQuota(),
      ]);

      setModuleUsage(moduleRes.data);

      // Combine video + file storage into one pill — both pools use the
      // SAME per-tier capacity (CourseContentTierLimits is identical in
      // both services), so used bytes are summed and capacity is taken
      // from either response (they're equal for the same trainer/tier).
      const usedBytes = (videoRes.data.usedBytes || 0) + (fileRes.data.usedBytes || 0);
      const capacityBytes = videoRes.data.capacityBytes;
      setStorageUsage({
        tier: videoRes.data.tier,
        usedBytes,
        capacityBytes,
      });
    } catch (e) {
      console.error("Failed to fetch usage", e);
    }
  };

  const handleFileChange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    if (!title.trim()) setTitle(extractTitle(f.name));
  };

  useEffect(() => {
    if (!thumb) {
      setThumbPreview("");
      return undefined;
    }
    const u = URL.createObjectURL(thumb);
    setThumbPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [thumb]);

  const handleThumbChange = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type || !f.type.startsWith("image/")) {
      setAddError("Thumbnail must be an image file");
      return;
    }
    setAddError("");
    setThumb(f);
  };

  const handleLinkFailed = (itemId, issue) => {
    setLinkIssues((prev) => ({ ...prev, [itemId]: issue }));
  };

  const retryLink = async (m) => {
    const issue = linkIssues[m.id];
    if (!issue || issue.retrying) return;
    setLinkIssues((prev) => ({ ...prev, [m.id]: { ...issue, retrying: true } }));
    const res = await linkWithRetry(issue.kind, issue.assetId, m.id, issue.courseId);
    if (res.ok) {
      setLinkIssues((prev) => {
        const next = { ...prev };
        delete next[m.id];
        return next;
      });
    } else {
      setLinkIssues((prev) => ({ ...prev, [m.id]: { ...issue, retrying: false, status: res.status, message: res.message } }));
    }
  };

  const uploadAsset = async () => {
    if (!title.trim()) {
      setAddError("Lesson title is required");
      return;
    }
    if (!file) {
      setAddError(`Please select a ${type === "VIDEO" ? "video" : "PDF"} file`);
      return;
    }

    try {
      setLoading(true);
      setAddError("");

      let fileUrl;
      let assetId = null;
      if (type === "VIDEO") {
        const durationSeconds = await readVideoDuration(file);
        const res = await uploadVideoSafe(file, courseId, 0, {
          title: title.trim(),
          durationSeconds,
          thumbnail: thumb,
        });
        fileUrl = res.data?.url;
        assetId = res.data?.id ?? null;
      } else {
        const res = await fileService.uploadCourseFile(file, courseId, null, 0, { title: title.trim() });
        fileUrl = res.data?.url;
        assetId = res.data?.id ?? null;
      }

      const created = await axios.post(
        `${API}/content`,
        { courseId, title: title.trim(), contentType: type, url: fileUrl, orderIndex: modules.length + 1 },
        { headers: authHeader() },
      );

      // Link the upload to the new item. A failed link never undoes the saved item.
      const contentItemId = created?.data?.id;
      if (assetId !== null && contentItemId !== undefined && contentItemId !== null) {
        const lr = await linkWithRetry(type, assetId, contentItemId, courseId);
        if (!lr.ok) {
          handleLinkFailed(contentItemId, { kind: type, assetId, courseId, status: lr.status, message: lr.message });
        }
      }

      setTitle("");
      setFile(null);
      setThumb(null);
      loadModules();
      fetchUsage();
    } catch (err) {
      console.error(err);
      const planError = parsePlanError(err);
      if (planError) {
        setUpgradeConfig({ featureLabel: planError.message });
      } else {
        setAddError("Upload failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const deleteModule = async (module) => {
    if (!window.confirm("Move to trash? You can restore it for 14 days.")) return;
    try {
      await trashService.moveContentToTrash(module.id);
      setModules((prev) => prev.filter((m) => m.id !== module.id));
      setLinkIssues((prev) => {
        const next = { ...prev };
        delete next[module.id];
        return next;
      });
      setTrashNotice("Moved to trash");
      setTimeout(() => setTrashNotice(""), 4000);
    } catch (err) {
      console.error("Delete failed", err);
    }
  };

  const handleModuleSaved = (updated) => {
    setModules((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  };

  const videoCount = modules.filter((m) => m.contentType === "VIDEO").length;
  const pdfCount = modules.filter((m) => m.contentType === "PDF").length;

  const stats = [
    { label: "Total Modules", numericValue: modules.length, change: `${modules.length} lessons`, icon: List, colorKey: "blue" },
    { label: "Videos", numericValue: videoCount, change: `${videoCount} uploaded`, icon: Video, colorKey: "green" },
    { label: "PDFs", numericValue: pdfCount, change: `${pdfCount} uploaded`, icon: FileText, colorKey: "orange" },
  ];

  const labelStyle = {
    display: "block",
    fontSize: 10,
    fontWeight: FONT_WEIGHT.bold,
    textTransform: "uppercase",
    letterSpacing: "0.1em",
    color: t.textMuted,
    marginBottom: 6,
    fontFamily: FF,
  };
  const inputStyle = {
    width: "100%",
    padding: "10px 13px",
    borderRadius: RADIUS.chip,
    border: `1px solid ${t.border}`,
    background: t.pageBg,
    color: t.text,
    fontFamily: FF,
    fontSize: 13,
    outline: "none",
    boxSizing: "border-box",
  };

  return (
    <PageContainer mode={isDark ? "dark" : "light"} pageBg={t.pageBg} textColor={t.text}>
      {trashNotice && (
        <div role="status" style={{ position: "fixed", right: 20, bottom: 20, zIndex: 1000, padding: "10px 14px", borderRadius: 10, background: "#1f2937", color: "#fff", fontSize: 13 }}>
          {trashNotice}
        </div>
      )}
      {editingModule && (
        <EditModal
          module={editingModule}
          t={t}
          onClose={() => setEditingModule(null)}
          onSaved={handleModuleSaved}
          onLinkFailed={handleLinkFailed}
          userId={getAuthTokenUserId()}
        />
      )}

      {/* ═══ HERO — shared component, matches Trainer Dashboard exactly ═══ */}
      <Hero borderHero={t.borderHero}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: ACCENT_PURPLE.base }} />
            <span style={{ fontSize: 10, fontWeight: FONT_WEIGHT.bold, letterSpacing: "0.2em", textTransform: "uppercase", color: t.textSub, fontFamily: FF }}>
              Course
            </span>
          </div>
          <h1
            style={{
              fontFamily: FF,
              fontWeight: FONT_WEIGHT.bold,
              fontSize: "clamp(1.5rem,3vw,2.2rem)",
              color: ACCENT_PURPLE.base,
              margin: "0 0 6px",
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
            }}
          >
            Course Modules
          </h1>
          <p style={{ fontSize: 12, color: t.textSub, margin: 0, fontWeight: 500, fontFamily: FF }}>
            Add and manage video/PDF lessons for this course
          </p>
        </div>

        <div className="hero-badges">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              background: "rgba(124,58,237,0.08)",
              border: "1px solid rgba(124,58,237,0.3)",
              borderRadius: RADIUS.pill,
              padding: "8px 18px",
              color: ACCENT_PURPLE.base,
              fontSize: 11,
              fontWeight: FONT_WEIGHT.bold,
              letterSpacing: "0.1em",
              fontFamily: FF,
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: ACCENT_PURPLE.base, display: "inline-block" }} />
            COURSE #{courseId}
          </div>

          {moduleUsage && (
            <UsageBadge
              used={moduleUsage.used}
              limit={moduleUsage.limit}
              label={`Modules (${moduleUsage.tier?.toUpperCase() || ""})`}
              c={{
                cardBorder: t.border,
                cardBg: t.pageBg,
                textSub: t.textMuted,
                textPrimary: t.text,
                divider: t.border,
                accent: "#34d399",
                errorColor: "#f87171",
              }}
            />
          )}

          {storageUsage && (
            <UsageBadge
              storageUsedBytes={storageUsage.usedBytes}
              storageCapBytes={storageUsage.capacityBytes}
              label="Storage"
              c={{
                cardBorder: t.border,
                cardBg: t.pageBg,
                textSub: t.textMuted,
                textPrimary: t.text,
                divider: t.border,
                accent: "#22d3ee",
                errorColor: "#f87171",
              }}
            />
          )}
        </div>
      </Hero>

      {/* ═══ STAT CARDS — shared <StatCard>, same grid as the dashboard ═══ */}
      <div className="stat-grid" style={{ marginBottom: 20 }}>
        {stats.map((s, i) => (
          <StatCard key={i} stat={s} index={i} loading={false} />
        ))}
      </div>

      {canManage && (
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          {[["modules", "Modules"], ["plans", "Study plan"]].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setPageTab(k)}
              style={{ padding: "8px 18px", borderRadius: RADIUS.button, fontSize: 12, fontWeight: FONT_WEIGHT.bold, fontFamily: FF, cursor: "pointer", color: pageTab === k ? "#fff" : t.textSub, border: pageTab === k ? "1px solid transparent" : `1px solid ${t.border}`, background: pageTab === k ? "linear-gradient(135deg,#1e3a8a,#2563eb)" : t.pageBg }}
            >
              {lbl}
            </button>
          ))}
        </div>
      )}
      {canManage && attachedError && pageTab === "modules" && (
        <p style={{ fontSize: 12, color: "#f59e0b", fontFamily: FF, margin: "0 0 10px" }}>
          Assessments could not be loaded: {attachedError}{" "}
          <button onClick={() => loadAttached()} style={{ padding: 0, border: "none", background: "transparent", color: "#3b82f6", fontWeight: FONT_WEIGHT.bold, fontSize: 12, fontFamily: FF, cursor: "pointer", textDecoration: "underline" }}>Retry</button>
        </p>
      )}

      {/* ═══ 3-PANEL WORKSPACE ═══ */}
      <div
        ref={containerRef}
        className="tcmod-panels"
        style={{
          background: t.cardBg,
          border: `1px solid ${t.border}`,
          borderRadius: RADIUS.standardCard,
          boxShadow: t.shadow,
          height: "calc(100dvh - 340px)",
          minHeight: 420,
          ...(pageTab === "plans" && canManage ? { display: "none" } : {}),
        }}
      >
        {/* Panel 1: Content type */}
        <div className="tcmod-p1" style={{ width: leftCollapsed ? 0 : 200, borderRight: `1px solid ${t.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 16px", borderBottom: `1px solid ${t.border}`, background: t.pageBg }}>
            <List size={14} color="#3b82f6" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 12, fontWeight: FONT_WEIGHT.bold, color: t.text, whiteSpace: "nowrap", fontFamily: FF }}>Options</span>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "16px 12px" }}>
            <p style={{ fontSize: 10, fontWeight: FONT_WEIGHT.bold, textTransform: "uppercase", letterSpacing: "0.1em", color: t.textMuted, marginBottom: 8, fontFamily: FF }}>
              Content Type
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {["VIDEO", "PDF"].map((tp) => (
                <button
                  key={tp}
                  onClick={() => {
                    setType(tp);
                    setFile(null);
                    setThumb(null);
                    setTitle("");
                    setAddError("");
                  }}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    fontSize: 13,
                    padding: "9px 12px",
                    borderRadius: RADIUS.chip,
                    fontWeight: 500,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    border: "none",
                    cursor: "pointer",
                    fontFamily: FF,
                    color: type === tp ? "#fff" : t.textSub,
                    background: type === tp ? "linear-gradient(135deg,#1e3a8a,#2563eb)" : "transparent",
                  }}
                >
                  {tp === "VIDEO" ? <Video size={14} /> : <FileText size={14} />}
                  {tp === "VIDEO" ? "Video" : "PDF"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Left collapse handle */}
        <div
          onClick={() => setLeftCollapsed(!leftCollapsed)}
          className="tcmod-resize"
          style={{ background: t.pageBg, borderLeft: `1px solid ${t.border}`, borderRight: `1px solid ${t.border}` }}
        >
          <div className="tcmod-resize-pill" style={{ background: t.border }} />
        </div>

        {/* Panel 2: Module list */}
        <div className="tcmod-p2">
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 20px", borderBottom: `1px solid ${t.border}`, background: t.pageBg }}>
            <List size={14} color="#3b82f6" />
            <span style={{ fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: t.text, letterSpacing: "0.02em", fontFamily: FF }}>
              Modules ({modules.length})
            </span>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
            {modules.length === 0 && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 12, opacity: 0.5 }}>
                <BookOpen size={40} color={t.textMuted} />
                <p style={{ fontSize: 13, color: t.textMuted, fontFamily: FF }}>No modules yet. Add your first lesson!</p>
              </div>
            )}

            {modules.map((m, idx) => (
              <div
                key={m.id}
                className="tcmod-row"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "12px 16px",
                  borderRadius: RADIUS.chip,
                  border: `1px solid ${t.border}`,
                  background: t.pageBg,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                  <span
                    style={{
                      flexShrink: 0,
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 10,
                      fontWeight: FONT_WEIGHT.bold,
                      color: "#fff",
                      background: "linear-gradient(135deg,#1e3a8a,#2563eb)",
                      fontFamily: FF,
                    }}
                  >
                    {idx + 1}
                  </span>

                  <div
                    style={{
                      flexShrink: 0,
                      padding: 6,
                      borderRadius: RADIUS.chip,
                      border: m.contentType === "VIDEO" ? "1px solid rgba(59,130,246,0.3)" : "1px solid rgba(245,158,11,0.3)",
                      background: m.contentType === "VIDEO" ? "rgba(59,130,246,0.12)" : "rgba(245,158,11,0.12)",
                    }}
                  >
                    {m.contentType === "VIDEO" ? <Video size={14} color="#3b82f6" /> : <FileText size={14} color="#f59e0b" />}
                  </div>

                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: t.text, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: FF }}>
                      {m.title}
                    </p>
                    <p style={{ fontSize: 11, color: t.textMuted, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: FF }}>
                      {m.url}
                    </p>
                    {linkIssues[m.id] && (
                      <p style={{ fontSize: 11, color: "#f59e0b", margin: "2px 0 0", fontFamily: FF }}>
                        {linkIssues[m.id].status === 409
                          ? "Saved, but the previous file is still being released, so it is not linked yet. "
                          : "Saved, but not linked yet. "}
                        <button
                          onClick={() => retryLink(m)}
                          disabled={linkIssues[m.id].retrying}
                          style={{ padding: 0, border: "none", background: "transparent", color: "#3b82f6", fontWeight: FONT_WEIGHT.bold, fontSize: 11, fontFamily: FF, cursor: "pointer", textDecoration: "underline" }}
                        >
                          {linkIssues[m.id].retrying ? "Retrying..." : "Retry"}
                        </button>
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 4 }}>
                  <button
                    onClick={() => setEditingModule(m)}
                    title="Edit module"
                    style={{ padding: 7, borderRadius: RADIUS.chip, border: "1px solid transparent", background: "transparent", color: t.textMuted, cursor: "pointer", display: "flex" }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = "#3b82f6"; e.currentTarget.style.borderColor = "rgba(59,130,246,0.3)"; e.currentTarget.style.background = "rgba(59,130,246,0.08)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = t.textMuted; e.currentTarget.style.borderColor = "transparent"; e.currentTarget.style.background = "transparent"; }}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => deleteModule(m)}
                    title="Delete module"
                    style={{ padding: 7, borderRadius: RADIUS.chip, border: "1px solid transparent", background: "transparent", color: t.textMuted, cursor: "pointer", display: "flex" }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = "#f87171"; e.currentTarget.style.borderColor = "rgba(248,113,113,0.3)"; e.currentTarget.style.background = "rgba(248,113,113,0.08)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = t.textMuted; e.currentTarget.style.borderColor = "transparent"; e.currentTarget.style.background = "transparent"; }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                {canManage && (
                  <ModuleAssessments
                    t={t}
                    courseId={courseId}
                    module={m}
                    items={attachedByModule[m.id] || []}
                    onChanged={() => loadAttached(true)}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Drag handle between panel 2 & 3 */}
        <div onMouseDown={onMouseDown} className="tcmod-resize" style={{ background: t.pageBg, borderLeft: `1px solid ${t.border}`, borderRight: `1px solid ${t.border}` }}>
          <div className="tcmod-resize-pill" style={{ background: t.border }} />
        </div>

        {/* Panel 3: Add module form */}
        <div className="tcmod-p3" style={{ width: rightWidth, borderLeft: `1px solid ${t.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 20px", borderBottom: `1px solid ${t.border}`, background: t.pageBg }}>
            <div style={{ padding: 6, borderRadius: RADIUS.chip, background: "linear-gradient(135deg,#166534,#16a34a)", display: "flex" }}>
              <Plus size={14} color="#fff" />
            </div>
            <span style={{ fontSize: 13, fontWeight: FONT_WEIGHT.bold, color: t.text, letterSpacing: "0.02em", fontFamily: FF }}>Add Module</span>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={labelStyle}>Lesson Title <span style={{ color: "#f87171" }}>*</span></label>
              <input style={inputStyle} placeholder="e.g., Introduction to React" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div>
              <label style={labelStyle}>Content Type</label>
              <div style={{ display: "flex", gap: 8 }}>
                {["VIDEO", "PDF"].map((tp) => (
                  <button
                    key={tp}
                    onClick={() => {
                      setType(tp);
                      setFile(null);
                      setThumb(null);
                      setTitle("");
                      setAddError("");
                    }}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      padding: "8px 12px",
                      borderRadius: RADIUS.chip,
                      fontSize: 12,
                      fontWeight: FONT_WEIGHT.bold,
                      cursor: "pointer",
                      fontFamily: FF,
                      color: type === tp ? "#fff" : t.textSub,
                      border: type === tp ? "1px solid transparent" : `1px solid ${t.border}`,
                      background: type === tp ? "linear-gradient(135deg,#1e3a8a,#2563eb)" : t.pageBg,
                    }}
                  >
                    {tp === "VIDEO" ? <Video size={14} /> : <FileText size={14} />}
                    {tp === "VIDEO" ? "Video" : "PDF"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={labelStyle}>Upload File <span style={{ color: "#f87171" }}>*</span></label>
              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  padding: "20px 16px",
                  borderRadius: RADIUS.chip,
                  border: `2px dashed ${t.border}`,
                  background: t.pageBg,
                  cursor: "pointer",
                }}
              >
                <Upload size={22} color={t.textMuted} />
                <span style={{ fontSize: 11, color: t.textSub, textAlign: "center", fontFamily: FF }}>
                  {file ? (
                    <span style={{ color: "#3b82f6", fontWeight: 600 }}>{file.name}</span>
                  ) : (
                    `Click to upload ${type === "VIDEO" ? "video" : "PDF"}`
                  )}
                </span>
                <input type="file" style={{ display: "none" }} accept={type === "VIDEO" ? "video/*" : ".pdf,.doc,.docx,.ppt,.pptx"} onChange={handleFileChange} />
              </label>
            </div>

            {type === "VIDEO" && (
              <div>
                <label style={labelStyle}>Thumbnail <span style={{ fontWeight: 400, textTransform: "none", letterSpacing: 0, opacity: 0.7 }}>(optional)</span></label>
                <label style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: RADIUS.chip, border: `2px dashed ${t.border}`, background: t.pageBg, cursor: "pointer" }}>
                  {thumbPreview ? (
                    <img src={thumbPreview} alt="Thumbnail preview" style={{ width: 64, height: 36, objectFit: "cover", borderRadius: 4, flexShrink: 0 }} />
                  ) : (
                    <Upload size={16} color={t.textMuted} />
                  )}
                  <span style={{ flex: 1, minWidth: 0, fontSize: 11, color: t.textSub, fontFamily: FF, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {thumb ? thumb.name : "Click to choose an image"}
                  </span>
                  {thumb && (
                    <button
                      type="button"
                      title="Remove thumbnail"
                      onClick={(e) => { e.preventDefault(); setThumb(null); }}
                      style={{ padding: 2, border: "none", background: "transparent", color: t.textMuted, cursor: "pointer", display: "flex" }}
                    >
                      <X size={12} />
                    </button>
                  )}
                  <input type="file" style={{ display: "none" }} accept="image/*" onChange={handleThumbChange} />
                </label>
              </div>
            )}

            {addError && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", borderRadius: RADIUS.chip, background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.25)" }}>
                <AlertCircle size={14} color="#f87171" style={{ flexShrink: 0 }} />
                <p style={{ fontSize: 11, color: "#f87171", margin: 0, fontFamily: FF }}>{addError}</p>
              </div>
            )}

            <button
              onClick={uploadAsset}
              disabled={loading}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "10px 16px",
                borderRadius: RADIUS.button,
                fontSize: 13,
                fontWeight: FONT_WEIGHT.bold,
                color: "#fff",
                border: "none",
                background: "linear-gradient(135deg,#166534,#16a34a)",
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.6 : 1,
                boxShadow: "0 4px 14px rgba(22,163,74,0.3)",
                fontFamily: FF,
              }}
            >
              {loading ? (<><Loader2 size={14} className="animate-spin" /> Saving...</>) : (<><Plus size={14} /> Add Module</>)}
            </button>
          </div>
        </div>
      </div>
      {canManage && pageTab === "plans" && (
        <CourseStudyPlanTab t={t} courseId={courseId} modules={modules} />
      )}
      {upgradeConfig && (
        <UpgradeModal
          isOpen={!!upgradeConfig}
          onClose={() => setUpgradeConfig(null)}
          planType="individual"
          userId={getAuthTokenUserId()}
          currentPlan="free"
          availableTargetPlans={["pro", "premium"]}
          featureLabel={upgradeConfig.featureLabel}
          onSuccess={() => setUpgradeConfig(null)}
        />
      )}
    </PageContainer>
  );
}