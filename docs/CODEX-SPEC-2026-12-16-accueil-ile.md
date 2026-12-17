# CODEX-SPEC 16/12/2026 · Nouvel accueil de parrit.ai : l'île, les usages, les réalisations

Niveau de risque : élevé (page publique, référencement, liens de réservation).

Branche `codex/accueil-ile-2026-12-16`, déjà créée depuis `origin/main`, dans ce dossier. Aucune fusion, aucun déploiement,
aucun secret. Ne pas committer : laisser les fichiers modifiés dans l'arbre de travail, la relecture s'en charge.

## 0. Ce que cette spec remplace

Décision du propriétaire du site, 16/12/2026, sur maquette vue et acceptée. Pour l'accueil français et anglais, elle remplace
tous les contrats antérieurs d'`AGENTS.md` et de `DESIGN.md` : menu « Je veux » à 17 objectifs et schéma à trois plans, ordre
des sections, photos de séance, partenaires, technologies, chiffres de presse, libellé du bouton, alignement à gauche du héros,
point final des titres, textes. Ajouter en tête d'`AGENTS.md` un paragraphe daté qui le dit.
Les tests qui figent l'ancien accueil sont réécrits pour le nouveau. Aucun seuil de contraste, d'accessibilité, de stabilité
(CLS), de débordement horizontal ni de sécurité n'est assoupli. Les contrôles sans rapport restent intacts.

## 1. Source de la composition

`docs/accueil-ile-2026-12-16/` :
- `maquette.html` : page complète et autonome. Elle fait foi pour la structure, les tailles, les couleurs, les animations, la
  version téléphone et le dessin de l'île. **Les tracés de l'île ne se redessinent pas** : mêmes coordonnées, mêmes formes.
- `TEXTES-FR.txt` et `TEXTES-EN.txt` : font foi pour les mots. Une clé par ligne, parties séparées par `|`, mots entre
  astérisques = mots colorés. Reprendre mot pour mot, ne rien inventer. Si la maquette et `TEXTES-FR.txt` diffèrent, le fichier
  de textes gagne (le titre du rendez-vous, par exemple, ne porte plus de nom de personne).
Les composants, jetons et conventions du dépôt font foi pour le code : React, pas de HTML injecté d'un bloc, pas de base64 ;
les images et polices viennent de `public/`, les couleurs des jetons Brand OS existants.

## 2. Fichiers à ne pas toucher (chantiers parallèles)

`src/system/pages/layout.tsx`, `src/system/components/AnalyticsInit.tsx`, `src/lib/analytics.ts`, `package.json`,
`package-lock.json`, `src/app/api/interet/route.ts`, `src/lib/server/interets.ts`, `src/system/components/QuickCapture.tsx`.
Si l'en-tête ou le pied commun doit changer pour l'accueil, le faire par un composant propre à l'accueil, sans toucher aux autres pages.

## 3. Sections, dans cet ordre

1. Ouverture canard : titre (H1), ligne, un bouton, île. Toute la carte tient dans le premier écran, jamais coupée.
   Six étapes animées une fois, puis arrêt ; barre d'étapes cliquable. Chaque lieu et chaque îlot répond à la souris, au doigt et
   au clavier : l'îlot se soulève, son nom passe sur fond rose, son bateau accélère, sa phrase remplace la légende ; en quittant,
   la légende de l'étape revient. Îlots qui flottent doucement, bateaux qui naviguent sans monter sur la terre.
2. Bandeau canard des logos, d'une seule teinte, qui défile : SNCF, Clevery, Joone, Forexpert, Laparra. Pas de Carte Noire.
3. « Je veux » : dix cartes en ruban courbe (souris, doigt, flèches, boutons), note disant que les exemples sont fictifs.
4. Réalisations : cinq clients au défilement. SNCF toujours avec la mention d'Arkel dans le texte.
5. Schéma à trois étages au défilement.
6. Phrase de cible, puis phrase de terrain révélée mot à mot.
7. Parcours en cinq étapes.
8. « Vos équipes décident de chaque envoi ».
9. Presse : une liste de données typée dans un seul fichier (titre, média, date ISO, lien), triée par date ; l'accueil affiche les
   cinq plus récents. Reprendre les entrées de la maquette telles quelles.
10. Rendez-vous, ancre `contact` : titre, puis le vrai calendrier existant (`GoalBooking` / `ParritCalInline`) à la place de
    l'agenda factice de la maquette, dans la même carte claire. Aucun créneau factice ne subsiste.
11. Questions : les huit questions, première ouverte, et leur `FAQPage` en données structurées, construite depuis les mêmes textes.
12. Fin canard : accroche, grand bouton, liens du pied, nom en très grand.

Fonds qui changent au défilement, comme dans la maquette. Mots colorés selon le fond : canard sur clair, rose pâle sur canard,
rose vif ou vert d'eau sur encre. Aucune couleur nouvelle, ni dégradé ni ombre, aucune photo.

## 4. À préserver

- Toutes les adresses, balises canoniques, `hreflang`, plan du site, données structurées de la personne et de l'organisation.
- Les anciennes ancres restent atteignables (`offres`/`offers`, `parcours`/`path`, `partenaires`/`team`, `terrain`, `references`,
  `technologies`, `mesures`, `contact`, `reservation`, `questions`, `en-production`, `in-production`, `services`, `ce-qui-change`,
  `what-changes`) : repères vides placés sur la section la plus proche.
- Réservation : tous les boutons passent par `AppointmentLink`, sources existantes `rdv-nav`, `accueil-hero`, `rdv-parcours`, plus
  `rdv-fin` ; paramètres `utm_*` conservés ; déclarer ce qui manque dans `src/lib/registry/cta.ts`.
- Le formulaire `QuickCapture` ne figure plus sur l'accueil ; le composant et ses autres usages ne bougent pas.

## 5. Métadonnées

- FR : titre « Parrit.ai · Logiciels sur mesure et agents d'IA pour les PME », description = texte `LIGNE`.
- EN : titre « Parrit.ai · Bespoke software and AI agents for SMEs », description = texte `LIGNE`.
- « Tourcoing et Paris » disparaît du titre, de la description et de la présence annoncée dans `llms`. Les mentions légales
  (adresse du siège) ne changent pas.

## 6. Photos de séance

`SessionPhotos.tsx`, les trois familles d'images `formation-equipes`, `atelier-outils`, `intervention-dirigeants` de
`public/photos/session/`, leurs styles, leurs entrées de `SOURCES.md` et leurs tests sortent du dépôt. Vérifier qu'aucune autre page ne les appelle.

## 7. Code mort

Retirer les composants, styles, textes et tests que seul l'ancien accueil utilisait, après recherche de leurs autres usages.
Ne rien retirer dont on n'est pas sûr : le signaler.

## 8. Exigences

- Tout le texte est dans le HTML initial et lisible sans JavaScript ; sans script, les dix cartes, les cinq clients et les trois étages se lisent.
- `prefers-reduced-motion` : aucun mouvement, aucune section haute vide, tout le contenu visible.
- Contraste AA, navigation au clavier, focus visible, cibles d'au moins 44 px sur téléphone (hors lieux de la carte, qui ont la barre d'étapes).
- Boucle d'animation arrêtée quand l'île n'est pas à l'écran. CLS inférieur au seuil du dépôt.
- 390, 768, 1024, 1440 et 1920 px : aucun débordement horizontal, carte entière.
- L'anglais suit la même mise en page, sans titre qui déborde.

## 9. Contrôles à lancer

`npm ci` si besoin, `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`, puis les specs Playwright de
`qa:network:rev01` qui touchent l'accueil. Écrire `tests/accueil-ile.spec.ts` : ordre des sections, textes exacts FR et EN,
survol et clavier d'un îlot, carte entière aux cinq largeurs, vrai calendrier présent et agenda factice absent, anciennes ancres,
absence des photos de séance et de « Tourcoing et Paris » dans le titre, mode sans mouvement, page sans JavaScript.

Compte rendu final : fichiers changés, commandes lancées avec leur résultat exact, tests réécrits et pourquoi, ce qui reste ouvert.
Ne jamais annoncer un contrôle non lancé.

## 10. Reprise du 16/12 au soir : transposition fidèle (prime sur les sections 1 à 9 en cas d'écart)

La première livraison est refusée à la relecture. Constats : île redessinée en formes simplifiées, réponses de la FAQ et textes
anglais raccourcis, boutons du ruban sans effet, aucune animation au défilement, anciennes ancres posées sur une seule section,
cinq fichiers de tests supprimés avec leurs protections.

À garder de cette livraison : `home.tsx`, `llms`, retrait des photos, `AppointmentLink`, `home-press.ts` (à vérifier contre la
source), paragraphe d'`AGENTS.md`. À réécrire : `HomeIsland.tsx`, ses styles et ses tests.

**Méthode imposée : transposer, ne pas recomposer.**
- `docs/accueil-ile-2026-12-16/source/page.html` est la maquette sans ses données binaires : styles, structure et script complets,
  lisibles en entier. Chaque section, chaque classe, chaque règle et chaque comportement passe dans le site.
- `@@ILE@@` = `source/ile.svg`, `@@CSSILE@@` = `source/ile.css`. Les autres repères sont les polices (déjà dans `public/fonts`) et les
  logos (`public/clients` : blanc cassé à fond transparent dans le bandeau, version sombre dans les réalisations ; s'il manque un
  fichier, le dériver par masque CSS, sans cadre ni fond blanc).
- `textes.json` contient les 85 clés FR et EN, déjà découpées. Les textes sont lus depuis un module typé généré de ce fichier ;
  aucune phrase n'est retapée ni raccourcie. Les 85 clés servent toutes, dans les deux langues.
- L'île : le contenu de `source/ile.svg` est rendu côté serveur, tracés à l'identique, depuis un module de données du dépôt.
- Le script de la maquette devient un module client TypeScript sans `any`, `monter(racine)`, qui rend une fonction de nettoyage
  (écouteurs, minuteurs, observateurs, boucle). Les textes et le balisage viennent du serveur ; le module ne fait qu'animer.
  Découpage attendu : un composant serveur par section, un module client, une feuille de style limitée à `.island-home`.
- Anciennes ancres, chacune sur sa section : `references`, `partenaires`, `team`, `terrain` → réalisations ; `offres`, `offers`,
  `services`, `technologies`, `en-production`, `in-production`, `ce-qui-change`, `what-changes` → schéma à trois étages ;
  `parcours`, `path` → parcours ; `mesures` → presse ; `contact`, `reservation` → calendrier ; `questions` → questions.
- L'accueil n'affiche qu'une barre et qu'un pied ; la bascule de langue reste présente et utilisable.
- Tests supprimés : lire chacun par `git show origin/main:tests/<nom>` ; reporter dans les nouveaux tests toute protection encore
  valable (attribution et `utm_*`, FAQPage, données structurées, clients autorisés, absence de prix, accessibilité, aucun nom de
  personne dans l'invitation au rendez-vous). Lister dans le compte rendu chaque test supprimé, ce qu'il protégeait, et où c'est
  repris ou pourquoi c'est devenu sans objet.
- Test de fidélité : tous les attributs `d` de `source/ile.svg` et les 85 clés de `textes.json` se retrouvent dans le HTML serveur
  (astérisques retirés, entités décodées), en FR et en EN.

Dans le bac à sable : construire avec `npx next build --webpack`, jamais Turbopack (blocage constaté). Playwright n'y démarre pas :
écrire les specs sans prétendre les avoir lancées ; la relecture les exécute sur l'hôte et compare chaque section à la maquette.

## 11. Retouches après comparaison visuelle sur l'hôte (Chrome, 1440 et 390 px)

La transposition est acceptée dans sa structure. Écarts à corriger, cause constatée entre parenthèses :
1. Les fonds ne changent pas au défilement : « Je veux » et presse doivent passer en sauge, la phrase de terrain et le parcours en
   encre. Seule la barre change. (`single-page.css`, lignes 13 à 24 : restes `.island-*` de la première livraison qui imposent un
   fond clair ; les supprimer en entier, avec toute règle `.island-*` qui n'a plus d'élément.)
2. Les réalisations et le schéma ne restent pas fixés pendant le défilement, l'écran se vide. (`main.island-home` a
   `overflow-y: hidden`, ce qui annule `position: sticky` ; utiliser `overflow-x: clip` seul, sans `overflow: hidden`.)
3. Les mots colorés animés sortent en petites capitales techniques : « vos locaux », « vos outils », « Vos équipes ». (La classe `k` de
   la maquette rencontre la classe globale `.k` du site ; la renommer, et vérifier chaque classe courte de la maquette contre les
   styles globaux : `k`, `s`, `ti`, `on`, `cal`, `btn`, `fin`, `eq`, `man`.) Aucun `span.word` vide.
4. Les noms des lieux de l'île (Votre pilotage, Adoption, Audit, Fondations, Agents, Logiciel) ne s'affichent pas, seul le lieu actif
   se voit. Dans la maquette, tous sont visibles en permanence sur fond blanc, et le lieu actif passe en rose.
5. Réalisations : le logo doit être sur son carré blanc, comme dans la maquette, jamais noir sur canard.
6. Bouton : même flèche et même largeur que dans la maquette, y compris sur téléphone (largeur du contenu, pas pleine largeur).
7. Sur téléphone, la bascule de langue passe sur le logo : la masquer dans la barre sous 820 px, elle reste dans le pied.
8. Titres des cartes « Je veux » : première lettre en majuscule à l'affichage (CSS `::first-letter`), sans changer les textes.
9. Calendrier : thème clair dans la carte claire de l'accueil. Exception à la section 2 : `CalInline.tsx` reçoit une propriété facultative
   `theme?: "dark" | "light"`, « dark » par défaut, transmise à `calUiOptions` et à `config` ; jetons clairs issus du Brand OS ; la page
   de rendez-vous ne change pas. Le cadre ne montre aucun fond sombre, y compris pendant le chargement, et la carte ne s'allonge pas
   en une colonne de créneaux sur 2 000 px : hauteur limitée avec défilement interne.
10. `package.json`, exception à la section 2 pour la seule ligne `qa:network:rev01` : ajouter `tests/accueil-ile.spec.ts`. Les specs
    Playwright de l'ancien accueil (`accueil-epure`, `home-visual-layers`, `parcours-accueil`, `single-page`, et les parties accueil de
    `intentions`, `stabilite`, `coherence-visuelle`, `aeration`, `passe-site`) sont mises à jour ou retirées avec leur raison ;
    les contrôles de stabilité (CLS), de contraste et de débordement couvrent le nouvel accueil aux mêmes seuils.
11. `style-site.test.mjs` sort l'accueil entier de deux contrôles. Réduire l'exception : pour la ponctuation, seuls les titres `h1`/`h2`,
    les étapes et les cartes de la maquette sont exemptés ; pour le bouton, vérifier que tous portent `BOUTON` ou le libellé court du menu.
Mêmes règles de fin : ne rien committer, `npx next build --webpack`, `npm test`, lint, types, `qa:brand:rev01`, compte rendu exact.

## 12. Derniers écarts (deuxième comparaison, Chrome, 1440 et 390 px)

1. Téléphone : le bouton du haut couvre le logo et le bouton d'action prend toute la largeur. (La règle globale sous 760 px
   `main .rev-button:not([type="submit"]){width:100%}` est plus spécifique que `.island-home .btn{width:max-content}` ; rendre la règle
   de l'accueil plus spécifique, sans toucher la règle globale.)
2. Sur fond encre, les mots colorés des titres (« vos outils », « vos logiciels » sur téléphone) restent canard, illisibles. (Transposer
   la ligne 139 de la maquette : `[data-r=ink] em, [data-r=ink] .k` en rose, ici `.island-accent-word`.) Le test de contraste doit
   mesurer aussi ces mots, une fois le fond de la section actif.
3. Noms des petits îlots : au repos, texte bleu pâle sur fond transparent ; au survol, encre sur rose. Sur téléphone, les noms se
   comportent comme dans la maquette. (Lignes 160 à 163 de la maquette, à transposer avec la même spécificité.)
4. Schéma, troisième étage : les traits de texte des écrans et les points ne s'affichent pas. (Comparer les classes et les styles de
   trait de ce dessin avec la maquette.)
5. Bouton : flèche aussi courte et même espacement que dans la maquette (`BrandConnector` réduit à cette taille, pas de vide ajouté).
Contrôle ajouté à `accueil-ile.spec.ts` : à 390 px, le bouton du haut ne recouvre pas le logo et la largeur des boutons reste celle du texte.

## 13. Batterie navigateur sur l'hôte : 316 réussis, 42 échecs (serveur du worktree)

A. Défauts du produit à corriger dans la page :
1. Contraste. Chaque texte atteint 4,5:1 (3:1 à partir de 24 px, ou 18,66 px en 600) quand sa section est active, opacité comprise :
   `.s` sur canard (4,16 mesuré), textes atténués des listes fixées (`#etages li`, `.noms li`), mots colorés sur encre (2,35),
   compléments rose. Rapprocher les valeurs de la maquette par les jetons Brand OS ; seul le point du logo est exempté (logotype).
   Deux sections voisines visibles ensemble pendant un changement de fond restent lisibles : chaque section porte sa propre
   couleur de texte et de fond si le changement global ne le garantit pas.
2. Bascule de langue : la barre et le pied de l'accueil réutilisent `LanguageLink` (cookie `parrit_locale`, fragment traduit, `lang` à jour).
3. Largeur des boutons sur téléphone : voir 12.1.

B. Contrôles à mettre au contrat du nouvel accueil, sans baisser un seuil et sans sortir `/` et `/fr` de la liste des pages :
- `accueil-ile.spec.ts` : l'en-tête et le pied communs sont deux éléments, vérifier chacun masqué ; attendre la fin de la transition de
  fond avant de lire une couleur (attente sur la valeur, pas de délai fixe) ; contraste mesuré section par section, opacité composée.
- `audit-readability`, `doctrine-visible`, `conformity-i18n`, `brand-os.spec` : remplacer les sélecteurs de l'ancien accueil (menu mobile,
  `.contact-fallback`, `.cmdbar`, nombre de sections) par ceux du nouveau ; source `rdv-fin` admise ; contraste par section active.
  Le parcours « réservation après capture » n'a plus lieu sur l'accueil : si `QuickCapture` ne sert plus nulle part, le dire dans le compte
  rendu et garder son test unitaire, ne pas supprimer le composant.
- `aeration.spec` : la mesure du texte d'accent sur fond sombre doit trouver une page qui en porte ; l'accueil en est une.
- `anti-slop-copy.spec` : le mot « fictifs » / « fictional » est autorisé dans la seule note des exemples (`NOTE`), par comparaison exacte.
- `intentions.spec` « off-home appointment en 1440 » : une requête vers `app.cal.com/embed/embed.js` a échappé à la simulation. Vérifier si
  le chargement vient d'une course entre navigation et interception ; corriger la cause, ne pas élargir la liste autorisée.
Pour lancer les specs sur l'hôte, la relecture utilise `QA_BASE_URL=http://127.0.0.1:3377` : aucune adresse écrite en dur.

## 14. Dernier tour (hôte : 341 réussis, 17 échecs ; comparaison visuelle acceptée)

Page :
1. Interligne : les textes courants de moins de 24 px (cartes « Je veux », descriptions des clients) passent à 1,45 au moins, en FR et EN,
   sans débordement des cartes. Les deux phrases d'affichage (`.cib`, `.dit`) gardent l'interligne de la maquette.
2. Bouton : le vide à droite de la flèche vient de `gap: var(--brand-s2)` de `.rev-button`, ajouté aux marges propres de la maquette ;
   `gap: 0` pour les boutons de l'accueil. À 1440 px, le bouton du héros fait la largeur de la maquette à 4 px près.

Tests (aucun seuil baissé) :
3. `accueil-ile` : 16 lieux interactifs, pas 17. Le lieu actif n'existe qu'à partir de l'étape 1 : activer une étape avant de le mesurer.
   Les îlots se désignent par un repère stable (`data-z` ou nom), jamais par `:not(.vif)`, que le survol rend faux.
4. `accueil-ile`, section `eq` à 1440 px : placer la section selon la même règle que `HomeIslandClient` choisit le registre actif.
5. `audit-readability` : la règle d'interligne s'applique aux textes de moins de 24 px sur l'accueil ; au-dessus, c'est de l'affichage.
6. `anti-slop-copy` : sur l'accueil seulement, retirer avant contrôle les valeurs exactes `CIBLE` (montant de chiffre d'affaires, pas un
   prix) et les réponses de FAQ qui contiennent « à partir de vos documents », lues dans `HOME_ISLAND_TEXTS`, y compris dans les données
   structurées. Toute autre mention de prix, de durée ou de « € » reste refusée.
Mêmes contrôles de fin, rien de committé.

## 15. Finition (hôte : 347 réussis, 11 échecs)

Page :
1. Boutons de l'accueil : le rembourrage global (`.exec` : 22 × 36 px) s'ajoute aux marges de la flèche. Mesuré à 1440 px sur le héros :
   maquette 277 px, page 309 px. Rembourrage vertical 0 et droit 0 pour les boutons à flèche ; texte à 24 px du bord gauche, flèche à 22 px
   du bord droit (fin de page : 32 et 30 px). Cible : 277 px à 4 px près. Les hauteurs ne changent pas.

Tests :
2. Données structurées : il y a trois scripts JSON-LD. Vérifier qu'exactement un porte `FAQPage`.
3. Noms de lieux : la couleur du lieu actif a une transition ; attendre (`expect.poll`) que l'actif diffère des autres avant de comparer.
4. Îlots : `data-z="2"` est un LIEU, pas un îlot. `HomeIslandClient` pose `data-ilot="<nom>"` sur chaque îlot (groupe qui reçoit `.isle`
   sans `data-z`) ; le test vise `[data-ilot]`.
5. Contraste à 390 px (EN, 1,01 sur `h3` et `p.s`) : texte de « étages » mesuré pendant son fondu. Avant la mesure, attendre la fin des
   animations et transitions finies (`document.getAnimations()`, hors boucles infinies). Ne pas exclure ces textes.
6. `anti-slop-copy`, accueil seulement, valeurs exactes lues dans `HOME_ISLAND_TEXTS` : ajouter l'exemple « Facture 883 : écart de 40 € »
   (EN équivalent) et l'îlot Réunions « À partir de vos échanges, … ». Le reste de l'interdiction tient.
Mêmes contrôles de fin, rien de committé.

## 16. Quatre assertions fausses dans `tests/accueil-ile.spec.ts` (hôte : 350 réussis, 8 échecs ; page vérifiée conforme)

Aucun fichier de `src/` ne change. Comportements mesurés dans la page servie :
1. `FAQPage` : `filter({ hasText })` ne lit pas le contenu d'un `<script>`. Lire `mainEntity` dans le JSON déjà analysé (tableau de 8 questions).
2. `.ring article h3` : la majuscule est portée par `::first-letter`. Lire `getComputedStyle(h3, "::first-letter").textTransform`.
3. Îlot Réunions, couleur au repos : la sonde est posée dans `document.body`, où `--home-pale` n'existe pas. La poser dans
   `main.island-home` (valeur servie : `rgb(213, 234, 239)`).
   Survol : le groupe flotte en continu, `hover()` n'aboutit jamais et `force` vise le centre du groupe, parfois l'eau. Déplacer la souris
   (`page.mouse.move`) au centre de la boîte de `.terre`, puis attendre `.vif`, l'opacité 1 du fond du nom et une transformation de `.lev`
   différente de l'identité. Contrôler ainsi les neuf îlots, pas un seul : c'est la demande de Paul.
4. Calendrier : le défilement est porté par `.cal-inline-container` (hauteur visible 576, contenu 1200), pas par `.cal-embed-stage`.
   Mesurer `scrollHeight > clientHeight` sur ce conteneur, vérifier que le bas du cadre devient atteignable en défilant.
Mêmes contrôles de fin, rien de committé.

## 17. Deux dernières assertions (hôte : 355 réussis, 3 échecs), aucun fichier de `src/`

1. `#contact .cal-loading` disparaît dès que le calendrier est prêt : le contrôle de sa couleur échoue selon la vitesse. Le retirer ; le
   fond blanc reste contrôlé sur `.cal-embed-stage`.
2. Contraste à 390 px (FR) : une section plus courte que la moitié de l'écran (`.cib`) cède le registre à la suivante avant d'être à
   60 %. Pour toute section dont la hauteur est inférieure à la moitié de l'écran, à toutes les largeurs, employer le placement déjà écrit
   pour `.eq` (sommet juste avant la moitié) ; les autres gardent le placement actuel. Supprimer le cas particulier `.eq`.
Puis remettre à l'état de `origin/main` les six captures `.codex-handoffs/brand-os-p1/after/*.png`, réécrites par les tests.
Mêmes contrôles de fin, rien de committé.

## 18. Constats de la relecture indépendante

A. Page, à corriger
1. Attribution. L'ancien accueil passait toujours une `source` au calendrier ; le nouveau ne transmet que celle de l'adresse d'arrivée.
   Le calendrier reçoit `accueil-hero` par défaut, puis la `source` du dernier bouton cliqué (`rdv-nav`, `accueil-hero`, `rdv-parcours`,
   `rdv-fin`) si le clic précède son chargement ; après chargement, ne pas le recharger si le visiteur a commencé. `utm_*` inchangés.
   Contrôle : l'adresse de l'iframe porte la bonne `metadata[source]`, pas seulement l'adresse de la page.
2. Sans JavaScript : les états masqués ou empilés ne valent que sous `.island-home.js`. Sans script, à 1440 et 390 px, les dix usages
   (une seule copie), les cinq clients avec logo et phrase, les trois étages et les titres se lisent sans superposition ; pas de hauteur
   fixe de 300 svh. Contrôle par visibilité réelle (`toBeVisible`, boîtes qui ne se recouvrent pas), plus par comptage.
3. Mouvement réduit : aucune boucle `requestAnimationFrame` ; les points des routes fines sont posés une fois. Écouter le changement de
   préférence (démonter puis remonter). Contrôle : deux lectures à 1 s d'écart identiques en mode réduit, différentes en mode normal.
4. Boucles : un identifiant de rAF par boucle, annulé avant relance ; lire la dernière entrée de l'observateur.
5. Performance, sans changement visible : `getTotalLength` mis en cache ; bornes des routes des bateaux calculées à la génération ou
   différées après le premier affichage ; défilement : lectures puis écritures, `wires` réécrit seulement si ses valeurs changent,
   sections hors écran ignorées, `resize` par la même file ; barre d'étapes en `transform`. Le client ne reçoit que les textes de sa
   langue dont il se sert. Retirer `HOME_ISLAND_PATHS` et les types générés sans usage.
6. Les 30 copies des cartes et les copies du bandeau sont ajoutées par le module, pas par le serveur.
7. Îlots rendus par le serveur (nom et phrase accessibles sans script) ; supprimer `.island-server-copy`.
8. `home-press.ts` : toutes les entrées de la source, tri par date, cinq affichées ; lien du 10/09 en `donnees-ia/` ; « réservé aux
   abonnés » devient « subscribers only » en anglais.
9. `llms.txt` : positionnement, ordre des sections et huit questions lus dans `HOME_ISLAND_TEXTS` ; test d'égalité avec la FAQ de la page.
10. Remplacement de libellés dans le SVG par une fonction, pas par une chaîne. Test : le SVG injecté ne contient ni `<script`, ni
    gestionnaire `on…=`, ni `foreignObject`, ni `javascript:`, ni `href`.
11. `AppointmentLink` : type `source` restreint aux sources connues.

B. Code mort : supprimer les composants et modules sans consommateur (`HomeGoals`, `home-goals`, `HomeEvidence`, `HomeAnchorRedirect`,
   `SectionEntrance`, `TechnologyBand`, `PathWalker`, parties mortes de `PublicEvidence`, `home-layers` une fois le point 9 fait) et les
   règles CSS `.single-page …` sans nœud. Garder `QuickCapture` et sa route (chantier parallèle). Vérifier chaque usage avant retrait.
   `HomeIslandClient` : une fonction par comportement, une instruction par ligne.

C. Garanties à rétablir (ancien contenu : `git show origin/main:tests/<fichier>`)
1. `stabilite.spec.ts`, adapté au nouvel accueil, dans `qa:network:rev01` : General Sans au premier affichage, titre stable pendant des
   polices lentes (1 px, CLS 0,01, mesuré avant `fonts.ready`), page stable à 1440, 1280, 800 et 390 px, calendrier redimensionné 1 500 ms
   plus tard.
2. De l'ancien `single-page.spec.ts`, ce qui ne dépend pas de l'ancien accueil : redirections 308 en un saut avec `source` et `utm_*`,
   auto-contrôle du blocage réseau, `/legal` et 404 sans JavaScript, chaque adresse du plan du site répond 200.
3. Anciennes ancres : ouvrir `/fr?source=x&utm_campaign=y#ce-qui-change` et les autres amène la section à l'écran, paramètres gardés.
4. `aeration.spec` : l'accueil repasse dans l'audit générique ; chaque exemption est nommée, avec sa raison, élément par élément.
5. Interception du calendrier : vérifier l'hôte `app.cal.com` et le chemin attendu.
6. `brand-conformity-check` : liste blanche des couleurs présentes dans l'île au lieu d'une exemption du fichier ; palette retirée
   toujours refusée.
7. Données générées : régénérer en mémoire et comparer au fichier déposé.

D. Textes (relecture Astra 6.3). Reporter mot pour mot dans `TEXTES-FR.txt`, `TEXTES-EN.txt`, `textes.json`, puis régénérer.
FR :
- « Les commandes reçues par courriel sont prêtes à saisir. » → « L’outil reprend les articles et les quantités du courriel. Vous confirmez la commande. »
- « Vous retrouvez ensemble les factures à comparer. » → « Vous voyez les écarts entre les factures et les achats correspondants. »
- « Vous disposez de toutes les informations utiles pour chaque livraison. » → « Vous voyez quelles commandes sont prêtes et lesquelles restent à vérifier avant le départ. »
- « Nous adaptons vos logiciels au travail de vos équipes dans les PME de 10 à 90 millions d’euros de chiffre d’affaires. » → « Nous travaillons avec des PME qui réalisent entre 10 et 90 millions d’euros de chiffre d’affaires. Nous adaptons *leurs logiciels* à la façon dont leurs équipes travaillent. »
- « Nous estimons le gain possible par idée » → « Nous estimons ce que chaque changement peut vous faire gagner »
- « Chaque action garde une trace. L’agent reçoit seulement les accès nécessaires, commence par lire et peut perdre son accès à tout moment. » → « Le logiciel enregistre chaque action. Au départ, l’agent peut seulement consulter les données nécessaires. Vous pouvez lui retirer ses accès à tout moment. »
EN :
- « Orders received by email are ready to enter into your system. » → « The software extracts the items and quantities from the email. You confirm the order. »
- « You’ll find the invoices you need to compare side by side. » → « You can see where invoices differ from the corresponding purchases. »
- « You have all the information you need for each delivery. » → « You can see which orders are ready and which still need checking before dispatch. »
La phrase de fin ne change pas. Les cartes restent sans débordement à 390 et 1440 px.

Le rendu avec JavaScript reste identique à la maquette. Compte rendu : une ligne par point, fait ou non fait avec la raison. Rien de committé.

## 19. Après la section 18 : mesures dans Chrome

1. **Flash du repli.** Avant le module, tout visiteur voit la mise en page sans script : à 390 et 800 px la liste des îlots occupe 846 px entre la
   carte et la légende, puis disparaît (légende de 1659 à 813 px, CLS 0,033). Toute mise en page « sans script » (liste des îlots, cartes en
   grille, clients en colonnes, étages empilés, hauteurs des scènes) passe sous `@media (scripting: none)`. La mise en page avec script est
   celle du premier affichage, avant même la classe `.js` : mêmes hauteurs de sections avant et après le module, à 390, 800 et 1440 px. `.js`
   ne commande plus que les états animés. Hors `scripting: none`, la liste reste lisible par un lecteur d'écran, hors du flux.
2. **Île au téléphone** (820 px et moins). Les étiquettes au repos mesurent 5,5 px à l'écran. Comme dans la maquette, elles sont masquées au
   repos ; seule l'étiquette active s'affiche, au moins 13 px à l'écran, entière dans le cadre à 360, 390 et 800 px. La légende donne le nom et la phrase.
3. **Clients au téléphone.** Reprendre l'ordre de la maquette : titre, noms sur toute la largeur (rangée 2), puis logo à gauche et phrase à
   droite (rangée 3). Aujourd'hui le logo est en rangée 2 à droite et la phrase seule dessous. Contrôle par positions.
4. **Contraste.** `#etages li` au repos a une opacité de 0,72 sur `--home-muted` : 3,34:1. Retirer l'opacité, distinguer l'état actif par la couleur et
   le trait ; au moins 4,5:1 partout.
5. **Texte de 15 px** (navigation, langues, bouton de navigation, pied de page) : 16 px. Étiquettes de l'île au grand écran : au moins 16 px à l'écran à 1440 px.
6. **Audit d'aération.** Exemptions permises, par sélecteur et avec la raison : point coloré du logo (élément de logotype) ; logo géant
   décoratif du pied contre ses voisins ; textes hors flux réservés aux lecteurs d'écran ; en-tête fixe au-dessus du contenu qui défile ;
   éléments superposés d'une scène dont un seul est visible (opacité 0) ; copies `aria-hidden`. Échelle typographique : liste fermée des tailles
   de l'accueil, par élément. Un vrai recouvrement de textes visibles reste un échec.
7. **Attribution** (`accueil-ile.spec.ts:91`) : le sélecteur vise trois liens ; prendre le lien visible. Les quatre sources restent contrôlées.
8. La hauteur de la flèche et la longueur du bouton restent celles de la maquette (flèche aujourd'hui plus courte et plus épaisse).

Le rendu à 1440 px ne change pas, hors points 4 et 5.

## 20. Après la section 19 : 397 contrôles verts sur 410, mesures dans Chrome

1. **Étiquette coupée.** À 390 px, l'étiquette active « Rencontre » va de -24 à 82 px, à 360 px de -22 à 76 px. Toute étiquette active reste
   entière dans l'écran avec 8 px de marge, à 360, 390, 800 et 1440 px : borner sa position dans le module après l'agrandissement, pas par un
   réglage propre à un lieu. Taille affichée : 13 à 14 px (aujourd'hui 17,6 px). Le contrôle lit la taille de police calculée multipliée
   par l'échelle de `getScreenCTM()`, pas la hauteur de boîte, et borne sur la fenêtre. Il couvre aussi le film automatique, sans focus.
2. **Mouvement réduit au téléphone.** À 390 px, `#clients` superpose titre, noms et phrases : les rangées fixes de la mise en page animée
   restent actives. En mouvement réduit, à 820 px et moins, cinq blocs à la suite : nom, logo, phrase. Aucune superposition, aucune hauteur
   fixe. Même vérification pour `#etages` et les cartes.
3. **Écrans bas** (844 × 390, 1280 × 600, 360 × 640). Les scènes collantes coupent leur contenu. Sous 620 px de hauteur, `#clients` et
   `#etages` prennent la même mise en page que le mouvement réduit (contenu à la suite, non collant). Entre 620 et 760 px, le titre ne passe
   pas sous l'en-tête et le logo n'est pas coupé.
4. **Étages à 800 × 1100.** Le dessin dépasse sous le titre et son haut est coupé. Il tient entier entre le titre et la liste, à toute largeur.
5. **Calendrier.** À l'annonce de hauteur, l'iframe passe de 720 à la hauteur reçue et se recentre : elle se déplace (CLS 0,027 à 800 px).
   L'aligner en haut du cadre ; le cadre garde sa hauteur.
6. **Flèche du bouton.** Reprendre le dessin de la maquette : flèche fine (trait 1,5 px, pointe ouverte), 16 px de large, 24 px de
   marge à droite au moins. Largeur du bouton du héros : 277 px à 2 px près.
7. **Contrôles à aligner** sur la section 19, point 5 : `audit-readability.spec.ts` attend encore 15 px pour le bouton de navigation ; attendu 16 px.
8. **Aération.** Un texte rogné par un ancêtre `overflow: hidden` se mesure par sa partie visible, pas par sa boîte entière.

Ajouter un contrôle des deux scènes (contenu entier, sans recouvrement) à 360 × 640, 390 × 664, 390 × 844, 800 × 1100, 844 × 390 et 1280 × 600, avec
et sans mouvement réduit. Le rendu à 1440 × 900 ne change pas, hors point 6.

## 21. Derniers écarts (433 contrôles verts sur 438)

1. `accueil-ile.spec.ts`, « chaque étiquette active… à 1440px » : au grand écran, les seize étiquettes restent visibles au repos. L'attente « une seule
   visible » ne vaut qu'à 820 px et moins ; à 1440 px, vérifier que l'étiquette de la zone active porte le fond actif, seule de son espèce.
2. Bouton du héros : 273,5 px en français à 1440 px ; 277 px à 2 px près. Corriger la page, pas le contrôle.
3. « CLS et contraste » : le défilement amène le milieu de chaque section au milieu de la fenêtre (la section cible mesure 475 px et
   l'ancien calcul visait la suivante).
4. Phrases des clients en mouvement réduit au téléphone : 17 px, comme en mouvement normal.
5. `#etages` à 800 × 1100 : l'amplitude d'arrivée des étages 2 et 3 est bornée pour que le dessin ne touche jamais le titre (8 px au moins).

## 22. Noms de l'île dégagés au grand écran

Constat à 1440 × 900 : le pont traverse la fin de « Votre entreprise » ; un bateau et sa route touchent le « R » de « Réunions » ; la route des
factures passe sur le « s » d'« Agents » ; celle des devis et des stocks frôlent leurs noms.

1. Les étiquettes se dessinent au-dessus des routes, des points, des bateaux et du pont, en français et en anglais.
2. Au repos, le rectangle de chaque nom ne coupe ni le pont, ni un bateau à aucun moment de son trajet, ni une autre étiquette, ni un bâtiment.
   Décaler le nom (à gauche pour « Votre entreprise », à droite pour « Réunions »), ou raccourcir le trajet du bateau près du nom. Les îlots,
   l'île, le pont et les routes ne bougent pas.
3. Contrôle à 1024, 1440 et 1920 px, FR et EN : intersections vides entre les rectangles des noms et des points échantillonnés sur
   le pont et les trajets des bateaux (4 px de marge), et entre les noms.
Rien d'autre ne change. Sur téléphone, comportement de la section 20.

## 23. Contrôle des allégations et second tour de relecture

1. `npm run qa:claims:rev01` refuse deux réponses. Reporter dans `TEXTES-FR.txt` et `textes.json`, puis régénérer ; la règle ne change pas :
   - « Cette discussion vous appartient et gagne à être menée tôt avec vos équipes. » → « À vous de mener tôt cette discussion avec vos équipes. »
   - « Selon le projet et votre choix, le contrat précise ce qui vous appartient, la documentation remise et les conditions de reprise par un autre prestataire. » → « Selon votre projet et votre choix, le contrat précise qui reçoit le code, la documentation remise et la reprise par un autre prestataire. »
   Ajouter `npm run qa:claims:rev01` et `npm run test:brand-os` aux contrôles finaux.
2. **Source d'arrivée.** Une `source` valide au sens de `booking.ts` (par exemple `linkedin`) est gardée tant qu'aucun bouton n'est cliqué ; `accueil-hero`
   seulement en son absence. Au clic, `utm_content` d'une campagne n'est jamais écrasé. `CalInline` garde en état la seule source du clic et la
   fusionne avec ses paramètres au rendu. Contrôle sur l'adresse de l'iframe pour les trois cas.
3. **Ancres.** Rétablir `in-the-field`, `measurements` et `haut` ; les ajouter au contrôle des anciennes ancres.
4. **`stabilite.spec.ts`**, au niveau de `git show origin/main:tests/stabilite.spec.ts` :
   - au premier affichage (FCP) : `document.fonts.check` vrai pour chaque graisse du titre, pas seulement la famille déclarée ;
   - polices lentes : requêtes des woff2 comptées ; `check` faux avant libération, vrai après ; titre échantillonné en continu, 1 px, CLS 0,01 ;
   - aux quatre largeurs : hauteur de chaque section et du document échantillonnée image par image, écart de 1 px au plus, mêmes nœuds ; aucune
     requête au calendrier avant défilement, une seule après ; redimensionnement à 1 500 ms conservé.
   Si la page ne tient pas une de ces garanties, corriger la page.
5. **`aeration.spec.ts`.** La liste nommée est la seule source des exemptions : chaque entrée est lue par le contrôle, aucun sélecteur en dur à
   côté. L'en-tête n'est exempté que face au contenu qui défile dessous ; deux textes de l'en-tête qui se recouvrent échouent. Le logo géant, que face
   au pied de page. Un texte qui ne relève que de la règle générique de taille est refusé s'il n'est pas nommé.
6. **`brand-conformity-check`.** Dans le fichier généré de l'île, refuser aussi `rgb()`, `hsl()`, `oklch()` et les noms de couleurs. Test avec un fichier
   factice : les quatre couleurs passent, une couleur hors liste et une couleur retirée échouent.
7. **Preuve des contrôles.** Pour les points 4 à 6, une fonction de mesure partagée est testée sur un cas faux (police absente, bloc qui change de
   hauteur, deux textes d'en-tête superposés) : le contrôle doit échouer sur ce cas.
8. Liens morts vers les composants supprimés dans `DESIGN.md`, `AI_CONTEXT.md`, `AGENTS.md`, `TRUTH.md` : les retirer. `ConversationMotion` : retirer la cible `.single-page`.
9. Une ligne de commentaire pour le passage de 15 à 16 px dans `audit-readability.spec.ts`.

## 24. Sauts révélés par les tests de la section 23

Mesures à 390 × 844, page réelle. Les seuils des tests ne changent pas ; la page est corrigée.

1. **Légende de l'île** (`.hero .leg`). En français, « Du premier appel à l'outil en service » tient sur deux lignes (56 px), « Rencontre » sur une (28 px) : le premier
   écran passe de 973,3 à 962,7 px puis revient. La légende réserve la hauteur de sa variante la plus haute, à toute largeur, dans les deux langues, sans hauteur
   en dur : par exemple, variantes superposées dans une même cellule de grille, la seule active étant visible et lue par les lecteurs d'écran. Le texte affiché reste
   aligné en haut. Contrôle : les dix états, aux largeurs 320, 360, 390, 430, 800 et 1440, même hauteur à 1 px près.
2. **Titre anglais.** « Your teams work from the same figures. » tient sur deux lignes avec la police de repli et trois avec General Sans à 390 px ; même écart sur la
   première phrase à 360 px. Les retours à la ligne du titre doivent être les mêmes avec les deux polices, de 320 à 430 px par pas de 10, en français et en
   anglais. Piste : lignes explicites insécables sur téléphone, sans mot coupé ni débordement à 320 px, taille du titre inchangée à 390 px. Le nom
   accessible du titre ne change pas. Contrôle sur toutes ces largeurs.
3. **Texte d'attente du calendrier.** Il est rendu en 17 px, la taille du texte courant ; l'entrée `.cal-loading` de l'échelle attend 16. Corriger l'entrée, pas la page.

## 25. Reprise de la section 24 (remplace son point 2)

Constat sur la page réelle : 15 échecs sur 458. Les sauts ont disparu, mais le titre est haché et un défaut tactile apparaît.

1. **Titre, téléphone seulement** (480 px et moins). Retours à la ligne exacts, les mêmes avec les deux polices de 320 à 430 px :
   - français, six lignes : « Vous suivez chaque » / « commande jusqu'à » / « la facturation. » / « Vos équipes » / « partagent les » / « mêmes chiffres. » ;
   - anglais, cinq lignes : « Track every order » / « through to invoicing. » / « Your teams » / « work from » / « the same figures. ».
   Le passage coloré peut traverser deux lignes ; il garde sa couleur sur les deux. Au-delà de 480 px, retour à la composition naturelle de la maquette, deux blocs,
   un par phrase ; aujourd'hui, à 800 px, sept lignes : refusé. Taille de police inchangée.
2. **Espace entre les deux phrases.** Le texte du titre est « …la facturation.Vos équipes… » : rétablir l'espace dans le HTML. Le test exact reste.
3. **Boutons d'étapes (`#pas`).** De 320 à 800 px, `.leg` les recouvre et intercepte le toucher (`.leg intercepts pointer events`). La légende ne recouvre ni les boutons ni
   les îlots. Les boutons restent visibles et touchables, sans `force` dans les tests ni simple `pointer-events:none` si les zones se superposent à l'œil.
   Contrôle : à 320, 390, 800 et 1440 px, `elementFromPoint` au centre de chaque bouton rend ce bouton.
4. **Survol à 390 px (fr).** `îlots à la souris et au clavier` échoue : `[data-z='1']` ne prend pas `vif`. Chercher la cause dans la page (zone recouverte, défilement ou
   hauteur du premier écran) et la corriger.
5. **Recouvrement des lignes du titre.** `aeration.spec.ts` compare les boîtes de deux lignes d'un même titre à interligne 1. Deux lignes d'un même `h1` forment un seul
   texte : les regrouper par titre dans la mesure. Deux textes de titres ou blocs différents continuent d'échouer.
6. **`.cal-loading`.** La page rend 17 px, le contrôle attend encore 16 : l'entrée passe à 17, la page ne change pas.

## 26. Mesure des boutons d'étapes

`les étapes de l'île restent les cibles tactiles visibles` échoue à 320 px : les boutons sont sous le bas de l'écran (écran de 900 px, premier écran plus haut) et
`elementFromPoint` rend `null` hors de la fenêtre. Sur la page, défilement fait, les sept boutons répondent à 320, 390 et 800 px. Dans ce seul test, faire défiler `#pas` au
centre de la fenêtre, sans animation, avant la mesure. Aucune autre modification, ni page ni seuil.

## 27. Origine du clic et derniers contrôles

1. **`utm_content` déduit.** Arrivée sans `source` ni `utm_content`, clic sur `rdv-nav` : l'iframe reçoit `metadata[source]=rdv-nav` mais `utm_content=accueil-hero`, car la valeur
   déduite de la source par défaut est prise pour une valeur de campagne. Règle : un `utm_content` présent dans l'adresse est toujours gardé ; sinon il vaut la source retenue,
   celle du clic après un clic, y compris pour une arrivée `source=linkedin` sans `utm_content`. Les pages de rendez-vous et de fin d'article gardent leur comportement.
   Contrôle sur l'adresse de l'iframe : arrivée nue puis clic ; `source=linkedin` puis clic ; `source=linkedin` sans clic ; `utm_content` explicite puis clic.
2. **Titre.** Un mot ajouté au H1 disparaîtrait de l'affichage : la dernière ligne de chaque phrase prend tous les mots restants, et un test vérifie que les lignes rendues
   redonnent la phrase complète dans les deux langues.
3. **Police au premier affichage.** Le test fixe les graisses réellement attendues du titre actuel, comme le faisait `origin/main`.
4. **Lignes d'un même titre.** L'exemption de recouvrement ne vaut que si l'écart entre deux lignes successives atteint au moins 95 % de la taille de police.
5. **Calendrier.** Commenter l'origine de 620 px et vérifier que le bas de l'iframe est atteignable dans `.cal-embed-stage` (contenu ou défilable).
6. **`quality-measurements.test.mjs`.** Ajouter les cas vrais : écart égal au seuil accepté, boîtes contiguës sans recouvrement ; un ensemble vide est refusé.

Si une protection locale bloque une commande, ne pas chercher un autre chemin pour l'exécuter : l'écrire dans le compte rendu et continuer.

## 28. Le chemin d'une transformation IA, îlots partenaires et nouveaux textes (17/12/2026)

Prime sur les sections précédentes pour les textes, le titre et le sens des îlots. Le dessin de l'île, les mouvements, les couleurs et l'ordre des sections ne changent pas.

1. **Textes.** `TEXTES-FR.txt`, `TEXTES-EN.txt` et `textes.json` sont à jour. Régénérer les modules avec `scripts/generate-home-island-data.mjs`, sans retoucher une phrase. `llms.txt` suit.
2. **Îlots = métiers des partenaires.** Les anciennes clés `ILOT_*` et `NOM_*` (sauf `NOM_PILOTAGE`) n'existent plus. Correspondance par position du dessin, dans l'ordre de `destinations` :

   | Position | Clé |
   |---|---|
   | 393,166 | CABINETS |
   | 700,162 | EXPERTS |
   | 986,206 | INTERVENANTS |
   | 150,236 | CHERCHEURS |
   | 1030,334 | MARQUE |
   | 1046,600 | STUDIOS |
   | 182,648 | CONSULTANTS |
   | 800,748 | INGENIEURS |
   | 470,758 | DEVELOPPEURS |

   Liste sans script dans l'ordre : CONSULTANTS, DEVELOPPEURS, INGENIEURS, STUDIOS, INTERVENANTS, MARQUE, EXPERTS, CABINETS, CHERCHEURS. L'`aria-label` du dessin dit aussi que les îlots autour sont
   les métiers des partenaires (FR et EN). Aucun nom, aucune étiquette ne recouvre un autre nom, un bâtiment ou un bateau à 1024, 1440 et 1920 px, FR et EN : les noms sont plus longs qu'avant.
3. **Titre.** `H1` est la phrase de marque. Sur téléphone (480 px et moins), lignes exactes, identiques avec les deux polices de 320 à 430 px :
   - français : « Votre expertise » / « est la matière » / « première. » / « Nous la mettons » / « au travail. » ;
   - anglais : « Your expertise » / « is the starting » / « point. » / « We put it » / « to work. ».
   Au-delà, un bloc par phrase, comme aujourd'hui. Le dernier titre de la page a un texte nouveau, plus long : pas de débordement ni de mot coupé de 320 à 1920 px.
4. **Bouton.** « Je soumets mon projet » / « Submit my project ». Sources et `utm_content` inchangés.
5. **Tests.** Mettre à jour les valeurs attendues (libellés de bouton, îlots, lignes du titre), sans retirer un contrôle ni baisser un seuil. `langue-metier` : « matière première » est désormais le titre choisi ;
   l'autoriser pour `H1` seulement. Ajouter un test : les neuf îlots portent les neuf noms de `textes.json` à la position du tableau, et aucun ancien nom (Courriels, Factures, Devis…) ne figure dans l'île.
6. **Géométrie.** Les textes des étages, étapes, usages et questions ont changé de longueur : revérifier hauteurs réservées, cartes et colonnes aux largeurs habituelles.

Si une protection locale bloque une commande, ne pas chercher un autre chemin pour l'exécuter : l'écrire dans le compte rendu et continuer.

## 29. Retouches après lecture de la page (17/12/2026)

1. **Textes.** `TEXTES-*.txt` et `textes.json` ont changé (NOM_MARQUE, ILOT_CONSULTANTS, accent de TERRAIN) : régénérer les modules et `llms.txt`.
2. **Accent de plusieurs mots.** Dans la phrase « Nous travaillons dans vos locaux… », un mot placé au milieu du passage entre astérisques restait sans couleur. Tout le passage marqué
   prend la couleur, quel que soit son nombre de mots. Test avec un passage de trois mots.
3. **Ponctuation française.** À 390 px, le « ? » de « Vous ne savez pas par où commencer ? » passe seul à la ligne. Dans les titres animés et le titre du haut, un signe double (? ! : ;)
   reste avec le mot qui le précède, sans changer le texte lu. Test de 320 à 1920 px : aucune ligne d'un titre ne commence par un signe de ponctuation.
4. **Noms des îlots.** Aucun nom n'est coupé par le bord de l'île ni par le halo clair, à 1024, 1440 et 1920 px, FR et EN : « Marque et contenu » l'était au bord droit et le test ne
   l'a pas vu. Le test mesure l'intersection de chaque nom d'îlot avec le contour réel de la grande île (`isPointInFill` sur des points du nom), et doit échouer avec ce nom long.
   Corriger la position si un nom actuel touche l'île.

Si une protection locale bloque une commande, ne pas chercher un autre chemin pour l'exécuter : l'écrire dans le compte rendu et continuer.

## 30. Boutons, noms des îlots, arrivée des rencontres (17/12/2026)

Le dessin d'origine (`source/ile.svg`) ne change pas. Tout ce qui suit s'ajoute autour ou se règle en CSS et en JavaScript.

### 30.1 Un seul bouton d'action sur tout le site
Aujourd'hui : cinq formes (pastille blanche en 50, 64 et 68 px, pastille encre de la barre, rectangle rose de 48 ou 79 px, contour rectangulaire). Après : un modèle, deux états.
- **Principal** : pastille (rayon 99 px), fond `--brand-core-rose`, texte `--brand-accessible-ink` en General Sans 600, flèche du Brand OS, sans filet. Une seule taille dans le contenu : hauteur
  56 px, texte 18 px, marges internes 28 px ; largeur intrinsèque au-dessus de 760 px. Survol : fond `--brand-accessible-warm`, flèche qui avance de 4 px. Contraste du texte d'au moins 4,5:1.
- **Barre du haut** : même pastille, hauteur 44 px, texte 16 px, sans flèche. Tant que le bouton du premier écran est visible, celui de la barre est en contour (2 px, couleur du texte de la barre, fond
  transparent) : un seul bouton plein à l'écran. Dès que le bouton du premier écran est sorti de la vue, la barre passe au rose plein. Sur les pages sans bouton de premier écran : rose plein.
  Sans JavaScript : contour.
- Les boutons secondaires (`ghost`) prennent la même pastille, en contour. Les boutons de formulaire, désactivés compris, aussi.
- **Mêmes mots partout** : « Je soumets mon projet » / « Submit my project » (clé BOUTON) sur l'accueil, les pages du Journal, les thèmes et la page légale. La barre garde sa forme courte
  sous 760 px si la longue ne tient pas. La page de rendez-vous garde « Prendre rendez-vous » pour son lien vers le calendrier. Liens, paramètres `source` et mesure d'audience inchangés.
- Le bouton du premier écran reste entre la phrase de présentation et l'île, entièrement dans la moitié haute de l'écran à 1440 x 900 et visible sans défiler à 390 x 844.
- Mettre à jour en un seul endroit (`rev01.css`), supprimer les surcharges de `.island-home .btn` devenues inutiles.

### 30.2 Polices
General Sans partout (IBM Plex Mono seulement pour les dates du Journal). Sur l'accueil, trois graisses : 400, 500, 600. Neuf noms de l'île sortent en 700 : les ramener à 600. Test qui lit la police et
la graisse calculées de chaque texte visible de l'accueil FR et EN, île comprise.

### 30.3 Noms des neuf îlots
- Même police, 600, même taille, même couleur `--home-pale`, pour les neuf.
- Chaque nom est du côté LARGE de son îlot, à l'opposé du centre de l'île (au-dessus pour les îlots du haut, à gauche pour ceux de gauche, à droite pour ceux de droite, à côté ou dessous pour ceux du bas),
  à distance constante de la terre (8 à 14 px à l'écran).
- Un nom ne touche jamais : son propre îlot (terre et lagon), un autre îlot, la grande île, une route de bateau, un autre nom, le bouton, la légende. Contrôle à 1024 x 768, 1440 x 900, 1920 x 1080, FR et EN,
  avec un cas adverse. L'algorithme de la section 29 évite la grande île mais posait « Cabinets » et « Experts » sur leur propre îlot : une table de positions par îlot est acceptée si elle est plus simple
  et passe ces contrôles. La carte n'est jamais coupée.

### 30.4 On voit les rencontres arriver du large
- Une route en pointillés (style `mer-route`) part du bord gauche de l'écran, hors du cadre de l'île, passe entre l'îlot Chercheurs et l'îlot Consultants et accoste au pied du phare, au lieu « Rencontre »,
  sans passer sous son nom ni sous la légende.
- Des bateaux à la silhouette des bateaux existants, avec un personnage à bord, voile pleine `--home-rose`, arrivent l'un après l'autre : environ 7 s de traversée, deux bateaux décalés au plus, ralentissement à
  l'accostage. À l'arrivée, le halo du phare s'ouvre une fois, puis le bateau s'efface. Ils ne reviennent jamais en arrière : on ne voit que des arrivées.
- Les huit bateaux des partenaires gardent leur va-et-vient et leur voile blanche : le rose distingue le visiteur.
- Au premier affichage, un bateau est déjà visible en moins d'une seconde. Ce nouveau calque est `aria-hidden`, ne capte pas le pointeur et s'arrête quand l'île sort de l'écran. Mouvement réduit : un seul
  bateau, immobile, près de l'arrivée. Téléphone : il entre par le bord gauche, sans débordement horizontal.

### 30.5 Contrôles
Mettre à jour les tests que 30.1 rend faux (dire lesquels), sans en retirer. Un test par point. Toutes les pages FR et EN qui portent un bouton sont couvertes par le test du modèle unique.

### 30.6 Résultat de la suite navigateur avant cette section : 460 réussis, 4 échecs
- `accueil-ile.spec.ts:516` à 1920 px FR et EN (noms des îlots) : réglé par 30.3.
- `accueil-ile.spec.ts:845` à 1440 px FR : largeur attendue de 277 px écrite pour l'ancien libellé. Mesurer une largeur intrinsèque (texte + flèche + marges), sans nombre propre à un libellé.
- `anti-slop-copy.spec.ts` sur `/fr` : USAGE10 contenait « prêtes à partir de celles » ; la phrase est revenue à sa version précédente dans les textes. Régénérer, ne pas toucher au motif du contrôle.

## 31. Noms des îlots : une règle unique (17/12/2026, remplace 30.3)

Constat mesuré dans Chrome à 1440 × 900, six secondes après le chargement : le nom « Chercheurs » finit à x = 332 alors que son île commence à x = 312 (recouvrement de 20 px) ; « Consultants » est 42 px sous son île et décalé de 88 px ; « Développeurs » et « Ingénieurs en IA » descendent à y = 909 et 904 alors que la carte finit à y = 888 ; « Experts » et « Marque » recouvrent leur île (bord du nom à 4 et 11 px à l'intérieur). Deux causes : la boîte du nom est mesurée avant l'application de son échelle, et la place manque autour de la carte.

### 31.1 Placement
- Cabinets, Experts, Intervenants, Chercheurs, Marque : nom centré **au-dessus** de l'île. Studios, Ingénieurs en IA, Développeurs, Consultants : nom centré **en dessous**. Plus aucun nom à gauche ou à droite.
- Écart réel entre le bord du nom et le bord de l'île : 6 à 14 px, mesuré avec l'échelle finale du nom. Centre du nom à moins de 24 px du centre de l'île.
- Le placement se recalcule après l'application de l'échelle, après le chargement des polices et à chaque changement de taille. Une fois placé, le nom est vérifié avec sa boîte réelle ; un écart se corrige dans la même image.
- Le léger flottement des îles ne doit pas faire sortir le nom de la plage : le nom suit son île ou l'écart en tient compte.

### 31.2 Place autour de la carte
- Au-dessus de 820 px, la carte est réduite juste ce qu'il faut pour que les neuf noms tiennent dans le premier écran : au moins 16 px entre le bouton et le nom le plus haut, au moins 12 px entre le nom le plus bas et le bord bas de la carte, la barre de progression comprise. Vérifié à 1280 × 720, 1440 × 900 et 1920 × 1080.
- Les bateaux visiteurs partent toujours du bord gauche réel de l'écran.
- Le texte de l'étape, en bas à gauche, ne touche aucun nom ni aucune île.

### 31.3 Contrôles
Dans `tests/accueil-ile.spec.ts`, aux trois tailles, en français et en anglais, cinq secondes après le chargement, avec les boîtes réelles (`getBoundingClientRect`) : chaque nom apparié à son île par son texte ; côté, écart, centrage ; aucun nom sur une île, sur le bouton, sur le texte de l'étape ou sur un autre nom ; aucun nom hors de la carte. Les contrôles du placement précédent sont remplacés par ceux-ci.

## 32. Suite navigateur du 17/12 : 357 réussis, 111 échecs, douze causes

### 32.1 Défauts du code
1. **Barre des pages hors accueil** : le bouton reste en contour alors qu'il doit être plein (`/journal`, `/legal`). La classe est posée à la main sur des éléments que React remplace quand `QueryAppointment` sort de `Suspense`. Porter l'état dans React (état dans `RevHeader`, transmis à `AppointmentLink`), sans `classList`.
2. **Règle de la barre, généralisée à tout le site** : en contour tant qu'un bouton principal du contenu est visible à l'écran, pleine sinon. Elle remplace « premier écran » du 30.1. Jamais deux boutons pleins ensemble.
3. **Hauteur de la barre : 48 px** au lieu de 44, accueil compris, pour garder le seuil de 48 px des contrôles existants. Texte 16 px, marges internes 20 px.
4. **Contraste du bouton rose sur fond bleu** : 2,45:1 entre le rose et le bleu, il faut 3:1 au bord. Sur fond bleu, le bouton principal reçoit un filet de 2 px `--brand-accessible-warm` (4,51:1 sur le bleu). Sur fond clair ou encre, filet de la couleur du fond du bouton : même dimension partout.
5. **Noms des îlots en graisse 700** : ils doivent être en 600.
6. **Mouvement réduit** : après défilement jusqu'à `.man` puis rechargement avec `prefers-reduced-motion: reduce`, `data-reduced` n'est jamais posé sur `.visitor-arrivals` (position de défilement restaurée, île hors champ). L'état statique se pose au montage, que l'île soit visible ou non.
7. **Largeur intrinsèque du bouton** : 2 px d'écart mesurés pour 1 px permis, à 1440 px. Trouver la cause (filet ou arrondi), ne pas changer la tolérance.

### 32.2 Contrôles qui décrivent l'ancien bouton, à aligner sur 30.1 et 32.1
- `accueil-ile.spec.ts` (lignes 43 et 1085) : les 227 tracés se comptent hors `.visitor-arrivals` ; le nombre 227 ne change pas, il prouve que le dessin d'origine est intact.
- `audit-readability.spec.ts` : taille 18 px dans le contenu, marges internes `0 20px` dans la barre ; seuil de 48 px inchangé.
- `coherence-visuelle.spec.ts` : bouton du contenu 56 px et 18 px, barre 48 px et 16 px, fond rose, une flèche.
- `conformity-journal.spec.ts` : la pastille du bouton partagé est admise, et elle seule ; les lignes de liste restent carrées et sans ombre.
- `doctrine-visible.spec.ts` : états de la barre selon 32.1.2 ; le contrôle d'un seul accent rose par écran garde son intervalle de 844 px.
- `intentions.spec.ts` : « Je soumets mon projet » / « Submit my project ».
- Aucun autre seuil ne bouge. Chercher dans tout `tests/` les autres mentions de l'ancien bouton.

## 33. Cadrage de la carte : 31.2 n'est pas fait (17/12/2026)

Mesuré dans Chrome après la section 31 : côtés, écarts et centrages sont bons, mais `viewBox` vaut toujours 661 + 2 × 4 = 669 unités de haut. La carte n'a donc pas été réduite. À 1440 × 900 : « Experts » (y 338 à 364) passe sous le bouton (bas à 349) ; « Développeurs » (893 à 920) et « Ingénieurs en IA » (890 à 916) sortent de la carte (bas à 888) et de l'écran. Mêmes défauts à 1280 × 720 (bas des noms à 741, carte à 708) et à 1920 × 1080 (1099 pour 1068).

### 33.1 Calcul à faire dans `frameView`, au-dessus de 820 px
- Les réserves s'expriment en pixels d'écran, pas en unités du dessin : le nom garde sa taille quand la carte rétrécit.
- `haut` = (bas du bouton + 16 + hauteur du nom + 14) − haut du SVG, jamais moins de 0. `bas` = hauteur du nom + 14 + 12.
- `echelle` = (hauteur du SVG − haut − bas) / (bas de l'îlot le plus bas − haut de l'îlot le plus haut), les deux en unités du dessin, lus avec `getBBox` sur les îlots au montage (environ 143 et 784).
- Hauteur du `viewBox` = hauteur du SVG / `echelle` ; largeur = largeur du SVG / `echelle` ; `viewY` = haut de l'îlot le plus haut − `haut` / `echelle` ; `viewX` centré comme aujourd'hui. Si la largeur ne suffit pas pour la carte et les noms des côtés, prendre l'échelle la plus petite des deux.
- Le recadrage se refait quand le bouton bouge (polices chargées, changement de taille). Sous 820 px, rien ne change.

### 33.2 Preuve
Le calcul vit dans une fonction pure exportée, testée sans navigateur pour 1280 × 720 (SVG 310 à 708, bouton 302), 1440 × 900 (357 à 888, bouton 349) et 1920 × 1080 (417 à 1068, bouton 409) : nom le plus haut à 16 px au moins sous le bouton, nom le plus bas à 12 px au moins du bas du SVG. Le compte rendu donne les trois échelles calculées.

## 34. Suite navigateur du 17/12, deuxième passage : 430 réussis, 38 échecs

### 34.1 Défauts du code
1. **Graisse 700 avant le montage de l'île** (`accueil-ile:130`). Une fois l'île montée, les neuf noms sont bien en 600. Juste après le chargement, la règle `[data-label-kind="islet"]` ne s'applique pas encore et ils sortent en 700. Poser la graisse 600 par une règle qui vaut aussi avant le montage.
2. **Mouvement réduit, île hors champ** (`accueil-ile:176`). Mesuré à `scrollY` 1083 : `data-reduced` absent, bateau à `translate(30 500)`. `mountIsland` attend l'`IntersectionObserver`. En mouvement réduit, monter l'île tout de suite, sans attendre qu'elle soit visible.
3. **Nom actif sur téléphone** (`accueil-ile:583`, 360 et 390 px). « Rencontre » commence à 2 px du bord gauche, il en faut 8. Borner le nom actif entre 8 px et la largeur de l'écran moins 8 px, après la mise à l'échelle.
4. **Filet du bouton rose de la barre** (`brand-os:81`, 1440 et 390 px). Quand la barre passe au rose plein sur fond bleu, son filet reste rose : 2,45:1. Vérifier l'ordre et la portée des règles de `rev01.css` (lignes 483 à 488) : le filet `--brand-accessible-warm` vaut aussi pour la barre et pour tout bouton rose dont le fond réel est bleu, y compris quand le fond de la page change au défilement.
5. **Noms et bouton** (`accueil-ile:654`, `aeration:700`) : section 33.

### 34.2 Contrôles à aligner, sans changer de seuil
- `coherence-visuelle` : comparer le filet à la chaîne « 2px » ; l'élément de contrôle ne sert plus.
- `aeration`, table des tailles à 390 px : les boutons du contenu sont à 18 px (30.1) au lieu de 19, 17 et 22.
- `audit-readability:56` : sur une page sans bouton principal visible, la barre est pleine (32.1.2). Vérifier les deux états : plein (fond rose, texte encre) sans bouton principal à l'écran, contour blanc transparent sinon.
- `booking:97` : compter les boutons principaux du contenu (`main`), pas ceux de la barre et du menu. Le nombre attendu ne change pas.

## 35. Suite navigateur du 17/12, troisième passage : 456 réussis, 12 échecs, cinq causes mesurées

1. **Filet des boutons : 2 px partout** (`brand-os:81`). Le contrôle ne compte un contour que s'il fait au moins 2 px ; Chrome rend 1,5 px en 1 px. Remplace « 1,5 px » dans 30.1, 32.1.4 et 34.2. Même filet de 2 px pour l'état plein et l'état contour, pour que la barre ne bouge pas en changeant d'état. Dans `coherence-visuelle`, revenir à la chaîne « 2px » : l'élément de contrôle de 34.2 ne sert plus.
2. **Écart entre un nom et son îlot** (`accueil-ile:656`, de 5,4 à 14 px mesurés). L'îlot flotte (`island-bob`, de +3 à -4 px) et le nom, posé à 10 px, est mesuré à un moment quelconque de ce mouvement : l'erreur s'ajoute. Mesurer l'îlot au repos, sans le flottement, pendant la pose des noms (`data-measuring`), sur ordinateur et téléphone. L'animation reprend ensuite sans saut visible.
3. **Deux noms qui se touchent à 1280 × 720 en anglais** (`accueil-ile:654`) : « Consultancies » (x 484,8 à 603,2 ; y 323,5 à 347,9) et « Researchers » (x 382,0 à 487,2 ; y 346,8 à 371,2). Quand deux noms d'îlots se recouvrent, les écarter à l'horizontale, à parts égales, jusqu'à 4 px d'écart, sans dépasser les 24 px de décalage permis par le contrôle.
4. **Nom actif sur téléphone** (`accueil-ile:583`) : le bord gauche tombe à 7,9999986 px pour 8 exigés. Viser 9 px de marge dans `boundActiveLabels`.
5. **Contour de sélection au clavier du bouton de la barre** (`aeration:692`, `/fr/journal`) : encre sur fond bleu. Sur fond bleu, `--focus-color` vaut `--brand-accessible-warm`, pour la barre des pages hors accueil comme pour celle de l'accueil.

Aucun seuil ne change.

## 36. Dernier échec de la suite navigateur (467 réussis, 1 échec)

`aeration:692`, `/fr/journal` à 1440 px : au clavier, le contour du bouton de la barre est en encre, rgb(6, 38, 46). Mesuré dans Chrome : le bouton reçoit bien `--focus-color` = #faddda, mais `.single-header :focus-visible` (`src/system/single-page.css`, ligne 58) impose `currentColor` et gagne, à spécificité égale, parce qu'elle vient après `.rev-button:focus-visible`.

Juste après cette ligne, ajouter une règle `.single-header .rev-button:focus-visible` qui reprend `outline-color: var(--focus-color)`. Les liens de la barre gardent `currentColor`. Rien d'autre ne change.

## 37. Relecture senior de 00e4e53 (17/12/2026)

### Tests à rétablir
1. **Droits d'usage des logos.** `tests/single-page.test.mjs` a été supprimé avec le seul test de `publicationLogo`. Remettre dans `tests/accueil-ile.test.mjs` : un cas valide rend le chemin ; les sept variantes invalides (`autorise: false`, `fichier: null`, `fichier: "//external/logo.svg"`, `source: null`, `accord: null`, `qui` vide, date `2026-02-30`) et `undefined` rendent `null` ; `RESEARCH_PARTNER.logo.autorise` vaut `false` ; chaque logo affiché par l'accueil a un accord et un fichier lisible. Ajouter au test de révocation : avec `logo.autorise = false` pour Laparra, son logo disparaît de la page rendue.
2. **Prix sur l'accueil.** Dans `tests/brand-os-render.test.mjs`, la route `/` reprend toute l'expression des autres routes et l'interdiction de `€`, après retrait des seuls textes exacts de `HOME_ISLAND_TEXTS` qui contiennent une durée, un montant ou « à partir de » légitimes. La liste d'exceptions nomme les clés une par une. Dans `tests/langue-metier.test.mjs`, remettre l'interdiction d'un montant et du tiret cadratin sur l'accueil, avec les mêmes exceptions. Un prix ajouté à `textes.json` doit faire échouer `npm test` : le montrer par un cas adverse en mémoire.

### Page
3. **Aucune phrase entièrement blanche.** Dans la version statique des réalisations (`.client-static`, visible sur téléphone et en mouvement réduit), les descriptions de Laparra, Forexpert et SNCF sont toutes blanches sur fond bleu ou encre. Sur ces fonds, la description passe en `--home-sky`. Ajouter un test navigateur, à 390 px : dans `main.island-home`, aucun paragraphe ni titre visible de quatre mots ou plus n'a tout son texte en `--home-white` ou `--home-off`. S'il en trouve d'autres, les traiter de la même façon et les lister.
4. **Calendrier qui ne charge pas.** Si Cal.com n'a pas envoyé `linkReady` dix secondes après le montage, ou s'il envoie `linkFailed`, le texte de chargement de l'accueil laisse place à la phrase existante `BOOKING_CALL_COPY[locale].article.emailLead` suivie du lien existant `BOOKING_COPY[locale].emailOpen` (même adresse que `BookingCall.tsx`). Si le calendrier arrive ensuite, il s'affiche normalement. Aucun texte nouveau. Ces textes arrivent par une propriété depuis le serveur. Test navigateur des deux cas.
5. **Origine du rendez-vous.** Comportement gardé : l'origine est celle du dernier bouton cliqué avant le montage du calendrier. La changer ensuite rechargerait le calendrier et ferait perdre le créneau choisi. Cette phrase remplace « celle du clic après un clic » de 27.1. Rien à coder.

### Entretien
6. **Une seule source des textes.** `docs/accueil-ile-2026-12-16/textes.json` fait foi (remplace la section 1 sur ce point). Supprimer `TEXTES-FR.txt` et `TEXTES-EN.txt`, vérifiés identiques le 17/12.
7. **Poids.** `src/system/booking.ts` entraîne tous les textes de l'accueil dans le JavaScript de chaque page. `scripts/generate-home-island-data.mjs` produit un petit module séparé avec les seuls libellés de bouton (BOUTON, MENU[4]), que `booking.ts` importe. Le test de reproductibilité couvre ce module.
8. Dans `HomeIsland.tsx`, retirer les deux ternaires dont les branches sont identiques (`lineLengths`, `aria-label` « Clients »).

Assumé, sans changement : la description de l'accueil dans `home.tsx` ; la ligne « Zone d'intervention » retirée de `llms.txt`, l'entreprise travaillant aussi à l'international ; `package.json`, dont la liste de tests suit les fichiers supprimés (dérogation à la section 2).
