# Mesure d'audience PostHog sans cookie (13/12/2026)

Décision du 13/12/2026 : rallumer PostHog sur parrit.ai, sans cookie, sans enregistrement de session, sans cartes de clics, sans capture de la console.
Cette spec remplace le point 2.1 de `CODEX-SPEC-2026-10-05-parrit-ai-corrections-v1.md`. Le point 2.2 (attribution en mémoire, aucun stockage) reste en vigueur.

Contraintes : aucune dépendance npm ajoutée, aucun prix, aucun nom de client, aucun changement visuel.

## 1. Chargement (`src/system/pages/layout.tsx`)

Réinjecter `POSTHOG_SNIPPET` (script en ligne, même jeton de projet public). Il ne fait rien, donc aucune requête, si l'une de ces conditions est vraie :
- `location.hostname` n'est ni `parrit.ai` ni `www.parrit.ai` (développement, préversions, tests) ;
- le chemin commence par `/sketch/` (page privée) ;
- le navigateur envoie « Do Not Track » ou `globalPrivacyControl`.

Configuration exacte de `posthog.init` :

```js
api_host: 'https://eu.i.posthog.com',
defaults: '2026-01-30',
cookieless_mode: 'always',
person_profiles: 'never',
respect_dnt: true,
autocapture: false,
capture_pageview: 'history_change',
capture_pageleave: true,
disable_session_recording: true,
enable_recording_console_log: false,
capture_heatmaps: false,
capture_dead_clicks: false,
rageclick: false,
capture_exceptions: false,
capture_performance: false,
disable_surveys: true,
advanced_disable_flags: true,
disable_external_dependency_loading: true,
before_send: (event) => ...
```

Vérifier chaque nom d'option contre la version courante de posthog-js. `before_send` retourne `null` si le chemin courant commence par `/sketch/` (navigation interne), et retire des propriétés d'URL (`$current_url`, `$referrer`, `$initial_*`) tout paramètre de requête autre que `source` et `utm_*`.

Jamais de `identify`, `alias`, `group` ni de propriété de personne.

## 2. Événements (`track()` de `src/lib/analytics.ts`)

`track()` reste sans effet sans `window.posthog`. Trois événements utiles :

1. `booking_cta_click` `{ source, placement_path }` : clic sur un lien de prise de rendez-vous (`/rendez-vous`, `/fr/rendez-vous`, `#contact`, `cal.com`), quel que soit l'emplacement. Un seul écouteur délégué (dans `AnalyticsInit`), y compris au clavier et au clic milieu si c'est simple. `source` vient du paramètre `source` du lien s'il existe et respecte `[a-z0-9-]{1,80}`, sinon `inconnue`. Ne jamais bloquer ni retarder la navigation. Vérifier qu'aucun appel `track` existant ne double cet événement.
2. `meeting_requested` `{ source }` : réservation réussie dans le calendrier intégré (`CalInline.tsx`), par l'API d'événements de l'intégration Cal.com (`bookingSuccessfulV2`, à vérifier dans la version installée). Aucune donnée de la charge utile Cal.com n'est lue ni transmise (ni nom, ni adresse, ni heure, ni identifiant). Un seul envoi par réservation, pas d'écouteur en double au remontage.
3. `form_completed` : déjà émis par `QuickCapture.tsx`, à conserver. Aucune saisie (adresse, texte libre) dans les propriétés.

Les autres appels `track` existants sont conservés ; vérifier qu'aucun ne transmet de saisie libre ni d'adresse (`form_failed.reason` : limiter à un code court `[a-z0-9_-]{1,40}`, sinon `autre`). Retirer de l'envoi le référent complet : ne garder que l'origine dans les propriétés d'attribution envoyées par `track`.

## 3. Mentions légales (`src/system/pages/legal.tsx`, FR et EN)

Texte sobre, dans le ton de la page, qui dit exactement ceci :
- rubrique « Mesure d'audience » : le paragraphe Cloudflare reste exact ; ajouter que PostHog mesure les pages vues, la durée de visite approximative, la provenance (site d'origine, paramètres de campagne), le type de navigateur et d'appareil, le pays, les clics de prise de rendez-vous, les réservations et les envois de formulaire ;
- hébergement des données PostHog dans l'Union européenne ;
- aucun cookie ni stockage dans le navigateur ; les visites d'une journée sont comptées à partir d'un identifiant calculé sur le serveur (date, adresse IP, navigateur, site), qui ne permet pas de suivre une personne d'un jour à l'autre ; l'adresse IP n'est pas conservée ;
- aucun enregistrement de l'écran, aucune carte de clics ;
- base légale : intérêt légitime ; opposition possible en activant « Do Not Track » ou « Global Privacy Control » dans le navigateur, ou en écrivant à l'adresse de contact ;
- ajouter PostHog (mesure d'audience) aux destinataires et sous-traitants ;
- « Dernière mise à jour : décembre 2026 » / "Last updated: December 2026".

Mettre à jour la ligne « Mesure d'audience » de `AGENTS.md`.

## 4. Tests (aucun appel réel)

- Adapter `tests/privacy-corrections.test.mjs` : le layout contient le script avec `cookieless_mode: 'always'` et les options de coupure ci-dessus ; `attribution.ts` ne touche toujours aucun stockage ; la page légale FR et EN nomme PostHog, l'Union européenne, l'absence de cookie.
- Test Node qui exécute le script dans un faux `window`/`document` : sur `localhost`, sur `/sketch/x` et avec Do Not Track, aucun script n'est inséré ; sur `parrit.ai`, un script `eu-assets.i.posthog.com` est demandé.
- Spec Playwright ajoutée à `qa:network:rev01`, avec interception réseau : servir `https://parrit.ai/**` depuis le serveur local, remplacer `eu-assets.i.posthog.com` par un faux script qui enregistre `init` et `capture`, bloquer et faire échouer tout autre appel externe. Vérifier : options reçues, les trois événements avec leurs propriétés, aucun cookie ni `localStorage`/`sessionStorage` écrit par la mesure, aucune adresse saisie dans les propriétés. La réservation se simule en émettant l'événement de l'intégration Cal (faux SDK local, comme les specs existantes).
- Le deny-all des specs existantes reste intact : sur `localhost`, aucune requête externe.

Batterie : `npm run lint`, `npm run build`, `npm test`, `npm run test:brand-os`, `npm run qa:brand:rev01`, `npm run qa:claims:rev01`, `npm run qa:network:rev01`.
