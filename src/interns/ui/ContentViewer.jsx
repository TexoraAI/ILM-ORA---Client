"use client";
import { Badge } from "@/design-system";
import ResponsiveModal from "@/design-system/responsive/ResponsiveModal";
import { getContent } from "../api/internApi";
import { Loaded } from "./data";

const KINDS = { VIDEO: "Video", DOCUMENT: "File", QUIZ: "Quiz", ASSIGNMENT: "Assignment", CODING: "Coding problem", STUDY_PLAN: "Study plan" };
export const kindName = (c) => c.kindLabel || KINDS[c.kind] || c.kind;
export const CONTENT_STATUS = { DRAFT: "Draft", SUBMITTED: "Waiting for review", APPROVED: "Approved", REJECTED: "Returned" };
const TONES = { APPROVED: "success", REJECTED: "danger", SUBMITTED: "warning" };
export const StatusBadges = ({ item }) => (
  <span className="inline-flex flex-wrap gap-1">
    <Badge tone={TONES[item.status] || "neutral"}>{CONTENT_STATUS[item.status] || item.status}</Badge>
    {item.old && <Badge tone="neutral">Old</Badge>}
    {item.hidden && <Badge tone="danger">Hidden</Badge>}
  </span>
);

// Links come from file-access. They are short-life and carry no login token.
const safe = (u) => /^(https:|blob:)/.test(u || "");

function FileView({ item, file, error }) {
  if (error) return <p role="alert" className="text-sm">{error}</p>;
  if (!safe(file?.url)) return <p className="text-sm">No file to show.{item.file ? ` (${item.file.fileName})` : ""}</p>;
  const type = item.file?.contentType;
  if (type === "video/mp4") return <video src={file.url} controls preload="metadata" className="w-full rounded" />;
  if (type === "application/pdf") return (
    <>
      <a href={file.url} target="_blank" rel="noopener noreferrer">Open PDF in a new tab</a>
      <iframe src={file.url} title={item.title} className="h-[60vh] w-full rounded border-0" />
    </>
  );
  return <a href={file.url} download={item.file?.fileName} rel="noopener noreferrer">Download {item.file?.fileName}</a>;
}

// Props: id (content id), onClose. Mount only while open. Shared with F4 and F5.
export default function ContentViewer({ id, onClose }) {
  return (
    <ResponsiveModal open onClose={onClose} title="View content">
      <Loaded k={`content-${id}`} load={() => getContent(id)}>
        {({ item, file, fileError }) => (
          <div className="min-w-0 space-y-2 break-words text-sm">
            <h2 className="m-0 text-base font-semibold">{item.title}</h2>
            <p className="m-0">{item.internName ? `${item.internName}. ` : ""}{kindName(item)}, version {item.versionNo}.{item.moduleTitle ? ` Module: ${item.moduleTitle}.` : ""}{item.topicTitle ? ` Topic: ${item.topicTitle}.` : ""}{item.score != null ? ` Score: ${item.score}.` : ""}</p>
            <StatusBadges item={item} />
            {item.note && <p className="m-0">Note: {item.note}</p>}
            {item.hiddenReason && <p className="m-0">Hidden because: {item.hiddenReason}</p>}
            {item.rejectReason && <p className="m-0">Returned because: {item.rejectReason}</p>}
            <FileView item={item} file={file} error={fileError} />
          </div>
        )}
      </Loaded>
    </ResponsiveModal>
  );
}
