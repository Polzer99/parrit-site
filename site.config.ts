export const CAL_LINK_COMMISSION = "paul-larmaraud/premier-echange";
export const CAL_LINK_COMMISSION_EN = "paul-larmaraud/premier-echange";
export const CAL_LINK_CONSULTING = "paul-larmaraud/consulting-ia";

export const siteConfig = {
  CAL_LINK_COMMISSION,
  CAL_LINK_COMMISSION_EN,
  CAL_LINK_CONSULTING,
} as const;

export function isPlaceholder(value: string): boolean {
  return value.trim().toUpperCase() === "TBD";
}
