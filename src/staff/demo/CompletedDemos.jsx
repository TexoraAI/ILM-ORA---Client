"use client";
import ListPage from "../shared/ListPage";

// A finished demo stays here for good: after the quote is sent, won or lost, the Stage column shows where it is now.
const done = (l) => Boolean(l.note);

export default function CompletedDemos() {
  return <ListPage title="Completed" columns={["Company", "Notes", "Stage"]} filter={done} />;
}
