# Accueil : montrer les opérations de l'entreprise

## Constat
À la lecture, l'accueil donne l'impression que Parrit.ai vend des messages automatiques : cinq usages sur dix, l'étape « Agents », la carte et un grand titre parlent de courriels, de relances, de réponses ou d'envois. Le métier est la création de logiciels sur mesure et d'agents d'IA pour les opérations.

## Périmètre
Textes seulement. Ni mise en page, ni couleur, ni dessin, ni lien, ni ordre des sections ne changent.

1. Dans `docs/accueil-ile-2026-12-16/textes.json`, remplacer les valeurs ci-dessous. Une clé donnée ici remplace toute la liste. Les clés `*_FRAGMENT` remplacent seulement le passage indiqué, le reste de la réponse est conservé mot pour mot.
2. Régénérer les modules avec `scripts/generate-home-island-data.mjs`. Ne pas éditer un fichier généré à la main.
3. Adapter les tests qui épinglent un ancien texte, sans en affaiblir ni en supprimer.
4. Ajouter un test dans `tests/accueil-ile.test.mjs` : dans les deux langues, `EQUIPES`, `ETAGE1` à `ETAGE3`, `ETAPE1` à `ETAPE5`, `ILE0` à `ILE6` et `USAGE1` à `USAGE10` hors `USAGE4` ne contiennent aucun des mots message, courriel, relance, brouillon, envoi, e-mail, email, reply, replies, draft, follow-up (casse ignorée). Vérifier qu'il échoue avec un ancien texte en mémoire.

## Textes français
```json
{
"EQUIPES":["Vous gardez *la décision*","L’IA prépare la commande, l’achat ou le contrôle de facture. *Une personne de votre entreprise* valide."],
"ETAGE3":["Agents d’IA","Ils préparent les commandes, les achats et les contrôles directement dans vos logiciels."],
"ETAPE3":["Agents","Selon vos besoins","Nous les relions à vos logiciels","Ils préparent les commandes et les achats","Une personne valide chaque achat"],
"ILE4":["Agents","Les agents préparent les commandes et les achats dans vos logiciels."],
"USAGE2":["préparer les achats","Le logiciel compare le stock aux commandes à livrer."],
"USAGE3":["suivre toute l’activité","Commandes, stocks et factures apparaissent sur un seul écran."],
"USAGE5":["planifier la production","Le logiciel croise les livraisons prévues et les matières disponibles."],
"USAGE6":["chiffrer un devis","Le logiciel utilise vos tarifs et les quantités demandées."],
"USAGE7":["suivre les marges","Le logiciel rapproche le prix de vente et le coût d’achat."],
"ECRAN2":["Profilé alu","120 barres","À valider","Livraison jeudi.","Valider l’achat"],
"ECRAN3":["Commandes","18","Achats","7","Livraisons","12","2 à vérifier"],
"ECRAN5":["Production","18 décembre","Lot 42 prêt à lancer.","Lancer le lot"],
"ECRAN6":["Devis 2481","120 profilés alu","Valider le devis"],
"ECRAN7":["Marge par commande","Cette semaine","3 écarts à vérifier.","Voir les écarts"]
}
```
- FAQ2_FRAGMENT : « L’IA peut préparer une relance de devis ou saisir une commande reçue par courriel. » devient « L’IA peut préparer un achat ou saisir une commande. »
- FAQ3_FRAGMENT : « Pour un courriel à un client, l’agent rédige le brouillon. Vous décidez de l’envoyer. » devient « Par exemple, l’agent contrôle une facture et une personne décide de la valider. »
- FAQ7_FRAGMENT : « la relance d’un devis, le traitement d’une facture ou la saisie d’une commande » devient « la préparation d’un achat, le traitement d’une facture ou la saisie d’une commande ».
- FAQ8_FRAGMENT : « Pour un outil qui trie vos courriels, par exemple, » devient « Pour un outil qui suit vos stocks, par exemple, ».

## Textes anglais
```json
{
"EQUIPES":["Your team makes *the decision*","AI prepares the order, purchase or invoice check. *Someone in your company* approves it."],
"ETAGE3":["AI agents","They prepare orders, purchases and checks directly inside your software."],
"ETAPE3":["AI agents","Where needed","We connect them to your systems","They prepare orders and purchases","A team member approves each purchase"],
"ILE4":["AI agents","Agents prepare orders and purchases in your business software."],
"USAGE2":["prepare purchases","The software compares stock with orders due for delivery."],
"USAGE3":["see the whole business","Orders, stock and invoices appear on one screen."],
"USAGE5":["plan production","The software uses delivery dates and available materials."],
"USAGE6":["price a quote","The software uses your prices and the quantities requested."],
"USAGE7":["track margins","The software compares each order’s sale price with its purchase cost."],
"ECRAN2":["Aluminium profile","120 bars","Awaiting approval","Delivery on Thursday.","Approve purchase"],
"ECRAN3":["Orders","18","Purchases","7","Deliveries","12","2 to check"],
"ECRAN5":["Production","18 December","Batch 42 ready.","Start batch"],
"ECRAN6":["Quote 2481","120 aluminium profiles","Approve quote"],
"ECRAN7":["Margin by order","This week","3 variances to check.","Review variances"]
}
```
- FAQ2_FRAGMENT : « such as drafting a follow-up email about a quote or entering an order from an email » devient « such as preparing a purchase or entering an order ».
- FAQ3_FRAGMENT : « An agent can draft an email to a customer. Someone on your team decides whether to send it. » devient « For example, the agent checks an invoice and someone in your company decides whether to approve it. »
- FAQ7_FRAGMENT : « following up on quotes, processing invoices and entering orders » devient « preparing purchases, processing invoices and entering orders ».
- FAQ8_FRAGMENT : « For an email sorting tool, for instance, » devient « For a stock management tool, for instance, ».

## Contrôles
`npm run build`, `npm test`, lint, types, contrôles de marque et d'allégations, `git diff --check`. Le montant, le prix et le tiret cadratin restent interdits sur l'accueil.

## Retour arrière
Annuler la fusion : aucun autre fichier que les textes, les modules générés et leurs tests.

## Complément : phrase accordée à son écran
`USAGE3` décrit ce que montre `ECRAN3`. Cette valeur remplace celle donnée plus haut, puis les modules sont régénérés :
- français : `["suivre toute l’activité","Commandes, achats et livraisons apparaissent sur un seul écran."]`
- anglais : `["see the whole business","Orders, purchases and deliveries appear on one screen."]`
