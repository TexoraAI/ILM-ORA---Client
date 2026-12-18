"use client";
import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "@/services/apiClient";

export default function useLoad(load) {
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ loading: true, data: null, error: "" });
    load().then(
      (data) => live && setState({ loading: false, data, error: "" }),
      (err) => live && setState({ loading: false, data: null, error: getApiErrorMessage(err) }),
    );
    return () => {
      live = false;
    };
  }, [load, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}

export function Status({ loading, error, retry }) {
  if (loading) return <p role="status">Loading…</p>;
  if (!error) return null;
  return (
    <div role="alert" className="text-red-700">
      <p>{error}</p>
      <button type="button" onClick={retry} className="underline">Try again</button>
    </div>
  );
}
