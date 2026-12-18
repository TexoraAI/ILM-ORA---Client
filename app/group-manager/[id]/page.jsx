"use client";
import Link from "next/link";
import { useCallback } from "react";
import { useParams } from "next/navigation";
import useLoad, { Status } from "../useLoad";
import { getGroupPeople, listGroups } from "../groupsApi";
import GroupSkills from "../GroupSkills";
import TasksSection from "@/batches/tasks/TasksSection";

export default function GroupDetailPage() {
  const { id } = useParams();
  // The list holds only my groups, so it also gives the name and checks the id.
  const load = useCallback(async () => {
    const group = (await listGroups()).find((g) => String(g.id) === String(id));
    if (!group) return { group: null, rows: [], trainerSkills: [] };
    const people = await getGroupPeople(group.id);
    return { group, rows: people.rows, trainerSkills: people.trainerSkills };
  }, [id]);
  const { data, ...status } = useLoad(load);

  return (
    <>
      <Link href="/group-manager" className="underline">Back to my groups</Link>
      <Status {...status} />
      {data && !data.group && <p className="mt-4">This group is not assigned to you.</p>}
      {data?.group && (
        <>
          <h1 className="my-4 text-2xl font-semibold">{data.group.name || data.group.code || "Group"}</h1>
          <div className="mb-4 empty:hidden">
            <GroupSkills skills={data.group.groupSkills} />
          </div>
          <div className="mb-4 empty:hidden">
            <GroupSkills skills={data.trainerSkills} label="Trainer skills:" />
          </div>
          {data.rows.length === 0 && <p>No trainers or employees in this group yet.</p>}
          {data.rows.map((row) => (
            <section key={row.trainer} className="mb-6 break-all">
              <h2 className="font-semibold">{row.trainer ? `Trainer: ${row.trainer}` : "No trainer"}</h2>
              {row.employees.length === 0 ? (
                <p className="text-gray-500">No employees yet.</p>
              ) : (
                <ul className="ml-5 list-disc">
                  {row.employees.map((email) => <li key={email}>{email}</li>)}
                </ul>
              )}
            </section>
          ))}
          <TasksSection batchId={data.group.id} role="GROUP_MANAGER" />
        </>
      )}
    </>
  );
}
