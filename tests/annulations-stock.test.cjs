const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const A = 'BS-2612-AAAAA', B = 'BS-2612-CCCCC', C = 'BS-2612-DDDDD';
const suivi = 'Suivi des annulations';
const opus = '1 × Opus Noir — pointure 38';
const mixte = opus + ' | 2 × Oslo Tabac cognac — pointure 36';

// Uniquement des données fictives. Un lot ne devient visible que si tout réussit.
function atelier() {
  let verrou = false, panne, cache = 0, alertes = 0;
  let classeur, avantEcriture;
  const props = new Map(), triggers = [];
  const app = vm.createContext({
    console:{log(){}},
    Session:{getEffectiveUser:()=>({getEmail:()=> 'atelier@example.invalid'})},
    SpreadsheetApp:{openById:()=>classeur,flush(){}},
    ScriptApp:{
      getProjectTriggers:()=>triggers,
      newTrigger(nom) {
        let source;
        return {
          forSpreadsheet(id){source=id;return this;}, onEdit(){return this;}, timeBased(){return this;},
          everyMinutes(v){assert.equal(v,10);return this;},
          create(){triggers.push({getHandlerFunction:()=>nom,getTriggerSourceId:()=>source});}
        };
      }
    },
    LockService:{getScriptLock:()=>({
      waitLock(){assert.equal(verrou,false);verrou=true;},
      releaseLock(){assert.equal(verrou,true);verrou=false;}
    })},
    PropertiesService:{getScriptProperties:()=>({setProperty:(k,v)=>props.set(k,v),getProperty:k=>props.get(k)})},
    CacheService:{getScriptCache:()=>({remove(k){assert.equal(k,'stock');cache++;},get(){},put(){}})}
  });
  for (const file of ['tableur.gs','annulations.gs']) {
    vm.runInContext(fs.readFileSync('integrations/'+file,'utf8'),app,{filename:file});
  }
  const stock = [Array.from(app.COL_STOCK)], oslo = [Array.from(app.COL_STOCK_OSLO)];
  for (const [id,p] of Object.entries(app.CATALOGUE)) {
    for (const cle of p.coloris) {
      (id==='oslo'?oslo:stock).push([p.nom,app.nomColoris(id,cle),cle,0,0,0,0,0,'=SUM(D2:H2)']);
    }
  }
  let tabs = {
    Commandes:{id:1,rows:[Array.from(app.COLONNES)]}, Articles:{id:2,rows:[Array.from(app.COL_ARTICLES)]},
    Stock:{id:3,rows:stock}, 'Stock Oslo':{id:4,rows:oslo}
  };
  classeur = {
    getId:()=>app.FEUILLE_ID, toast(){alertes++;},
    getSheetByName:n=>tabs[n]?{
      getName:()=>n, getSheetId:()=>tabs[n].id, getLastRow:()=>tabs[n].rows.length,
      getRange(r,c,h=1,w=1){return {
        getValues:()=>tabs[n].rows.slice(r-1,r+h-1).map(l=>l.slice(c-1,c+w-1)),
        getValue:()=>tabs[n].rows[r-1][c-1],setValue:v=>{tabs[n].rows[r-1][c-1]=v;}
      };}
    }:null
  };
  app.reponse=v=>structuredClone(v);
  app.Sheets={Spreadsheets:{
    Values:{batchGet(id,opt) {
      assert.ok(verrou);
      assert.equal(id,app.FEUILLE_ID);
      assert.equal(opt.valueRenderOption,'FORMULA');
      if (opt.ranges.length===3 && avantEcriture) avantEcriture();
      return {valueRanges:opt.ranges.map(range=>{
        const [,nom,a,b,fin] = range.match(/^'(.+)'!([A-Z])1?:([A-Z])(1?)$/);
        assert.ok(tabs[nom]);
        const rows = tabs[nom].rows;
        return {values:rows.slice(0,fin?1:rows.length).map(row=>row.slice(a.charCodeAt(0)-65,b.charCodeAt(0)-64))};
      })};
    }},
    batchUpdate({requests},id) {
      assert.ok(verrou);
      assert.equal(id,app.FEUILLE_ID);
      const futur=structuredClone(tabs);
      const feuille=id=>Object.values(futur).find(f=>f.id===id);
      for(const r of requests) {
        if(r.addSheet) {
          const {title,sheetId}=r.addSheet.properties;
          assert.equal(futur[title],undefined);
          futur[title]={id:sheetId,rows:[]};
        } else if(r.appendCells) {
          const {sheetId,rows}=r.appendCells;
          assert.equal(sheetId,futur[suivi].id);
          for(const l of rows) feuille(sheetId).rows.push(l.values.map(v=>v.userEnteredValue.stringValue));
        } else if(r.updateCells) {
          const {start:{sheetId,rowIndex,columnIndex},rows,fields}=r.updateCells;
          assert.ok([3,4].includes(sheetId) && rowIndex>0 && columnIndex>=3 && columnIndex<=7);
          assert.equal(fields,'userEnteredValue');
          feuille(sheetId).rows[rowIndex][columnIndex]=rows[0].values[0].userEnteredValue.numberValue;
        } else if(r.addProtectedRange) {
          assert.equal(r.addProtectedRange.protectedRange.warningOnly,false);
        } else assert.ok(r.updateDimensionProperties);
      }
      if (panne==='avant') throw Error('Échec du lot');
      tabs=futur;
      if (panne==='après') throw Error('Réponse perdue');
    }
  }};
  return {
    get cache(){return cache;},get alertes(){return alertes;},get tabs(){return tabs;},
    get journal(){return tabs[suivi].rows.slice(1);}, app, triggers, props,
    commande(ref,statut='Nouvelle',texte=opus,n=1) {
      tabs.Commandes.rows.push(['',ref,statut,'','','','','','',texte,n]);
    },
    statut(ref,etat){tabs.Commandes.rows.find(l=>l[1]===ref)[2]=etat;},
    get opus(){return tabs.Stock.rows.find(l=>l[0]==='Opus'&&l[2]==='noir');},
    get oslo(){return tabs['Stock Oslo'].rows.find(l=>l[2]==='tabac');},
    avantEcriture:v=>{avantEcriture=v;}, panne:v=>{panne=v;},
    installer:()=>app.installerAnnulations(),verifier:()=>app.verifierAnnulationsBenka(),
    edition(col=3,fin=3,oldValue='Nouvelle') {
      app.editionAnnulationsBenka({source:classeur,oldValue,range:{getSheet:()=>classeur.getSheetByName('Commandes'),
        getColumn:()=>col,getLastColumn:()=>fin,getRow:()=>2,getLastRow:()=>3}});
    }
  };
}

test('installation rejouable, historique et réinstallation sans crédit rétroactif',()=>{
  const h=atelier();
  h.commande(A,'Annulée'); h.commande(B,'Confirmée');
  h.installer();h.installer();h.verifier();
  assert.equal(h.triggers.length,2);assert.equal(h.journal.length,2);
  assert.equal(h.journal[0][1],'Historique');assert.equal(h.opus[4],0);
  h.statut(A,'Nouvelle'); h.verifier(); h.statut(A,'Annulée');
  h.statut(B,'Annulée'); h.installer(); h.verifier();
  assert.equal(h.opus[4],1); assert.equal(h.cache,1);
});

test('débit, annulation, GET boutique, doublon, réouverture et nouvelle annulation sur les deux onglets',()=>{
  const h=atelier();
  h.opus[4]=1; h.oslo[3]=2; h.installer();
  const items=[{id:'opus',cle:'noir',pointure:38,q:1},{id:'oslo',cle:'tabac',pointure:36,q:2}];
  assert.equal(h.app.retirerDuStock(items),null);
  assert.equal(h.opus[4],0);assert.equal(h.oslo[3],0);
  h.commande(A,'Nouvelle',mixte,3);
  h.tabs.Articles.rows.push(['',A,'Oslo','Tabac cognac',36,2],['',A,'Opus','Noir',38,1]);
  h.statut(A,'Annulée'); h.edition(18,18);
  assert.equal(h.opus[4],0);
  h.edition();h.edition();h.verifier();
  assert.deepEqual(h.app.doGet().stock.oslo.tabac,[2,0,0,0,0]);
  assert.deepEqual(h.app.doGet().stock.opus.noir,[0,1,0,0,0]);
  assert.equal(h.journal.length,1);
  h.statut(A,'Confirmée');h.edition();h.verifier();
  assert.equal(h.opus[4],0); assert.equal(h.oslo[3],0);
  h.statut(A,'Annulée');h.edition();
  assert.equal(h.opus[4],1); assert.equal(h.oslo[3],2);
  assert.equal(h.cache,4); assert.equal(h.journal.length,3);
});

test('collage sur plusieurs lignes, tri et modification par API sans événement',()=>{
  const h=atelier();h.installer();
  for(const ref of [A,B,C]) h.commande(ref);
  h.verifier();
  h.statut(A,'Annulée');h.statut(B,'Annulée');h.edition(2,4);
  assert.equal(h.opus[4],2);
  h.tabs.Commandes.rows.splice(1,3,...h.tabs.Commandes.rows.slice(1).reverse());
  h.statut(C,'Annulee');h.verifier();h.verifier();
  assert.equal(h.opus[4],3);assert.equal(h.journal.length,6);
});

test('panne avant ou après validation du lot, la reprise ne double aucune paire',()=>{
  for(const moment of ['avant','après']){
    const h=atelier();h.commande(A,'Nouvelle',mixte,3);h.installer();h.statut(A,'Annulée');
    h.panne(moment);assert.throws(()=>h.verifier());
    assert.equal(h.opus[4],h.journal.length-1);
    assert.equal(h.oslo[3],2*(h.journal.length-1));
    h.panne(null);h.verifier();h.verifier();
    assert.equal(h.opus[4],1);assert.equal(h.oslo[3],2);assert.equal(h.journal.length,2);
  }
});

test('une rupture manuelle, une formule ou une donnée manquante suspend toute la commande concernée',()=>{
  for(const valeur of ['rupture','=1+1','',-1,1.5]) {
    const h=atelier();h.commande(A,'Nouvelle',mixte,3);h.commande(B);
    h.installer();h.oslo[3]=valeur;
    h.statut(A,'Annulée');h.statut(B,'Annulée');h.verifier();
    assert.equal(h.opus[4],1);assert.equal(h.oslo[3],valeur);
    assert.equal(h.journal[2][1],'À vérifier');assert.equal(h.alertes,1);
    h.oslo[3]=5;h.verifier();assert.equal(h.oslo[3],5);
  }
});

test('réouverture sans assez de stock signalée, aucune réservation partielle',()=>{
  const h=atelier();h.installer();h.commande(A,'Annulée',mixte,3);h.edition();
  h.oslo[3]=0;h.statut(A,'Nouvelle');h.verifier();
  assert.equal(h.opus[4],1);assert.equal(h.oslo[3],0);assert.equal(h.journal.at(-1)[1],'À vérifier');
  h.statut(A,'Annulée');h.verifier();assert.equal(h.opus[4],1);
});

test('doublons, colis expédiés et références hors site passent en contrôle manuel',()=>{
  const h=atelier();h.commande(A,'Expédiée');h.installer();
  h.statut(A,'Annulée');h.commande(B,'Annulée');h.commande(B);h.commande('MANUEL','Annulée');
  h.verifier();h.verifier();
  assert.equal(h.journal.filter(l=>l[1]==='À vérifier').length,3);
  assert.equal(h.opus[4],0);assert.equal(h.cache,0);
});

test('journal absent, ligne de stock en double ou entêtes modifiés, aucun crédit aveugle',()=>{
  const h=atelier();h.installer();h.commande(A,'Annulée');
  h.tabs.Stock.rows.push([...h.opus]);h.edition();assert.equal(h.opus[4],0);
  h.tabs.Commandes.rows[0][2]='Déplacé';assert.throws(()=>h.verifier(),/colonnes/);
  delete h.tabs[suivi];assert.throws(()=>h.verifier(),/introuvable/);assert.throws(()=>h.installer(),/journal/);
});

test('commande récente annulée avant le premier contrôle, ancienne dénomination Oslo et import sans débit',()=>{
  const h=atelier();h.installer();h.commande(A,'Annulée','1 × Oslo Tabac — pointure 36');
  h.commande(B,'Annulée');h.commande(C,'Annulée');
  h.props.set('cles',JSON.stringify({ok:{r:A,t:Date.now()},expire:{r:C,t:Date.now()-86400000}}));
  h.verifier();h.verifier();
  assert.equal(h.oslo[3],1);assert.equal(h.opus[4],0);
  assert.equal(h.journal.filter(l=>l[1]==='À vérifier').length,2);
});

test('une correction manuelle concurrente interrompt le lot puis sert de base à la reprise',()=>{
  const h=atelier();h.commande(A);h.installer();h.statut(A,'Annulée');
  h.avantEcriture(()=>{h.opus[4]=6;});
  assert.throws(()=>h.verifier(),/modifié en cours/);
  assert.equal(h.opus[4],6);assert.equal(h.journal.length,1);
  h.avantEcriture(null);h.verifier();h.verifier();
  assert.equal(h.opus[4],7);assert.equal(h.journal.length,2);
});
