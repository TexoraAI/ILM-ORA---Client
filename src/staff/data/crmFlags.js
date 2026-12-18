"use client";
// CRM switches from GET /auth/sales/settings. Off, missing or unreadable all mean "off".
import { useEffect, useState } from "react";
import { getCrmSettings } from "../admin/crmSettingsApi";
import { STAFF_MOCK } from "./mockFlag";

const OFF = { prices: {}, loaded: false, discount: false, calls: false, demos: false, onboarding: false, issues: false, enquiries: false, renewals: false, messages: false, templates: false, inbound: false, managerTasks: false };
let cache = null; // { at, promise }

function fetchFlags() {
  if (!cache || Date.now() - cache.at > 30000) {
    const promise = getCrmSettings()
      .then((d) => {
        const on = (k) => String(d && d[k]) === "true";
        return {
          loaded: true,
          discount: on("discount_approval_enabled"),
          calls: on("call_logging_enabled"),
          demos: on("demo_bookings_enabled"),
          onboarding: on("onboarding_enabled"),
          issues: on("service_issues_enabled"),
          enquiries: on("existing_customer_routing_enabled"),
          renewals: on("renewal_reminder_enabled"),
          messages: on("team_messages_enabled"),
          templates: on("team_templates_enabled"),
          inbound: on("inbound_email_enabled"),
          managerTasks: on("manager_tasks_enabled"),
          // Step 10C price settings: a plan "has a price" when both its price and basis are set.
          prices: {
            STARTER: { paise: Number(d && d.price_starter_12m_paise) || 0, basis: (d && d.price_starter_basis) || "" },
            GROWTH: { paise: Number(d && d.price_growth_12m_paise) || 0, basis: (d && d.price_growth_basis) || "" },
          },
        };
      })
      .catch(() => {
        cache = null;
        return { ...OFF, loaded: true };
      });
    cache = { at: Date.now(), promise };
  }
  return cache.promise;
}

export function useCrmFlags() {
  const [flags, setFlags] = useState(STAFF_MOCK ? { ...OFF, loaded: true } : OFF);
  useEffect(() => {
    if (STAFF_MOCK) return undefined;
    let live = true;
    fetchFlags().then((f) => live && setFlags(f));
    return () => {
      live = false;
    };
  }, []);
  return flags;
}
