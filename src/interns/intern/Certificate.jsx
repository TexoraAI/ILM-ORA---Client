"use client";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { Box, Loaded } from "../ui/data";
import { PageHeader } from "../ui/parts";

async function load() {
  const certificate = await api.getMyCertificate();
  const eligibility = certificate ? null : await api.getEligibility(await api.getMyUserId());
  return { certificate, eligibility };
}

const PRINT = "@media print { body * { visibility: hidden; } #im-certificate, #im-certificate * { visibility: visible; color: #000; } #im-certificate { position: fixed; top: 0; left: 0; right: 0; } }";

function Issued({ c, name }) {
  return (
    <>
    <style>{PRINT}</style>
    <article id="im-certificate" aria-label="Certificate" className="break-words rounded-lg border-2 border-(--im-accent) p-5 text-center text-sm">
      <h2 className="m-0 text-xl font-bold">{c.company}</h2>
      <p className="m-0 mt-1">Certificate of Internship</p>
      <p className="mt-4">This certifies that <strong>{name}</strong> completed the <strong>{c.competencyName}</strong> internship.</p>
      <p className="mb-0">Modules</p>
      <ul className="m-0 list-none p-0">{(c.modules || []).map((m, i) => <li key={i}>{m}</li>)}</ul>
      <p>KRA {c.kra}/100. Date {c.issueDate}. No. {c.serialNo}</p>
      <p className="m-0 mt-4">{c.signatoryName}, {c.signatoryTitle}</p>
    </article>
    <div className="mt-3"><Button variant="secondary" onClick={() => window.print()}>Print or save as PDF</Button></div>
    </>
  );
}

export default function Certificate() {
  return (
    <>
      <PageHeader title="Certificate" />
      <Box>
        <Loaded k="my-certificate" load={async () => {
          const data = await load();
          // The certificate has no name field, so the name comes from the account.
          return { ...data, name: data.certificate?.status === "ISSUED" ? await api.getMyName() : "" };
        }}>
          {({ certificate: c, eligibility, name }) => {
            if (c?.status === "ISSUED") return <Issued c={c} name={name} />;
            if (c) return (
              <div className="text-sm">
                <p className="m-0">Status: {c.status === "RECOMMENDED" ? "Recommended. Waiting for Admin." : c.status === "REJECTED" ? "Rejected" : c.status}</p>
                {c.rejectReason && <p className="mb-0">Reason: {c.rejectReason}</p>}
              </div>
            );
            return <p className="m-0 text-sm">The certificate comes at the end of the internship. Now: {eligibility.eligible === true ? "eligible, waiting for your manager." : eligibility.reason || "not eligible yet."}</p>;
          }}
        </Loaded>
      </Box>
    </>
  );
}

// For a promoted intern who is now a manager.
export function MyCertificate() {
  return (
    <>
      <PageHeader title="My Certificate" />
      <Box>
        <Loaded k="own-certificate" load={async () => {
          const c = await api.getOwnCertificate();
          return { c, name: c?.status === "ISSUED" ? await api.getMyName() : "" };
        }}>
          {({ c, name }) => (c?.status === "ISSUED" ? <Issued c={c} name={name} /> : <p className="m-0 text-sm">You have no issued certificate.</p>)}
        </Loaded>
      </Box>
    </>
  );
}
