"use client";

// Staff "Add to batch" panel for one waitlist request.
// Props: { landingCourseId, studentEmail, onAdded(result) }
// Loads the open platform batches of the landing course, lets staff pick a batch (and a trainer when the batch has
// more than one), and adds the student. Not mounted anywhere yet.
import { useCallback, useEffect, useMemo, useState } from "react";
import { addStudentToBatch, listLandingBatches } from "./batchStaffApi";

const NO_BATCH_TEXT = "No open platform batch for this course. A super admin can create one.";

const CODE_MESSAGES = {
  BATCH_FULL: "This batch is full. Pick another batch.",
  STUDENT_IN_ORGANIZATION: "This student belongs to an organization and cannot be added to a platform batch.",
  NO_TRAINER: "This batch has no trainer yet. A super admin must assign one first.",
  BATCH_NOT_AVAILABLE: "This batch is no longer open. Refresh the list and pick another batch.",
  STUDENT_NOT_FOUND: "Student not found.",
  TRAINER_NOT_IN_BATCH: "That trainer is not a trainer of this batch.",
};

function errorText(err, fallback) {
  const data = err?.response?.data;
  const code = data && typeof data === "object" ? data.code : null;
  if (code && CODE_MESSAGES[code]) return CODE_MESSAGES[code];
  if (data && typeof data === "object" && typeof data.message === "string" && data.message.trim()) {
    return data.message;
  }
  if (typeof data === "string" && data.trim() && data.length < 200) return data;
  if (err?.response?.status === 403) return "You are not allowed to do this";
  return fallback;
}

function fmtDate(value) {
  if (!value) return "";
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function seatsText(batch) {
  if (batch.seatsLeft === null || batch.seatsLeft === undefined) return "no seat limit";
  if (batch.seatsLeft === 1) return "1 seat left";
  return `${batch.seatsLeft} seats left`;
}

function batchLabel(batch) {
  const start = fmtDate(batch.startDate);
  const end = fmtDate(batch.endDate);
  const dates = start && end ? `${start} – ${end}` : start ? `starts ${start}` : end ? `ends ${end}` : "";
  const name = batch.batchName || `Batch ${batch.id}`;
  return [name, dates, seatsText(batch)].filter(Boolean).join(" · ");
}

const styles = {
  box: { display: "flex", flexDirection: "column", gap: 8, fontSize: 14 },
  label: { fontWeight: 600, fontSize: 13 },
  select: { padding: "6px 8px", borderRadius: 6, border: "1px solid #cbd5e1", background: "transparent", color: "inherit", maxWidth: "100%" },
  button: { padding: "7px 14px", borderRadius: 6, border: "none", background: "#2563eb", color: "#fff", fontWeight: 600, cursor: "pointer", alignSelf: "flex-start" },
  buttonOff: { opacity: 0.55, cursor: "not-allowed" },
  muted: { color: "#64748b" },
  ok: { color: "#15803d", fontWeight: 600 },
  err: { color: "#b91c1c" },
};

export default function AddToBatchPanel({ landingCourseId, studentEmail, onAdded }) {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [batchId, setBatchId] = useState("");
  const [trainerEmail, setTrainerEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [doneText, setDoneText] = useState("");

  const load = useCallback(async () => {
    if (landingCourseId === undefined || landingCourseId === null || landingCourseId === "") {
      setBatches([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      const list = await listLandingBatches(landingCourseId);
      setBatches(list);
      // keep the choice when it is still there, otherwise take the first batch that has room
      setBatchId((prev) => {
        if (prev && list.some((b) => String(b.id) === String(prev))) return prev;
        const open = list.find((b) => b.seatsLeft === null || b.seatsLeft === undefined || b.seatsLeft > 0);
        return open ? String(open.id) : list.length ? String(list[0].id) : "";
      });
    } catch (err) {
      setBatches([]);
      setLoadError(errorText(err, "Could not load the batches. Try again."));
    } finally {
      setLoading(false);
    }
  }, [landingCourseId]);

  useEffect(() => {
    setDoneText("");
    setError("");
    load();
  }, [load, studentEmail]);

  const selected = useMemo(
    () => batches.find((b) => String(b.id) === String(batchId)) || null,
    [batches, batchId],
  );
  const trainers = selected && Array.isArray(selected.trainers) ? selected.trainers : [];

  // a trainer choice only makes sense for the batch it was made for
  useEffect(() => {
    setTrainerEmail("");
  }, [batchId]);

  const full = selected ? selected.seatsLeft !== null && selected.seatsLeft !== undefined && selected.seatsLeft <= 0 : false;
  const canAdd = !!selected && !!studentEmail && !saving && !full && !doneText;

  async function handleAdd() {
    if (!canAdd) return;
    setSaving(true);
    setError("");
    try {
      const result = await addStudentToBatch(selected.id, studentEmail, trainers.length > 1 ? trainerEmail : "");
      const name = selected.batchName || `batch ${selected.id}`;
      setDoneText(result?.alreadyAssigned ? `Already in ${name}` : `Added to ${name}`);
      if (typeof onAdded === "function") onAdded(result);
      load(); // seat counts changed
    } catch (err) {
      setError(errorText(err, "Could not add the student. Try again."));
      if (err?.response?.data?.code === "BATCH_FULL" || err?.response?.data?.code === "BATCH_NOT_AVAILABLE") {
        load();
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div style={{ ...styles.box, ...styles.muted }}>Loading batches…</div>;
  }
  if (loadError) {
    return (
      <div style={styles.box}>
        <span style={styles.err} role="alert">{loadError}</span>
        <button type="button" style={styles.button} onClick={load}>Try again</button>
      </div>
    );
  }
  if (batches.length === 0) {
    return <div style={{ ...styles.box, ...styles.muted }}>{NO_BATCH_TEXT}</div>;
  }

  return (
    <div style={styles.box}>
      <label style={styles.label} htmlFor="add-to-batch-select">Batch</label>
      <select
        id="add-to-batch-select"
        style={styles.select}
        value={batchId}
        disabled={saving || !!doneText}
        onChange={(e) => { setBatchId(e.target.value); setError(""); }}
      >
        {batches.map((b) => (
          <option key={b.id} value={String(b.id)}>{batchLabel(b)}</option>
        ))}
      </select>

      {trainers.length > 1 && (
        <>
          <label style={styles.label} htmlFor="add-to-batch-trainer">Trainer</label>
          <select
            id="add-to-batch-trainer"
            style={styles.select}
            value={trainerEmail}
            disabled={saving || !!doneText}
            onChange={(e) => setTrainerEmail(e.target.value)}
          >
            <option value="">Automatic (fewest students)</option>
            {trainers.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </>
      )}

      {full && !doneText && <span style={styles.err}>This batch is full. Pick another batch.</span>}

      <button
        type="button"
        style={{ ...styles.button, ...(canAdd ? null : styles.buttonOff) }}
        disabled={!canAdd}
        onClick={handleAdd}
      >
        {saving ? "Adding…" : "Add to batch"}
      </button>

      {doneText && <span style={styles.ok} role="status">{doneText}</span>}
      {error && <span style={styles.err} role="alert">{error}</span>}
    </div>
  );
}
