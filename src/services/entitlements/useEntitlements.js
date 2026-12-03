"use client";

// useEntitlements.js  (Phase 8, step A)
//
// const { loading, usable, ent, plans, refresh } = useEntitlements({ withPlans: true });
//
//  - usable : true only when the backend answered and the answer applies to this
//             user. When false, the screen must keep using the old values.
//  - ent    : the /entitlements/me answer (object) or null.
//  - plans  : the /plans answer (array) or null (only loaded when withPlans is true).
//  - refresh(): fetch again now, skipping the browser cache.

import { useCallback, useEffect, useState } from "react";
import {
  getEntitlements,
  getPlans,
  isUsable,
  subscribeEntitlements,
} from "./entitlementService";

export default function useEntitlements({ withPlans = false } = {}) {
  const [state, setState] = useState({
    loading: true,
    usable: false,
    ent: null,
    plans: null,
    reason: null,
  });

  const load = useCallback(
    async (force) => {
      const [e, p] = await Promise.all([
        getEntitlements({ force }),
        withPlans ? getPlans({ force }) : Promise.resolve(null),
      ]);
      return {
        loading: false,
        usable: isUsable(e),
        ent: e.status === "ok" ? e.data : null,
        plans: p && p.status === "ok" ? p.data : null,
        reason: e.status === "ok" ? e.data.reason || null : e.reason,
      };
    },
    [withPlans],
  );

  useEffect(() => {
    let alive = true;
    const run = (force) =>
      load(force).then((s) => {
        if (alive) setState(s);
      });
    run(false);
    const off = subscribeEntitlements(() => run(true));
    return () => {
      alive = false;
      off();
    };
  }, [load]);

  const refresh = useCallback(() => load(true).then(setState), [load]);

  return { ...state, refresh };
}
