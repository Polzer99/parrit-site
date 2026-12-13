# Captation email : compte rendu

Date : 2026-12-13. Base locale : `bc5964b`, identique à `origin/main` local.
Spec : `docs/CODEX-SPEC-captation-email.md`, préexistante et conservée sans modification.

## Modifications

| Fichier | Modification |
| --- | --- |
| `src/lib/server/interets.ts` | Un POST dans `os_events`, configuration dédiée sans repli, autorisation Bearer uniquement pour une clé commençant par `eyJ`, délai de 8 s, aucune relance, lecture ou redirection suivie. Seul 201 confirme l'insert. Limites des champs et du payload UTF-8 ; attribution retirée avant réduction de l'idée. Workspace de test conservé. |
| `src/app/api/interet/route.ts` | Validation email et UUID, 503 sans configuration, réponse 200 minimale, 502 sans détail technique. Logs limités à l'identifiant et au statut HTTP (`null` si aucune réponse). Champ caché enregistré comme signal, sans rejet. |
| `src/system/components/QuickCapture.tsx` | Champ `confirmation_ref` masqué et envoyé comme `confirmationRef`, retrait du lien et de l'état d'esquisse, erreur existante sans parenthèses techniques avec lien mailto. Adresse et identifiant conservés au renvoi manuel. |
| `tests/fixtures/site-email-event.json` | Fixture exacte de la spec. |
| `tests/interet-capture.test.mjs` | 21 tests de route et persistance, modules transpilés en VM, configuration et horloge fictives, fetch simulé et imports limités. Aucun réseau réel possible dans ce banc. |
| `tests/interet-capture.spec.ts` | Huit parcours FR/EN avec deny-all, calendrier simulé, toutes les API bloquées sauf `/api/interet` intercepté. |
| `tests/anti-slop-copy.test.mjs` | Seul test historique adapté : celui du brouillon automatique et des deux interpolations `sketchUrl`, remplacé par l'absence de brouillon, de lien et de file Telegram. Autres assertions conservées. |
| `AI_CONTEXT.md` | Nouveau contrat de captation et limites de vérification. |
| `docs/captation-email/plan.md` | Plan d'exécution tiré de la spec autorisée. |
| `docs/captation-email/rapport.md` | Présent compte rendu. |

`sketch.ts`, `/sketch/[id]`, `leads.ts`, `supabase.ts` et `/api/interet/projection`
sont conservés sans modification. Aucun changement de dépendance, de calendrier,
de Journal, de style ou d'autre route. Les fichiers générés par prebuild ne
présentent pas de différence finale.

## Tests ajoutés

Les 21 tests Node couvrent : fixture exacte sur 201, un seul POST, statuts
200/202/204/301/401/409/500 refusés, panne réseau et timeout, trois cas de
configuration manquante malgré les anciennes variables, deux règles d'en-têtes,
champ caché rempli (y compris espaces), adresse de test, limites et UUID,
attribution à valeurs chaînes, taille JSON en octets UTF-8, erreurs 400,
champs facultatifs absents et valeurs par défaut. Le corps de réponse simulé
interdit toute lecture ; chaque erreur vérifie l'absence de relance et de fuite.

Les huit tests Playwright couvrent, pour chaque langue : 502, requête interrompue,
200 avec `ok:false`, puis 200 avec succès. Ils contrôlent le texte d'échec existant,
le mailto, l'absence de succès prématuré, l'adresse préservée, le renvoi avec le
même identifiant, les attributs du champ caché et l'absence de lien d'esquisse,
même si une ancienne API renvoie encore ce lien.

## Exécution

Environnement : Node 26.12.1. Le Node 24 demandé par `.nvmrc` ne démarre pas :
`Library not loaded: /opt/homebrew/opt/simdjson/lib/libsimdjson.33.dylib`.

| Commande | Résultat |
| --- | --- |
| `npm ci --offline --no-audit --no-fund` | Réussi, 462 paquets installés depuis le cache. |
| `npm test` avant modification produit | 962/979, 17 échecs dus à `.next` absent. |
| Tests de route avant implémentation | Rouges comme attendu avec l'ancien contrat. |
| `node --test tests/interet-capture.test.mjs` | 21/21, code 0 après implémentation. Une attente du test de taille a été corrigée : les champs fixes restent sous 6 000 octets après retrait de l'attribution, sans devoir raccourcir l'idée. |
| `npm run build` | Prebuild réussi ; Turbopack reste sur `Creating an optimized production build ...`, interrompu sans résultat. Même étape sans progression observée sur une copie intacte de `bc5964b`, également interrompue ; aucune erreur de compilation attribuable au changement n’a été observée. |
| `npm run build -- --webpack` | Code 0 ; compilation, TypeScript et génération des 75 pages réussies. |
| `npm test` après build Webpack | **1 000/1 000**, zéro échec, zéro test ignoré, code 0. Certificats et lint Journal réussis. |
| `npm run lint` | Code 0, zéro erreur. Un avertissement préexistant `@next/next/no-img-element` dans `src/system/pages/article.tsx:109`. |
| `npx tsc --noEmit` | Code 0. |
| `npm run qa:brand:rev01` | Code 0, conformité réussie. |
| `npx playwright test tests/interet-capture.spec.ts --browser=chromium` | Huit échecs au lancement : Chromium headless révision 1228 absent. Aucun test n'atteint la navigation. |
| Même commande avec `--list` | Code 0, huit tests détectés. |
| Essai du Chromium 1223 déjà installé | Échec système avant navigation : `bootstrap_check_in ... Permission denied (1100)`. |
| `npx next start -p 3210` | Serveur refusé : `listen EPERM: operation not permitted 0.0.0.0:3210`. |
| `git diff --check` | Réussi. |

Un lancement intermédiaire de `npm test` pendant le build incomplet a également
échoué ; il est remplacé par la batterie complète verte après build Webpack.
Les échecs initiaux liés à `.next` n'ont nécessité aucune modification de code
hors périmètre. Aucun seuil ni test existant étranger à la spec n'a été changé.

## Limites et livraison

Les trois commandes exactes demandées ne sont pas toutes vertes : le build
Turbopack et les tests navigateur restent à rejouer sur un hôte compatible,
avec un serveur local à `127.0.0.1:3210` et le navigateur Playwright attendu.
Le comportement visuel, le formulaire hydraté et l'exécution sous Node 24
ne sont donc pas certifiés par cette session.

Aucune configuration réelle, permission de table, contrainte de déduplication
ou écriture de base n'a été vérifiée. Le serveur ne relance pas automatiquement ;
un renvoi manuel garde son identifiant, sans promettre une déduplication côté
application. Le contrat impose un insert, sans lecture préalable.

Aucun secret lu ou écrit, aucun appel de production ou de base réelle, aucun
commit, push, déploiement ou PR. La demande utilisateur réserve les opérations
Git de livraison au script ; elle prime sur l'ouverture de PR citée dans la spec.
