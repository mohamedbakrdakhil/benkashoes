# Remise en stock des commandes annulées

## Installation unique

1. Ouvrir le projet Apps Script **déjà utilisé par la boutique**, avec le compte qui le gère. Vérifier que le projet contient `doPost`, `retirerDuStock` et `classeurStock`, et vise le bon classeur. Conserver le code de réception en place.
2. Ajouter un fichier de script nommé `annulations`. Y coller [annulations.gs](annulations.gs) et enregistrer.
3. Dans **Services**, ajouter **Google Sheets API** v4 avec l’identifiant `Sheets` si le service manque. Un projet Google Cloud standard nécessite aussi [l’activation du service dans Google Cloud](https://developers.google.com/apps-script/guides/services/advanced). Si les autorisations OAuth sont définies explicitement, comparer les autorisations nécessaires avec [appsscript.json](appsscript.json) en conservant les autres paramètres et services du projet.
4. Choisir **installerAnnulations**, cliquer sur **Exécuter** et valider les autorisations Google du projet. Utiliser le même compte pour toute réinstallation. Le bouton **Déployer** est inutile ici. Le code de réception publié et son adresse restent en place.
5. Vérifier le message de réussite dans le journal d’exécution, l’onglet protégé **Suivi des annulations** dans le classeur et les deux déclencheurs **editionAnnulationsBenka** et **verifierAnnulationsBenka**. L’installation enregistre la situation initiale sans modifier le stock. Pour suspendre le traitement, supprimer ces deux déclencheurs depuis le même compte et conserver l’onglet de suivi.

## Utilisation à l’atelier

Dans **Commandes**, passer la colonne **C · Statut** de **Nouvelle** ou **Confirmée** à **Annulée**. Le script relit les quantités J et K, les compare à l’onglet Articles lorsqu’il existe des lignes de détail, puis met à jour chaque pointure dans **Stock** ou **Stock Oslo**. La boutique reprend ces quantités à sa prochaine actualisation. Éviter de corriger simultanément la même case à la main.

Pour contrôler une annulation réelle, rechercher sa référence dans **Suivi des annulations** et lire sa dernière ligne. Ne pas trier, vider ni supprimer cet onglet. Les lignes conservent la référence et les variantes, sans fiche client.

| Dernière mention | Effet |
| --- | --- |
| Réservé | La commande est active. Une réouverture après restitution réserve à nouveau les paires si elles sont disponibles. |
| Restitué | La commande annulée a rendu ses paires. Une deuxième notification laisse le stock intact. |
| Historique | Commande déjà annulée à l’installation. Vérifier le stock physique et les ajustements antérieurs avant toute correction manuelle. |
| Expédiée | Le colis a quitté l’atelier. Vérifier son retour physique avant de remettre les paires en vente. |
| À vérifier | Lire le motif en colonne D. L’automatisation s’arrête pour cette référence et tout son stock reste à rapprocher manuellement. |

Un **0** numérique peut augmenter lors d’une annulation. Une case vide, une formule ou le texte **rupture** empêchent toute restitution automatique de la commande concernée. Même règle en cas de référence en double, d’articles incohérents ou de stock insuffisant à la réouverture. La colonne C reste telle qu’elle a été saisie. En cas d’incident, contrôler aussi cette colonne avant d’expédier.

## Contrôles techniques

Le traitement partage le verrou de la prise de commande. Le mouvement et son inscription au journal utilisent [un seul lot Google Sheets](https://developers.google.com/workspace/sheets/api/guides/batch). La relecture finale réduit le risque de conflit avec une saisie simultanée des quantités. [Un déclencheur périodique](https://developers.google.com/apps-script/guides/triggers/installable) vérifie les statuts toutes les dix minutes pour récupérer les modifications par API et les traitements interrompus. Seul le dernier statut observé peut être traité.

Les tests locaux utilisent un classeur simulé et le code de la boutique. Lancer `node --test tests/annulations-*.test.cjs` à la racine du projet.
