"use client";

import { useState } from "react";
import { X } from "lucide-react";

/**
 * Shared dynamic add/remove chip list.
 * value: string[]  onChange: (string[]) => void
 * validate?: (text) => string  — return a message to reject the tag.
 */
export default function TagInput({
  value = [],
  onChange,
  placeholder,
  suggestions = [],
  colorClass = "bg-indigo-50 text-indigo-700 border-indigo-200",
  maxLength = 50,
  maxTags = 30,
  validate,
  numbered = false, // show #1, #2 ... on chips so they match validation messages
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const addTag = (raw) => {
    const t = raw.trim();
    if (!t) { setError("Please enter a value"); return; }
    if (value.some((v) => v.toLowerCase() === t.toLowerCase())) { setError("Already added"); return; }
    if (value.length >= maxTags) { setError(`You can add at most ${maxTags}`); return; }
    const msg = validate ? validate(t) : "";
    if (msg) { setError(msg); return; }
    onChange([...value, t]);
    setText(""); setError("");
  };

  const removeTag = (t) => onChange(value.filter((v) => v !== t));
  const remainingSuggestions = suggestions.filter((s) => !value.includes(s));

  return (
    <div>
      <div className="flex gap-2">
        <input
          type="text" value={text} maxLength={maxLength}
          onChange={(e) => { setText(e.target.value); if (error) setError(""); }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(text); }
          }}
          placeholder={placeholder}
          className={`flex-1 min-w-0 px-2.5 py-2 text-sm border rounded-lg outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent hover:border-gray-300 bg-white transition-all ${error ? "border-red-400" : "border-gray-200"}`}
        />
        <button type="button" onClick={() => addTag(text)} className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-medium transition-colors">Add</button>
      </div>
      <div className="flex justify-between mt-1 text-xs">
        <span className="text-red-500">{error}</span>
        <span className="text-gray-400">{text.length}/{maxLength} · {value.length}/{maxTags} added</span>
      </div>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {value.map((t, i) => (
            <span key={t} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border max-w-full ${colorClass}`}>
              {numbered && (
                <span className="flex-shrink-0 min-w-[18px] h-[18px] px-1 rounded-full bg-white/70 text-[10px] font-bold flex items-center justify-center">
                  {i + 1}
                </span>
              )}
              <span className="truncate" title={t}>{t}</span>
              <button type="button" onClick={() => removeTag(t)} className="hover:opacity-60 flex-shrink-0"><X size={11} /></button>
            </span>
          ))}
        </div>
      )}

      {remainingSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {remainingSuggestions.map((s) => (
            <button key={s} type="button" onClick={() => addTag(s)} className="px-2 py-0.5 bg-white border border-gray-200 text-gray-500 rounded-full text-xs font-medium hover:border-indigo-300 hover:text-indigo-600 transition-colors">+ {s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
