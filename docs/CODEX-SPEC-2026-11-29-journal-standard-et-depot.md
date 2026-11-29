# Spec : format standard du journal, retrait des articles faibles, notes internes hors du dépôt

Date : 29/11/2026. Niveau de risque : moyen (contenu publié, script de build).

## Objectif

1. Aucun article ne se publie sans respecter un format standard contrôlé automatiquement au build.
2. Les 15 articles les plus faibles sont retirés du site.
3. Les notes internes qui n'ont rien à faire dans un dépôt public sont retirées.

## 1. Retrait des notes internes (dépôt public)

Supprimer de la racine du dépôt :
`COPY-AUDIT.md`, `COPY-V2-CLAUDE-CODE.md`, `MATURITE-SOT.md`, `OFFER_CLAUDE_CODE.md`,
`OFFER_GENERATION_LEADS.md`, `OFFER_PROTOTYPAGE_RAPIDE.md`, `SACRED7-DESIGN.md`, `SACRED7-ECONOMICS.md`,
`SACRED7-GROWTH.md`, `SACRED7-PSYCHOLOGY.md`, `SACRED7-UX.md`, `UTM-LINKEDIN.md`, `VISUAL-AUDIT.md`,
et `docs/EXIGENCE-JOURNAL-PARRIT.md`, `docs/EXIGENCE-SITE-PARRIT.md`.

Avant de supprimer, vérifier par recherche qu'aucun code, script ou test ne les lit (`grep -r`). S'il y en a un, le signaler dans le compte rendu et ne pas casser le build.

Dans `src/lib/registry/preuves.ts`, réécrire les commentaires qui expliquent des décisions internes (vers les lignes 300 à 335) en commentaires purement techniques. Ne pas changer le comportement.

Garder : `README.md`, `AGENTS.md`, `CLAUDE.md`, `TRUTH.md`, `AI_CONTEXT.md`, `DESIGN.md`, `DESIGN-SYSTEM.md`, `BRAND.md` (lus par les agents ; traités dans un lot ultérieur).

Ajouter en tête de `AGENTS.md` une section datée du 29/11/2026 qui résume les règles du journal de la section 3 et du lint de la section 4, et précise que cette spec prime sur les contrats antérieurs du journal (dont l'exception de publication automatique : un article doit maintenant passer le lint et porter `reviewedBy`).

## 2. Retrait des 15 articles

Supprimer les fichiers (versions EN et FR quand elles existent) de ces articles :

- `ai-prospecting-weak-signals`
- `automated-invoicing-with-ai`
- `automated-legal-intelligence-for-lawyers`
- `whatsapp-business-agent`
- `automated-crm-for-smes`
- `measuring-sap-adoption-with-ai`
- `agent-ia-entreprise`, `agent-ia-vs-rpa`, `comment-integrer-agent-ia`, `comment-deployer-llm-entreprise`, `rgpd-llm-securite`, `claude-code-vs-chatgpt`, `claude-code-pour-non-dev`, `automatiser-veille-juridique`, `mcp-anthropic-explication`

Les slugs exacts sont à confirmer dans `content/journal/` et `content/journal/fr/` (le nom de fichier peut différer légèrement : se fier au `slug` du frontmatter).

- Leurs anciennes URL (EN et FR) répondent **410 Gone**. Une table des slugs retirés suffit, lue par le routage ou par le proxy existant (`src/proxy.ts`).
- Ils disparaissent du plan du site, du flux RSS, de `llms.txt` et `llms-full.txt`, des pages de thèmes et de tout lien interne.
- Un test vérifie qu'aucun lien interne ne pointe vers un slug retiré, et qu'un slug retiré répond 410.

## 3. Format standard d'un article

### Champs obligatoires du frontmatter

Pour tout article publié (EN et FR) :

| Champ | Règle |
|---|---|
| `title` | non vide, au plus 90 signes |
| `description` | 60 à 160 signes : la réponse à la question, pas une accroche |
| `date`, `updatedAt` | ISO, `updatedAt` >= `date` |
| `slug` | unique |
| `author` | objet `{ name, role }`, personne réelle |
| `question` | la question telle qu'un lecteur la tape |
| `sources` | 3 à 8 entrées `{ title, url, date }`, URL https, date ISO |
| `image` | `{ src, alt }`, `alt` non vide |
| `reviewedBy` / `reviewedAt` | nom et date de la relecture humaine avant publication |
| `translationOf` | slug de l'original pour une traduction |

### Structure du corps

- Chapô de 40 à 80 mots qui répond à la question et contient au moins un chiffre.
- 3 à 5 intertitres de niveau 2.
- 600 à 1 000 mots au total.
- Pas de section commerciale dans le corps : l'appel au rendez-vous est ajouté par le gabarit, hors du corps.

### Rendu

- Le gabarit affiche un encadré auteur (nom, fonction), la date de mise à jour et le bloc Sources (déjà existant, à alimenter par `sources`).
- Le JSON-LD `Article` porte `author` de type `Person` (plus `publisher` Organization).
- L'image du frontmatter s'affiche en tête avec son `alt` ; l'image OG dynamique reste le repli.

## 4. Contrôle automatique : `scripts/journal-lint.mjs`

Branché sur `prebuild` et sur `npm test`. Il s'applique à tous les articles publiés. Il échoue (code non nul, message qui nomme le fichier et la règle) si :

1. un champ obligatoire manque ou viole sa règle ;
2. le texte contient un tiret cadratin (—) ou demi-cadratin (–) ;
3. un texte anglais contient une espace avant « : » ;
4. le chapô dépasse 80 mots ou ne contient aucun chiffre ;
5. le corps dépasse 1 000 mots ou fait moins de 600 mots ;
6. le texte contient une expression de la liste `content/journal/lint-mots-interdits.json` (à créer, liste initiale : « changes everything », « game changer », « unlock », « révolution », « révolutionner », « dans un monde où », « in today's fast-paced », « it's not just », « ce n'est pas seulement ») ;
7. un nom de client figure dans le texte sans être dans une source (liste lue depuis le registre public des références existant) ;
8. une image n'a pas d'`alt`.

Règle de transition (la règle de transition interdit de masquer un article existant) :

- Aucun article existant ne passe en `draft` ni ne quitte le site, à part les 15 de la section 2.
- Le lint strict s'applique aux articles qui portent `format: 2` dans leur frontmatter (tous les nouveaux articles et les articles réécrits). Le script refuse aussi tout article daté après le 2026-11-29 qui n'a pas `format: 2`.
- Pour les articles existants sans `format: 2`, le script ne bloque pas : il écrit un rapport `content/journal/A-METTRE-AU-FORMAT.md` (une ligne par article et par règle manquante), régénéré à chaque passage, et seules les règles 2 (tirets) et 7 (noms de clients) restent bloquantes pour eux.
- Annuler toute mise en `draft` faite au premier passage. Après ce lot, le nombre d'articles publiés doit être celui d'avant, moins les 15 retirés (vérifié par un test).
- La chaîne de publication automatique existante (`scripts/publish-journal.mjs` et ses tests, qui copient des scripts dans un dossier temporaire) doit embarquer `journal-lint.mjs` et sa liste de mots, et ses tests doivent repasser au vert.

Banc de cas : `tests/journal-lint.test.mjs` avec au moins un article conforme qui passe et un cas qui échoue par règle (1 à 8).

## 5. Vérifications

- `npm run lint`, `npm run build -- --webpack`, `npm test` verts.
- Le compte rendu donne : fichiers supprimés, articles passés en `draft` avec la règle bloquante, articles encore publiés.

## Hors périmètre

Réécriture des articles (lot suivant), refonte visuelle du journal, page d'accueil.

## 6. Corrections après relecture de la PR #405

Toutes les corrections ci-dessous sont obligatoires. Elles se font sur la même branche.

1. **Porte de relecture humaine.** Remplacer le critère de date (`data.date > FORMAT_2_CUTOFF`) par une liste figée des slugs existants au 29/11/2026 (`content/journal/historiques.json`, EN et FR). Tout article dont le slug n'est pas dans cette liste doit porter `format: 2` et passer le lint strict, quelle que soit sa date. `scripts/publish-journal.mjs` applique le lint strict au candidat qu'il publie.
2. **Clients.** La règle 7 lit la liste depuis `scripts/lib/public-clients.mjs` (noms publics et privés), sans liste en dur. Un cas du banc utilise un nom du registre absent de l'ancienne liste.
3. **Une seule table des slugs retirés.** `src/proxy.ts` et `next.config.ts` importent `src/system/retired-journal.ts`. Plus aucune copie.
4. **410 de bout en bout.** `/fr/journal/<slug retiré>` répond 410 directement (exclure les slugs retirés de la règle 308 générique). Les anciens alias dont la cible est retirée (`RENOMMAGES_JOURNAL`, `JOURNAL_LEGACY_ROUTES` : `/blog/*`, `/glossaire/*`, `/actualite/*`, en et fr) répondent 410. Test d'intégration avec `unstable_getResponseFromNextConfig` sur la chaîne réelle (config puis proxy).
5. **Tests de comptage.** Test qui fige la liste exacte des slugs publiés attendus (25 EN, 25 FR) et vérifie qu'aucun des 15 slugs retirés n'existe comme fichier. Rétablir le compte des alias restants dans `tests/journal-fr-routes.test.mjs`.
6. **Banc du lint complet.** Un cas qui échoue par sous-règle de la règle 1 : titre de 91 signes, description de 59 et de 161 signes, 2 et 9 sources, 2 et 6 intertitres, `updatedAt` antérieur à `date`, `author` sans `role`, `translationOf` absent en FR, `image.src` qui ne commence pas par `/`. Ajouter aussi :
   - un cas où un brouillon est ignoré ;
   - un cas historique avec une seule erreur de règle 5, qui ne bloque pas ;
   - un cas historique avec une erreur de règle 2 ou 7, qui bloque ;
   - un cas FR où l'espace avant « : » ne déclenche pas d'erreur.

   Supprimer le `replace` sans effet du test de doublon.
7. **Specs Playwright.** `tests/conformity-journal.spec.ts:140` vérifie maintenant le 410 de `/journal/rgpd-llm-securite`, au lieu de noindex. `tests/single-page.spec.ts:1029` utilise un article conservé.
8. **Lien interne.** Le test « aucun lien vers un slug retiré » couvre `content/journal/**`, `src/system/journal-themes.ts`, `public/llms.txt` et `public/llms-full.txt`.
9. **Rapport.** `A-METTRE-AU-FORMAT.md` n'est plus écrit par `prebuild` ni par `npm test`, qui ne doivent modifier aucun fichier suivi. Il est généré par une commande explicite `npm run journal:rapport`, et le fichier reste versionné.
10. **Code mort.** Retirer `if (!path) return [];`. Séparer le parseur des sources en deux fonctions, une pour l'ancienne forme et une pour la nouvelle, avec un test pour chacune.
11. **Données exposées.** Dans `src/lib/registry/preuves.ts`, reformuler les chaînes `accord.qui`, `permission_owner` et `source` qui mentionnent une absence d'accord écrit ou un chemin local, en « décision éditoriale du 27/10/2026 » et en chemin du dépôt (`public/clients/...`). Le comportement ne change pas et les contrôles existants restent verts.
12. **Texte de la spec.** Dans cette spec, la phrase sur l'incident du premier passage devient « La règle de transition interdit de masquer un article existant ».
13. **Lancement direct du lint.** Remplacer la comparaison `path.resolve(process.argv[1]) === new URL(import.meta.url).pathname` par `import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href`. Ajouter un test : lancé depuis un chemin qui contient une espace, le lint s'exécute et échoue sur un cas non conforme.
14. **Chaîne de publication automatique.** `scripts/publish-journal.mjs` refuse tout candidat sans `format: 2`, quelle que soit sa date. Mettre à jour son banc en conséquence.

## 7. Deuxième relecture (tête 2a296d0)

15. **Correction 14, à faire réellement.** Dans `publishJournal`, juste après la lecture du frontmatter du candidat, refuser avec `fail()` si `String(data.format) !== "2"`, ou si `reviewedBy` ou `reviewedAt` est vide. Ce refus s'applique sans tenir compte de `historiques.json`. Ajouter au banc `tests/publish-journal-gates.test.mjs` :
    - un candidat neuf sans `format: 2`, refusé ;
    - un slug historique modifié sans `format: 2`, refusé (copier `historiques.json` dans le bac à sable) ;
    - un candidat conforme, accepté.
16. **Correction 13, à prouver.** Le test du chemin avec espace copie aussi `src/system/public-clients.ts` et lie `node_modules`, comme `tests/publish-journal-gates.test.mjs`. Il vérifie le code de sortie 1 et un message de règle dans stderr (pas un `assert.throws` sans motif).
17. **Correction 6, cas manquant.** Ajouter un cas : article historique avec une seule violation de la règle 5 (longueur), pour lequel `lintJournal` ne renvoie aucune erreur bloquante.
18. **Alias.** Ajouter un test qui vérifie que chaque alias de `next.config.ts` (`RENOMMAGES_JOURNAL`, `JOURNAL_LEGACY_ROUTES`) dont la cible est un slug retiré figure dans les tables de `src/system/retired-journal.ts`.
19. **Carte Noire.** Dans `preuves.ts`, aligner `accord.qui` sur la date réelle de l'entrée (« décision éditoriale du 08/11/2026 »).
20. **Spec Playwright.** Dans `tests/conformity-journal.spec.ts`, ne garder que la requête de statut qui attend 410.
21. **Règle 1, cas manquants.** Variantes du banc : `reviewedAt` invalide (`2026-13-45`), source en `http://`, source sans date, `question` absente. Ajouter aussi :
    - un slug historique avec `format: 2` et une description trop courte, qui doit échouer : un historique passé au format 2 subit le lint strict ;
    - un slug listé seulement en `fr` dans `historiques.json` mais présent en EN, qui doit exiger `format: 2` ;
    - un test unitaire de `lintArticle` sur un brouillon incomplet, qui attend `[]`.
22. **Matcher du proxy.** Dans `tests/retired-journal.test.mjs`, vérifier que chaque chemin de `LEGACY_ROUTES` (`/blog`, `/glossaire`, `/actualite`) est couvert par un motif de `config.matcher` de `src/proxy.ts`. Ajouter deux cas :
    - un slug retiré avec une barre finale, qui répond 410 ;
    - un slug conservé, qui ne répond pas 410.

## 8. Troisième et dernier tour : les tests manquants (tête 06a3e23)

Seuls des tests sont à ajouter. Le code de production ne bouge que si un test révèle un vrai défaut. Chaque point doit être fait ; le compte rendu les reprend un par un, de 23 à 31.

23. **Chemin avec espace, de manière probante** (reprise du point 16). Dans `tests/journal-lint.test.mjs` :
    - copier `scripts/` et `src/system/public-clients.ts`, et lier `node_modules`, comme dans `runPublisher` ;
    - lancer avec `spawnSync` ;
    - cas non conforme : `status === 1`, et stderr contient un message de règle du lint ;
    - cas conforme : `status === 0`, et stdout contient « Journal lint passed. ».

    Le mutant `"file://" + process.argv[1]` dans la garde, et le mutant `process.exitCode = 0`, doivent faire échouer ce test.
24. **Le lint bloque bien la publication.** Dans `tests/publish-journal-gates.test.mjs`, un candidat avec `format: 2`, `reviewedBy` et `reviewedAt` valides, mais qui viole le lint (titre de 91 signes par exemple), doit sortir en 1 avec le message du lint. Retirer l'appel au lint dans `publish-journal.mjs` doit faire échouer ce test.
25. **Contrôles précoces de publication, cas séparés.** Prévoir trois cas distincts : `reviewedBy` seul absent, `reviewedAt` seul absent, et `format: 3` (puis `format: "1"`). Chacun vérifie que le refus vient du publisher (sa ligne de refus du front-matter) et non du lint.
26. **Slug historique modifié** (reprise du point 15). Copier `historiques.json` dans le bac à sable. Un slug historique modifié sans `format: 2` est refusé ; un candidat conforme est accepté (dry-run vert).
27. **Cas du lint** (reprise des points 17 et 21). Ajouter :
    - un historique avec une seule violation de la règle 5, qui ne produit aucune erreur bloquante ;
    - un historique en `format: 2` avec une description trop courte, qui échoue ;
    - un article en `en/` dont le slug n'est historique qu'en `fr`, sans `format: 2`, qui exige `format: 2` ;
    - `lintArticle` sur un brouillon incomplet, qui renvoie `[]` ;
    - un cas du rapport avec un slug non historique.
28. **Alias** (reprise du point 18). Un test vérifie que chaque alias de `next.config.ts` (`RENOMMAGES_JOURNAL`, `JOURNAL_LEGACY_ROUTES`) dont la cible est retirée figure dans les tables de `src/system/retired-journal.ts`.
29. **Matcher du proxy** (reprise du point 22). Un test vérifie que `config.matcher` de `src/proxy.ts` couvre `/journal`, `/fr/journal`, `/blog`, `/glossaire` et `/actualite`. Retirer `/blog/:path*` doit le faire échouer. Ajouter :
    - un slug retiré avec une barre finale, qui répond 410 ;
    - un slug conservé, qui ne répond pas 410.
30. **Spec Playwright** (reprise du point 20). `tests/conformity-journal.spec.ts` ne garde que `expect((await page.request.get(...)).status()).toBe(410)`.
31. **Cohérence des logos.** Pour tout logo de `preuves.ts`, la date écrite dans `accord.qui` (JJ/MM/AAAA) est égale à `accord.date`.
