"use client";
import { cloneElement, useId } from "react";
import { Button } from "@/design-system";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "../hooks";

// One set of form fields for F2-F5. onChange gives the VALUE, not the event.
// children: ONE form control. It gets the id that the label points to.
export function Field({ label, hint, error, children }) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="min-w-0 text-sm">
      <label htmlFor={id} className="mb-1 block font-medium">{label}</label>
      {cloneElement(children, { id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {hint && <span id={`${id}-hint`} className="mt-1 block text-xs opacity-70">{hint}</span>}
      {error && <span id={`${id}-error`} role="alert" className="mt-1 block text-xs font-medium text-(--im-danger,#dc2626)">{error}</span>}
    </div>
  );
}

export const TextField = ({ label, hint, error, value, onChange, ...rest }) => (
  <Field label={label} hint={hint} error={error}><Input value={value} onChange={(e) => onChange(e.target.value)} {...rest} /></Field>
);

export const TextAreaField = ({ label, hint, error, value, onChange, ...rest }) => (
  <Field label={label} hint={hint} error={error}><Textarea value={value} onChange={(e) => onChange(e.target.value)} {...rest} /></Field>
);

const SELECT = "w-full min-w-0 h-10 px-2 rounded-md text-base md:text-sm border border-gray-300 bg-white text-black dark:bg-[#1F2937] dark:text-white dark:border-white/10 disabled:opacity-60";
// options: [{ value, label, disabled? }]
export const Select = ({ options, value, onChange, ...rest }) => (
  <select className={SELECT} value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
    {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
  </select>
);
export const SelectField = ({ label, hint, ...rest }) => <Field label={label} hint={hint}><Select {...rest} /></Field>;

// A percentage: number keyboard, no up/down arrows, and the mouse wheel does not change it.
const NO_ARROWS = "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
export const PercentField = (props) => <TextField type="number" inputMode="numeric" min={1} max={100} className={NO_ARROWS} onWheel={(e) => e.currentTarget.blur()} {...props} />;

// groups: [{ title, options: [{ value, label }] }]. value: array of chosen values.
export function CheckGroup({ label, groups, value, onChange }) {
  const id = useId();
  const toggle = (v) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div role="group" aria-labelledby={id} className="text-sm">
      <span id={id} className="mb-1 block font-medium">{label}</span>
      {groups.every((g) => !g.options.length) && <p className="m-0 opacity-70">Nothing to choose yet.</p>}
      {groups.filter((g) => g.options.length).map((g) => (
        <div key={g.title} className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1">
          {g.title && <strong className="text-xs">{g.title}</strong>}
          {g.options.map((o) => (
            <label key={o.value} className="inline-flex items-center gap-2 py-1">
              <input type="checkbox" checked={value.includes(o.value)} onChange={() => toggle(o.value)} />{o.label}
            </label>
          ))}
        </div>
      ))}
    </div>
  );
}

export const FormGrid = ({ children }) => <div className="grid gap-3 sm:grid-cols-2">{children}</div>;
export const FormError = ({ children }) => (children ? <p role="alert" className="m-0 text-sm font-medium text-(--im-danger,#dc2626)">{children}</p> : null);

// validate(): return a message to stop, or "". onSubmit: async; server errors are shown here.
export function Form({ children, validate, onSubmit, onError, submitLabel, variant = "primary", disabled, secondary, inDialog }) {
  const { busy, error, setError, run } = useAction();
  const submit = (e) => {
    e.preventDefault();
    const problem = validate?.() || "";
    if (problem) return setError(problem);
    return run(onSubmit, onError);
  };
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      {children}
      {!inDialog && <FormError>{error}</FormError>}
      <div className={inDialog ? "sticky -bottom-5 -mx-5 -mb-5 flex flex-wrap justify-end gap-2 border-t border-(--im-border) bg-(--im-card) px-5 py-3" : "flex flex-wrap gap-2"}>
        {inDialog && error && <div className="w-full"><FormError>{error}</FormError></div>}
        <Button type="submit" variant={variant} disabled={busy || disabled}>{busy ? "Saving" : submitLabel}</Button>
        {secondary?.(busy)}
      </div>
    </form>
  );
}
