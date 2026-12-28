"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { ADMIN_PAGES, adminHref } from "../routes";
import { KraBox, MEASURES } from "../ui/KraBox";
import { Actions, Box, Loaded, Table } from "../ui/data";
import { FormDialog } from "../ui/dialog";
import { Form, FormGrid, SelectField, TextAreaField, TextField } from "../ui/form";
import { col, Part } from "../ui/InternSections";
import { PageHeader, Tabs } from "../ui/parts";
import { useToast } from "../ui/toast";

const STEPS = [5, 10, 15, 20, 25, 30, 35, 40, 50]; // as in v5
const STATUS = { RECOMMENDED: "Recommended", ISSUED: "Issued", REJECTED: "Rejected" };

function WeightsForm({ start }) {
  const [weights, setWeights] = useState(start);
  const toast = useToast();
  const total = Object.keys(MEASURES).reduce((n, k) => n + Number(weights[k] || 0), 0);
  return (
    <Form submitLabel="Save weights" validate={() => (total === 100 ? "" : "Weights must total 100%.")}
      onSubmit={async () => { await api.saveKraWeights(weights); toast("KRA weights saved"); }}>
      <FormGrid>
        {Object.entries(MEASURES).map(([key, [label, hint]]) => (
          <SelectField key={key} label={label} hint={hint} value={String(weights[key] ?? 0)} onChange={(v) => setWeights((w) => ({ ...w, [key]: Number(v) }))}
            options={[...new Set([...STEPS, weights[key] ?? 0])].sort((a, b) => a - b).map((n) => ({ value: String(n), label: `${n}%` }))} />
        ))}
      </FormGrid>
      <p role="status" className="m-0 text-sm">Total: {total}%. It must be 100.</p>
    </Form>
  );
}

function SettingsForm({ start }) {
  const [f, setF] = useState({ company: start?.company || "", signatoryName: start?.signatoryName || "", signatoryTitle: start?.signatoryTitle || "" });
  // New field (contract 11D). Hidden if the server does not send it.
  const [min, setMin] = useState(start?.minModulesPerMonth == null ? null : String(start.minModulesPerMonth));
  const toast = useToast();
  const set = (key) => (v) => setF((x) => ({ ...x, [key]: v }));
  return (
    <Form submitLabel="Save (future certificates only)" validate={() => (!Object.values(f).every((v) => v.trim()) ? "Fill all three fields." : min !== null && !/^\d+$/.test(min) ? "Minimum modules is a whole number, 0 or more." : "")}
      onSubmit={async () => { await api.saveCertificateSettings({ company: f.company.trim(), signatoryName: f.signatoryName.trim(), signatoryTitle: f.signatoryTitle.trim(), ...(min !== null && { minModulesPerMonth: Number(min) }) }); toast("Saved"); }}>
      <FormGrid>
        <TextField label="Company name" value={f.company} onChange={set("company")} />
        <TextField label="Signatory name" value={f.signatoryName} onChange={set("signatoryName")} />
        <TextField label="Signatory title" value={f.signatoryTitle} onChange={set("signatoryTitle")} />
        {min !== null && <TextField label="Fully approved modules needed per team month" type="number" min={0} value={min} onChange={setMin} />}
      </FormGrid>
    </Form>
  );
}

// Every intern, with the certificate state if there is one.
function rowsFor(interns, certificates) {
  const of = (uid) => certificates.find((c) => String(c.internUserId) === String(uid));
  const known = new Set(interns.map((i) => String(i.userId)));
  const rows = interns.map((i) => ({ userId: i.userId, name: i.name, competency: i.competencyName, certificate: of(i.userId) }));
  certificates.filter((c) => !known.has(String(c.internUserId))).forEach((c) => rows.push({ userId: c.internUserId, name: c.internName || "Intern", competency: c.competencyName, certificate: c }));
  // Waiting ones first.
  return rows.sort((a, b) => Number(b.certificate?.status === "RECOMMENDED") - Number(a.certificate?.status === "RECOMMENDED"));
}

function Recommendations({ rows, reload }) {
  const [dialog, setDialog] = useState(null); // { type: "issue" | "reject", row }
  const [reason, setReason] = useState("");
  const toast = useToast();
  const issue = dialog?.type === "issue";
  const button = (label, row, type, variant) => <Button size="sm" variant={variant} aria-label={`${label} ${row.name}`} onClick={() => { setReason(""); setDialog({ type, row }); }}>{label}</Button>;
  return (
    <>
      <Table rowKey="userId" rows={rows} emptyTitle="No interns yet" columns={[
        col("name", "Intern"), col("competency", "Competency", (r) => r.competency || "-"),
        col("status", "Status", (r) => (r.certificate ? `${STATUS[r.certificate.status] || r.certificate.status}${r.certificate.rejectReason ? `: ${r.certificate.rejectReason}` : ""}` : "Not recommended")),
        col("actions", "", (r) => r.certificate?.status === "RECOMMENDED" && (
          <Actions>{button("Approve and issue", r, "issue", "primary")}{button("Reject", r, "reject", "danger")}</Actions>
        )),
      ]} />
      {dialog && (
        <FormDialog title={`${issue ? "Approve and issue" : "Reject"}: ${dialog.row.name}`} submitLabel={issue ? "Approve and issue" : "Reject"} variant={issue ? "primary" : "danger"}
          onClose={() => { setDialog(null); reload(); }} onError={reload}
          validate={() => (issue || reason.trim().length >= 3 ? "" : "A reason is needed.")}
          onSubmit={async () => {
            if (issue) { await api.issueCertificate(dialog.row.userId); toast("Certificate issued"); }
            else { await api.rejectCertificate(dialog.row.userId, reason.trim()); toast("Certificate rejected"); }
          }}>
          {issue ? <><p className="m-0 text-sm">An issued certificate never changes. Check KRA and modules first.</p><KraBox internId={dialog.row.userId} />
            <Part title="Modules" k={`cert-mod-${dialog.row.userId}`} load={() => api.getInternModules(dialog.row.userId)} empty="No modules given" columns={[col("modules", "Modules"), col("approvedPercent", "Approved", (a) => `${a.approvedPercent ?? 0}%`)]} /></> : <TextAreaField label="Reason for rejecting" value={reason} onChange={setReason} />}
        </FormDialog>
      )}
    </>
  );
}

export default function KraCertificates({ go }) {
  const page = ADMIN_PAGES.find((p) => p.slug === "kra");
  const wanted = useSearchParams().get("tab");
  const tab = page.tabs.find((t) => t.id === wanted)?.id || page.tabs[0].id;
  return (
    <>
      <PageHeader title={page.label} />
      <Tabs label={page.label} tabs={page.tabs} value={tab} onChange={(t) => go(`${adminHref("kra")}?tab=${t}`)} />
      {tab === "kra-settings" ? (
        <Box title="KRA weights">
          <Loaded k="kra-weights" load={api.getKraWeights}>{(w) => <WeightsForm start={w} />}</Loaded>
        </Box>
      ) : (
        <>
          <Box title="Certificate details">
            <Loaded k="cert-settings" load={api.getCertificateSettings}>{(s) => <SettingsForm start={s} />}</Loaded>
          </Box>
          <Box title="Recommendations">
            <Loaded k="certs" load={() => Promise.all([api.listInterns(), api.listCertificates()])}>
              {([interns, certificates], reload) => <Recommendations rows={rowsFor(interns, certificates)} reload={reload} />}
            </Loaded>
          </Box>
        </>
      )}
    </>
  );
}
