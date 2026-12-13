import { getAttribution } from "@/lib/attribution";

export type EventName =
  | "cta_click"
  | "booking_cta_click"
  | "booking_started"
  | "scroll_depth"
  | "time_on_page"
  | "form_view"
  | "form_start"
  | "form_submitted"
  | "form_failed"
  | "hero_cta_click"
  | "diagnostic_started"
  | "diagnostic_completed"
  | "diagnostic_lead"
  // HOMEPAGE-LEVEL0-V1 — instrumentation du variant de hero structurel.
  // Contrat détaillé : docs/design-system/HOMEPAGE-LEVEL0-V1.md
  | "homepage_level0_view"
  | "homepage_level0_primary_cta_click"
  | "homepage_level0_secondary_link_click"
  | "homepage_level0_proof_interaction"
  | "homepage_level0_scroll_to_next_section"
  // Events still emitted or referenced by the CTA instrumentation registry.
  | "resource_requested"
  | "form_started"
  | "form_completed"
  | "meeting_requested"
  | "prototype_requested"
  | "agent_esquisse_used";

export type EventProperties = Record<string, string | number | boolean>;

type PostHogCapture = {
  capture: (name: string, properties?: EventProperties) => void;
};

const UTM_VALUE = /^[A-Za-z0-9._-]{1,80}$/;
const BOOKING_SOURCE = /^[a-z0-9-]{1,80}$/;

export function sanitizeBookingSource(value: unknown): string {
  return typeof value === "string" && BOOKING_SOURCE.test(value) ? value : "inconnue";
}

function originOnly(value: string): string | undefined {
  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

function analyticsAttribution(): EventProperties {
  const properties: EventProperties = {};
  for (const [key, value] of Object.entries(getAttribution())) {
    if (key.endsWith("referrer")) {
      const origin = originOnly(value);
      if (origin) properties[key] = origin;
    } else if (/^(?:first_touch_|last_touch_)?utm_/.test(key)) {
      if (UTM_VALUE.test(value)) properties[key] = value;
    } else {
      properties[key] = value;
    }
  }
  return properties;
}

function safeProperties(name: EventName, props: EventProperties | undefined): EventProperties {
  if (!props) return {};
  if (name !== "form_failed" || typeof props.reason !== "string") return props;
  return {
    ...props,
    reason: /^[a-z0-9_-]{1,40}$/.test(props.reason) ? props.reason : "autre",
  };
}

function getLang(pathname: string): string {
  const segment = pathname.split("/").filter(Boolean)[0];
  return segment && ["fr", "en", "pt-BR", "zh-CN"].includes(segment)
    ? segment
    : "en";
}

export function track(name: EventName, props?: EventProperties): void {
  if (typeof window === "undefined") return;

  const posthog = (window as unknown as { posthog?: PostHogCapture }).posthog;
  if (!posthog) return;

  const page = window.location.pathname;
  posthog.capture(name, {
    ...analyticsAttribution(),
    ...safeProperties(name, props),
    page,
    lang: getLang(page),
  });
}
