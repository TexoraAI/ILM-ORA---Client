"use client";
import { createContext, useContext, useState } from "react";
import { Button, Panel } from "@/design-system";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { useLoad } from "../hooks";
import { Empty, ErrorState, Loading } from "./states";

// Loading, error (retry) and data. children(data, reload)
export function Loaded({ load, k, children }) {
  const { status, data, error, stale, retry, reload } = useLoad(load, k);
  if (status === "loading") return <Loading />;
  if (status === "error") return <ErrorState onRetry={retry} error={error} />;
  return (
    <>
      {stale && <p role="alert" className="text-sm">This could not be refreshed. You see older data. <Button variant="secondary" size="sm" onClick={reload}>Try again</Button></p>}
      {children(data, reload)}
    </>
  );
}

export const Box = ({ title, action, children }) => <Panel title={title} action={action} style={{ marginBottom: 14 }}>{children}</Panel>;

// True on Admin pages: every table gets an SR (serial number) column.
export const SrContext = createContext(false);
export const srColumn = (start = 0) => ({ key: "__sr", label: "SR", width: 56, render: (row, i) => start + i + 1 });

// columns: ResponsiveTable columns. pageSize: rows per page. srStart: rows before these (server paging).
export function Table({ columns, rows, rowKey = "id", pageSize = 20, emptyTitle, srStart = 0 }) {
  const [wanted, setPage] = useState(0);
  const sr = useContext(SrContext);
  if (!rows.length) return <Empty title={emptyTitle} />;
  const pages = Math.ceil(rows.length / pageSize);
  const page = Math.min(wanted, pages - 1);
  return (
    <>
      <ResponsiveTable rowKey={rowKey} cards="lg" rows={rows.slice(page * pageSize, (page + 1) * pageSize)} columns={[...(sr ? [srColumn(srStart + page * pageSize)] : []), ...columns.map((c, i) => ({ primary: i === 0, ...c }))]} />
      {pages > 1 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span>{rows.length} found. Page {page + 1} of {pages}.</span>
          <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button variant="secondary" size="sm" disabled={page === pages - 1} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
    </>
  );
}

export const Actions = ({ children }) => <div className="flex flex-wrap justify-end gap-2 lg:justify-start">{children}</div>;
export const NameEmail = ({ row }) => <span className="min-w-0 break-words">{row.name}<span className="block text-xs font-normal opacity-70">{row.email}</span></span>;
