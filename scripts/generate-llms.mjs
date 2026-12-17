import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { HOME_ISLAND_TEXTS } from "../src/system/home-island-texts.generated.ts";
import { getAllJournalEntrySummaries } from "../src/system/journal-data.ts";
import { getJournalThemes } from "../src/system/journal-themes.ts";
import { localizedPath } from "../src/system/locale.ts";
import { journalClientNames } from "./lib/public-clients.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = resolve(root, "public/llms.txt");
const themes = [
  ["harness-engineering", "Contrôler vos assistants IA.", "Control your AI assistants."],
  ["ai-sprints", "Tester votre futur outil.", "Test your future tool."],
  ["integration-developpement", "Relier vos logiciels.", "Connect your software."],
  ["conseil-transformation", "Choisir quoi automatiser.", "Choose what to automate."],
];
export function renderLlms(entries = getAllJournalEntrySummaries(), frenchEntries = getAllJournalEntrySummaries("fr")) {
  const plain = value => value.replaceAll("*", "");
  const home = locale => HOME_ISLAND_TEXTS[locale];
  const order = locale => {
    const copy = home(locale);
    return [copy.H1.join(" "), copy.JEVEUX[0], copy.CLIENTS[0], copy.ETAGES[0], copy.CIBLE[0], copy.TERRAIN[0], copy.CHEMIN[0], copy.EQUIPES[0], copy.PRESSE[0], copy.RDV[0], copy.QUESTIONS[0], copy.MARQUE.join(" ")].map(plain).join(" ; ");
  };
  const positioning = locale => {
    const copy = home(locale);
    return [copy.LIGNE[0], copy.CIBLE[0], copy.TERRAIN[0]].map(plain);
  };
  const faqPairs = locale => {
    const copy = home(locale);
    return Array.from({ length: 8 }, (_, index) => {
      const entry = copy[`FAQ${index + 1}`];
      return [entry[0], entry.slice(1).join("\n\n  ")];
    });
  };
  const faq = locale => faqPairs(locale).map(([question, answer]) => `- ${question}\n  ${answer}`).join("\n");
  const published = entries.filter(entry => !entry.noindex).sort((left, right) =>
    right.date.localeCompare(left.date) || left.title.localeCompare(right.title, "en"));
  const frenchBySlug = new Map(frenchEntries.map(entry => [entry.slug, entry]));
  const articles = locale => published.map(original => {
    const entry = locale === "fr" ? frenchBySlug.get(original.slug) ?? original : original;
    const themes = getJournalThemes(entry.slug).map(theme => ` [${theme.label[locale]}]`).join("");
    return `- https://parrit.ai${localizedPath(`/journal/${entry.slug}`, locale)} : ${entry.title} (${entry.date}). ${entry.description}${themes}`;
  }).join("\n");
  const content = `# Parrit.ai

> Vos équipes prennent l'IA en main. Nous développons les logiciels qui leur manquent.
> Your teams learn to use AI. We build the software they are missing.

## Français

### La page d'accueil
- https://parrit.ai/fr
- Dans l'ordre : ${order("fr")}
- ${positioning("fr").join("\n- ")}

### FAQ
${faq("fr")}

### Thèmes du Journal
${themes.map(([slug, fr]) => `- https://parrit.ai/fr/journal/themes/${slug} : ${fr}`).join("\n")}

### Journal
- https://parrit.ai/fr/journal : retours datés sur ce qui fonctionne et ce qui échoue dans les outils d'IA en entreprise.

### Articles
${articles("fr")}

### Mentions légales
- https://parrit.ai/fr/legal
- Siège social : Rueil-Malmaison, France.

### Contact
- https://parrit.ai/fr#contact : réservation intégrée à la page d'accueil.
- https://parrit.ai/fr/rendez-vous : page de réservation derrière les boutons hors de l'accueil, avec un lien direct vers Cal.com sans JavaScript.

## English

### The home page
- https://parrit.ai/
- In order: ${order("en")}
- ${positioning("en").join("\n- ")}

### FAQ
${faq("en")}

### Journal themes
${themes.map(([slug, , en]) => `- https://parrit.ai/journal/themes/${slug}: ${en}`).join("\n")}

### Journal
- https://parrit.ai/journal: dated accounts of what works and what fails in AI tools inside companies.

### Articles
${articles("en")}

### Legal notice
- https://parrit.ai/legal
- Registered office: Rueil-Malmaison, France.

### Contact
- https://parrit.ai/#contact: booking on the home page.
- https://parrit.ai/rendez-vous: booking page behind the buttons outside the home page, with a direct Cal.com link without JavaScript.
`;
  const clients = journalClientNames(content);
  if (clients.length) throw new Error(`Client names forbidden in llms.txt: ${clients.join(", ")}`);
  return content;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Validate the whole document before replacing the generated file.
  writeFileSync(outputPath, renderLlms());
  console.log("llms.txt generated (French and English home order, FAQ and published Journal articles).");
}
