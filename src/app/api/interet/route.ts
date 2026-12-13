import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";

import {
  enregistrerInteret, ErreurEnregistrementInteret, INTERETS,
  persistanceInteretDisponible, type Interet,
} from "@/lib/server/interets";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const texte = (valeur: unknown): string => typeof valeur === "string" ? valeur.trim() : "";

function emailValide(email: string): boolean {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function erreur(message: string, statut: number, extra: Record<string, unknown> = {}) {
  return Response.json({ ok: false, error: message, ...extra }, { status: statut });
}

function nomErreur(erreur: unknown): string {
  if (erreur instanceof Error) return erreur.name;
  if (typeof erreur === "object" && erreur !== null && "name" in erreur && typeof erreur.name === "string") {
    return erreur.name;
  }
  return "UnknownError";
}

/** Success is sent only after the events database confirms its single insert. */
export async function POST(req: NextRequest) {
  let corps: Record<string, unknown>;
  try {
    const brut: unknown = await req.json();
    if (!brut || typeof brut !== "object" || Array.isArray(brut)) {
      return erreur("corps JSON invalide", 400);
    }
    corps = brut as Record<string, unknown>;
  } catch {
    return erreur("corps JSON invalide", 400);
  }

  const email = texte(corps.email);
  if (!emailValide(email)) return erreur("adresse e-mail requise", 400);

  const interet = texte(corps.interet ?? "full-os") as Interet;
  if (!INTERETS.includes(interet)) return erreur("intérêt inconnu", 400);

  const idClient = texte(corps.submissionId);
  const submissionId = UUID.test(idClient) ? idClient : randomUUID();
  const lang = corps.lang === "fr" ? "fr" : "en";
  const source = texte(corps.source ?? (corps.interet ? "site:register-interest" : "site:quick-capture"));

  if (!persistanceInteretDisponible()) {
    console.error("[api/interet] capture indisponible", { submissionId });
    return erreur("capture indisponible", 503);
  }

  try {
    await enregistrerInteret({
      submissionId,
      email,
      interet,
      entreprise: texte(corps.entreprise),
      idee: texte(corps.idee),
      ouvertAppel: Boolean(corps.ouvertAppel),
      source,
      pageOrigine: texte(corps.pageOrigine),
      lang,
      attribution: corps.attribution,
      suspect: typeof corps.confirmationRef === "string" && corps.confirmationRef.length > 0,
    });
    return Response.json({ ok: true, submissionId });
  } catch (e) {
    console.error("[api/interet] persistance échouée", {
      submissionId,
      status: e instanceof ErreurEnregistrementInteret ? e.status : null,
      name: nomErreur(e),
    });
    return erreur("enregistrement impossible", 502, { submissionId });
  }
}
