"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { errorText, useAction } from "../hooks";
import ContentViewer, { StatusBadges, kindName } from "../ui/ContentViewer";
import { Box, Loaded } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { TextAreaField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { CanNote, Empty } from "../ui/states";
import { useToast } from "../ui/toast";
import { useCan } from "../ui/useCan";
import UploadDialog from "./UploadDialog";

function Ask({ item, type, onClose, onDone }) {
  const [reason, setReason] = useState("");
  return (
    <FormDialog title={type === "EDIT_CONTENT" ? "Ask to edit" : "Ask to delete"} submitLabel="Send" onClose={onClose}
      validate={() => (reason.trim().length < 3 ? "A reason is needed." : "")}
      onSubmit={async () => { await api.sendContentRequest({ type, reason: reason.trim(), contentId: item.id }); onDone(); }}>
      <TextAreaField label="Why?" value={reason} onChange={setReason} />
    </FormDialog>
  );
}

// Versions of one slot: what the slot holds, plus older items from GET /me/content.
function versions(slot, moduleId, mine) {
  const same = mine.filter((i) => i.moduleId === moduleId && (i.topicId || null) === (slot.topicId || null) && i.kind === slot.kind);
  const byId = new Map(same.map((i) => [i.id, i]));
  [slot.content].flat().filter(Boolean).forEach((i) => byId.set(i.id, { ...byId.get(i.id), ...i }));
  return [...byId.values()].sort((x, y) => y.versionNo - x.versionNo);
}

function Courses({ data, reload }) {
  const [pick, setPick] = useState(0);
  const [open, setOpen] = useState(null);
  const { busy, run } = useAction();
  const toast = useToast();
  const can = useCan();
  const mods = data.courses.flatMap((c) => (c.modules || []).map((m) => ({ c, m })));
  if (!mods.length) return <Empty title="Your manager has not assigned modules yet." />;
  const { c, m } = mods[Math.min(pick, mods.length - 1)];
  const cancelled = m.assignmentStatus === "CANCELLED";
  const done = (text) => () => { setOpen(null); toast(text); reload(); };
  const close = () => { setOpen(null); reload(); };
  const withdraw = (item) => run(async () => { await api.withdrawContent(item.id); toast("Withdrawn"); reload(); },
    (e) => { toast(errorText(e), "error"); reload(); });
  const send = (item) => run(async () => { await api.submitContent(item.id); toast("Submitted to manager"); reload(); },
    (e) => { toast(errorText(e), "error"); reload(); });
  const button = (text, onClick) => <Button size="sm" variant="secondary" disabled={busy} onClick={onClick}>{text}</Button>;

  const slot = (s) => {
    const [last, ...older] = versions(s, m.moduleId, data.content);
    const label = kindName(s);
    const gone = last && (last.hidden || last.message);
    const upload = (text) => can("UPLOAD_CONTENT") && button(text, () => setOpen({ upload: true, label, draft: last?.status === "DRAFT" ? last : null, meta: { assignmentId: m.assignmentId, moduleId: m.moduleId, topicId: s.topicId || null, kind: s.kind } }));
    let actions;
    if (cancelled) actions = null;
    else if (!last) actions = upload("Upload");
    else if (last.status === "DRAFT" && !gone && last.file) actions = can("UPLOAD_CONTENT") && <>{button("Send to manager", () => send(last))}{upload("Upload again")}</>;
    else if (gone || last.status === "REJECTED" || last.status === "DRAFT") actions = upload("Upload again");
    else if (last.status === "SUBMITTED") actions = can("UPLOAD_CONTENT") && button("Withdraw", () => withdraw(last));
    else if (last.editUnlocked) actions = upload("Upload new version");
    else if (data.asked?.includes(last.id)) actions = <span>Request sent</span>;
    else actions = <>{button("Ask to edit", () => setOpen({ ask: "EDIT_CONTENT", item: last }))}{button("Ask to delete", () => setOpen({ ask: "DELETE_CONTENT", item: last }))}</>;
    return (
      <div key={s.kind} className="min-w-0 space-y-1 break-words py-2 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <strong>{label}</strong>
          {!last ? <span>Not uploaded</span> : gone ? <span>Deleted, upload again</span> : <><StatusBadges item={last} /><span>{last.title}</span>{button("View", () => setOpen({ view: last.id }))}</>}
          {actions}
        </div>
        {last?.status === "REJECTED" && <p className="m-0">Returned: {last.rejectReason}</p>}
        {older.map((o) => <div key={o.id} className="flex flex-wrap items-center gap-2">Version {o.versionNo}: <StatusBadges item={o} />{o.hidden ? <span>Deleted</span> : button("View", () => setOpen({ view: o.id }))}</div>)}
      </div>
    );
  };
  const slotsOf = (topicId) => (m.slots || []).filter((s) => (s.topicId || null) === topicId).map(slot);
  // courseName, progressPercent and approvedPercent are section 11C: shown when present.
  const name = c.courseName || data.competencyName;

  return (
    <>
      <CanNote can={can} />
      <Box title={`${name ? `${name} course` : "Course"}: your modules${m.dueDate ? ` (due ${m.dueDate})` : ""}`}>
        {c.progressPercent != null && <><progress value={c.progressPercent} max="100" aria-label="Course progress" className="w-full" /> <span>{c.progressPercent}%</span></>}
        <div className="flex flex-wrap gap-2">
          {mods.map((x, n) => <Button key={`${x.m.assignmentId}-${x.m.moduleId}`} size="sm" variant={x.m === m ? "primary" : "secondary"} aria-pressed={x.m === m} onClick={() => setPick(n)}>Module {x.m.position}</Button>)}
        </div>
      </Box>
      <Box title={`Module ${m.position}: ${m.title}`}>
        {cancelled && <p className="text-sm">This assignment is cancelled.</p>}
        {m.approvedPercent != null && <p className="text-sm">{m.approvedPercent}% approved</p>}
        <p className="break-words"><b>Goal:</b> {m.goal}<br /><b>Practical task:</b> {m.practicalTask}</p>
        {m.outcomes?.length > 0 && <><p className="mb-0 text-sm"><b>Outcomes</b></p><ul className="mt-1 text-sm">{m.outcomes.map((o, i) => <li key={i}>{o}</li>)}</ul></>}
        {(m.topics || []).map((t) => (
          <section key={t.topicId}>
            <h3 className="mb-0">{t.title}</h3>
            {t.overview && <p className="my-1 text-sm">{t.overview}</p>}
            <small>Cover: {(t.subTopics || []).join(", ")}</small>
            {slotsOf(t.topicId)}
          </section>
        ))}
        <h3 className="mb-0">For the whole module</h3>
        {slotsOf(null)}
      </Box>
      {open?.view && <ContentViewer id={open.view} onClose={() => setOpen(null)} />}
      {open?.upload && <UploadDialog {...open} onClose={close} onDone={done("Submitted to manager")} />}
      {open?.ask && <Ask item={open.item} type={open.ask} onClose={() => setOpen(null)} onDone={done("Request sent")} />}
    </>
  );
}

export default function MyCourses() {
  return (
    <>
      <PageHeader title="My Courses" />
      <Loaded k="my-courses" load={api.getMyCourses}>{(data, reload) => <Courses data={data} reload={reload} />}</Loaded>
    </>
  );
}
