export type HomePressEntry = Readonly<{
  date: `${number}-${number}-${number}`;
  medium: string;
  title: string;
  href: `https://${string}`;
}>;

/** Registre unique des cinq publications affichées sur l'accueil, trié du plus récent au plus ancien. */
export const HOME_PRESS: readonly HomePressEntry[] = [
  { date: "2026-11-05", medium: "Le Nouvel Économiste, réservé aux abonnés", title: "Réussir la transformation IA exige de revoir la gouvernance des entreprises", href: "https://www.lenouveleconomiste.fr/management-ressources-humaines/management/reussir-la-transformation-ia-exige-de-revoir-la-go/" },
  { date: "2026-10-26", medium: "Le Monde Informatique", title: "Quelle base fait foi : une décision de direction, pas un chantier technique", href: "https://www.lemondeinformatique.fr/it-direction/2026-10-26-quelle-base-fait-foi-une-decision-de-direction-pas-un-chantier-technique" },
  { date: "2026-09-16", medium: "Le Monde Informatique", title: "IA : peut-on appeler au ralentissement tout en investissant des centaines de milliards ?", href: "https://www.lemondeinformatique.fr/donnees-ia/2026-09-16-ia-peut-on-appeler-au-ralentissement-tout-en-investissant-des-centaines-de-milliards" },
  { date: "2026-09-16", medium: "Le Monde Informatique", title: "Claude Code : ses limites hebdomadaires actuelles réduites de 17 %", href: "https://www.lemondeinformatique.fr/donnees-ia/2026-09-16-claude-code-ses-limites-hebdomadaires-actuelles-reduites-de-17" },
  { date: "2026-09-10", medium: "Le Monde Informatique", title: "Facturation électronique : le nouveau périmètre de sécurité à intégrer dans la DSI", href: "https://www.lemondeinformatique.fr/it-direction/2026-09-10-facturation-electronique-le-nouveau-perimetre-de-securite-a-integrer-dans-la-dsi" },
];
