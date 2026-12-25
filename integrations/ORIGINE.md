# Savoir d'où vient chaque commande

Le site joint à chaque commande ce qui a amené le client : Instagram, Facebook,
TikTok, Google, une influenceuse… Le script Google l'écrit dans un onglet
**Origine**, et l'onglet **Bilan origine** compare les canaux : commandes,
livrées, annulées, chiffre d'affaires livré.

## Installer (10 minutes, une fois)

1. Ouvrir la feuille des commandes, puis **Extensions → Apps Script**.
2. **+ → Script**, nommer le fichier `origine`, coller tout `integrations/origine.gs`.
3. Dans le code des commandes, trouver `doPost`, puis la ligne qui contient
   `Détail des articles non écrit`. Juste après l'accolade qui ferme ce bloc, coller :

   ```js
   if (typeof ecrireOrigine === 'function') {
     try { ecrireOrigine(recue, ref, entree.origine); } catch (err) {
       console.error('Origine non écrite (' + ref + ') : ' + err);
     }
   }
   ```

   Ne pas recoller tout `tableur.gs` : la version chez Google peut contenir un
   jeton Meta ou un stock que le dépôt n'a pas.
4. Enregistrer, choisir `installerOrigine` en haut, **Exécuter**.
5. **Déployer → Gérer les déploiements → crayon → Nouvelle version → Déployer**.

L'ordre avec la mise en ligne du site est sans importance : l'ancien script
ignore l'origine, et le nouveau écrit « Non transmis » si elle manque.

## En attendant l'installation

Le site ajoute déjà l'origine à la fin de la colonne **Note** :
`[Origine : Instagram · Publicité · trio-noel]`. Une fois l'onglet Origine en
place, retirer `noteAvecOrigine` de `08-panier.js` pour ne pas l'écrire deux fois.

## Lire les colonnes

- **Canal** : ce qui a amené le client cette fois-ci. **Premier canal** : la
  toute première fois, sur 90 jours, s'il a accepté les cookies.
- **Type** : « Publicité » seulement si le lien le dit (`utm_medium=paid`) ou si
  Google Ads l'indique. Un lien Facebook sans étiquette reste « non marqué ».
- **Direct ou inconnu** : adresse tapée, favori, ou application muette.
- **Suivi refusé** : le client a refusé les cookies.

## Allumer Google Analytics, Clarity et TikTok

Coller les identifiants dans `MESURE`, en haut de `src/scripts/00-mesure.js`,
puis `npm run build` et `npm test`. `csp.py` ouvre lui-même les adresses utiles.

Dans Google Analytics, **Flux de données → Mesures améliorées → Pages vues →
Paramètres avancés**, décocher « changements basés sur l'historique du
navigateur » : ouvrir une fiche change l'adresse et compterait une page de plus.
