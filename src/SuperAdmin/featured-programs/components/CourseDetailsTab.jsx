"use client";

import { BookOpen, Clock, Wrench } from "lucide-react";
import ToggleSwitch from "./ToggleSwitch";

const inputCls =
  "w-full px-2.5 py-2 text-sm border border-gray-200 rounded-lg outline-none transition-all focus:ring-2 focus:ring-indigo-500 focus:border-transparent hover:border-gray-300 bg-white";

const CURRENCIES = ["INR", "USD", "EUR", "GBP"];

/* Upper limits mirror the backend validation so the admin is stopped
   in the form instead of getting a 400 on save. */
const LIMITS = {
  durationWeeks: 520,
  liveSessionsCount: 9999,
  lessonsCount: 9999,
  projectsCount: 999,
  assignmentsCount: 9999,
  quizzesCount: 9999,
  studentsCount: 99999999,
  rating: 5,
  reviewsCount: 9999999,
  displayOrder: 9999,
  originalPrice: 9999999,
  price: 9999999,
  discountPercent: 100,
};
const DECIMAL_FIELDS = ["rating"];

/* Number input that cannot exceed its max and rejects e / + / - characters. */
const NumInput = ({ field, data, onChange, className, ...rest }) => {
  const max = LIMITS[field];
  const decimal = DECIMAL_FIELDS.includes(field);
  return (
    <input
      type="number"
      inputMode={decimal ? "decimal" : "numeric"}
      value={data[field] ?? ""}
      min="0"
      max={max}
      step={decimal ? "0.1" : "1"}
      className={className}
      onKeyDown={(e) => {
        if (["e", "E", "+", "-"].includes(e.key)) e.preventDefault();
        if (!decimal && e.key === ".") e.preventDefault();
      }}
      onChange={(e) => {
        const v = e.target.value;
        if (v === "") return onChange(field, "");
        const n = Number(v);
        if (Number.isNaN(n) || n < 0) return;
        if (n > max) return onChange(field, String(max));
        onChange(field, v);
      }}
      {...rest}
    />
  );
};

const Field = ({ label, children, hint }) => (
  <div>
    <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">
      {label}
    </label>
    {children}
    {hint && <p className="mt-0.5 text-xs text-gray-400">{hint}</p>}
  </div>
);

export default function CourseDetailsTab({ data, onChange }) {
  return (
    <div className="space-y-4">
      <div className="pb-2 border-b border-gray-100">
        <h3 className="text-sm font-bold text-gray-800">Course Details</h3>
        <p className="text-xs text-gray-500">
          Duration, pricing, and enrollment numbers
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {[
          {
            key: "durationWeeks",
            label: "Duration (Weeks)",
            placeholder: "12",
            hint: "e.g. 12",
          },
          {
            key: "liveSessionsCount",
            label: "Live Sessions",
            placeholder: "5",
          },
          { key: "lessonsCount", label: "Lessons", placeholder: "81" },
          { key: "projectsCount", label: "Projects", placeholder: "3" },
          { key: "assignmentsCount", label: "Assignments", placeholder: "10" },
          { key: "quizzesCount", label: "Quizzes", placeholder: "6" },
          {
            key: "studentsCount",
            label: "Students Enrolled",
            placeholder: "500",
          },
          {
            key: "rating",
            label: "Rating (0–5)",
            placeholder: "4.8",
            hint: "Between 0 and 5",
          },
          {
            key: "reviewsCount",
            label: "Reviews Count",
            placeholder: "120",
          },
          {
            key: "displayOrder",
            label: "Display Order",
            placeholder: "1",
            hint: "1 = first",
          },
        ].map(({ key, label, placeholder, hint }) => (
          <Field key={key} label={label} hint={hint}>
            <NumInput
              field={key}
              data={data}
              onChange={onChange}
              placeholder={placeholder}
              className={inputCls}
            />
          </Field>
        ))}
      </div>

      {data.difficultyLevel && (
        <div className="flex items-center gap-2 text-xs">
          <span className="text-gray-400 uppercase tracking-wide font-semibold">
            Difficulty Level
          </span>
          <span className="px-2 py-0.5 rounded-full font-semibold bg-indigo-50 text-indigo-600 border border-indigo-100">
            {data.difficultyLevel}
          </span>
          <span className="text-gray-300">· set in Basic Info tab</span>
        </div>
      )}

      {/* Pricing */}
      <div className="pt-2 border-t border-gray-100">
        <h4 className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3">
          Pricing
        </h4>
        <div className="grid grid-cols-2 gap-2.5 mb-2.5">
          <Field label="Original Price">
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">
                ₹
              </span>
              <NumInput
                field="originalPrice"
                data={data}
                onChange={onChange}
                placeholder="19999"
                className={inputCls + " pl-7"}
              />
            </div>
          </Field>
          <Field label="Discount %">
            <NumInput
              field="discountPercent"
              data={data}
              onChange={onChange}
              placeholder="35"
              className={inputCls}
            />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2.5 mb-2.5">
          <Field label="Offer Price (₹)">
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">
                ₹
              </span>
              <NumInput
                field="price"
                data={data}
                onChange={onChange}
                placeholder="12999"
                className={inputCls + " pl-7"}
              />
            </div>
          </Field>
          <Field label="Offer Text">
            <input
              type="text"
              value={data.offerText || ""}
              maxLength={100}
              onChange={(e) => onChange("offerText", e.target.value)}
              placeholder="50% OFF"
              className={inputCls}
            />
          </Field>
        </div>
        <div className="mb-2.5">
          <Field label="Currency">
            <select
              value={data.currency || "INR"}
              onChange={(e) => onChange("currency", e.target.value)}
              className={inputCls + " bg-white"}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <ToggleSwitch
            label="EMI Available"
            checked={!!data.emiAvailable}
            onChange={(val) => onChange("emiAvailable", val)}
          />
          <ToggleSwitch
            label="Free Trial"
            checked={!!data.freeTrial}
            onChange={(val) => onChange("freeTrial", val)}
          />
        </div>
      </div>

      <div className="pt-2 border-t border-gray-100">
        <h4 className="text-xs font-bold text-gray-600 uppercase tracking-wide mb-3">
          Enrollment CTAs
        </h4>
        <div className="space-y-2.5">
          <Field label="Enrollment Button Text">
            <input
              type="text"
              value={data.enrollmentButtonText || ""}
              maxLength={50}
              onChange={(e) => onChange("enrollmentButtonText", e.target.value)}
              placeholder="Enroll Now"
              className={inputCls}
            />
          </Field>
          <Field label="Enrollment URL">
            <input
              type="url"
              value={data.enrollmentUrl || ""}
              maxLength={500}
              onChange={(e) => onChange("enrollmentUrl", e.target.value)}
              placeholder="https://..."
              className={inputCls}
            />
          </Field>
          <Field label="Syllabus Button Text">
            <input
              type="text"
              value={data.syllabusButtonText || ""}
              maxLength={50}
              onChange={(e) => onChange("syllabusButtonText", e.target.value)}
              placeholder="Download Syllabus"
              className={inputCls}
            />
          </Field>
        </div>
      </div>

      {/* Preview Card */}
      {(data.price || data.offerText) && (
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-4 overflow-hidden">
          <p className="text-xs font-semibold text-indigo-700 mb-2 uppercase tracking-wide">
            Preview
          </p>
          <div className="flex flex-wrap items-baseline gap-2 min-w-0 break-all">
            {data.price && (
              <span className="text-2xl font-bold text-gray-900">
                {data.currency === "USD"
                  ? "$"
                  : data.currency === "EUR"
                    ? "€"
                    : data.currency === "GBP"
                      ? "£"
                      : "₹"}
                {Number(data.price).toLocaleString()}
              </span>
            )}
            {data.originalPrice &&
              Number(data.originalPrice) > Number(data.price || 0) && (
                <span className="text-sm text-gray-400 line-through">
                  {Number(data.originalPrice).toLocaleString()}
                </span>
              )}
            {data.discountPercent && (
              <span className="text-xs font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
                {data.discountPercent}% OFF
              </span>
            )}
            {data.offerText && (
              <span className="text-xs font-semibold text-emerald-600 bg-emerald-100 px-2 py-0.5 rounded-full">
                {data.offerText}
              </span>
            )}
          </div>
          {(data.emiAvailable || data.freeTrial) && (
            <div className="flex gap-1.5 mt-1.5">
              {data.emiAvailable && (
                <span className="text-xs text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded-full font-medium">
                  EMI Available
                </span>
              )}
              {data.freeTrial && (
                <span className="text-xs text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full font-medium">
                  Free Trial
                </span>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-gray-500">
            {data.durationWeeks && <span className="inline-flex items-center gap-1"><Clock size={12} /> {data.durationWeeks} weeks</span>}
            {data.lessonsCount && <span className="inline-flex items-center gap-1"><BookOpen size={12} /> {data.lessonsCount} lessons</span>}
            {data.projectsCount && (
              <span className="inline-flex items-center gap-1"><Wrench size={12} /> {data.projectsCount} projects</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
