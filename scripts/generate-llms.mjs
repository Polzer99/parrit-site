import { writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { HOME_COPY } from "../src/system/home-layers.ts";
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
  const order = locale => {
    return ["hero", "réalisations", "terrain", "prestations", "méthode", "partenaires", "journal", "questions", "contact"].join(" ; ");
  };
  const faq = locale => HOME_COPY[locale].faq.map(([question, answer]) => `- ${question}\n  ${answer}`).join("\n");
  const published = entries.filter(entry => !entry.noindex).sort((left, right) =>
    right.date.localeCompare(left.date) || left.title.localeCompare(right.title, "en"));
  const frenchBySlug = new Map(frenchEntries.map(entry => [entry.slug, entry]));
  const articles = locale => published.map(original => {
    const entry = locale === "fr" ? frenchBySlug.get(original.slug) ?? original : original;
    const themes = getJournalThemes(entry.slug).map(theme => ` [${theme.label[locale]}]`).join("");
    return `- https://parrit.ai${localizedPath(`/journal/${entry.slug}`, locale)} : ${entry.title} (${entry.date}). ${entry.description}${themes}`;
  }).join("\n");
  const content = `# Parrit.ai

> Votre expertise est la matière première. Nous la mettons au travail.
> Your expertise is the raw material. We put it to work.

## Français

### La page d'accueil
- https://parrit.ai/fr
- Dans l'ordre : ${order("fr")}
- Nous construisons des agents IA et des logiciels sur mesure à partir de votre savoir-faire.
- Nous réunissons les personnes dont votre projet a besoin. Chacune intervient sur une partie précise du travail.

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

### Contact
- https://parrit.ai/fr#contact : réservation intégrée à la page d'accueil.
- https://parrit.ai/fr/rendez-vous : page de réservation derrière les boutons hors de l'accueil, avec un lien direct vers Cal.com sans JavaScript.

## English

### The home page
- https://parrit.ai/
- In order: ${order("en")}
- We build AI agents and bespoke software from your expertise.
- We bring together the people your project needs. Each contributes to a specific part of the work.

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
