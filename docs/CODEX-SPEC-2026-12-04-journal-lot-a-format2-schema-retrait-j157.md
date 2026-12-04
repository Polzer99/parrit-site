# Spec : Journal, lot A. Retrait de la machine J157 (on garde la recherche) et format 2 enrichi d'un schéma

Date : 04/12/2026. Niveau de risque : moyen (script de build, workflow GitHub, contenu publié inchangé).
Contexte : `~/parrit-canon/docs/inbound/BOUCLE-QUOTIDIENNE-V1.md`. Décisions de Paul du 04/12 : c'est Paul qui déclenche l'article ; la machine quotidienne J157 est retirée, seule sa recherche est gardée ; chaque article contient au moins un schéma, une image de tête et l'appel au rendez-vous ajouté par le gabarit.

Cette spec prime sur les contrats antérieurs du journal pour les points qu'elle traite. Elle ne modifie aucun texte visible du site (aucune phrase de copy n'est à écrire).

## 1. Retrait de la machine quotidienne J157

Constat : `.github/workflows/journal-quotidien.yml` est désactivé depuis le 22/11 et n'a rien publié depuis le 02/11. Sa sortie ne porte ni `format: 2`, ni `reviewedBy`, ni `question`, et il fusionne seul sa PR quand `JOURNAL_AUTOPUBLISH=1`. Cela contredit la porte du format 2, qui exige une relecture humaine nommée.

À faire :

1. Supprimer `.github/workflows/journal-quotidien.yml`.
2. Supprimer ce qui sert seulement à générer, rédiger, juger, ouvrir ou fusionner une PR, ou surveiller la cadence : `scripts/journal-machine.mjs`, `scripts/journal-machine-github.mjs`, `scripts/journal-machine-trial.mjs`, `scripts/journal-machine-verify.mjs`, `scripts/journal-sujets.mjs`, `content/plan/sujets.json`, `content/plan/journal-runs.jsonl`, ainsi que leurs tests (`tests/journal-machine*.test.mjs` qui ne testent que ces fichiers). Avant chaque suppression, vérifier par `grep -r` qu'aucun code du site, script ou test restant ne lit le fichier. Si un fichier est encore lu, le garder et le dire dans le compte rendu.
3. **Garder la recherche.** Créer `scripts/journal-recherche.mjs`, une commande autonome :
   - entrée : `--question "<question telle qu'un lecteur la tape>"` (obligatoire), `--pilier <pilier>` et `--offre <offre>` (facultatifs, valeurs de la liste existante), `--out <fichier.json>` (sinon la sortie standard) ;
   - elle réutilise le code de recherche existant (`journal-machine-research.mjs` et, de `journal-machine-gates.mjs`, `journal-machine-io.mjs`, `journal-machine-config.mjs` et `journal-machine-trace.mjs`, seulement ce dont la recherche a besoin : lecture de la source, dates lues dans la page, domaines primaires et refusés, faits chiffrés, plafond de coût, trace) ;
   - elle produit un brief JSON : `{ question, pilier, offre, date_recherche, sources: [{ title, url, date, publisher, extraits: [texte exact], faits_chiffres: [...] }], refus: [{ url, motif }], cout_usd }`. Les champs `title/url/date` suivent exactement le format des sources du format 2 ;
   - elle n'appelle **aucun** modèle de rédaction ni juge, n'écrit aucun article, ne touche ni git ni l'API GitHub, n'ouvre aucune PR ;
   - plafond de coût par défaut : 0,10 USD (`JOURNAL_COUT_MAX_USD`), arrêt propre au-delà ;
   - seul secret : `OPENROUTER_API_KEY`, lu dans l'environnement ; sans clé, message clair et code de sortie 2 ;
   - les modules gardés peuvent être renommés en `scripts/journal-recherche-*.mjs` si c'est plus clair, à condition que tout ce qui reste importé fonctionne. Le code mort qui ne sert ni la recherche, ni le site, ni un test restant est supprimé.
4. Tests de `journal-recherche.mjs` (sans réseau, `fetch` simulé) :
   - une question produit un brief avec des sources au format `title/url/date` ;
   - une source d'un domaine refusé apparaît dans `refus` ;
   - le plafond de coût atteint arrête la commande, avec code non nul et message ;
   - le module ne contient aucun appel vers `api.github.com` ni aucun `git` (test qui lit le source) ;
   - sans clé, code de sortie 2.
   Reprendre les cas utiles des anciens tests de recherche (dates lues dans la page, délais) plutôt que les perdre.
5. Le **rendu** des articles déjà publiés ne change pas. `src/system/components/JournalMachineBody.tsx`, le pied de page associé et le CSS restent tant qu'un article publié en dépend. Le test qui fige la liste des slugs publiés (25 EN, 25 FR) reste vert, sans modification de la liste.
6. `AGENTS.md` : ajouter en tête une section datée du 04/12/2026 de 5 lignes au plus. Elle dit : machine quotidienne retirée ; un article se publie seulement par `scripts/publish-journal.mjs` avec `format: 2` et `reviewedBy` ; la recherche se lance par `node scripts/journal-recherche.mjs`. Retirer ou marquer « remplacé le 04/12/2026 » les paragraphes d'`AGENTS.md` qui décrivent la publication automatique ou `JOURNAL_AUTOPUBLISH`.
7. Les variables du dépôt `JOURNAL_*` et le secret ne sont pas touchés (hors code). Le compte rendu les liste pour un nettoyage manuel.

## 2. Format 2 enrichi : schéma et image de tête

Dans `scripts/journal-lint.mjs`, pour les articles `format: 2` seulement (les articles historiques sans `format: 2` ne sont pas concernés et la règle de transition ne change pas) :

- **Règle 9, schéma.** Le corps contient au moins une image Markdown `![alt](src)` dont :
  - `src` est un SVG rangé sous `/journal/<slug>/` (ou `/journal/<translationOf>/` pour une traduction : la version FR et la version EN peuvent partager le même fichier) ;
  - `alt` fait au moins 20 signes et décrit ce que le schéma montre ;
  - le fichier existe dans `public/` (chemin `public` + `src`).
  Message d'erreur : « règle 9: au moins un schéma SVG sous /journal/<slug>/ avec un alt descriptif ».
- **Règle 10, image de tête.** `image.src` du frontmatter pointe vers un fichier qui existe dans `public/`.
- La règle 8 (alt non vide) continue de s'appliquer à toute image.
- L'appel au rendez-vous reste ajouté par le gabarit (`BookingCall`, source `journal-<slug>`) et jamais écrit dans le corps. Ajouter une règle 11 : un article `format: 2` dont le corps contient un lien vers `/rendez-vous`, `cal.com` ou `calendly` échoue, avec le message « règle 11: l'appel au rendez-vous est ajouté par le gabarit, pas dans le corps ».

Rendu : `.journal-body img` s'affiche à la largeur du texte (`max-width: 100%; height: auto; display: block`), en `loading="lazy"` pour les images du corps. Passer par un composant `img` fourni à `ReactMarkdown`, et vérifier que `JournalMachineBody` ne casse pas. Aucune couleur ni police en dur : utiliser les variables existantes du design system si un style est nécessaire.

`scripts/publish-journal.mjs` : le bac à sable de ses tests copie aussi les fichiers `public/journal/<slug>/` du candidat, pour que la règle 9 s'y applique.

Banc (`tests/journal-lint.test.mjs`) :
- un article `format: 2` complet, avec un schéma présent, passe ;
- sans schéma : échec règle 9 ;
- schéma référencé mais fichier absent : échec règle 9 ;
- schéma en PNG : échec règle 9 ;
- alt de 5 signes : échec règle 9 ;
- schéma sous le dossier d'un autre slug : échec ;
- traduction EN qui utilise le schéma de `translationOf` : passe ;
- image de tête absente de `public/` : échec règle 10 ;
- lien `/rendez-vous` dans le corps : échec règle 11 ;
- article historique sans `format: 2` et sans schéma : aucune erreur bloquante nouvelle.
Banc de `publish-journal` : un candidat conforme avec schéma est accepté en dry-run ; le même sans son fichier SVG est refusé par le lint.

## 3. Vérifications

`npm ci`, `npm run lint`, `npm run qa:claims:rev01`, `npm test`, `npm run build -- --webpack` verts. Le compte rendu donne :
- les fichiers supprimés ;
- les fichiers gardés, avec la raison ;
- la commande de recherche et un exemple de sortie simulée ;
- le nombre d'articles publiés avant et après (doit être identique) ;
- les variables `JOURNAL_*` à nettoyer à la main.

## Hors périmètre

Rédaction d'articles, schémas eux-mêmes, raccord de la chaîne (lot C), registre des jobs (fait par Claude après fusion), toute publication.

## 4. Correctif 1 après relecture de la PR #406 (obligatoire, même branche)

1. **Tests perdus sur du code gardé.** La PR supprime `tests/journal-machine-gates.test.mjs` et `tests/journal-machine-delais.test.mjs`, alors que `journal-machine-gates.mjs`, `journal-machine-io.mjs` et `journal-machine-research.mjs` restent et servent `journal-recherche.mjs`. Restaurer, dans un fichier `tests/journal-recherche-sources.test.mjs`, **tous** les cas de ces deux fichiers (et des autres fichiers supprimés) qui portent sur une fonction encore présente. Au minimum :
   - `fetchSource` : refus des URL privées, des redirections privées, de la résolution DNS privée et des domaines refusés ; redirection avec contrôle de destination, agent utilisateur et délai ; cache des sources consommées (aucune seconde lecture réseau) ; limite de taille non masquée par une annulation ;
   - `publicSourceUrl` ; `numericFacts` (décimales, milliers, pourcentages, unités, années exclues) ; `sourceFresh` (fraîcheur des usages et des études, lois datées sans limite) ;
   - `withinDeadline` (délai déjà expiré : aucune opération lancée ; rejet tardif observé) ;
   - `verifiedMaterial` : pas de matériau sans trois pages et quatre faits vérifiés ; une annotation ne justifie pas un nombre absent de la page.
   Les fixtures nécessaires (`tests/fixtures/journal-machine/…`) restent. Chaque cas restauré doit échouer si l'on retire le contrôle qu'il vise (vérifier au moins `publicSourceUrl` et la limite de taille par une mutation locale non commitée, puis le dire dans le compte rendu).
2. **Code mort.** Dans `scripts/journal-machine-gates.mjs`, supprimer les fonctions de portes d'article qui ne servent plus ni la recherche, ni le site, ni `publish-journal.mjs`, ni un test restant (a priori `articleGates`, `gateSources`, `gateStructure`, `gateAdaptation`, `gateAntiIA`, `gateParrit`, `gateTopicRepetition`, `visibleArticle`, `articleParts`, `gatePressOverlap`, `SAFE_SLUG`, `ANTI_IA` : vérifier chaque usage par recherche avant de supprimer). Supprimer ensuite les imports devenus inutiles et les fichiers de `content/plan/` qui ne sont plus lus.
3. **Brief.** Dans la sortie de `journal-recherche.mjs`, `extraits` et `faits_chiffres` ne doivent pas être deux copies du même tableau : `extraits` = les phrases exactes vérifiées dans la page (les `facts` acceptés) ; `faits_chiffres` = les nombres normalisés tirés de ces phrases par `numericFacts`. Test à l'appui.
4. **Règle 10, chemin.** `image.src` et le `src` d'un schéma doivent commencer par `/`, ne contenir ni `..` ni `\`, et résoudre à l'intérieur de `public/`. Cas du banc : `image.src: "/../package.json"`, refusé.

Vérifications identiques (section 3). Le compte rendu reprend les points 1 à 4 un par un.

## 5. Correctif 2 après relecture senior de la PR #406 (obligatoire, même branche, dernier tour)

La relecture a injecté des mutants dans le code gardé : beaucoup survivent, donc les tests ne protègent pas les contrôles qu'ils nomment. Chaque test ajouté ci-dessous doit échouer si l'on retire le contrôle visé (le vérifier par mutation locale non commitée et le dire dans le compte rendu, contrôle par contrôle).

1. **Règle 11, faux positifs.** `[^)]*cal\.com` refuse `https://www.medical.com/x` et `practical.com`. Ancrer sur l'hôte, par exemple `https?:\/\/(?:[^/)\s]+\.)?(?:cal\.com|calendly\.com)(?:[/)\s?#]|$)`, et garder la détection de `/rendez-vous` (FR et EN, lien relatif ou absolu vers parrit.ai). Banc : `https://cal.com/x` refusé, `https://calendly.com/x` refusé, `https://app.cal.com/x` refusé, `https://www.medical.com/x` accepté, `https://practical.com` accepté.
2. **Règle 9, banc honnête.** Les cas « schéma PNG » et « schéma sous un autre slug » doivent créer réellement le fichier (`public/journal/<slug>/schema.png`, `public/journal/<autre>/schema.svg`) dans le bac à sable du test, pour que l'échec vienne de l'extension et du dossier, pas de l'absence du fichier.
3. **Sources : garde-fous contre les lectures internes (SSRF).** Dans `tests/journal-recherche-sources.test.mjs` : URL avec port ; URL avec `user:pass` ; résolution DNS en 192.168.x, 172.20.x, 198.18.x, 224.x, IPv6 ULA (`fd00::1`) ; liste d'adresses vide ; redirection 307 et 308 vers un hôte privé ; six redirections successives refusées ; `fetchImpl` reçoit `redirect: "manual"` ; `local=true` accepte un domaine de la liste locale et refuse un domaine hors liste.
4. **Plafond de coût et commande.** Tests de `journal-recherche.mjs` : dépassement dès le premier appel ; cumul sous le plafond au premier appel puis dépassement au deuxième ; `usage.cost` négatif, absent ou non numérique refusé ; réponse HTTP 500 refusée ; `--out` écrit le fichier ; `--offre` invalide et drapeau répété donnent le code 2 ; `pilier` et `offre` présents dans le brief ; en-tête `Authorization: Bearer <clé>` exact.
5. **Seuils du matériau.** `verifiedMaterial` aux bornes : 2 pages et 3 faits refusés, 3 pages et 4 faits acceptés ; un doublon de page qui apporte un fait supplémentaire le conserve ; un fait sans chiffre écarté ; une clé présente dans l'environnement n'apparaît jamais dans un message d'erreur (`safeResearchError`).
6. **Motifs de refus.** Test paramétré de `sourceFailure` : une erreur par motif (`delai_depasse`, `trop_lourde`, `http_NNN`, `domaine_refuse`, délai `SIGTERM`, `UND_ERR_BODY_TIMEOUT`).
7. **Fraîcheur et chiffres.** Date de publication future refusée ; étude de 20 mois refusée ; « 2,5 milliards » vaut 2.5e9 ; une version « v3.2.1 » n'est pas un fait chiffré ; un script inline n'entre pas dans le texte visible.
8. **Code mort et contexte.** Supprimer `sourceDatePresent` (exportée, jamais importée) et tout autre export sans usage. Corriger `AI_CONTEXT.md` (ligne qui décrit encore `JOURNAL_AUTOPUBLISH`) comme `AGENTS.md`. Dans le corps d'un article `format: 2`, refuser une image dont le `src` n'est pas local (`http…`), et faire passer la vérification de chemin de la règle 10 par `publicFile` seulement (une seule fonction).

Hors périmètre de ce tour : renommer `journal-machine-*` en `journal-recherche-*` (suivi séparé).

Vérifications identiques (section 3). Le compte rendu reprend les points 1 à 8 un par un, avec pour chacun le mutant joué et son résultat.
