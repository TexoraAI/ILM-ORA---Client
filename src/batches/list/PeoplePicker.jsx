"use client";

// ONE dialog to choose EXISTING people of the organization and put them into a batch. It is used for the trainer
// ("one": a radio button per person) and for the students ("many": a checkbox per person).
// Props:
//   title           dialog title, for example "Add trainer"
//   loader          async function that returns [{ email, name }] (the people who can be added)
//   mode            "one" or "many"
//   confirmLabel    text of the confirm button, for example "Add trainer"
//   hint            optional short line under the title (who is listed)
//   onConfirm(list) async; called with the chosen emails; a failure is shown inside the dialog as text
//   onClose         closes the dialog (also called after a successful confirm)
//   onGoToMembers   opens /admin/members (the empty state offers it)
// While the answer of the server is awaited everything is disabled, Escape and x do nothing and the confirm
// button says "Adding...". Never logs, never stores anything, adds no dependency, never throws.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import BatchDialog from "./BatchDialog";
import { peopleErrorText } from "./batchesApi";
import styles from "./batches.module.css";

export default function PeoplePicker({
  title,
  loader,
  mode,
  confirmLabel,
  hint,
  onConfirm,
  onClose,
  onGoToMembers,
}) {
  const many = mode === "many";
  const [state, setState] = useState({ loading: true, failed: false, message: "", people: [] });
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState([]); // emails, in the order they were chosen
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const reqRef = useRef(0);
  const mountedRef = useRef(true);

  const load = useCallback(() => {
    const id = ++reqRef.current;
    setState({ loading: true, failed: false, message: "", people: [] });
    Promise.resolve()
      .then(() => (typeof loader === "function" ? loader() : []))
      .then((list) => {
        if (id !== reqRef.current || !mountedRef.current) return;
        setState({ loading: false, failed: false, message: "", people: Array.isArray(list) ? list : [] });
      })
      .catch((err) => {
        if (id !== reqRef.current || !mountedRef.current) return;
        setState({ loading: false, failed: true, message: peopleErrorText(err, "load"), people: [] });
      });
  }, [loader]);

  // The loader is called once when the dialog opens (a retry is a new, deliberate call).
  useEffect(() => {
    mountedRef.current = true;
    load();
    return () => {
      mountedRef.current = false;
      reqRef.current += 1;
    };
  }, [load]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return state.people;
    return state.people.filter(
      (p) => p.email.toLowerCase().includes(q) || (p.name && p.name.toLowerCase().includes(q)),
    );
  }, [state.people, query]);

  const guardedClose = () => {
    if (saving) return;
    if (typeof onClose === "function") onClose();
  };

  const toggle = (email) => {
    setSaveError("");
    if (!many) {
      setSelected([email]);
      return;
    }
    setSelected((prev) => (prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]));
  };

  const confirm = async () => {
    if (saving || selected.length === 0) return;
    setSaving(true);
    setSaveError("");
    try {
      if (typeof onConfirm === "function") await onConfirm(selected.slice());
    } catch (err) {
      if (mountedRef.current) {
        setSaving(false);
        setSaveError(peopleErrorText(err, many ? "addStudents" : "add"));
      }
      return;
    }
    if (mountedRef.current) setSaving(false);
    if (typeof onClose === "function") onClose();
  };

  const showList = !state.loading && !state.failed && state.people.length > 0;

  return (
    <BatchDialog title={title} onClose={guardedClose}>
      {hint ? <p className={styles.helpLine}>{hint}</p> : null}

      {state.loading ? (
        <p className={styles.mutedLine} role="status" aria-busy="true">
          Loading people...
        </p>
      ) : null}

      {state.failed ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>People could not be loaded. {state.message}</p>
          <button type="button" className={styles.btnLink} onClick={load}>
            Retry
          </button>
        </div>
      ) : null}

      {!state.loading && !state.failed && state.people.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyText}>Nobody is available. Add new people in Members first.</p>
          <button type="button" className={styles.btnGhost} onClick={onGoToMembers}>
            Go to Members
          </button>
        </div>
      ) : null}

      {showList ? (
        <>
          <input
            type="search"
            className={styles.input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or email"
            aria-label="Search people by name or email"
            autoComplete="off"
            disabled={saving}
          />

          <fieldset className={styles.pickerSet} disabled={saving}>
            <legend className={styles.srOnly}>{many ? "Choose one or more people" : "Choose one person"}</legend>
            {visible.length === 0 ? (
              <p className={styles.mutedLine}>Nobody matches your search.</p>
            ) : (
              <ul className={styles.pickerList}>
                {visible.map((p) => (
                  <li key={p.email}>
                    <label className={styles.pickerRow}>
                      <input
                        type={many ? "checkbox" : "radio"}
                        name="batch-people-picker"
                        className={styles.pickerInput}
                        checked={selected.includes(p.email)}
                        onChange={() => toggle(p.email)}
                      />
                      <span className={styles.personText}>
                        <span className={styles.personEmail}>{p.email}</span>
                        {p.name ? <span className={styles.personName}>{p.name}</span> : null}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>

          <p className={styles.pickerCounter} role="status" aria-live="polite">
            {`${selected.length} selected`}
          </p>
        </>
      ) : null}

      {saveError ? (
        <div className={styles.errBox} role="alert">
          <p className={styles.errText}>{saveError}</p>
        </div>
      ) : null}

      <div className={styles.dialogActions}>
        <button type="button" className={styles.btnGhost} onClick={guardedClose} disabled={saving}>
          Cancel
        </button>
        <button
          type="button"
          className={styles.btnPrimary}
          onClick={confirm}
          disabled={saving || selected.length === 0 || !showList}
        >
          {saving ? "Adding..." : confirmLabel}
        </button>
      </div>
    </BatchDialog>
  );
}
