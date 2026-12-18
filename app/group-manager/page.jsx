"use client";
import Link from "next/link";
import useLoad, { Status } from "./useLoad";
import { listGroups } from "./groupsApi";
import GroupSkills from "./GroupSkills";
import MyTasksCard from "@/batches/tasks/MyTasksCard";

export default function MyGroupsPage() {
  const { data, ...status } = useLoad(listGroups);
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">My groups</h1>
      <Status {...status} />
      {data && data.length === 0 && <p>No groups assigned yet</p>}
      {data && data.length > 0 && (
        <ul className="divide-y divide-gray-200">
          {data.map((g) => (
            <li key={g.id}>
              <Link href={`/group-manager/${encodeURIComponent(g.id)}`} className="block py-3 hover:underline">
                {g.name || g.code || `Group ${g.id}`}
                {g.name && g.code && <span className="ml-2 text-gray-500">{g.code}</span>}
              </Link>
              <div className="pb-3 empty:hidden">
                <GroupSkills skills={g.groupSkills} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-6">
        <MyTasksCard />
      </div>
    </>
  );
}
