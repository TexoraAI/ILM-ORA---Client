"use client";
import { Panel } from "@/design-system";
import { getDashboard, getSeats } from "../api/internApi";
import { useLoad } from "../hooks";
import { AppLink, PageHeader, MetricCards, DataBox } from "../ui/parts";
import { peopleHref, roleHref } from "../routes";
import { Loading, ErrorState, Empty } from "../ui/states";

// The first card that needs work decides the next step (cards come from internApi in this order).
const next = ([returned, , tasks]) => (returned?.value > 0 ? ["Fix your returned work", "my-courses"]
  : tasks?.value > 0 ? ["Do your open tasks", "my-tasks"] : ["Open your modules and upload your work", "my-courses"]);

// One view for all four dashboards. The data shape decides what is shown.
export default function Dashboard({ area, onNavigate }) {
  const { status, data, error, retry } = useLoad(() => getDashboard(area), area);
  // Seats come from auth-service. If that fails, the rest of the page still shows.
  const seats = useLoad(() => (area === "admin" ? getSeats().catch(() => null) : null), `seats-${area}`);
  if (status === "loading") return <Loading />;
  if (status === "error") return <ErrorState onRetry={retry} error={error} />;
  if (!data?.cards?.length) return <Empty />;
  const { summary, reminders, boxes = [] } = data;
  const s = seats.data;
  const free = seats.status !== "ready" ? "..." : !s ? "n/a" : s.limit == null ? "No limit" : `${s.available} of ${s.limit}`;
  const cards = area === "admin" ? [...data.cards, { label: "Free invite seats", value: free, link: peopleHref("interns") }] : data.cards;
  return (
    <>
      <PageHeader title={data.title} subtitle={data.subtitle} />
      <MetricCards cards={cards} onNavigate={onNavigate} />
      {area === "intern" && (
        <Panel title="Next step" style={{ marginBottom: 14 }}>
          <AppLink href={roleHref("intern", next(data.cards)[1])} onNavigate={onNavigate} className="font-semibold text-(--im-accent)">{next(data.cards)[0]}</AppLink>
        </Panel>
      )}
      {summary && (
        <Panel title="Summary" style={{ marginBottom: 14 }}>
          <dl className="m-0 grid gap-3 sm:grid-cols-3">
            {summary.items.map((i) => <div key={i.label}><dt className="text-xs text-(--im-sub)">{i.label}</dt><dd className="m-0 font-semibold">{i.value}</dd></div>)}
          </dl>
          {summary.progress.percent == null ? <p className="m-0 mt-4 text-sm text-(--im-sub)">{summary.progress.label}: no modules yet.</p> : (
            <label className="mt-4 block text-sm">
              {summary.progress.label}: {summary.progress.percent}%
              <progress className="block h-2 w-full accent-(--im-accent)" value={summary.progress.percent} max={100} />
            </label>
          )}
        </Panel>
      )}
      {reminders?.length > 0 && (
        <Panel title="Reminders" style={{ marginBottom: 14 }}>
          <ul className="m-0 list-disc pl-5 text-sm">{reminders.map((r) => <li key={r.id}>{r.text}</li>)}</ul>
        </Panel>
      )}
      {boxes.filter((b) => !(b.hideWhenEmpty && b.rows.length === 0)).map((b) => <DataBox key={b.id} {...b} onNavigate={onNavigate} />)}
    </>
  );
}
