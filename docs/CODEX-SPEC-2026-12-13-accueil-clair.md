# CODEX-SPEC 13/12/2026 · Accueil clair, humain et plus court

Niveau de risque : élevé (page publique, liens de réservation, mise en production).

Branche dédiée, une PR vers `main`, **ne pas fusionner**. Aucun secret. Rédaction : les textes FR et EN
de la section 4 sont à reprendre mot pour mot ; ne pas en inventer d'autres.

## 0. Cette spec remplace les contrats antérieurs

Décision du propriétaire du site, 13/12/2026 (brief « correction UX/UI, humanisation et confiance »).
Pour l'accueil, l'en-tête, le pied de page, les fonds et les rendez-vous, cette spec **remplace** les
contrats antérieurs d'`AGENTS.md` : fonds sombres par section (`data-regime="ink"`, héros canard plein),
menu « Je veux » et schéma à trois plans, bandeau défilant des technologies, chiffre du nombre d'articles,
six références, ordre des sections, textes de l'accueil, libellé unique et emplacements du bouton,
calendrier intégré sous le bouton hors de l'accueil s'il contredit la section 5.
Ajouter en tête d'`AGENTS.md` un paragraphe daté qui le dit. Les tests qui figent l'ancien contrat sont
réécrits pour le nouveau ; **aucun seuil de contraste, d'accessibilité, de CLS, de débordement horizontal
ni de sécurité n'est assoupli**, et les contrôles sans rapport avec cette spec restent intacts.

## 1. Fichiers interdits (chantiers parallèles en cours)

Ne pas modifier : `src/system/pages/layout.tsx`, `src/system/pages/legal.tsx`,
`src/system/components/AnalyticsInit.tsx`, `src/system/components/CalInline.tsx`, `src/lib/analytics.ts`,
`package.json`, `package-lock.json`, `src/app/api/interet/route.ts`, `src/lib/server/interets.ts`,
`src/system/components/QuickCapture.tsx`, `tests/interet-capture.*`, `tests/anti-slop-copy.test.mjs` et sa fixture.
`QuickCapture` reste affiché tel quel dans le bloc contact. Si `tests/anti-slop-copy.test.mjs` échoue à cause
des textes de cette spec, ne pas le modifier : le signaler dans le compte rendu avec la sortie exacte.
Ne rien faire sur un autre site que celui-ci.

## 2. Maquette de référence

`~/codex-work/maquette-accueil-2026-12-13/` : `index.html` (structure, mise en page,
tailles, couleurs, version téléphone), `ile.js` (dessin de l'île), `img/` (images sources).
La maquette fait foi pour la composition ; les textes de la section 4 font foi pour les mots ; les composants,
jetons et conventions du dépôt font foi pour le code. La barre « Aperçu à valider » et la bascule
« Voir sur téléphone » ne font pas partie du site.

## 3. Accueil, FR et EN

### 3.1 Urgent
- Références publiques : cinq, `Clevery`, `Forexpert`, `Joone`, `SNCF`, `Carte Noire`. Toute autre référence
  sort de l'affichage, des listes publiques, des données structurées et de `llms`.
- L'intitulé d'offre « Transformation IA » / « AI transformation » disparaît de l'accueil, des métadonnées,
  du JSON-LD et de `llms`. Aucune offre ne s'appelle non plus « Formation IA » ou « Build With You ».

### 3.2 Couleurs et rythme
- Fond principal blanc cassé sur toute la page, en-tête et pied compris. Titres à l'encre, canard `#006F8A`
  comme couleur structurante, corail pour le seul bouton principal. Seuls aplats canard : le cadre de l'île
  et le bloc contact. Aucune nouvelle couleur décorative (jetons Brand OS), ni dégradé, ni ombre ; angles
  droits ; alignement à gauche.
- Aucune hauteur minimale d'écran (`min-height` en `vh`/`svh`) sur les sections ; espacement vertical
  homogène (environ 52 px sur ordinateur, 48 px sur téléphone). La page est sensiblement plus courte
  qu'aujourd'hui sur ordinateur et ne doit pas s'allonger sur téléphone (référence actuelle : 7 626 px à 390 px).
- Retirer les animations et composants superflus : apparitions au défilement, carrousels mobiles de cartes,
  défilé de logos, `PathWalker`.

### 3.3 Ordre des sections
héros → réalisation et références → terrain → prestations → méthode → partenaires → Journal → questions → contact.
Les anciennes ancres restent atteignables (`offres`/`offers`, `parcours`/`path`, `partenaires`/`team`,
`terrain`/`in-the-field`, `technologies`, `mesures`/`measurements`, `contact`, `reservation`, `questions`,
`references`, et les alias déjà présents).

### 3.4 Héros
Deux colonnes sur ordinateur (texte, île), une sur téléphone. H1 inchangé, sous-titre, un bouton
« Prendre rendez-vous » vers `#contact` (source `rdv-hero`, UTM conservés), un lien texte vers la réalisation.
Le menu « Je veux », ses résultats et le schéma à trois plans sont retirés (supprimer le code devenu mort).
L'île remplace le schéma : la porter de `ile.js` en SVG **rendu côté serveur, statique** (aucune animation,
aucun JavaScript client), couleurs par les jetons, cadrée sur son contenu, `role="img"` avec une alternative
textuelle, libellés traduits (section 4). Elle doit rester lisible à 390 px (libellés d'au moins 11 px
rendus ; sinon les masquer sur téléphone et garder le dessin).

### 3.5 Réalisation, références, terrain
- Une grande capture du logiciel (`img/stock-lot.jpg`), lisible, rognée par le haut ; légende. Aucun client
  nommé pour ce logiciel, aucun lien entre lui et une référence.
- Puis les cinq logos, statiques.
- Terrain : deux photos (`formation-equipes`, `intervention-dirigeants`), déjà dans `public/photos/session/`.

### 3.6 Prestations
Trois rangées image + texte (Audit : `carte-process.jpg` ; Agents IA : `ma-journee.jpg` ; Accompagnement :
photo `atelier-outils`), puis trois blocs texte (Logiciel sur mesure, Données, Cybersécurité). Aucune carte à
pictogramme ni liste à coches. Liens vers les pages existantes, URL inchangées : Audit →
`/journal/themes/conseil-transformation`, Agents IA → `/journal/themes/harness-engineering`, Logiciel →
`/journal/themes/ai-sprints`, Données → `/journal/themes/integration-developpement` (localisés).
Images : copier les captures dans `public/realisations/` en AVIF et WebP à deux largeurs, avec `width`,
`height`, `sizes`, `loading="lazy"`, et un `SOURCES.md` (« captures d'un logiciel développé par Parrit.ai,
données fictives »).

### 3.7 Méthode
Schéma HTML dans la charte, lisible sans JavaScript : Rencontre → Audit → Socle commun → (Agents IA et
Logiciel, **en parallèle**, l'un au-dessus de l'autre) → Mise en service, puis deux bandes sur toute la
largeur : conduite du changement, cybersécurité. Liste ordonnée sémantique ; sur téléphone, lecture verticale
où le parallèle reste visible.

### 3.8 Partenaires, Journal, questions
- Partenaires : titre, phrase, six lignes (une par métier), la ligne des outils. Plus de grille de cartes ni
  de section technologies séparée. Conserver le logo du partenaire de recherche s'il est autorisé au registre.
- Journal : titre, mention presse, lien, puis trois articles choisis par slug
  (`ai-cost-french-vs-english-tokens`, `what-a-pilot-skips-to-look-finished`, `what-you-rent-can-be-taken-back`)
  avec titre, date et auteur **lus au registre** (édition de la langue de la page) et l'image de l'article
  seulement si elle existe. Aucun compteur d'articles.
- Questions : les six de la section 4, repliées sauf la première ; le JSON-LD `FAQPage` suit le même texte.

## 4. Textes (FR | EN), mot pour mot

Titre H1, inchangé : « Votre expertise est la matière première. Nous la mettons au travail. » | « Your expertise is the raw material. We put it to work. »

| Clé | FR | EN |
|---|---|---|
| nav | Réalisations · Prestations · Méthode · Questions · Journal | Our work · Services · Method · Questions · Journal |
| bouton | Prendre rendez-vous | Book a meeting |
| hero.sous | Nous construisons des agents IA et des logiciels sur mesure à partir de votre savoir-faire. | We build AI agents and bespoke software from your expertise. |
| hero.lien | Voir ce que nous construisons | See what we build |
| ile.alt | Une entreprise vue d'en haut : les achats, le stock, les ventes, le suivi et l'argent reliés autour d'un socle commun | A business seen from above: purchasing, stock, sales, follow-up and money connected around a shared foundation |
| ile.labels | Le socle · Les achats · Le stock · Les ventes · Le suivi · L'argent · Fournisseurs · Clients | Shared foundation · Purchasing · Stock · Sales · Follow-up · Money · Suppliers · Customers |
| realisation.titre | Un logiciel pour les marchés de gros. | Software for wholesale markets. |
| realisation.texte | Ce logiciel de gestion, en service chez un client, suit la journée, les stocks par lot et les équipes sur le terrain. | This management system, live with a client, follows the working day, batch stock and field teams. |
| realisation.legende | Le stock par lot, consultable à tout moment. Données fictives. | Batch stock, available at any time. Fictional data. |
| references | Ils travaillent avec nous. | They work with us. |
| terrain.titre | Sur le terrain, avec vos équipes. | In the field, with your teams. |
| terrain.texte | Nous travaillons dans vos locaux, sur vos outils et vos documents. | We work alongside your teams on your premises, using your tools and documents. |
| terrain.legende1 | Vos équipes prennent la main. | Your teams get hands-on. |
| terrain.legende2 | Devant les dirigeants. | Speaking to business leaders. |
| prestations.titre | Ce que nous pouvons construire avec vous. | What we can build with you. |
| audit | Audit : Nous observons le métier et remettons une cartographie du travail réel. | Audit: We observe how the business works and deliver a map of the actual work. |
| donnees | Données : Nous relions les données utiles pour que vos équipes les retrouvent au bon moment. | Data: We connect the relevant data so your teams can find it when they need it. |
| agents | Agents IA : Les assistants préparent une réponse ou une action. Vos équipes valident avant l'envoi. | AI agents: Assistants prepare a response or action. Your teams validate it before it is sent. |
| logiciel | Logiciel sur mesure : Nous construisons le logiciel qui correspond à vos règles et à votre façon de travailler. | Bespoke software: We build software around your rules and the way you work. |
| cyber | Cybersécurité : Nous gérons les accès et contrôlons l'usage de l'IA quand vos données l'exigent. | Cybersecurity: We manage access and control AI use when your data requires it. |
| accompagnement | Accompagnement : Vos équipes travaillent sur leurs outils et leurs dossiers pendant les ateliers. | Support: Your teams work with their own tools and files during the workshops. |
| lien.audit | Choisir quoi automatiser | Choose what to automate |
| lien.agents | Contrôler vos assistants IA | Oversee your AI assistants |
| lien.logiciel | Tester votre futur outil | Test your future tool |
| lien.donnees | Relier vos logiciels | Connect your software |
| methode.titre | Du premier échange à la mise en service. | From the first conversation to go-live. |
| methode.rencontre | Rencontre : Nous échangeons sur votre activité et votre besoin. | Meet: We discuss your business and what you need. |
| methode.audit | Audit : Nous regardons le travail tel qu'il se fait aujourd'hui. | Audit: We look at the work as it is done today. |
| methode.socle | Socle commun : Nous relions les données, les règles et les logiciels. | Shared foundation: We connect data, rules and software. |
| methode.agents | Agents IA : Nous construisons des assistants pour les tâches définies. | AI agents: We build assistants for the tasks we have defined. |
| methode.logiciel | Logiciel de l'entreprise : Nous construisons le logiciel propre à votre entreprise. | Your company software: We build software that belongs to your business. |
| methode.service | Mise en service : Nous testons l'outil avec vous avant sa mise en service. | Go-live: We test the tool with you before it goes live. |
| methode.changement | La conduite du changement accompagne chaque étape. | Change management supports every stage. |
| methode.cyber | La cybersécurité accompagne chaque étape. | Cybersecurity supports every stage. |
| partenaires.titre | Les personnes réunies pour votre projet. | The people brought together for your project. |
| partenaires.intro | Nous réunissons les personnes dont votre projet a besoin. Chacune intervient sur une partie précise du travail. | We bring together the people your project needs. Each contributes to a specific part of the work. |
| p1 | Des ingénieurs IA construisent les outils et les assistants. | AI engineers build the tools and assistants. |
| p2 | Des studios d'automatisation relient les outils entre eux. | Automation studios connect your tools together. |
| p3 | Des consultants examinent les changements dans l'entreprise. | Consultants examine changes across the business. |
| p4 | Des intervenants accompagnent vos équipes dans la prise en main. | Specialists help your teams get started. |
| p5 | Des cabinets relisent les travaux lorsque le projet le demande. | Firms review the work when the project requires it. |
| p6 | Des chercheurs du MIT font partie de notre réseau. | MIT researchers are part of our network. |
| technologies | Nous choisissons ChatGPT, Claude, Gemini, Mistral, Copilot ou des serveurs OVH selon le besoin, sans dépendre d'un fournisseur. | We choose ChatGPT, Claude, Gemini, Mistral, Copilot or OVH servers according to the need, without relying on one provider. |
| journal.titre | Ce qui a fonctionné. Ce qui a échoué. | What worked. What failed. |
| journal.presse | Des chroniques sont parues dans Le Monde Informatique. | Articles published in Le Monde Informatique, a French IT publication. |
| journal.lien | Lire le Journal | Read the Journal |
| faq.titre | Questions. | Questions. |
| q1 | À qui appartiennent les logiciels ? — La propriété est définie par écrit avant le début des travaux. | Who owns the software? — Ownership is set out in writing before work begins. |
| q2 | Comment protégez-vous nos données ? — Selon vos contraintes, l'IA peut être installée sur vos serveurs. Nous définissons aussi les accès et les contrôles nécessaires. | How do you protect our data? — Depending on your requirements, AI can be installed on your servers. We also define the required access and controls. |
| q3 | Travaillez-vous avec nos outils actuels ? — Oui. Les outils que nous construisons peuvent se relier aux logiciels déjà en place dans votre entreprise. | Can you work with our current tools? — Yes. The tools we build can connect with the software already in use in your business. |
| q4 | Comment démarre une mission ? — Le premier échange dure 15 minutes en visioconférence. Nous définissons ensuite le travail par écrit. | How does a project begin? — The first video meeting lasts 15 minutes. We then define the work in writing. |
| q5 | Qui assure la maintenance ? — La maintenance des logiciels et des agents est définie par écrit avant le début des travaux. | Who maintains the software and agents? — Maintenance for the software and agents is set out in writing before work begins. |
| q6 | Nos équipes gardent-elles la main ? — Oui. Les assistants préparent le travail. Vos équipes relisent et valident ce qui engage l'entreprise. | Do our teams remain in control? — Yes. Assistants prepare the work. Your teams review and validate what commits the business. |
| contact.titre | Parlons de votre entreprise. | Let us discuss your business. |
| contact.texte | Réservez un premier échange de 15 minutes en visioconférence avec l'équipe. Nous regarderons le sujet que vous souhaitez traiter. | Book a 15-minute video meeting with the team. We will look at the issue you want to address. |
| porte1 | Parrit.ai · premier échange | Parrit.ai · first conversation |
| porte2.texte | Entrepreneur, consultant en IA ou agence : une séance de 60 minutes avec Paul. | Entrepreneur, AI consultant or agency: a 60-minute session with Paul. |
| porte2.lien | Paul Larmaraud · consulting IA | Paul Larmaraud · AI consulting |
| pied.villes | Tourcoing et Paris. | Tourcoing and Paris. |
| meta.titre | Parrit.ai, société d'intelligence artificielle, agents IA | Parrit.ai, artificial intelligence company, AI agents |
| meta.description | Parrit.ai réalise des audits IA, agents IA et logiciels sur mesure à Lille, Tourcoing et Paris. | Parrit.ai delivers AI audits, AI agents and bespoke software in Lille, Tourcoing and Paris. |
| meta.rdv.description | Réservez un premier échange de 15 minutes avec l'équipe Parrit.ai pour parler de votre entreprise et du travail à construire. | Book a 15-minute first meeting with the Parrit.ai team to discuss your business and the work to be built. |

## 5. Rendez-vous, deux portes

- `site.config.ts` : `CAL_LINK_COMMISSION` et `CAL_LINK_COMMISSION_EN` → `paul-larmaraud/premier-echange` ;
  nouvelle constante `CAL_LINK_CONSULTING = "paul-larmaraud/consulting-ia"`.
- Contact : porte 1 = bouton et calendrier intégré du premier échange (comportement, attribution `source` et
  UTM actuels conservés) ; porte 2 = bloc discret avec le portrait (`public/brand/founder/`) et un lien
  `https://cal.com/…` vers le consulting, avec les mêmes UTM bornés et `metadata[source]=rdv-consulting`.
  Aucun prix affiché sur le site.
- `/rendez-vous` FR/EN : premier échange, plus la porte 2 en lien discret.
- Un test vérifie que chaque bouton de réservation mène au bon événement et qu'aucun ne mène aux anciens.

## 6. En-tête, pied, pages secondaires

- En-tête : blanc cassé, filet ; liens vers les sections (section 4), langue, bouton secondaire. Sur les autres
  pages, les mêmes liens pointent vers l'accueil localisé. Pied : blanc cassé, filet, mêmes liens qu'aujourd'hui
  (les quatre pages de services restent accessibles).
- Pages de thème : héros blanc cassé au lieu de l'aplat sombre, sommaire conservé ; un seul bouton de
  rendez-vous en haut et le bloc final. Textes, URL et métadonnées inchangés.
- Journal, articles, mentions : mêmes fonds clairs ; contenu inchangé.

## 7. SEO et accessibilité

Un seul H1 ; H2 par section, H3 pour les prestations. `alt` descriptif sur chaque image. Métadonnées et Open
Graph de la section 4 ; canonical et hreflang inchangés ; aucune URL indexée modifiée ni supprimée ; description
`Organization` du JSON-LD alignée sur `meta.description` (sans ville dans l'adresse modifiée) ; `lastModified`
de l'accueil au 2026-12-13 ; `llms.txt` régénéré. Contrastes AA, focus visible, navigation clavier, pas de
débordement à 390 px.

## 8. Preuve attendue

`npm test`, `npm run build`, `npx eslint` sur les fichiers touchés ; Playwright mis à jour et exécuté si un
navigateur est disponible, sinon le dire. Compte rendu : fichiers touchés, tests réécrits et pourquoi, ce qui
n'a pas été fait.

## 9. Seconde passe (13/12, soir)

Une première passe est déjà dans l'arbre de travail (non commitée). La conserver, la terminer et la corriger.

### 9.1 Aucune ville
Le site s'adresse à l'international. « Tourcoing », « Paris », « Lille » disparaissent du texte visible, du pied
(la ligne `pied.villes` est supprimée), des métadonnées, des données structurées (y compris adresse et zone
desservie) et de `llms`. Ne restent que les mentions légales (`legal.tsx`, à ne pas modifier) et les articles du
Journal (contenu, à ne pas modifier). Un test le vérifie. Ceci remplace toute consigne antérieure citant ces villes,
y compris dans `AGENTS.md`.
- meta.description FR : « Parrit.ai réalise des audits d’IA et construit des agents d’IA, des logiciels sur mesure et des systèmes de données issus de votre savoir-faire. »
- meta.description EN : « Parrit.ai conducts AI audits and builds AI agents, custom software and data systems from the knowledge and working methods of every company. »

### 9.2 Cybersécurité en une ligne
FR « Nous gérons les accès et contrôlons l’usage de l’IA. » ; EN « We manage access and control how AI is used. »
Remplace la phrase de la ligne `cyber` de la section 4.

### 9.3 Photos réelles plus grandes
Les trois photos de session sont affichées nettes sur écran à forte densité : les exporter aussi à la largeur
de leur original quand le script `scripts/prepare-session-photos.mjs` le permet avec les fichiers présents ;
sans retouche, sans modification du contenu, sans agrandissement artificiel. Si les originaux ne sont pas
accessibles, ne rien faire et le dire. Aucune image générée par IA n'entre dans le dépôt.

### 9.4 Tests et batterie
La première passe a laissé `npm test` rouge : les anciens tests figent le contrat remplacé. Les réécrire pour le
nouveau contrat (un test dont tout l'objet a disparu est supprimé, avec sa raison dans le compte rendu). Les
contrôles de contraste, accessibilité, CLS, débordement, réseau et sécurité restent aussi stricts. `npm test` et
`npm run build` doivent passer. Si le build se dit déjà en cours, supprimer le verrou `.next/lock` après avoir
vérifié qu'aucun `next build` ne tourne dans ce dossier. Les balises `<img>` locales ajoutées passent par les
conventions du dépôt.
