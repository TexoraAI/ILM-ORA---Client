"use client";
import { useState } from "react";
import { Badge, Button } from "@/design-system";
import * as api from "../api/internApi";
import { DOMAINS } from "../names";
import ContentViewer, { kindName } from "../ui/ContentViewer";
import { Actions, Box, Loaded, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { SelectField, TextAreaField } from "../ui/form";
import { col } from "../ui/InternSections";
import { PageHeader } from "../ui/parts";
import { Empty } from "../ui/states";
import { useToast } from "../ui/toast";
import { errorText, useAction } from "../hooks";

const DOMAIN_OPTIONS = [{ value: "", label: "All" }, ...Object.entries(DOMAINS).map(([value, label]) => ({ value, label }))];

const progress = (m) => (m.state === "NOT_ASSIGNED" ? "Not assigned" : m.state === "DONE" ? "Done" : m.state === "NOT_STARTED" ? "Not started" : m.state && m.approvedPercent != null ? `${Math.round(m.approvedPercent)}% approved` : m.state ? "In progress" : "-");
// The server sends no name for an intern of another team.
const holder = (m) => (m.state === "NOT_ASSIGNED" ? "-" : m.personName || "another team");

// Links are short-life and carry no login token.
function save(url, name) {
  if (!/^(https:|blob:)/.test(url || "")) throw { response: { data: { message: "No file to download." } } };
  const a = document.createElement("a");
  a.href = url;
  a.download = name || "file";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function Course({ area, course, onBack }) {
  const [viewing, setViewing] = useState(null);
  const [asking, setAsking] = useState(null); // { type: "hide" | "delete", item }
  const [reason, setReason] = useState("");
  const toast = useToast();
  const { busy, run } = useAction();
  const open = (type, item) => { setReason(""); setAsking({ type, item }); };
  const act = (action, done, reload) => run(async () => { await action(); toast(done); reload(); }, (e) => { toast(errorText(e), "error"); reload(); });
  const button = (label, item, onClick, variant = "secondary") => (
    <Button size="sm" variant={variant} disabled={busy} aria-label={`${label} ${item.title}`} onClick={onClick}>{label}</Button>
  );
  const columns = (reload) => [
    col("title", "Title", (i) => (
      <span className="min-w-0 break-words">{i.title} {i.official && <Badge tone="success">Official</Badge>} {i.hidden && <Badge tone="danger">Hidden</Badge>}</span>
    )),
    col("topic", "Topic", (i) => i.topicTitle || (i.topicId ? "-" : "Module")),
    col("kind", "Kind", kindName),
    col("internName", "By"),
    col("score", "Score", (i) => i.score ?? "None"),
    col("actions", "Actions", (i) => (
      <Actions>
        {button("View", i, () => setViewing(i.id))}
        {button("Download", i, () => run(async () => save((await api.getDownloadLink(i.id))?.url, i.file?.fileName), (e) => toast(errorText(e), "error")))}
        {area === "admin" ? (
          <>
            {button(i.official ? "Remove official" : "Make official", i, () => act(() => api.setContentOfficial(i.id, !i.official), i.official ? "Official removed" : "Marked official", reload))}
            {i.hidden
              ? button("Restore", i, () => act(() => api.restoreContent(i.id), "Item restored", reload))
              : button("Hide", i, () => open("hide", i), "danger")}
          </>
        ) : !i.hidden && button("Ask to delete", i, () => open("delete", i), "danger")}
      </Actions>
    )),
  ];
  return (
    <>
      <div className="mb-3"><Button size="sm" variant="secondary" onClick={onBack}>All courses</Button></div>
      <Loaded k={`lib-${area}-${course.competencyId}`} load={() => api.getLibraryCourse(area, course.competencyId)}>
        {({ modules: list }, reload) => { const modules = (list || []).map((m) => ({ ...m, items: m.items || [] })); return (
          <>
            <Box title={`${course.competencyName} course: who is doing what`}>
              <Table rowKey="moduleId" pageSize={30} emptyTitle="No modules in this course" rows={modules.map((m, n) => ({ ...m, number: n + 1 }))} columns={[
                col("title", "Module", (m) => `${m.number}. ${m.title}`), col("person", "Person", holder), col("state", "Progress", progress),
              ]} />
            </Box>
            <Box title="Content by module">
              {!modules.some((m) => m.items.length) ? <Empty title="No approved content yet." /> : modules.filter((m) => m.items.length).map((m) => (
                <details key={m.moduleId} className="py-1">
                  <summary className="cursor-pointer text-sm font-semibold">{m.title} ({m.items.filter((i) => !i.hidden).length})</summary>
                  <div className="pt-2"><Table rows={m.items} columns={columns(reload).filter((c) => c.key !== "topic" || m.items.some((i) => i.topicTitle))} /></div>
                </details>
              ))}
            </Box>
            {asking && (
              <FormDialog title={`${asking.type === "hide" ? "Hide" : "Ask to delete"}: ${asking.item.title}`}
                submitLabel={asking.type === "hide" ? "Hide" : "Send to Admin"} variant="danger"
                onClose={() => { setAsking(null); reload(); }}
                validate={() => (reason.trim().length >= 3 ? "" : "A reason is needed.")}
                onSubmit={async () => {
                  if (asking.type === "hide") { await api.hideContent(asking.item.id, reason.trim()); toast("Item hidden"); }
                  else { await api.askContentDelete(asking.item.id, reason.trim()); toast("Sent to Admin"); }
                }}>
                <TextAreaField label={asking.type === "hide" ? "Reason for hiding this item" : "Why should this be deleted?"}
                  hint={asking.type === "hide" ? "Nothing is deleted. You can restore it." : "Admin decides."} value={reason} onChange={setReason} />
              </FormDialog>
            )}
          </>
        ); }}
      </Loaded>
      {viewing && <ContentViewer id={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

// area: "admin" | "manager". The server limits a manager to his competencies and teams.
export default function Library({ area }) {
  const [domain, setDomain] = useState("");
  const [course, setCourse] = useState(null);
  return (
    <>
      <PageHeader title="Content Library" subtitle="Courses, who is doing which module, and approved content." />
      {course ? <Course area={area} course={course} onBack={() => setCourse(null)} /> : (
        <Box>
          <div className="mb-3 max-w-xs"><SelectField label="Domain" value={domain} onChange={setDomain} options={DOMAIN_OPTIONS} /></div>
          <Loaded k={`lib-${area}-list-${domain}`} load={() => api.getLibraryCourses(area, domain)}>
            {(rows) => (
              <Table rowKey="competencyId" rows={rows} emptyTitle="No published courses" columns={[
                col("competencyName", "Course"), col("domain", "Domain", (c) => DOMAINS[c.domain] || c.domain), col("moduleCount", "Modules"),
                ...(rows.some((c) => c.approvedCount != null) ? [col("approvedCount", "Approved items")] : []),
                col("open", "", (c) => <Button size="sm" aria-label={`Open ${c.competencyName}`} onClick={() => setCourse(c)}>Open</Button>),
              ]} />
            )}
          </Loaded>
        </Box>
      )}
    </>
  );
}
