# Spec — mise à jour de sécurité des dépendances (19/12/2026)

Niveau de risque : moyen

## Objectif

Fermer les alertes de sécurité Dependabot ouvertes sur ce dépôt en mettant à jour les
dépendances, **sans changer une seule ligne de rendu ni de texte du site**. Le site est en
production (Vercel, publié à chaque fusion sur `main`) : l'affichage, les textes, les routes
et les métadonnées doivent rester identiques.

## Périmètre — fichiers autorisés

Uniquement `package.json` et `package-lock.json`. Aucun fichier sous `src/`, `public/`,
`docs/` (hors cette spec), `tests/` ne change, sauf si un test échoue à cause de Next 16.4
**et** que la correction ne touche ni un texte ni le rendu : dans ce cas, décris-la dans le
compte rendu. Si la correction toucherait un texte ou le rendu, **arrête-toi et signale-le**,
ne tranche pas.

## Versions visées

| Paquet | Cible | Pourquoi |
|---|---|---|
| `next` | dernière 16.4.x publiée (16.4.6 au 19/12), au moins 16.4.5 | alertes critiques corrigées en 16.3.6 et 16.4.1, dernières moyennes en 16.4.5 |
| `eslint-config-next` | même version que `next` | alignement (aujourd'hui 16.2.2) |
| `sharp` (indirecte) | ≥ 0.35.5 | alerte haute |
| `semver` (indirecte) | ≥ 7.8.6 | alerte moyenne |
| `source-map-js` (indirecte) | ≥ 1.2.2 | alerte haute |
| `cross-spawn` (dev) | ≥ 7.1.1 | alertes critique et hautes |
| `minimatch` (dev) | ≥ 11.0.8, et la branche 7.x corrigée si elle subsiste | alertes moyennes |
| `brace-expansion` (dev) | ≥ 1.1.21 et ≥ 5.0.12 | alertes moyennes |

## Notes de version consultées

Next 16.4.0 : https://github.com/vercel/next.js/releases/tag/v16.4.0 (annonce :
https://nextjs.org/blog/next-16-4). Les versions 16.4.1 à 16.4.6 sont des correctifs :
https://github.com/vercel/next.js/releases. Aucun changement qui casse n'y apparaît pour
nos usages ; à confirmer en lisant `node_modules/next/dist/docs/` (proxy, images, `use cache`).

## Méthode

1. `npm ci` d'abord, pour mesurer l'état de départ.
2. `next` et `eslint-config-next` : fixe la version exacte dans `package.json` (le dépôt
   épingle sans `^`), puis régénère le verrou.
3. Dépendances indirectes : mets d'abord à jour le fichier de verrouillage
   (`npm update <paquet>` ou `npm install --package-lock-only`). N'ajoute un bloc `overrides`
   dans `package.json` **que** pour ce qui ne se corrige pas autrement, et écris dans le
   compte rendu, pour chaque override, pourquoi le verrou seul ne suffit pas.
4. `npm audit` après la mise à jour : liste ce qui reste, avec la raison pour chaque entrée.
5. Pas de `npm audit fix --force`. Pas de changement de version majeure d'un autre paquet.
   Le diff du verrou doit rester lisible.
6. Lis dans `node_modules/next/dist/docs/` ce qui concerne la 16.4 (changements qui cassent,
   images, `use cache`, proxy/middleware) et compare avec `next.config.ts`, `src/proxy.ts`
   et l'usage de `next/image`. Rapporte ce qui est susceptible de casser.

## Vérifications exigées (à reporter dans le compte rendu avec les résultats)

- `npm ci`, `npm run lint`, `npm run build`
- `npm test` (884 tests unitaires avant ce changement : le nombre doit rester le même)
- `npm run qa:brand:rev01`
- `npm audit` (avant / après)

Les tests navigateur (`npm run qa:network:rev01`) sont lancés ensuite par le relecteur.

## Hors périmètre

Aucun texte, aucune image, aucune route, aucun style. Aucun secret. Ne committe pas, ne pousse
pas : un script s'en charge après toi. Si le réseau est coupé dans ton bac à sable et que
`npm` ne peut pas joindre le registre, dis-le dans le compte rendu au lieu de contourner.
