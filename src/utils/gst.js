// GST number (GSTIN) rules: required for paid plans, optional for trial/free.
const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const cleanGst = (value) => String(value || "").trim().toUpperCase();

export const isPaidPlan = (plan) =>
  ["starter", "growth"].includes(String(plan || "").toLowerCase());

// Returns "" when the value is acceptable for the plan.
export function gstError(value, plan) {
  const gst = cleanGst(value);
  if (!gst) return isPaidPlan(plan) ? "GST Number is required for this plan" : "";
  return GSTIN_RE.test(gst) ? "" : "Enter a valid 15-character GSTIN";
}
