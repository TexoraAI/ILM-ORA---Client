"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { errorText, useAction } from "../hooks";
import { Loaded, Table } from "../ui/data";
import { SelectField } from "../ui/form";
import { PageHeader } from "../ui/parts";
import { useToast } from "../ui/toast";

export default function CheckIns() {
  const [intern, setIntern] = useState("");
  const { busy, run } = useAction();
  const toast = useToast();
  return (
    <>
      <PageHeader title="Check-ins" />
      <Loaded k="people" load={api.getMyInterns}>
        {({ people }) => (
          <>
            <div className="mb-3 max-w-xs">
              <SelectField label="Intern" value={intern} onChange={setIntern} options={[{ value: "", label: "All my interns" }, ...people.map((p) => ({ value: String(p.userId), label: p.name }))]} />
            </div>
            <Loaded k={`checkins-${intern}`} load={() => api.getCheckins(intern)}>
              {(rows, reload) => {
                const solve = (c) => run(async () => { await api.solveProblem(c.id); toast("Marked solved"); reload(); },
                  (e) => { toast(errorText(e), "error"); reload(); });
                return (
                  <Table rows={rows} emptyTitle="No check-ins" columns={[
                    { key: "date", label: "Date" },
                    { key: "intern", label: "Intern", render: (c) => c.internName || people.find((p) => String(p.userId) === String(c.internUserId))?.name || "Intern" },
                    { key: "workedOn", label: "Worked on" },
                    { key: "done", label: "What was done" },
                    { key: "next", label: "Next", render: (c) => c.next || "None" },
                    { key: "problem", label: "Problem", render: (c) => !c.problem ? "None" : (
                      <span className="break-words">{c.problem}{c.problemSolved ? " (solved)" : <Button size="sm" variant="secondary" disabled={busy} onClick={() => solve(c)}>Mark solved</Button>}</span>
                    ) },
                    { key: "hours", label: "Hours" },
                  ]} />
                );
              }}
            </Loaded>
          </>
        )}
      </Loaded>
    </>
  );
}
