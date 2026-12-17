import assert from "node:assert/strict";

export const HOME_ISLAND_OFFER_EXCEPTION_FIELDS = [
  { key: "CIBLE", index: 0 },
  { key: "ETAPE1", index: 1 },
  { key: "ECRAN8", index: 4 },
];

export const PUBLIC_OFFER_PATTERN = /offert|gratuit|\bfree\b|forfait|fixed price|sur devis|custom quote|sans engagement|no commitment|pas un abonnement|not subscribed|per month|par mois|\b1[05][\s-]?(min|minutes|heures|hours)\b|\b30[\s-]?min|à partir de(?!s tests\b| vos (?:opérations|fichiers)\b)|\bHT\b|excl\. VAT/i;

export function withoutHomeIslandOfferExceptions(value, copy) {
  return HOME_ISLAND_OFFER_EXCEPTION_FIELDS.reduce((result, { key, index }) => {
    const exact = copy[key][index].replaceAll("*", "");
    const pattern = exact.split(/\s+/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
    return result.replace(new RegExp(pattern, "gu"), "");
  }, value);
}

export function assertNoHomeIslandPrice(value, copy, label) {
  const guarded = withoutHomeIslandOfferExceptions(value, copy);
  assert.doesNotMatch(guarded, PUBLIC_OFFER_PATTERN, `${label}: no public offer`);
  assert.doesNotMatch(guarded, /€/, `${label}: no euro price`);
}
