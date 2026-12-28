"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import * as api from "../api/internApi";
import { Box, Loaded } from "../ui/data";
import { Form, TextAreaField } from "../ui/form";
import { PageHeader, Tabs } from "../ui/parts";
import { CanNote, Empty, Loading } from "../ui/states";
import { useToast } from "../ui/toast";
import { useCan } from "../ui/useCan";
import { numbersText } from "../ui/numbers";

const TABS = [{ id: "DAILY", label: "Daily report" }, { id: "WEEKLY", label: "Weekly report" }];

function Draft({ type, rows, onSent, text, setText }) {
  const { notes, remark } = text;
  const setNotes = (change) => setText((t) => ({ ...t, notes: change(t.notes) }));
  const setRemark = (value) => setText((t) => ({ ...t, remark: value }));
  const toast = useToast();
  const note = (r) => (notes[r.internUserId] || "").trim();
  if (!rows.length) return <Empty title="No interns to report on." />;
  return (
    <Form submitLabel="Submit report" validate={() => (rows.some((r) => note(r).length < 10) ? "Write what each intern did (10+ letters)." : "")}
      onError={(e) => e?.response?.data?.code === "DUPLICATE" && onSent()}
      onSubmit={async () => { await api.sendReport({ type, remark: remark.trim(), rows: rows.map((r) => ({ internUserId: r.internUserId, note: note(r) })) }); toast("Report sent"); onSent(); }}>
      {rows.map((r) => (
        <div key={r.internUserId} className="break-words">
          <b>{r.internName}</b><p className="m-0 text-sm">{numbersText(r.numbers)}</p>
          <TextAreaField label="What did he do?" value={notes[r.internUserId] || ""} onChange={(v) => setNotes((o) => ({ ...o, [r.internUserId]: v }))} />
        </div>
      ))}
      <TextAreaField label="Overall remark (optional)" value={remark} onChange={setRemark} />
    </Form>
  );
}

export default function Reports() {
  // The dashboard card can ask for the weekly tab.
  const [type, setType] = useState(useSearchParams().get("tab") === "weekly" ? "WEEKLY" : "DAILY");
  const [sent, setSent] = useState(0);
  const can = useCan();
  // Typed notes stay when the tab changes.
  const [texts, setTexts] = useState({ DAILY: { notes: {}, remark: "" }, WEEKLY: { notes: {}, remark: "" } });
  const setText = (change) => setTexts((all) => ({ ...all, [type]: change(all[type]) }));
  return (
    <>
      <PageHeader title="Reports" subtitle="Send one daily and one weekly report to your manager." />
      <Tabs label="Reports" tabs={TABS} value={type} onChange={setType} />
      <Box>
        {can.status === "loading" ? <Loading /> : can.status === "error" ? <CanNote can={can} /> : !can("SEND_REPORTS") ? <p>Reports are switched off.</p> : (
          <Loaded key={`${type}-${sent}`} k={`draft-${type}-${sent}`} load={() => api.getReportDraft(type)}>
            {(d) => (d.alreadySent ? <p role="status">Already sent.</p> : <Draft key={type} type={type} rows={d.rows} text={texts[type]} setText={setText} onSent={() => { setText(() => ({ notes: {}, remark: "" })); setSent(sent + 1); }} />)}
          </Loaded>
        )}
      </Box>
      <Box title="Sent reports">
        <Loaded k={`reports-${sent}`} load={api.getSentReports}>
          {(list) => (!list.length ? <Empty title="None yet." /> : list.map((p) => (
            <details key={p.id} className="break-words py-1 text-sm">
              <summary>{p.type === "DAILY" ? "Daily" : "Weekly"}, {p.date}</summary>
              {p.rows.map((r) => <p key={r.internUserId}><b>{r.internName || "Intern"}</b>: {r.note}</p>)}
              {p.remark && <p>Remark: {p.remark}</p>}
            </details>
          )))}
        </Loaded>
      </Box>
    </>
  );
}
