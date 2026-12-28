"use client";
import { useState } from "react";
import { useCan } from "../ui/useCan";
import { useSearchParams } from "next/navigation";
import { Button } from "@/design-system";
import { getReviews, approveContent, rejectContent } from "../api/internApi";
import { roleHref } from "../routes";
import { Actions, Box, Loaded } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { TextAreaField, TextField } from "../ui/form";
import ContentViewer, { StatusBadges, kindName } from "../ui/ContentViewer";
import { PageHeader, Tabs } from "../ui/parts";
import { CanNote, Empty } from "../ui/states";
import { useToast } from "../ui/toast";
import { errorText } from "../hooks";

function Decide({ item, approve, onClose, reload }) {
  const [value, setValue] = useState("");
  const toast = useToast();
  const text = value.trim();
  return (
    <FormDialog title={`${approve ? "Approve" : "Return"}: ${item.title}`} submitLabel={approve ? "Approve" : "Return"} onClose={onClose}
      validate={() => approve
        ? (/^\d+$/.test(text) && Number(text) <= 100 ? "" : "Enter a whole number from 0 to 100.")
        : (text.length >= 3 ? "" : "Write a reason of 3 letters or more.")}
      onSubmit={async () => {
        await (approve ? approveContent(item.id, Number(text)) : rejectContent(item.id, text));
        toast(approve ? "Approved" : "Returned");
        reload();
      }}
      onError={(e) => {
        if (e?.response?.data?.code !== "ALREADY_DECIDED") return;
        toast(errorText(e), "error"); onClose(); reload();
      }}>
      {approve
        ? <TextField label="Score (0 to 100)" hint="90-100 complete and clear. 75-89 small gaps. 60-74 basic. Below 60: return it." inputMode="numeric" value={value} onChange={setValue} />
        : <TextAreaField label="Reason" value={value} onChange={setValue} />}
    </FormDialog>
  );
}

export default function ReviewContent({ onNavigate }) {
  const can = useCan();
  const tab = useSearchParams().get("tab") === "all" ? "all" : "waiting";
  const [viewing, setViewing] = useState(null);
  const [deciding, setDeciding] = useState(null);
  return (
    <>
      <PageHeader title="Review Content" subtitle="Score 90-100 complete and clear, 75-89 small gaps, 60-74 basic. Below 60, return it." />
      <CanNote can={can} />
      <Loaded k="reviews" load={getReviews}>
        {(groups, reload) => {
          const waiting = (g) => g.items.filter((i) => i.status === "SUBMITTED");
          const shown = tab === "all" ? groups : groups.filter((g) => waiting(g).length);
          return (
            <>
              <Tabs label="Review Content" value={tab} onChange={(id) => onNavigate(`${roleHref("manager", "review-content")}?tab=${id}`)}
                tabs={[{ id: "waiting", label: `Waiting (${groups.reduce((n, g) => n + waiting(g).length, 0)})` }, { id: "all", label: "All modules" }]} />
              {!shown.length && <Empty title={tab === "all" ? "No uploads yet" : "Nothing is waiting"} />}
              {shown.map((g) => {
                const done = g.items.filter((i) => i.status === "APPROVED" && !i.old).length;
                const total = g.items.filter((i) => !i.old).length;
                return (
                  <Box key={`${g.internUserId}-${g.moduleId}`} title={g.moduleTitle ? `${g.internName}: ${g.moduleTitle}` : g.internName}>
                    <p className="mt-0 text-sm">{done} of {total} approved, {waiting(g).length} waiting</p>
                    <progress className="w-full" max={total || 1} value={done} aria-label="Approved items" />
                    <ul className="m-0 list-none p-0">
                      {(tab === "all" ? g.items : waiting(g)).map((i) => (
                        <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-(--im-border) py-2 text-sm">
                          <span className="min-w-0 break-words">{kindName(i)}: {i.title} (v{i.versionNo}){i.topicTitle ? `, ${i.topicTitle}` : ""}{i.score != null ? `, score ${i.score}` : ""} <StatusBadges item={i} /></span>
                          <Actions>
                            <Button size="sm" variant="secondary" onClick={() => setViewing(i.id)}>View</Button>
                            {can("REVIEW_CONTENT") && i.status === "SUBMITTED" && !i.hidden && <>
                              <Button size="sm" onClick={() => setDeciding({ item: i, approve: true, reload })}>Approve</Button>
                              <Button size="sm" variant="secondary" onClick={() => setDeciding({ item: i, approve: false, reload })}>Return</Button>
                            </>}
                          </Actions>
                        </li>
                      ))}
                    </ul>
                  </Box>
                );
              })}
            </>
          );
        }}
      </Loaded>
      {viewing && <ContentViewer id={viewing} onClose={() => setViewing(null)} />}
      {deciding && <Decide {...deciding} onClose={() => setDeciding(null)} />}
    </>
  );
}
