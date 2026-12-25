/* ═════════════════ l'origine des commandes ═════════════════

   À placer dans un nouveau fichier du projet Apps Script existant, à côté du
   code des commandes. Voir integrations/ORIGINE.md.

   L'origine va dans SON onglet, jamais dans « Commandes » : le transporteur
   écrit déjà dans les colonnes qui suivent « Note ».                         */

var ONGLET_ORIGINE = 'Origine';
var ONGLET_BILAN_ORIGINE = 'Bilan origine';
var COL_ORIGINE = ['Reçue le', 'Référence', 'Canal', 'Type', 'Source', 'Support', 'Campagne', 'Contenu',
                   'Page d’arrivée', 'Site précédent', 'Indice', 'Appareil',
                   'Premier canal', 'Première campagne', 'Première visite', 'Statut', 'Total (DH)'];

function feuilleOrigine_() {
  var classeur = feuille().getParent();
  var f = classeur.getSheetByName(ONGLET_ORIGINE);
  if (!f) {
    f = classeur.insertSheet(ONGLET_ORIGINE, classeur.getNumSheets());
    f.getRange(1, 1, 1, COL_ORIGINE.length).setValues([COL_ORIGINE])
      .setFontWeight('bold').setBackground('#f3f0ea');
    f.setFrozenRows(1);
  }
  return f;
}

/** Ce que le navigateur envoie n'est pas fiable : on ne garde que du texte court. */
function nettoyerOrigine_(o) {
  o = o && typeof o === 'object' ? o : {};
  var propre = {};
  ['canal', 'type', 'source', 'support', 'campagne', 'contenu', 'page', 'site', 'indice'].forEach(function (k) {
    propre[k] = cellule(texte(o[k], 80));
  });
  var t = Number(o.t);
  propre.date = t > 1767225600000 && t <= Date.now() + 86400000 ? new Date(t) : '';
  return propre;
}

/** Appelée par doPost une fois la commande écrite. Ne doit jamais la bloquer. */
function ecrireOrigine(recue, ref, origine) {
  origine = origine && typeof origine === 'object' ? origine : {};
  var d = nettoyerOrigine_(origine.derniere), p = nettoyerOrigine_(origine.premiere);
  var f = feuilleOrigine_(), l = f.getLastRow() + 1;
  f.getRange(l, 1, 1, 15).setValues([[
    recue, ref, d.canal || 'Non transmis', d.type, d.source, d.support, d.campagne, d.contenu,
    d.page, d.site, d.indice, cellule(texte(origine.appareil, 20)),
    p.canal, p.campagne, p.date
  ]]);
  // Le statut et le total suivent « Commandes » : une annulation s'y voit toute seule.
  f.getRange(l, 16, 1, 2).setFormulas([[
    '=IFERROR(INDEX(' + ONGLET + '!C:C,MATCH(B' + l + ',' + ONGLET + '!B:B,0)),"")',
    '=IFERROR(VALUE(REGEXREPLACE(TO_TEXT(INDEX(' + ONGLET + '!N:N,MATCH(B' + l + ',' + ONGLET + '!B:B,0))),"[^0-9]","")),0)'
  ]]);
  f.getRange(l, 1).setNumberFormat('dd/mm/yyyy hh:mm');
  f.getRange(l, 15).setNumberFormat('dd/mm/yyyy hh:mm');
}

/** À lancer une fois depuis l'éditeur. Rejouable : ne touche à aucune commande. */
function installerOrigine() {
  var classeur = feuilleOrigine_().getParent();
  var b = classeur.getSheetByName(ONGLET_BILAN_ORIGINE) ||
          classeur.insertSheet(ONGLET_BILAN_ORIGINE, classeur.getNumSheets());
  b.clear();
  bilanOrigine_(b, 1, 'Canal', 'C');
  bilanOrigine_(b, 10, 'Campagne', 'G');
  b.setFrozenRows(2);
}

/* Un tableau par canal, un autre par campagne. Le taux d'annulation porte sur
   les commandes terminées, livrées ou annulées. */
function bilanOrigine_(b, col, titre, lettre) {
  var o = "'" + ONGLET_ORIGINE + "'!";
  var L = function (n) { return b.getRange(1, col + n).getA1Notation().replace(/\d/g, ''); };
  var noms = L(0) + '3:' + L(0);
  var cle = o + lettre + '2:' + lettre;
  var compte = function (statut) { return 'COUNTIFS(' + cle + ',' + noms + ',' + o + 'P2:P,"' + statut + '")'; };
  var colonne = function (calcul) { return '=ARRAYFORMULA(IF(' + noms + '="","",' + calcul + '))'; };
  b.getRange(1, col).setValue('Commandes par ' + titre.toLowerCase()).setFontWeight('bold').setFontSize(13);
  b.getRange(2, col, 1, 7).setValues([[titre, 'Commandes', 'Livrées', 'Annulées', 'Taux d’annulation', 'CA livré (DH)', 'Panier livré (DH)']])
    .setFontWeight('bold').setBackground('#f3f0ea');
  b.getRange(3, col, 1, 7).setFormulas([[
    '=IFERROR(SORT(UNIQUE(FILTER(' + cle + ',' + cle + '<>""))),"")',
    colonne('COUNTIF(' + cle + ',' + noms + ')'),
    colonne(compte('Livrée')),
    colonne(compte('Annulée')),
    colonne('IFERROR(' + compte('Annulée') + '/(' + compte('Livrée') + '+' + compte('Annulée') + '),"")'),
    colonne('SUMIF(' + cle + '&"|"&' + o + 'P2:P,' + noms + '&"|Livrée",' + o + 'Q2:Q)'),
    colonne('IFERROR(' + L(5) + '3:' + L(5) + '/' + L(2) + '3:' + L(2) + ',"")')
  ]]);
  b.getRange(3, col + 4, 500, 1).setNumberFormat('0.0%');
  b.getRange(3, col + 5, 500, 2).setNumberFormat('#,##0');
}
