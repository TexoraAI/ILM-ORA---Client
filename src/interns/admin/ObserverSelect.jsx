"use client";
import { useState } from "react";
import { setInternObserver } from "../api/internApi";
import { errorText, useAction } from "../hooks";
import { Select } from "../ui/form";
import { useToast } from "../ui/toast";

// Choices: active observers of the same manager, or None. Saves on change.
export default function ObserverSelect({ intern, observers, reload, save = setInternObserver }) {
  const [value, setValue] = useState(intern.observerUserId == null ? "" : String(intern.observerUserId));
  const { busy, run } = useAction();
  const toast = useToast();
  const options = [{ value: "", label: "None" }, ...observers.filter((o) => o.status === "ACTIVE" && o.managerUserId === intern.managerUserId).map((o) => ({ value: String(o.userId), label: o.name }))];
  const change = (next) => {
    const before = value;
    setValue(next);
    run(async () => { await save(intern.userId, next === "" ? null : Number(next)); toast("Observer changed"); reload(); },
      (e) => { setValue(before); toast(errorText(e), "error"); });
  };
  return <Select aria-label={`Observer for ${intern.name}`} options={options} value={value} onChange={change} disabled={busy} />;
}
