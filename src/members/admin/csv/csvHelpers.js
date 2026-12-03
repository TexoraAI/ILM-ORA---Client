// Pure helpers for the CSV import wizard and history. No React, no storage, no logging.
// Nothing here ever puts a CSV cell into a message.

export const MAX_FILE_BYTES = 512 * 1024;
export const MAX_DATA_ROWS = 500;
const MAX_PROBLEMS_SHOWN = 500; // the server sends at most 200; this is only a safety cap
const MAX_TEXT = 300;

/* ───────── file checks ───────── */

export function checkFile(file) {
  if (!file || typeof file.name !== "string" || !/\.csv$/i.test(file.name)) {
    return { ok: false, message: "Please upload a CSV file" };
  }
  const size = Number(file.size);
  if (!Number.isFinite(size) || size < 1) {
    return { ok: false, message: "The file is empty" };
  }
  if (size > MAX_FILE_BYTES) {
    return { ok: false, message: "The file is too large (limit 512 KB)" };
  }
  return { ok: true, message: "" };
}

// Resolves to { ok, text, message }. Never rejects.
export async function readFileText(file) {
  try {
    let text = await file.text();
    if (typeof text !== "string") {
      return { ok: false, text: "", message: "The file could not be read" };
    }
    if (text.indexOf("\uFFFD") !== -1) {
      return { ok: false, text: "", message: "The file must be UTF-8 text" };
    }
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    return { ok: true, text, message: "" };
  } catch (_) {
    return { ok: false, text: "", message: "The file could not be read" };
  }
}

// Non-empty lines minus the header. Returns { ok, rows, message }.
export function countDataRows(text) {
  if (typeof text !== "string") return { ok: false, rows: 0, message: "The file is empty" };
  const parts = text.split(/\r\n|\r|\n/);
  let lines = 0;
  for (let i = 0; i < parts.length; i += 1) {
    if (parts[i].trim() !== "") lines += 1;
  }
  if (lines === 0) return { ok: false, rows: 0, message: "The file is empty" };
  const rows = lines - 1;
  if (rows > MAX_DATA_ROWS) return { ok: false, rows, message: "Too many rows (limit 500)" };
  if (rows < 1) return { ok: false, rows: 0, message: "The file has no data rows" };
  return { ok: true, rows, message: "" };
}

export function formatBytes(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v < 0) return "—";
  if (v < 1024) return `${Math.floor(v)} bytes`;
  return `${(v / 1024).toFixed(1)} KB`;
}

/* ───────── status labels ───────── */

const STATUS_LABELS = {
  INVALID: ["Invalid", "bad"],
  REJECTED: ["Rejected", "bad"],
  NO_SEATS: ["No seat left", "warn"],
  FAILED: ["Failed", "bad"],
  EMAIL_FAILED: ["Email failed", "bad"],
  SKIPPED_ALREADY_MEMBER: ["Skipped: already a member", "warn"],
  SKIPPED_PENDING: ["Skipped: invitation already pending", "warn"],
  SKIPPED_DUPLICATE_IN_FILE: ["Skipped: repeated in the file", "warn"],
  CREATED: ["Created", "ok"],
  INVITED_EXISTING: ["Invitation sent", "ok"],
  COMPLETED: ["Completed", "ok"],
  RUNNING: ["Running", "warn"],
};

function readable(code) {
  const t = String(code == null ? "" : code).trim().slice(0, 40);
  if (!t) return "—";
  const w = t.toLowerCase().replace(/[_\s]+/g, " ");
  return w.charAt(0).toUpperCase() + w.slice(1);
}

function statusKey(status) {
  return String(status == null ? "" : status).trim().toUpperCase();
}

export function statusLabel(status) {
  const known = STATUS_LABELS[statusKey(status)];
  return known ? known[0] : readable(status);
}

// "ok" | "warn" | "bad" | "neutral"
export function statusTone(status) {
  const known = STATUS_LABELS[statusKey(status)];
  return known ? known[1] : "neutral";
}

export const FILTER_STATUSES = [
  "INVALID",
  "REJECTED",
  "NO_SEATS",
  "FAILED",
  "SKIPPED_ALREADY_MEMBER",
  "SKIPPED_PENDING",
  "SKIPPED_DUPLICATE_IN_FILE",
  "CREATED",
  "INVITED_EXISTING",
];

/* ───────── answer normalizing (defensive: anything missing is empty) ───────── */

function isObj(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function numOr(v, fallback) {
  if (typeof v === "number" || (typeof v === "string" && v.trim() !== "")) {
    const n = Number(v);
    if (Number.isFinite(n)) return Math.max(0, Math.floor(n));
  }
  return fallback;
}

function short(v) {
  return typeof v === "string" ? v.slice(0, MAX_TEXT) : "";
}

// Reads the known counts from an object. `missing` is what an absent field becomes
// (0 for the wizard, undefined when only the existing fields should be shown).
export function readCounts(obj, missing) {
  const o = isObj(obj) ? obj : {};
  return {
    totalRows: numOr(o.totalRows, missing),
    created: numOr(o.created !== undefined && o.created !== null ? o.created : o.wouldCreate, missing),
    invited: numOr(o.invited, missing),
    skipped: numOr(o.skipped, missing),
    rejected: numOr(o.rejected, missing),
    invalid: numOr(o.invalid, missing),
    noSeats: numOr(o.noSeats, missing),
    failed: numOr(o.failed, missing),
    emailFailed: numOr(o.emailFailed, missing),
  };
}

export function normalizeProblems(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (let i = 0; i < list.length && out.length < MAX_PROBLEMS_SHOWN; i += 1) {
    const p = list[i];
    if (!isObj(p)) continue;
    const rawLine = [p.row, p.line, p.lineNumber, p.rowNumber].find(
      (x) => (typeof x === "number" || (typeof x === "string" && x.trim() !== "")) && Number.isFinite(Number(x)),
    );
    out.push({
      line: rawLine === undefined ? null : Math.floor(Number(rawLine)),
      status: short(p.status),
      field: short(p.field),
      message: short(p.message),
    });
  }
  return out;
}

function readSeat(o) {
  if (!isObj(o)) return null;
  const before = numOr(o.remainingBefore, null);
  const after = numOr(o.remainingAfter, null);
  if (before === null && after === null) return null;
  return { remainingBefore: before, remainingAfter: after };
}

function readImportId(v) {
  if (typeof v === "string" && v.trim() !== "") return v.trim().slice(0, 80);
  if (typeof v === "number" && Number.isFinite(v)) return v;
  return null;
}

// Works for the dry-run answer and the real import answer.
export function normalizeImportAnswer(data) {
  const o = isObj(data) ? data : {};
  const seats = isObj(o.seats) ? o.seats : {};
  const ignored = Array.isArray(o.ignoredColumns)
    ? o.ignoredColumns
        .filter((c) => typeof c === "string" && c.trim() !== "")
        .slice(0, 50)
        .map((c) => c.slice(0, 100))
    : [];
  return {
    hasSummary: isObj(data),
    importId: readImportId(o.importId),
    dryRun: o.dryRun === true ? true : o.dryRun === false ? false : null,
    ...readCounts(o, 0),
    ignoredColumns: ignored,
    seats: { students: readSeat(seats.students), trainers: readSeat(seats.trainers) },
    problems: normalizeProblems(o.problems),
    problemsTruncated: o.problemsTruncated === true,
  };
}

// Items for the count cards. A card whose value is undefined is left out;
// "Failed" and "Email failed" only appear above zero.
export function countItems(c, mode) {
  const x = c || {};
  const items = [
    { key: "total", label: "Total rows", value: x.totalRows, tone: "neutral" },
    {
      key: "created",
      label: mode === "result" ? "Created" : "Will be created",
      value: x.created,
      tone: "neutral",
    },
    { key: "invited", label: "Invitations to existing accounts", value: x.invited, tone: "neutral" },
    { key: "skipped", label: "Skipped", value: x.skipped, tone: "neutral" },
    { key: "rejected", label: "Rejected", value: x.rejected, tone: x.rejected > 0 ? "bad" : "neutral" },
    { key: "invalid", label: "Invalid", value: x.invalid, tone: x.invalid > 0 ? "bad" : "neutral" },
    { key: "noSeats", label: "No seat", value: x.noSeats, tone: x.noSeats > 0 ? "warn" : "neutral" },
    { key: "failed", label: "Failed", value: x.failed, tone: "bad", onlyAboveZero: true },
    { key: "emailFailed", label: "Email failed", value: x.emailFailed, tone: "bad", onlyAboveZero: true },
  ];
  return items.filter((i) => {
    if (i.value === undefined || i.value === null) return false;
    if (i.onlyAboveZero && !(i.value > 0)) return false;
    return true;
  });
}

/* ───────── errors ───────── */

// `described` is the result of describeError(error, "csv"). Only for import calls:
// when the mapper had no text for a 400 or 409, use the facts known about them.
export function refineCsvError(error, described, forImport) {
  const base = described && typeof described.message === "string" ? described.message : "";
  if (!forImport || !described || described.kind !== "generic") return base;
  const status = error && error.response ? error.response.status : null;
  if (status === 400) return "The file is empty or has too many rows (limit 500)";
  if (status === 409) return "Another import is running";
  return base;
}

/* ───────── download ───────── */

function safeName(name) {
  const n = String(name == null ? "" : name)
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_")
    .slice(0, 120)
    .trim();
  return n || "download.csv";
}

// Accepts { blob } or { text } plus filename. Returns true when the download was started.
export function saveDownload({ blob, text, filename } = {}) {
  try {
    if (typeof document === "undefined" || typeof URL === "undefined" || typeof Blob === "undefined") {
      return false;
    }
    let data = null;
    if (blob instanceof Blob) data = blob;
    else if (typeof blob === "string") data = new Blob([blob], { type: "text/csv;charset=utf-8" });
    else if (typeof text === "string") data = new Blob([text], { type: "text/csv;charset=utf-8" });
    if (!data) return false;
    const url = URL.createObjectURL(data);
    const a = document.createElement("a");
    a.href = url;
    a.download = safeName(filename);
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch (_) {
    return false;
  }
}
