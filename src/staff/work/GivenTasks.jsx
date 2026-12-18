"use client";
// "Tasks I gave" (GET /manager-tasks). The server lists the caller's own tasks; the super admin sees all.
import { useState } from "react";
import { LoadError, PAGE_SIZE, PRODUCT_LABELS, PagedPager, Skel, productLabel, useLoad } from "@/staff/shared/apiUi";
import { listAssignable, listGiven } from "./managerTasksApi";
import AddManagerTaskDialog from "./AddManagerTaskDialog";
import { Due, OFF_TEXT, StatusBadge, TaskCell, useStepBack } from "./managerTaskBits";
import s from "@/staff/leads/leads.module.css";

export default function GivenTasks() {
  const [filters, setFilters] = useState({ assigneeId: "", product: "", status: "" });
  const [page, setPage] = useState(0);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const { assigneeId, product, status } = filters;
  const { data, loading, error, status: http, reload } = useLoad(
    () => listGiven({ assigneeId, product, status, page, size: PAGE_SIZE }),
    [assigneeId, product, status, page],
  );
  const people = useLoad(() => listAssignable(""), []);
  useStepBack(data, loading, setPage);
  const rows = data?.items || [];
  const filter = (changes) => { setFilters((f) => ({ ...f, ...changes })); setPage(0); };
  const select = (key, label, all, options) => (
    <select className={s.select} aria-label={label} value={filters[key]} onChange={(e) => filter({ [key]: e.target.value })}>
      <option value="">{all}</option>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  );

  return (
    <div className={s.page}>
      <header className={s.header}>
        <div className={s.headerText}>
          <h1 className={s.title}>Tasks I gave</h1>
          {data && !error ? <p className={s.subtitle}>{data.totalElements} {data.totalElements === 1 ? "task" : "tasks"}</p> : null}
        </div>
        <button type="button" className={s.btnPrimary} disabled={http === 404 || http === 403} onClick={() => { setNotice(""); setAdding(true); }}>Add task</button>
      </header>
      {notice ? <div className={s.notice} role="status"><span className={s.noticeText}>{notice}</span></div> : null}
      <div className={s.filters}>
        {select("assigneeId", "Assignee", "Any assignee", (people.data || []).map((p) => [String(p.userId), p.name]))}
        {select("product", "Product", "Any product", Object.entries(PRODUCT_LABELS))}
        {select("status", "Status", "Any status", [["OPEN", "Open"], ["DONE", "Done"]])}
      </div>
      {error ? (
        <LoadError error={error} status={http} onRetry={reload} offText={OFF_TEXT} />
      ) : loading ? (
        <Skel />
      ) : rows.length === 0 ? (
        <div className={s.emptyBox}><p className={s.emptyTitle}>No tasks</p></div>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr><th scope="col">Task</th><th scope="col">Assignee</th><th scope="col">Product</th><th scope="col">Due</th><th scope="col">Status</th></tr>
            </thead>
            <tbody>
              {rows.map((task) => (
                <tr key={task.id}>
                  <TaskCell task={task} />
                  <td data-label="Assignee">{task.assigneeName || "-"}</td>
                  <td data-label="Product">{productLabel(task.product)}</td>
                  <td className={s.cellDate} data-label="Due"><Due task={task} /></td>
                  <td data-label="Status"><StatusBadge status={task.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <PagedPager data={data} onPage={setPage} />
      {adding ? (
        <AddManagerTaskDialog onClose={() => setAdding(false)} onDone={(text) => { setAdding(false); setNotice(text); setPage(0); reload(); }} />
      ) : null}
    </div>
  );
}
