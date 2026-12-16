/**
 * À ajouter au projet qui contient doPost. Activer le service Google Sheets API
 * (identifiant Sheets) et exécuter installerAnnulations une fois, sans redéployer.
 * Les deux déclencheurs et la prise de commande partagent le même verrou de script.
 */
const SUIVI_BENKA_ = 'Suivi des annulations';
const ENTETES_SUIVI_ = ['Référence', 'Stock', 'Paires', 'Contrôle', 'Dernière modification'];
const SUIVI_CLE_ = 'benka.annulations.v1';

function pairesAnnulation_(texte, total, details) {
  // Les lignes à prix différents d'un même trio désignent les mêmes paires.
  const couleurs = new Map();
  for (const id of Object.keys(CATALOGUE)) {
    for (const cle of CATALOGUE[id].coloris) {
      couleurs.set(CATALOGUE[id].nom + ' ' + nomColoris(id, cle), {id, cle});
    }
  }
  if (CATALOGUE.oslo && CATALOGUE.oslo.coloris.includes('tabac')) {
    couleurs.set('Oslo Tabac', {id:'oslo',cle:'tabac'});
  }
  function regrouper(lignes) {
    const variantes = {};
    let somme = 0;
    for (const [libelle, taille, nombre] of lignes) {
      const article = couleurs.get(libelle);
      const pointure = Number(taille), q = Number(nombre);
      if (!article || !(CATALOGUE[article.id].pointures || POINTURES).includes(pointure) ||
          !/^\d+$/.test(String(nombre)) || !Number.isSafeInteger(q) || q < 1 || q > 10) {
        throw Error('Vérifier le modèle, le coloris, la pointure et la quantité.');
      }
      const {id, cle} = article;
      const k = [id, cle, pointure].join('|');
      if (!variantes[k]) variantes[k] = {id, cle, pointure, q:0};
      variantes[k].q += q;
      somme += q;
    }
    if (!somme || somme > 200 || !/^\d+$/.test(String(total)) || somme !== Number(total)) {
      throw Error('Total de paires incohérent.');
    }
    return Object.keys(variantes).sort().map(k => variantes[k]);
  }
  const contenu = String(texte).split(/\s*\|\s*/).map(ligne => {
    const m = ligne.trim().match(/^(\d+)\s*×\s*(.+?)\s+—\s+pointure\s+(\d+)$/);
    if (!m) throw Error('Libellé illisible dans Commandes.');
    return [m[2], m[3], m[1]];
  });
  const paires = regrouper(contenu);
  // Le service conserve la commande même si l'écriture d'Articles a échoué.
  if (details.length) {
    const controle = regrouper(details.map(([m,c,t,q]) => [m + ' ' + c, t, q]));
    if (JSON.stringify(controle) !== JSON.stringify(paires)) throw Error('Commandes et Articles divergent.');
  }
  return paires;
}

function verrouAnnulations_(action) {
  const verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try { return action(); }
  finally { verrou.releaseLock(); }
}

function lireAnnulations_(id, plages) {
  const r = Sheets.Spreadsheets.Values.batchGet(id, {ranges:plages, valueRenderOption:'FORMULA'});
  return r.valueRanges.map(p => p.values || []);
}

function ligneSuivi_(valeurs) {
  return {values:valeurs.map(v => ({userEnteredValue:{stringValue:String(v)}}))};
}

function ajouterSuivi_(sheetId, lignes) {
  return {appendCells:{sheetId, rows:lignes.map(ligneSuivi_), fields:'userEnteredValue'}};
}

function statutAnnulation_(statut) {
  return String(statut || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function commandesAnnulations_(lignes) {
  if (!lignes.length || lignes[0][0] !== 'Référence' || lignes[0][1] !== 'Statut') {
    throw Error('Vérifier les colonnes B et C de Commandes.');
  }
  const commandes = new Map();
  lignes.forEach(([code, statut], i) => {
    const ref = String(code || '').trim();
    // Le numéro de ligne peut changer lors d'un tri. Seules les références
    // produites par nouvelleReference sont éligibles à un mouvement automatique.
    if (!i || !ref) return;
    const etat = statutAnnulation_(statut);
    const site = /^BS-\d{2}(?:0[1-9]|1[012])-(?:[ACDEFHJKLMNPRTUVWXY34789]{5}|[A-Z0-9]{8,9})$/.test(ref);
    commandes.set(ref, {i, etat, doublon:commandes.has(ref), site});
  });
  return commandes;
}

function installerAnnulations() {
  return verrouAnnulations_(() => {
    if (typeof Sheets === 'undefined') throw Error('Dans Services, ajouter Google Sheets API sous le nom Sheets.');
    const classeur = classeurStock(), id = classeur.getId();
    const props = PropertiesService.getScriptProperties();
    const enregistre = props.getProperty(SUIVI_CLE_);
    const suivi = classeur.getSheetByName(SUIVI_BENKA_);
    if (enregistre) {
      if (!suivi || enregistre !== id + '/' + suivi.getSheetId()) throw Error('Rétablir le journal de stock d’origine.');
    } else {
      if (suivi) throw Error('Un journal existe déjà. Vérifier le projet avant toute nouvelle installation.');
      const [lignes, articles, stock, oslo] = lireAnnulations_(id,
        ["'Commandes'!B:C", "'Commandes'!J1:K1", "'Stock'!A1:I1", "'Stock Oslo'!A1:I1"]);
      const commandes = commandesAnnulations_(lignes);
      if (!articles.length || articles[0].join('|') !== 'Articles|Paires') throw Error('Vérifier Commandes J et K.');
      verifierTaillesAnnulations_(stock, COL_STOCK);
      verifierTaillesAnnulations_(oslo, COL_STOCK_OSLO);
      const journal = [ENTETES_SUIVI_], date = new Date().toISOString();
      commandes.forEach(({etat,doublon,site}, ref) => {
        if (doublon) journal.push([ref,'À vérifier','','Référence en double avant installation',date]);
        else if (etat === 'annulee') journal.push([ref,'Historique','','Annulée avant installation',date]);
        else if (['expediee','livree'].includes(etat)) journal.push([ref,'Expédiée','','',date]);
        else if (site && ['nouvelle','confirmee'].includes(etat)) journal.push([ref,'Réservé','','',date]);
      });
      const sheetId = 1 + Math.floor(Math.random() * 2000000000);
      Sheets.Spreadsheets.batchUpdate({requests:[
        {addSheet:{properties:{sheetId, title:SUIVI_BENKA_, gridProperties:{
          frozenRowCount:1, rowCount:Math.max(1000,journal.length + 50), columnCount:5
        }}}},
        ajouterSuivi_(sheetId,journal),
        {updateDimensionProperties:{range:{sheetId,dimension:'COLUMNS',startIndex:0,endIndex:5},
          properties:{pixelSize:190},fields:'pixelSize'}},
        {updateDimensionProperties:{range:{sheetId,dimension:'COLUMNS',startIndex:3,endIndex:4},
          properties:{pixelSize:360},fields:'pixelSize'}},
        {addProtectedRange:{protectedRange:{range:{sheetId},description:'Historique automatique du stock',
          warningOnly:false,editors:{users:[Session.getEffectiveUser().getEmail()]}}}}
      ]}, id);
      props.setProperty(SUIVI_CLE_, id + '/' + sheetId);
    }
    const existants = ScriptApp.getProjectTriggers();
    if (!existants.some(t => t.getHandlerFunction() === 'editionAnnulationsBenka' && t.getTriggerSourceId() === id)) {
      ScriptApp.newTrigger('editionAnnulationsBenka').forSpreadsheet(id).onEdit().create();
    }
    // Une écriture par API ne déclenche pas onEdit. Reprendre aussi après un échec temporaire.
    if (!existants.some(t => t.getHandlerFunction() === 'verifierAnnulationsBenka')) {
      ScriptApp.newTrigger('verifierAnnulationsBenka').timeBased().everyMinutes(10).create();
    }
    console.log('Suivi des annulations installé. Aucune quantité modifiée par l’installation.');
  });
}

function editionAnnulationsBenka(e) {
  const plage = e && e.range;
  if (!plage || plage.getSheet().getName() !== 'Commandes' ||
      plage.getColumn() > 3 || plage.getLastColumn() < 3 || plage.getLastRow() < 2) return;
  verifierAnnulationsBenka(e);
}

function verifierTaillesAnnulations_(grille, entetes) {
  if (!grille.length || grille[0].slice(3,8).map(String).join('|') !== entetes.slice(3,8).join('|')) {
    throw Error('Vérifier les colonnes de pointures du stock.');
  }
}

// Préparer toutes les cases de la commande avant de modifier une seule quantité.
// Zéro est un nombre de paires. Le texte « rupture » est un blocage manuel.
function mouvementAnnulation_(grilles, paires, sens) {
  const changements = paires.map(({id,cle,pointure,q}) => {
    const oslo = id === 'oslo';
    const {lignes,sheetId} = grilles[oslo ? 1 : 0];
    verifierTaillesAnnulations_(lignes, oslo ? COL_STOCK_OSLO : COL_STOCK);
    const correspondances = [];
    lignes.forEach((l,i) => {
      if (String(l[0]).trim() === CATALOGUE[id].nom && String(l[2]).trim() === cle) correspondances.push(i);
    });
    if (correspondances.length !== 1) throw Error('Ligne de stock absente ou en double.');
    const rowIndex = correspondances[0], columnIndex = lignes[0].map(String).indexOf(String(pointure), 3);
    const ligne = lignes[rowIndex], avant = ligne[columnIndex];
    if (!/^\d+$/.test(String(avant)) || !Number.isSafeInteger(Number(avant))) {
      throw Error('Stock bloqué, vide ou non numérique. Vérifier la quantité manuellement.');
    }
    const valeur = Number(avant) + sens*q;
    if (!Number.isSafeInteger(valeur) || valeur < 0) throw Error('Stock insuffisant pour rouvrir cette commande.');
    return {ligne, sheetId, rowIndex, columnIndex, valeur};
  });
  return changements.map(({ligne,sheetId,rowIndex,columnIndex,valeur}) => {
    ligne[columnIndex] = valeur; // Les autres références du même collage verront le nouveau solde.
    return {updateCells:{start:{sheetId,rowIndex,columnIndex},
      rows:[{values:[{userEnteredValue:{numberValue:valeur}}]}],fields:'userEnteredValue'}};
  });
}

function verifierAnnulationsBenka(e) {
  return verrouAnnulations_(() => {
    const classeur = classeurStock(), id = classeur.getId();
    if (e && e.source && e.source.getId() !== id) return;
    const suivi = classeur.getSheetByName(SUIVI_BENKA_);
    if (!suivi || PropertiesService.getScriptProperties().getProperty(SUIVI_CLE_) !== id + '/' + suivi.getSheetId()) {
      throw Error('Journal des annulations introuvable. Aucune quantité modifiée.');
    }
    const [lignes, historique] = lireAnnulations_(id, ["'Commandes'!B:C", "'" + SUIVI_BENKA_ + "'!A:C"]);
    const commandes = commandesAnnulations_(lignes);
    if (!historique.length || historique[0].join('|') !== ENTETES_SUIVI_.slice(0,3).join('|')) {
      throw Error('En-têtes du suivi introuvables.');
    }
    const dernier = new Map();
    for (const [ref,etat,contenu] of historique.slice(1)) {
      if (!ref || !['Historique','Expédiée','Restitué','Réservé','À vérifier'].includes(etat)) {
        throw Error('Journal incomplet. Vérifier le suivi des annulations.');
      }
      dernier.set(ref,{etat,contenu});
    }
    const date = new Date().toISOString(), journal = [], demandes = [], requests = [];
    let stocksLus;
    const signaler = (ref,raison) => journal.push([ref,'À vérifier','',raison,date]);
    // Une commande peut être annulée avant le premier contrôle périodique.
    // Dans ce cas, le reçu récent de doPost confirme son débit. Le suivi durable
    // des commandes déjà vues ne dépend jamais de cette mémoire de six heures.
    const recentes = new Set(Object.values(JSON.parse(PropertiesService.getScriptProperties()
      .getProperty('cles') || '{}')).filter(v => Date.now() - v.t <= 21600000).map(v => v.r));
    // Relire l'état actuel sous verrou, même pour un collage ou un évènement reçu deux fois.
    commandes.forEach(({i,etat,doublon,site},ref) => {
      const avant = dernier.get(ref) || {};
      if (avant.etat === 'À vérifier' || avant.etat === 'Historique') return;
      const expediee = ['expediee','livree'].includes(etat);
      const annulee = etat === 'annulee';
      if (doublon) return signaler(ref,'Référence en double.');
      if (!site) {
        if (annulee) signaler(ref,'Origine du débit non reconnue.');
        return;
      }
      if (annulee) {
        if (avant.etat === 'Restitué') return;
        const ancienne = statutAnnulation_(e && e.range && e.range.getRow() === i+1 && e.oldValue);
        if (avant.etat === 'Expédiée' || ['expediee','livree'].includes(ancienne)) {
          return signaler(ref,'Attendre le retour physique puis vérifier le stock.');
        }
        if (avant.etat !== 'Réservé' && !recentes.has(ref) && !['nouvelle','confirmee'].includes(ancienne)) {
          return signaler(ref,'Aucune réservation constatée pour cette référence.');
        }
        demandes.push({i,ref,avant,sens:1});
      } else if (avant.etat === 'Restitué' && (expediee || ['nouvelle','confirmee'].includes(etat))) {
        demandes.push({i,ref,avant,sens:-1,expediee});
      } else if (!avant.etat && ['nouvelle','confirmee'].includes(etat)) {
        journal.push([ref,'Réservé','','',date]);
      } else if (expediee && avant.etat !== 'Expédiée') {
        journal.push([ref,'Expédiée','','',date]);
      }
    });

    if (demandes.length) {
      const plages = ["'Commandes'!J:K", "'Stock'!A:H", "'Stock Oslo'!A:H"];
      if (classeur.getSheetByName('Articles')) plages.push("'Articles'!B:F");
      // Vérifier aussi que les commandes n'ont pas été déplacées entre les deux lectures.
      plages.unshift("'Commandes'!B:C");
      const [controle,articles,stock,oslo,details = []] = lireAnnulations_(id,plages);
      if (JSON.stringify(controle) !== JSON.stringify(lignes)) throw Error('Commandes modifiées pendant la lecture. Reprise au prochain contrôle.');
      if (!articles.length || articles[0].join('|') !== 'Articles|Paires') throw Error('Vérifier Commandes J et K.');
      stocksLus = JSON.stringify([stock,oslo]);
      const grilles = [stock,oslo].map((lignes,i) => ({
        lignes, sheetId:classeur.getSheetByName(i ? 'Stock Oslo' : 'Stock').getSheetId()
      }));
      const parRef = new Map();
      for (const [ref,...champs] of details.slice(1)) {
        if (!parRef.has(ref)) parRef.set(ref,[]);
        parRef.get(ref).push(champs);
      }
      // En cas de collage, remettre en stock avant de réserver les commandes rouvertes.
      demandes.sort((a,b) => b.sens-a.sens);
      for (const {i,ref,avant,sens,expediee} of demandes) {
        try {
          const [texte,total] = articles[i] || [];
          const paires = pairesAnnulation_(texte,total,parRef.get(ref) || []);
          const contenu = paires.map(p => p.q + ' × ' + p.id + '/' + p.cle + '/' + p.pointure).join(' | ');
          if (avant.contenu && avant.contenu !== contenu) throw Error('Articles modifiés depuis le dernier mouvement.');
          requests.push(...mouvementAnnulation_(grilles,paires,sens));
          journal.push([ref,sens > 0 ? 'Restitué' : expediee ? 'Expédiée' : 'Réservé',contenu,'',date]);
        } catch (erreur) {
          signaler(ref,erreur.message);
        }
      }
    }
    if (!journal.length) return;
    const mouvement = requests.length > 0;
    if (mouvement) {
      // Le verrou de doPost ne bloque pas la saisie manuelle de l’atelier.
      const [actuelles,...stocks] = lireAnnulations_(id, ["'Commandes'!B:C","'Stock'!A:H","'Stock Oslo'!A:H"]);
      if (JSON.stringify(actuelles) !== JSON.stringify(lignes) || JSON.stringify(stocks) !== stocksLus) {
        throw Error('Stock ou statut modifié en cours de traitement. Reprise au prochain contrôle.');
      }
    }
    requests.push(ajouterSuivi_(suivi.getSheetId(),journal));
    // Google applique le stock et ses justificatifs ensemble, ou ne change rien.
    // Si la réponse est perdue, le prochain passage relira le journal avant tout calcul.
    try { Sheets.Spreadsheets.batchUpdate({requests}, id); }
    finally {
      if (mouvement) CacheService.getScriptCache().remove('stock');
    }
    if (journal.some(l => l[1] === 'À vérifier')) {
      classeur.toast('Contrôle manuel requis. Consulter « Suivi des annulations ».','Stock Benkashoes',10);
    }
  });
}
