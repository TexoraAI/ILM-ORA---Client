// Contract 9.1. The server checks again, including the first bytes.
const MB = 1024 * 1024;
const TYPES = { mp4: "video/mp4", pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
export const rulesFor = (kind) => (kind === "VIDEO" ? { ext: ["mp4"], max: 500 * MB } : { ext: ["pdf", "docx"], max: 25 * MB });
export const contentTypeOf = (file) => TYPES[file.name.split(".").pop().toLowerCase()];
export function fileProblem(kind, file) {
  if (!file) return "Choose a file.";
  const { ext, max } = rulesFor(kind);
  const e = file.name.split(".").pop().toLowerCase();
  if (!ext.includes(e) || (file.type && file.type !== TYPES[e])) return `Only ${ext.join(" or ")} files are allowed.`;
  if (!file.size) return "The file is empty.";
  if (file.size > max) return `The file must be ${max / MB} MB or less.`;
  return "";
}
