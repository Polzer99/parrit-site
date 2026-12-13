import "server-only";

import { estAdresseDeTest } from "./leads";

const WORKSPACE_PARRIT = "3cd72035-f601-4946-94be-9baae74e3388";
const WORKSPACE_TEST = "0000c0de-0000-4000-8000-000000000001";

export const INTERETS = [
  "reporting",
  "client-flow",
  "mail-followups",
  "full-os",
  "journal",
] as const;

export type Interet = (typeof INTERETS)[number];

export type ContexteInteret = {
  submissionId: string;
  email: string;
  interet: Interet;
  entreprise?: string;
  idee?: string;
  ouvertAppel: boolean;
  source: string;
  pageOrigine: string;
  lang: string;
  attribution: unknown;
  suspect: boolean;
};

export function persistanceInteretDisponible(): boolean {
  return Boolean(process.env.SITE_EVENTS_SUPABASE_URL?.trim() && process.env.SITE_EVENTS_SUPABASE_KEY?.trim());
}

/** Only the status is retained: database response bodies may contain private data. */
export class ErreurEnregistrementInteret extends Error {
  constructor(public readonly status: number) {
    super("enregistrement impossible");
    this.name = "ErreurEnregistrementInteret";
  }
}

function couperTexte(texte: string, longueur: number): string {
  return texte.slice(0, longueur).toWellFormed();
}

function prioriteAttribution(cle: string): number {
  if (cle === "source") return 0;
  if (cle.startsWith("utm_")) return 1;
  if (cle === "referrer") return 2;
  return 3;
}

function bornerAttribution(brut: unknown): Record<string, string> {
  if (!brut || typeof brut !== "object" || Array.isArray(brut)) return {};
  return Object.fromEntries(Object.entries(brut)
    .filter((entry): entry is [string, string] => typeof entry[1] === "string")
    .sort(([a], [b]) => prioriteAttribution(a) - prioriteAttribution(b))
    .slice(0, 12)
    .map(([cle, valeur]) => [couperTexte(cle, 40), couperTexte(valeur, 200)]));
}

/** One insert, no read-back or retry: the events key can be insert-only. */
export async function enregistrerInteret(contexte: ContexteInteret): Promise<void> {
  const url = process.env.SITE_EVENTS_SUPABASE_URL?.trim();
  const cle = process.env.SITE_EVENTS_SUPABASE_KEY?.trim();
  if (!url || !cle) throw new Error("capture indisponible");

  const idee = contexte.idee ? couperTexte(contexte.idee.trim(), 300) : undefined;
  const entreprise = contexte.entreprise ? couperTexte(contexte.entreprise.trim(), 120) : undefined;
  const payload = {
    v: 1,
    submission_id: contexte.submissionId,
    email: contexte.email,
    interet: contexte.interet,
    page_origine: couperTexte(contexte.pageOrigine, 200),
    lang: contexte.lang,
    source: couperTexte(contexte.source, 80),
    ouvert_appel: contexte.ouvertAppel,
    attribution: bornerAttribution(contexte.attribution),
    suspect: contexte.suspect,
    declare_le: new Date().toISOString(),
    ...(idee ? { idee } : {}),
    ...(entreprise ? { entreprise } : {}),
  };

  const tropGrand = () => Buffer.byteLength(JSON.stringify(payload), "utf8") >= 6000;
  for (const cle of Object.keys(payload.attribution).reverse()) {
    if (!tropGrand()) break;
    delete payload.attribution[cle];
  }
  while (tropGrand() && payload.idee) payload.idee = couperTexte(payload.idee, payload.idee.length - 1);
  if (!payload.idee) delete payload.idee;
  // Fail closed if a future contract change makes the fixed fields too large.
  if (tropGrand()) throw new Error("payload trop grand");

  const reponse = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/os_events`, {
    method: "POST",
    headers: {
      apikey: cle,
      ...(cle.startsWith("eyJ") ? { Authorization: `Bearer ${cle}` } : {}),
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      source_agent: "parrit-site",
      domain: "gtm",
      kind: "site_email_laisse",
      status: "new",
      severity: "info",
      workspace_id: estAdresseDeTest(contexte.email) ? WORKSPACE_TEST : WORKSPACE_PARRIT,
      payload,
    }),
    signal: AbortSignal.timeout(8000),
    redirect: "error",
    cache: "no-store",
  });
  if (reponse.status !== 201) throw new ErreurEnregistrementInteret(reponse.status);
}
