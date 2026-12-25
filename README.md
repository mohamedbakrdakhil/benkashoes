# Benka Shoes

Boutique publique : [benkashoes.ma](https://www.benkashoes.ma/). Le site est assemblé depuis `src/`, puis publié sur GitHub Pages. Les commandes et le stock passent par Google Apps Script ; `server.js` fournit une variante Node distincte.

## Catalogue et offre

- AS by BENKA : quatre coloris (Camel, Cognac, Noir, Chocolat), pointures 37 à 41, 299 DH la paire. Référence initiale corrigée le 22 novembre 2026 : 12 paires par pointure en Noir, 6 par pointure en Camel, Cognac et Chocolat, soit 150 paires avant déduction des commandes. Cette référence ne réinitialise ni le stock du tableur ni une base Node existante.
- Opus : huit coloris, pointures 37 à 41, 279 DH la paire.
- Oslo se décline en Noir, Gris, Bleu marine, Burgundy, Marron, Tabac cognac, Beige et Taupe, du 36 au 40. Le prix de lancement est de **299 DH** pour un prix de référence de 349 DH.
- Pour un panier de trois paires, le trio Oslo coûte 799 DH, le trio Opus 699 DH et le trio AS by BENKA 799 DH. Chaque paire peut avoir son propre coloris et sa propre pointure.
- Les trios mélangés Opus et AS (1 + 2 ou 2 + 1) et le trio Oslo + AS + Opus coûtent 749 DH. Une Oslo avec deux AS coûte 799 DH. La livraison est offerte au Maroc. Les autres compositions et quantités sont au tarif unitaire.
- Le stock reçu d’Apps Script remplace le stock de repli du catalogue. Le service recalcule les prix et vérifie la disponibilité avant réception.

### Modifier les quantités

Dans Google Sheets, choisir le modèle et le coloris dans `Stock` (Opus et AS, D2:H13) ou `Stock Oslo` (D2:H9). Sous la pointure, saisir le **nombre de paires restant**, ou `0` / `rupture` pour bloquer la vente. Un entier positif réouvre la pointure. La colonne Total est calculée. Pour fermer un coloris entier, mettre ses cinq pointures à zéro.

La boutique statique relit les deux grilles à l’ouverture, toutes les 30 secondes sur une page visible, au retour sur l’onglet et à la reconnexion. Avec les 60 secondes de cache du service, compter normalement jusqu’à 90 secondes, plus le temps de réponse. La commande contrôle directement le stock en feuille. Le panier signale une baisse sans retirer de paire. La fiche Opus indique seulement la disponibilité, mais applique la quantité réelle.
- Les livraisons internationales nécessitent un devis auprès de l’atelier.

## Références et étiquettes

La référence d’un coloris se lit `modèle/coloris`, par exemple `4101/001` pour Opus Noir. Sur une boîte, la pointure complète la référence (`4101/001/39`). Le code-barres interne Code 128 encode exactement le texte imprimé, barres obliques comprises. La recherche du site accepte les deux formats.

Les codes sont attribués dans `src/scripts/02-catalogue.js`. Conserver chaque attribution après impression, même si un coloris change de nom ou devient indisponible. Pour régénérer les SVG, les planches PDF A4 et le registre CSV, utiliser Python 3.10 ou plus avec ReportLab, puis lancer `python3 tools/etiquettes-references.py /chemin/vers/les-exports` avant le build.

## Développement

Prérequis : Node.js 20 ou plus, Python 3 et un shell POSIX. Aucune dépendance JavaScript à installer.

```sh
npm run build
npm test
python3 -m http.server 8766 --bind 127.0.0.1
```

Ouvrir `http://127.0.0.1:8766/`. Le serveur local sert la version statique ; ses commandes pointent vers le vrai service configuré. Les tests automatisés simulent les envois : ne pas envoyer de fausses commandes depuis l’aperçu.

## Sources

- `src/page.html` : sections, navigation et contenus fixes.
- `src/scripts/01-reglages.js` et `02-catalogue.js` : coordonnées publiques, médias, catalogue et questions fréquentes.
- `04-outils.js`, `06-collection.js`, `07-fiche.js`, `08-panier.js`, `14-evenements.js` : données, filtres, fiches, commande et interactions.
- `11-moteur.js`, `12-visite.js` et les modules associés : showroom traditionnel, visibilité, mouvement et décor de fête.
- `src/styles/` : styles ordonnés ; `18-finitions.css` harmonise les composants et les adaptations mobiles.
- `integrations/tableur.gs` : réception Apps Script, prix, stock, dédoublonnage, export et mise en forme du classeur.
- [Alertes de réassort](integrations/REASSORT.md) par modèle, coloris et pointure, avec demande par messagerie et option de notification automatique.
- `tests/` : règles de prix, sécurité de réception, intégrité du panier, animations et chargement différé.

`build.sh` produit les six pages (accueil, collection, showroom, maison, aide et confidentialité) à la racine pour GitHub Pages et dans `public/` pour le serveur Node, ainsi que les images dérivées, le flux catalogue et les données structurées. Le cadre commun se trouve dans `src/page.html` et le contenu de chaque page dans `src/pages/`. `tools/preparer-pages.py` génère les titres, canoniques, ressources absolues et empreintes CSP de chaque page. Les anciennes ancres produit sont redirigées vers la Collection en conservant les paramètres de campagne ; le panier reste partagé entre les pages. Modifier les sources, puis reconstruire ; ne pas modifier uniquement les fichiers générés.

## Publication

Vérifier le build, les tests et les vues PC/mobile avant de publier sur `main`. GitHub Pages prend en charge le site statique. **Une modification de `integrations/tableur.gs` nécessite aussi une nouvelle version du déploiement Apps Script existant** : une publication GitHub ne met pas ce service à jour.

Conserver le même déploiement et les mêmes droits, remplacer le code vérifié, enregistrer puis choisir « Manage deployments → Edit → New version → Deploy ». Vérifier ensuite le GET public du service, qui expose uniquement son état et le stock, jamais les commandes.

### Vérifier une publication

- La vitrine GitHub Pages sert les fichiers à la racine. La copie dans `public/` correspond à la variante Node. Ne pas intervertir ces dossiers. Après toute modification des sources, reconstruire les pages avec leurs scripts, leurs styles et leurs empreintes d’intégrité. Conserver les versions référencées par les pages encore en cache.
- Contrôler les six pages, le lien de l’accueil vers la collection avec les animations activées, puis le retour à la liste des modèles. Vérifier les pointures sur un inventaire simulé, y compris une réponse incomplète. À l’accueil, « à vérifier » signifie que la dernière synchronisation n’a pas confirmé cette disponibilité.
- Contrôler le choix des cookies dans un profil vierge, son refus et son retrait. Les deux pixels Meta et Google Analytics attendent l’accord du visiteur. Le choix du navigateur expire après 182 jours. Le site public conserve le panier et le stock en cache. Il n’ouvre pas le carnet local des commandes.
- La publication de la vitrine n’active ni le serveur Node ni un déploiement Google. L’option d’envoi des achats à Meta dans le code Apps Script est désactivée par défaut. La version du dépôt exige aussi un accord explicite pour cet envoi. Vérifier toute différence avec la version en service et obtenir l’autorisation de publication avant de mettre à jour ce composant.
- La politique fournie par les pages HTML ne peut pas définir `frame-ancestors`. Cette directive nécessite un en-tête HTTP sur l’hébergement. Le serveur Node la définit pour ses propres réponses.

## Données et limites

Ne jamais publier le classeur des commandes ou son CSV : il contient les coordonnées des clients. Les clés privées et mots de passe doivent rester hors du dépôt. Le service public de commande valide les entrées, neutralise les formules de tableur, recalcule les montants et utilise un verrou pour gérer les commandes simultanées.

Une confirmation s’affiche seulement après une réponse positive vérifiable. Si le réseau coupe après réception, le panier reste présent ; une nouvelle tentative identique dans la même page réutilise la clé d’envoi. Les tests ne créent aucune commande réelle.

Voir [le compte rendu d’audit](AUDIT-2026-11-20.md), [l’intégration du tableur](integrations/LISEZMOI.md) et [le référencement](REFERENCEMENT.md).

## Installation des modèles AS et Oslo

Dans Apps Script, `installerCollectionAS` ajoute les coloris AS manquants dans l’onglet `Stock`. Cet onglet regroupe les 12 coloris Opus et AS, avec les pointures 37 à 41 en colonnes D à H.

Pour lancer Oslo, exécuter `installerCollectionOslo` puis publier une nouvelle version du déploiement existant. La fonction crée l’onglet séparé `Stock Oslo` avec huit coloris et les pointures 36 à 40 en colonnes D à H. Le stock de départ est de 223 paires. Une nouvelle exécution conserve les quantités ajustées après les ventes. Vérifier que le GET public renvoie la révision `oslo-2026-11-29`, `catalogue.oslo.prix` à 299 et huit lignes de cinq quantités dans `stock.oslo`. La boutique ouvre les commandes Oslo lorsque le service confirme le tarif et le stock.
