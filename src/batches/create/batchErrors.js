// Reads a failed create-batch call. The text is the server message, or the raw string body,
// or "Something went wrong.". isLimit sends it to the plan limit banner / limit modal.
// It is true only when the text clearly speaks of the plan's batch limit, never for a skills error.
// Pure function: it never throws, never logs and never stores anything.
const PLAN_LIMIT = [
  /\bbatch(es)? (creation )?limit\b/, // "batch limit reached", BATCH_LIMIT_EXCEEDED
  /\b(limit|max|maximum)( number)?( of)?( \d+)?( allowed)?( active)? batches\b/, // "maximum number of batches"
  /\b(plan|subscription)('s)? limit\b/,
  /\blimit\b.*\b(your|current) (plan|subscription)\b/,
];

export function isPlanLimit(text) {
  const t = String(text).toLowerCase().replace(/[_-]+/g, " ");
  return !t.includes("skill") && PLAN_LIMIT.some((re) => re.test(t));
}

export function readBatchError(err) {
  const msg =
    err?.response?.data?.message ||
    err?.response?.data ||
    "Something went wrong.";
  const text = typeof msg === "string" ? msg : "Something went wrong.";
  return { text, isLimit: isPlanLimit(text) };
}
