# Trios Black Friday

Une commande de trois paires bénéficie du tarif correspondant aux modèles choisis, dans tout ordre et dans les coloris et pointures disponibles. Les prix unitaires de campagne sont de 279 DH pour Opus et 299 DH pour AS by BENKA et Oslo.

| Composition | Total |
| --- | ---: |
| 3 Oslo | 799 DH |
| 3 Opus | 699 DH |
| 3 AS | 799 DH |
| 2 Opus + 1 AS, ou 1 Opus + 2 AS | 749 DH |
| 1 Oslo + 2 AS | 799 DH |
| 1 Oslo + 1 AS + 1 Opus | 749 DH |

La livraison est offerte au Maroc. Les autres compositions et quantités sont vendues au prix unitaire.

## Ordre de mise en production

1. Lire et sauvegarder le script Apps Script actuellement déployé : préserver ses réglages, identifiants et secrets.
2. Reporter le calcul `prixBlackFriday`, les changements de `construireCommande` et le champ `promotion` de `doGet` depuis `tableur.gs`. Ne pas lancer `installer`, ne pas toucher aux commandes existantes.
3. Mettre à jour le déploiement existant (Déployer → Gérer les déploiements → Modifier → Nouvelle version), en conservant son URL et ses autorisations.
4. Vérifier par une requête GET sur l’URL configurée dans `src/scripts/01-reglages.js` que `promotion.packsVersion` vaut `bf-trios-opus-as-mixte-v3`, que `promotion.osloPacksVersion` vaut `bf-trios-oslo-v1` et que `promotion.packs` contient les six tarifs du tableau, dont `promotion.packs.oslo` à 799.
5. Exécuter `node --test tests/black-friday.test.cjs`, puis `npm run build` et publier le site.

Le panier vérifie la version du récepteur avant l’envoi d’une commande remisée. Le service recalcule le total à partir du catalogue et le compare au montant annoncé dans le panier.

Les montants nets sont répartis dans les lignes Articles au prorata des prix catalogue et arrondis au dirham entier. Leur somme correspond au montant des articles, et chaque paire est comptée une fois pour le stock.
