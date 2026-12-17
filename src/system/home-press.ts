export type HomePressEntry = Readonly<{
  date: `${number}-${number}-${number}`;
  medium: Readonly<Record<"fr" | "en", string>>;
  title: string;
  href: `https://${string}`;
}>;

const LE_MONDE_INFORMATIQUE = { fr: "Le Monde Informatique", en: "Le Monde Informatique" } as const;

/** Registre exhaustif de la source, trié du plus récent au plus ancien. L'accueil en affiche cinq. */
export const HOME_PRESS: readonly HomePressEntry[] = [
  { date: "2026-11-05", medium: { fr: "Le Nouvel Économiste, réservé aux abonnés", en: "Le Nouvel Économiste, subscribers only" }, title: "Réussir la transformation IA exige de revoir la gouvernance des entreprises", href: "https://www.lenouveleconomiste.fr/management-ressources-humaines/management/reussir-la-transformation-ia-exige-de-revoir-la-go/" },
  { date: "2026-10-26", medium: LE_MONDE_INFORMATIQUE, title: "Quelle base fait foi : une décision de direction, pas un chantier technique", href: "https://www.lemondeinformatique.fr/it-direction/2026-10-26-quelle-base-fait-foi-une-decision-de-direction-pas-un-chantier-technique" },
  { date: "2026-09-16", medium: LE_MONDE_INFORMATIQUE, title: "IA : peut-on appeler au ralentissement tout en investissant des centaines de milliards ?", href: "https://www.lemondeinformatique.fr/donnees-ia/2026-09-16-ia-peut-on-appeler-au-ralentissement-tout-en-investissant-des-centaines-de-milliards" },
  { date: "2026-09-16", medium: LE_MONDE_INFORMATIQUE, title: "Claude Code : ses limites hebdomadaires actuelles réduites de 17 %", href: "https://www.lemondeinformatique.fr/donnees-ia/2026-09-16-claude-code-ses-limites-hebdomadaires-actuelles-reduites-de-17" },
  { date: "2026-09-10", medium: LE_MONDE_INFORMATIQUE, title: "Facturation électronique : le nouveau périmètre de sécurité à intégrer dans la DSI", href: "https://www.lemondeinformatique.fr/donnees-ia/2026-09-10-facturation-electronique-le-nouveau-perimetre-de-securite-a-integrer-dans-la-dsi" },
  { date: "2026-09-04", medium: LE_MONDE_INFORMATIQUE, title: "Acheter un assistant IA ne construit pas une compétence IA", href: "https://www.lemondeinformatique.fr/it-direction/2026-09-04-acheter-un-assistant-ia-ne-construit-pas-une-competence-ia" },
  { date: "2026-09-04", medium: LE_MONDE_INFORMATIQUE, title: "Construire pour changer de modèle évite le prochain vendor lock-in", href: "https://www.lemondeinformatique.fr/it-direction/2026-09-04-construire-pour-changer-de-modele-evite-le-prochain-vendor-lock-in" },
  { date: "2026-08-24", medium: LE_MONDE_INFORMATIQUE, title: "La spécification est devenue le livrable", href: "https://www.lemondeinformatique.fr/it-direction/2026-08-24-la-specification-est-devenue-le-livrable" },
  { date: "2026-08-24", medium: LE_MONDE_INFORMATIQUE, title: "L’IA est partout dans les entreprises, les agents presque nulle part", href: "https://www.lemondeinformatique.fr/donnees-ia/2026-08-24-l-ia-est-partout-dans-les-entreprises-les-agents-presque-nulle-part" },
];
