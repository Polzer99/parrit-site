# Plan : captation email

Source : `docs/CODEX-SPEC-captation-email.md`, mise en œuvre demandée explicitement.
Date : 2026-12-13.

1. Établir la référence des tests sur `bc5964b` (égal à `origin/main` local),
   préserver la spec non suivie et lire les contrats du dépôt et Next.js.
2. Ajouter la fixture et les tests de route avec transpilation isolée, horloge
   fixe, configuration fictive et réseau interdit. Couvrir les erreurs, les
   limites UTF-8, les en-têtes, le champ caché et l'identifiant.
3. Remplacer la persistance par un POST unique dans `os_events`, sans lecture,
   relance ni redirection suivie ; borner le payload et adapter les réponses.
4. Adapter QuickCapture : champ caché, suppression du lien d'esquisse et des
   détails techniques, lien mailto, conservation de l'adresse et de l'identifiant.
5. Ajouter les parcours Playwright FR/EN avec interception locale et deny-all.
   Adapter seulement le test historique du brouillon supprimé.
6. Exécuter `npm test`, `npm run build`, le test Playwright demandé et lint.
   Relire le diff ciblé, documenter les résultats et les limites dans le rapport
   et actualiser AI_CONTEXT. Une passe, deux corrections au plus.

Aucune base réelle, aucun secret, aucune dépendance nouvelle. Les anciennes
routes et leurs modules restent présents. Aucun commit, push, déploiement ou
ouverture de PR : ces étapes sont réservées au script de livraison de l'utilisateur.
