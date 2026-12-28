"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { errorText, useAction } from "../hooks";
import { KraView } from "../ui/KraBox";
import { Box, Loaded } from "../ui/data";
import { Form, FormGrid, SelectField, TextField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { CanNote, Empty } from "../ui/states";
import { useToast } from "../ui/toast";
import { useCan } from "../ui/useCan";
import { FormDialog } from "../ui/dialog";

const RATINGS = [{ value: "", label: "Choose" }, ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: String(n) }))];

function Review({ intern, weeks, reload }) {
  const toast = useToast();
  const [picked, setPicked] = useState(null); // { week, rating, note } while edited
  const latest = weeks[weeks.length - 1]?.week;
  const week = picked?.week ?? latest;
  const saved = weeks.find((w) => w.week === week);
  const rating = picked?.rating ?? String(saved?.rating ?? "");
  const note = picked?.note ?? saved?.note ?? "";
  const set = (change) => setPicked({ week, rating, note, ...change });
  if (!weeks.length) return <p className="text-sm">No week to rate yet.</p>;
  return (
    <Form submitLabel={saved?.rating ? "Update weekly review" : "Save weekly review"}
      validate={() => (rating ? "" : "Choose a rating.")}
      onSubmit={async () => {
        await api.saveWeeklyReview(intern.userId, week, { rating: Number(rating), note: note.trim() });
        toast(`Week ${week} review ${saved?.rating ? "updated" : "saved"}`);
        setPicked(null);
        reload();
      }}>
      <FormGrid>
        <SelectField label="Week" value={String(week)} onChange={(v) => setPicked({ week: Number(v) })} options={weeks.map((w) => ({ value: String(w.week), label: String(w.week) }))} />
        <SelectField label="Rating 1 to 5" value={rating} onChange={(v) => set({ rating: v })} options={RATINGS} />
        <TextField label="Note" value={note} onChange={(v) => set({ note: v })} />
      </FormGrid>
    </Form>
  );
}

function Recommend({ intern }) {
  const toast = useToast();
  const { busy, run } = useAction();
  const [confirm, setConfirm] = useState(null); // reload
  return (
    <Loaded k={`elig-${intern.userId}`} load={() => api.getEligibility(intern.userId)}>
      {(e, reload) => (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <Button disabled={busy || e.eligible !== true} aria-label={`Recommend certificate ${intern.name}`}
            onClick={() => setConfirm(() => reload)}>
            Recommend certificate
          </Button>
          <span>{e.eligible === true ? "Eligible now" : e.reason || "Not eligible"}</span>
          {confirm && (
            <FormDialog title={`Recommend ${intern.name}?`} submitLabel="Recommend" onClose={() => setConfirm(null)}
              onSubmit={async () => { run(async () => { await api.recommendCertificate(intern.userId); toast("Recommended. Admin must issue it."); confirm(); }, (x) => { toast(errorText(x), "error"); confirm(); }); }}>
              <p className="m-0 text-sm">Admin gets this to approve and issue.</p>
            </FormDialog>
          )}
        </div>
      )}
    </Loaded>
  );
}

function Lazy({ label, children }) {
  const [open, setOpen] = useState(false);
  return open ? children : <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>{label}</Button>;
}

export default function WeeklyKra() {
  const can = useCan();
  return (
    <>
      <PageHeader title="Weekly KRA" />
      <CanNote can={can} />
      <Loaded k="weekly-kra" load={api.getMyInterns}>
        {({ people }) => {
          const list = people.filter((p) => p.teamId && p.status !== "DEACTIVATED");
          if (!list.length) return <Empty title="No interns in your teams yet." />;
          return list.map((intern) => (
            <Box key={intern.userId} title={intern.name}>
              <Lazy label={`Open ${intern.name}`}>
              <Loaded k={`wkra-${intern.userId}`} load={() => api.getKra(intern.userId)}>
                {(kra, reload) => (
                  <div className="space-y-3">
                    <KraView kra={kra} />
                    {can("SAVE_WEEKLY_REVIEW") ? <Review intern={intern} weeks={kra.weeks || []} reload={reload} /> : can.status === "ready" && <p className="m-0 text-sm">Weekly reviews are switched off.</p>}
                  </div>
                )}
              </Loaded>
              {can("RECOMMEND_CERTIFICATE") ? <Recommend intern={intern} /> : can.status === "ready" && <p className="text-sm">Certificate recommendations are switched off.</p>}
              </Lazy>
            </Box>
          ));
        }}
      </Loaded>
    </>
  );
}
