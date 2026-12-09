/**
 * Shared form validators for the Featured Programs module.
 * Every function returns "" when the value is fine, or a short message.
 * Goal: no blank values and no obviously random/junk text ("qqqq", "aaaaaa",
 * "asdfgh", "12345") can be saved.
 */

const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890"];
const VOWELS = /[aeiouy]/i;

const hasKeyboardMash = (letters) => {
  const s = letters.toLowerCase();
  for (const row of KEYBOARD_ROWS) {
    const rev = row.split("").reverse().join("");
    for (let i = 0; i + 5 <= row.length; i++) {
      if (s.includes(row.slice(i, i + 5)) || s.includes(rev.slice(i, i + 5)))
        return true;
    }
  }
  return false;
};

/** True when text looks like random typing rather than real words. */
export const looksLikeGibberish = (text) => {
  const t = String(text || "").trim();
  if (!t) return false;
  if (!/\p{L}/u.test(t)) return true; // only digits / symbols
  if (/(.)\1{3,}/u.test(t)) return true; // aaaa, ....., 1111
  const lettersOnly = t.replace(/[^\p{L}]/gu, "");
  if (hasKeyboardMash(lettersOnly)) return true;
  const words = t.split(/\s+/);
  for (const w of words) {
    const lw = w.replace(/[^a-zA-Z]/g, "");
    if (lw.length >= 5 && !VOWELS.test(lw)) return true; // "bcdfgh"
    if (lw.length >= 6 && new Set(lw.toLowerCase()).size <= 2) return true; // "ababab"
  }
  if (t.replace(/[^\p{L}]/gu, "").length >= 6) {
    const uniq = new Set(lettersOnly.toLowerCase()).size;
    if (uniq <= 2) return true;
  }
  return false;
};

export const stripHtml = (html) =>
  String(html || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * checkText("Hello", { label: "Title", min: 3, max: 150, required: true })
 */
export const checkText = (
  raw,
  { label = "This field", min = 3, max, required = true } = {},
) => {
  const t = String(raw ?? "").trim();
  if (!t) return required ? `${label} is required` : "";
  if (t.length < min) return `${label} must be at least ${min} characters`;
  if (max && t.length > max) return `${label} must be at most ${max} characters`;
  if (!/\p{L}/u.test(t))
    return `${label} must contain letters, not only numbers or symbols`;
  if (looksLikeGibberish(t))
    return `${label} looks like random text. Please enter a meaningful value`;
  return "";
};

/** Person names: letters, spaces, dot, apostrophe, hyphen. */
export const checkName = (raw, { label = "Name", required = true, min = 2, max = 100 } = {}) => {
  const t = String(raw ?? "").trim();
  if (!t) return required ? `${label} is required` : "";
  if (t.length < min) return `${label} must be at least ${min} characters`;
  if (t.length > max) return `${label} must be at most ${max} characters`;
  if (!/^[\p{L}][\p{L}\s.'-]*$/u.test(t))
    return `${label} can contain only letters, spaces, . ' and -`;
  if (looksLikeGibberish(t))
    return `${label} looks like random text. Please enter a real name`;
  return "";
};

export const checkUrl = (raw, { label = "URL", required = false, max = 500 } = {}) => {
  const t = String(raw ?? "").trim();
  if (!t) return required ? `${label} is required` : "";
  if (t.length > max) return `${label} must be at most ${max} characters`;
  if (!/^https?:\/\/\S+$/i.test(t)) return `${label} must start with http:// or https://`;
  try {
    const u = new URL(t);
    if (!u.hostname.includes(".")) return `${label} is not a valid web address`;
  } catch {
    return `${label} is not a valid web address`;
  }
  return "";
};

/** Same value (case-insensitive) already present in a list of strings. */
export const isDuplicate = (list, value, skipIdx = -1) =>
  list.some(
    (v, i) =>
      i !== skipIdx &&
      String(v).trim().toLowerCase() === String(value).trim().toLowerCase(),
  );
