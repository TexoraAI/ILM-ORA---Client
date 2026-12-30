"use client";
import { useState } from "react";
import { Button } from "@/design-system";
import * as api from "../api/internApi";
import { Box, Loaded, Table } from "../ui/data";
import { TextField } from "../ui/form";
import { col } from "../ui/InternSections";
import { PageHeader } from "../ui/parts";

const who = (e) => <span>{e.actorName}<span className="block text-xs opacity-70">{api.ROLE_NAMES[e.actorRole] || e.actorRole}</span></span>;
const COLUMNS = [
  col("at", "When", (e) => api.when(e.at)),
  col("who", "Who", who),
  col("message", "Action", (e) => (e.blocked ? <strong className="text-(--im-danger)">BLOCKED: {e.message}</strong> : e.message)),
  col("intern", "Intern", (e) => e.internName || "-"),
  col("before", "Before", (e) => e.before ?? "-"),
  col("after", "After", (e) => e.after ?? "-"),
];

// Read only. area: "admin" | "manager" (the server sends a manager his team only).
export default function History({ area }) {
  const [text, setText] = useState("");
  const [search, setSearch] = useState({ q: "", page: 0 });
  const { q, page } = search;
  return (
    <>
      {area === "manager" && <PageHeader title="History" subtitle="Who did what, and when." />}
      <Box>
        {area === "admin" && <form role="search" className="mb-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); setSearch({ q: text.trim(), page: 0 }); }}>
          <div className="min-w-0 flex-1"><TextField label="Search by person or action" value={text} onChange={setText} /></div>
          <Button type="submit">Search</Button>
        </form>}
        <Loaded k={`history-${area}-${page}-${q}`} load={() => api.getHistory(area, q, page)}>
          {(d) => (
            <>
              <p className="mt-0 text-sm opacity-70">{d.totalItems} entries, newest first. Nobody can edit this list.</p>
              <Table rows={d.items} srStart={d.page * 20} pageSize={100} emptyTitle="No entries found" columns={COLUMNS} />
              {d.totalPages > 1 && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <span>Page {d.page + 1} of {d.totalPages}</span>
                  <Button size="sm" variant="secondary" disabled={d.page === 0} onClick={() => setSearch({ q, page: page - 1 })}>Previous</Button>
                  <Button size="sm" variant="secondary" disabled={d.page + 1 >= d.totalPages} onClick={() => setSearch({ q, page: page + 1 })}>Next</Button>
                </div>
              )}
            </>
          )}
        </Loaded>
      </Box>
    </>
  );
}
