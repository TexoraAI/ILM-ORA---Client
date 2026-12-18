"use client";
// Tasks a manager gave to the signed-in person (GET /manager-tasks/mine). `section`: shown under the lead tasks.
import { useState } from "react";
import Link from "next/link";
import { useStaff } from "@/staff/StaffContext";
import { LoadError, PAGE_SIZE, PagedPager, Skel, Tabs, errText, productLabel, useLoad } from "@/staff/shared/apiUi";
import { listMineTasks, setManagerTaskDone } from "./managerTasksApi";
import { Due, OFF_TEXT, TaskCell, useStepBack } from "./managerTaskBits";
import s from "@/staff/leads/leads.module.css";
import w from "./work.module.css";

export default function ManagerTasksMine({ section = false }) {
  const { can } = useStaff();
  const mayEdit = can("tasks:edit");
  const [status, setStatus] = useState("OPEN");
  const [page, setPage] = useState(0);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");
  const { data, loading, error, status: http, reload } = useLoad(() => listMineTasks(status, page, PAGE_SIZE), [status, page]);
  useStepBack(data, loading, setPage);
  const rows = data?.items || [];
  const Title = section ? "h2" : "h1";

  const toggle = async (task) => {
    setBusyId(task.id);
    setActionError("");
    try {
      await setManagerTaskDone(task.id, task.status !== "DONE");
      reload();
    } catch (err) {
      setActionError(errText(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className={s.page}>
      <header className={s.header}>
        <div className={s.headerText}>
          <Title className={s.title}>{section ? "Tasks from your manager" : "My tasks"}</Title>
        </div>
      </header>
      <Tabs tabs={[["OPEN", "Open"], ["DONE", "Done"]]} value={status} onChange={(v) => { setStatus(v); setPage(0); setActionError(""); }} />
      {actionError ? <div className={s.errorBox} role="alert"><p className={s.errorText}>{actionError}</p></div> : null}
      {error ? (
        <LoadError error={error} status={http} onRetry={reload} offText={OFF_TEXT} />
      ) : loading ? (
        <Skel />
      ) : rows.length === 0 ? (
        <div className={s.emptyBox}><p className={s.emptyTitle}>{status === "DONE" ? "No finished tasks" : "No open tasks"}</p></div>
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr><th scope="col">Task</th><th scope="col">From</th><th scope="col">Product</th><th scope="col">Due</th>{mayEdit ? <th scope="col">Action</th> : null}</tr>
            </thead>
            <tbody>
              {rows.map((task) => (
                <tr key={task.id}>
                  <TaskCell task={task} />
                  <td data-label="From">
                    {task.createdByName || "-"}
                    {task.leadId && can("leads:view") ? <> <Link className={s.companyLink} href={`/staff/leads/${encodeURIComponent(task.leadId)}`}>Open lead</Link></> : null}
                  </td>
                  <td data-label="Product">{productLabel(task.product)}</td>
                  <td className={s.cellDate} data-label="Due"><Due task={task} /></td>
                  {mayEdit ? (
                    <td data-label="Action">
                      <button type="button" className={w.linkBtn} disabled={busyId !== null} onClick={() => toggle(task)}>
                        {busyId === task.id ? "Saving…" : task.status === "DONE" ? "Reopen" : "Mark done"}
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <PagedPager data={data} onPage={setPage} />
    </section>
  );
}
