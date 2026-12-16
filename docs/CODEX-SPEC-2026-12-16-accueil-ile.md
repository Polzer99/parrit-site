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
`public/photos/session/`, leurs styles, leurs entrées de `SOURCES.md` et leurs tests sortent du dépôt : les personnes visibles
n'ont pas donné leur accord. Vérifier qu'aucune autre page ne les appelle.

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
