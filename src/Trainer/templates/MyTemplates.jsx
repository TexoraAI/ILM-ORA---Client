"use client";

// Trainer → Quiz Templates (list). Actions: Edit / Duplicate / Delete / Assign.
// Usage chips come from GET /templates/usage. Limit errors open the UpgradeModal.
import React, { useCallback, useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { FONT_FAMILY, FONT_SIZE, FONT_WEIGHT, Button } from "@/design-system";
import ResponsiveModal from "@/design-system/responsive/ResponsiveModal";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { useNavigate } from "@/lib/routerCompat";
import { createTemplate, deleteTemplate, getTemplate, getTemplates, getTemplateUsage } from "@/services/templateService";
import { parsePlanError } from "@/services/planErrorHandler";
import {
  Chip,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHero,
  PracticeStyles,
  PracticeUpgradeModal,
  apiErrorMessage,
  cardStyle,
  formatDate,
  modalVars,
  tableVars,
  usePracticeTheme,
} from "@/Student/practice/practiceShared";
import AssignTemplateDialog from "./AssignTemplateDialog";
import { SOURCE_LABEL, TEMPLATE_PATH, counterText, leftText, limitBlocked, routeTo, useRequest } from "./templateShared";

const PAGE_SIZE = 10;

export default function MyTemplates() {
  const { t } = usePracticeTheme();
  const navigate = useNavigate();
  const [page, setPage] = useState(0);

  const fetchList = useCallback(() => getTemplates({ page, size: PAGE_SIZE }), [page]);
  const list = useRequest(fetchList, `list-${page}`);
  const fetchUsage = useCallback(() => getTemplateUsage(), []);
  const usageReq = useRequest(fetchUsage, "usage");
  const usage = usageReq.data;

  const [assignFor, setAssignFor] = useState(null);
  const [deleteFor, setDeleteFor] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [planConfig, setPlanConfig] = useState(null);

  const createBlocked = limitBlocked(usage?.templates);
  const assignBlocked = limitBlocked(usage?.assigns);

  const refresh = () => {
    list.reload();
    usageReq.reload();
  };

  const go = (path) => navigate(routeTo(path));

  const handlePlanOr = (err, fallback) => {
    const plan = parsePlanError(err);
    if (plan) setPlanConfig(plan);
    else setActionError(apiErrorMessage(err, fallback));
  };

  const duplicate = async (row) => {
    setBusyId(row.id);
    setActionError("");
    try {
      const full = await getTemplate(row.id);
      await createTemplate({ ...full, title: `Copy of ${full.title}`.slice(0, 200) });
      if (page !== 0) setPage(0);
      refresh();
    } catch (err) {
      handlePlanOr(err, "Could not duplicate this template.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    const row = deleteFor;
    setBusyId(row.id);
    setActionError("");
    try {
      await deleteTemplate(row.id);
      setDeleteFor(null);
      // Deleting the last row of a page goes back one page.
      if (list.data?.items.length === 1 && page > 0) setPage(page - 1);
      else refresh();
    } catch (err) {
      setDeleteFor(null);
      setActionError(apiErrorMessage(err, "Could not delete this template."));
    } finally {
      setBusyId(null);
    }
  };

  const columns = [
    {
      key: "title",
      label: "Title",
      primary: true,
      render: (r) => <span style={{ fontWeight: FONT_WEIGHT.semibold, overflowWrap: "anywhere" }}>{r.title || "Untitled"}</span>,
    },
    { key: "quizType", label: "Type", render: (r) => r.quizType || "—" },
    { key: "difficulty", label: "Difficulty", render: (r) => r.difficulty || "—" },
    { key: "questionCount", label: "Questions", numeric: true, render: (r) => r.questionCount },
    { key: "source", label: "Source", render: (r) => <Chip t={t}>{SOURCE_LABEL[r.source] || r.source || "—"}</Chip> },
    {
      key: "batches",
      label: "Assigned batches",
      render: (r) =>
        r.assignedBatches.length === 0 ? (
          <span style={{ color: t.textSub }}>Not assigned</span>
        ) : (
          <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
            {r.assignedBatches.map((a) => (
              <Chip key={a.batchId} t={t} tone="accent">{a.batchName || `Batch ${a.batchId}`}</Chip>
            ))}
          </span>
        ),
    },
    { key: "updatedAt", label: "Updated", render: (r) => formatDate(r.updatedAt) },
    {
      key: "act",
      label: "",
      render: (r) => {
        const busy = busyId === r.id;
        return (
          <span style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
            <Button size="sm" variant="secondary" icon={Pencil} disabled={busy} onClick={() => go(TEMPLATE_PATH.edit(r.id))}>Edit</Button>
            <Button size="sm" variant="secondary" icon={Send} disabled={busy || assignBlocked} onClick={() => setAssignFor(r)}>Assign</Button>
            <Button size="sm" variant="secondary" icon={Copy} disabled={busy || createBlocked} onClick={() => duplicate(r)}>
              {busy ? "Working…" : "Duplicate"}
            </Button>
            <Button size="sm" variant="danger" icon={Trash2} disabled={busy} onClick={() => setDeleteFor(r)}>Delete</Button>
          </span>
        );
      },
    },
  ];

  const data = list.data;

  return (
    <div className="pq-root" style={{ fontFamily: FONT_FAMILY, color: t.text }}>
      <PracticeStyles />
      <PageHero
        t={t}
        title="Quiz Templates"
        subtitle="Build a quiz once, then assign it to your batches."
        right={
          <Button icon={Plus} disabled={createBlocked} onClick={() => go(TEMPLATE_PATH.create)}>
            New template
          </Button>
        }
      />

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0" }} aria-label="Your usage">
        {usageReq.status === "ready" && usage ? (
          <>
            <Chip t={t} tone={createBlocked ? "danger" : "neutral"}>{counterText("Templates", usage.templates)}</Chip>
            <Chip t={t} tone={limitBlocked(usage.aiGenerations) ? "danger" : "neutral"}>{counterText("AI generations", usage.aiGenerations)}</Chip>
            <Chip t={t} tone={assignBlocked ? "danger" : "neutral"}>{leftText("Assigns left this month", usage.assigns)}</Chip>
          </>
        ) : usageReq.status === "error" ? (
          <span style={{ fontSize: FONT_SIZE.bodySmall, color: t.textSub }}>
            Usage counters are not available right now.{" "}
            <button type="button" onClick={usageReq.reload} style={{ background: "none", border: "none", color: t.text, textDecoration: "underline", cursor: "pointer", padding: 0, font: "inherit" }}>
              Retry
            </button>
          </span>
        ) : null}
      </div>

      {createBlocked ? (
        <p role="alert" style={{ margin: "0 0 12px", fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>
          You have used all your templates for your plan. Delete one or upgrade to add more.
        </p>
      ) : null}
      {actionError ? (
        <p role="alert" style={{ margin: "0 0 12px", fontSize: FONT_SIZE.bodySmall, color: t.overdueText }}>{actionError}</p>
      ) : null}

      {list.status === "error" ? <ErrorState t={t} message={list.error} onRetry={list.reload} /> : null}
      {list.status === "loading" && !data ? <LoadingState t={t} label="Loading templates…" /> : null}
      {list.status !== "error" && data && data.items.length === 0 ? (
        <EmptyState
          t={t}
          title="No templates yet"
          message="Create one manually, from a file, or with AI."
          action={<Button icon={Plus} disabled={createBlocked} onClick={() => go(TEMPLATE_PATH.create)}>New template</Button>}
        />
      ) : null}

      {list.status !== "error" && data && data.items.length > 0 ? (
        <div aria-busy={list.status === "loading"} style={{ opacity: list.status === "loading" ? 0.6 : 1 }}>
          <div style={{ ...cardStyle(t), padding: 4, ...tableVars(t) }}>
            <ResponsiveTable columns={columns} rows={data.items} rowKey="id" />
          </div>
          <nav aria-label="Pagination" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
            <span style={{ fontSize: FONT_SIZE.bodySmall, color: t.textSub }}>
              Page {page + 1} of {Math.max(1, data.totalPages)} · {data.totalItems} {data.totalItems === 1 ? "template" : "templates"}
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <Button size="sm" variant="secondary" icon={ChevronLeft} disabled={list.status === "loading" || page <= 0} onClick={() => setPage(page - 1)}>Previous</Button>
              <Button size="sm" variant="secondary" icon={ChevronRight} disabled={list.status === "loading" || page + 1 >= data.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </nav>
        </div>
      ) : null}

      {assignFor ? (
        <AssignTemplateDialog
          // The list row may be stale after an assign; read the latest copy.
          template={data?.items.find((x) => x.id === assignFor.id) || assignFor}
          assignsLimit={usage?.assigns}
          onClose={() => setAssignFor(null)}
          onChanged={refresh}
          onPlanError={setPlanConfig}
        />
      ) : null}

      <ResponsiveModal
        open={Boolean(deleteFor)}
        onClose={busyId ? undefined : () => setDeleteFor(null)}
        title="Delete template?"
        maxWidth={440}
        panelStyle={modalVars(t)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteFor(null)} disabled={Boolean(busyId)}>Cancel</Button>
            <Button variant="danger" icon={Trash2} onClick={confirmDelete} disabled={Boolean(busyId)}>
              {busyId ? "Deleting…" : "Delete"}
            </Button>
          </>
        }
      >
        {deleteFor ? (
          <p style={{ margin: 0, color: t.text, fontSize: FONT_SIZE.body, overflowWrap: "anywhere" }}>
            “{deleteFor.title || "Untitled"}” will be removed from your templates.
          </p>
        ) : null}
      </ResponsiveModal>

      <PracticeUpgradeModal config={planConfig} role="TRAINER" tier={usage?.tier} onClose={() => setPlanConfig(null)} onSuccess={refresh} />
    </div>
  );
}
