const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {prixBlackFriday} = require('../src/scripts/02b-black-friday-prix.js');

const expectedAS = {
  camel: [6,6,6,6,6], cognac: [6,6,6,6,6],
  noir: [12,12,12,12,12], chocolat: [6,6,6,6,6]
};
const server = fs.readFileSync('server.js', 'utf8');
function json(env, expression) {
  return JSON.parse(vm.runInContext(`JSON.stringify(${expression})`, env));
}
function serverEnv() {
  const env = vm.createContext({
    prixBlackFriday,
    str: (v, n) => String(v || '').slice(0, n),
    newRef: () => 'TEST-STOCK'
  });
  // Vraies fonctions de stock/commande, sans démarrage HTTP ni fichier de données.
  vm.runInContext(server.slice(server.indexOf('const SIZES ='), server.indexOf('async function load()')), env);
  vm.runInContext(server.slice(server.indexOf('function buildOrder('), server.indexOf('/* ---------- fichiers statiques')), env);
  vm.runInContext('db.catalog = defaultCatalog()', env);
  return env;
}

test('AS du 22 novembre : site, Apps Script et nouveau catalogue Node partagent les 150 paires initiales', () => {
  const site = vm.createContext({});
  vm.runInContext(fs.readFileSync('src/scripts/02-catalogue.js', 'utf8'), site);
  const apps = vm.createContext({});
  vm.runInContext(fs.readFileSync('integrations/tableur.gs', 'utf8'), apps);
  const node = serverEnv();
  assert.deepEqual(json(site, 'CATALOG.find(p => p.id === "as").stock'), expectedAS);
  assert.deepEqual(json(apps, 'STOCK_DEPART.as'), expectedAS);
  assert.deepEqual(json(node, 'defaultCatalog().stock.as'), expectedAS);
  for (const [env, price] of [[site, 'CATALOG.find(p => p.id === "as").price'], [apps, 'CATALOGUE.as.prix'], [node, 'SEED.as.price']]) {
    assert.equal(vm.runInContext(price, env), 299);
  }
});

test('Node : grille initiale indépendante et ancien stock enregistré préservé, y compris les ruptures', () => {
  const env = serverEnv();
  vm.runInContext('const fresh = grilleSeed("as"); fresh.noir[0] = 0; fresh.camel[0] = 2;', env);
  assert.deepEqual(json(env, 'grilleSeed("as")'), expectedAS);
  vm.runInContext('db.catalog.stock.as = {noir:[0,1,2,3,4],camel:[1,0,2,0,3]};', env);
  assert.deepEqual(json(env, 'grille("as")'), {noir:[0,1,2,3,4],camel:[1,0,2,0,3]});
  vm.runInContext('db.catalog.stock.as = [0,1,2,3,4];', env);
  const legacy = json(env, 'grille("as")');
  for (const color of Object.keys(expectedAS)) assert.deepEqual(legacy[color], [0,1,2,3,4]);
});

test('Node : une vente AS retire la bonne pointure et le repli des autres coloris respecte Noir 12 / autres 6', () => {
  const env = serverEnv();
  vm.runInContext('db.catalog.stock.as = {camel:[6,6,6,6,6],chocolat:[0,0,0,0,0]};', env);
  env.input = {items:[{id:'as',colorKey:'camel',size:37,q:3}],customer:{name:'Test local'}};
  const result = json(env, 'buildOrder(input, "atelier")');
  assert.equal(result.order.total, 897);
  assert.deepEqual(json(env, 'db.catalog.stock.as'), {
    camel:[3,6,6,6,6], cognac:[6,6,6,6,6],
    noir:[12,12,12,12,12], chocolat:[0,0,0,0,0]
  });
  assert.deepEqual(json(env, 'grilleSeed("as")'), expectedAS);
});

const osloExpected = {noir:[10,10,10,10,10],gris:[5,5,5,5,5],'bleu-marine':[5,5,5,5,5],
  burgundy:[5,5,5,5,5],marron:[5,5,5,5,5],tabac:[5,5,5,5,5],beige:[5,5,5,4,4],taupe:[5,5,5,5,5]};
function stockSheet(rows,name='Stock') {
  return {
    getLastRow:()=>rows.length,getName:()=>name,
    getRange(r,c,h=1,w=1){
      const read=()=>Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>rows[r+i-1]?.[c+j-1]??''));
      function write(i,j,value){(rows[r+i-1]||=[])[c+j-1]=value;}
      return {getValues:read,getValue:()=>read()[0][0],setValue:v=>write(0,0,v),setValues:values=>values.forEach((row,i)=>row.forEach((v,j)=>write(i,j,v)))};
    }
  };
}

test('Oslo : deux onglets indépendants, migration idempotente, GET en lecture et panier mixte tout ou rien',()=>{
  const env=vm.createContext({console});
  vm.runInContext(fs.readFileSync('integrations/tableur.gs','utf8'),env);
  const rows=[['Modèle','Cuir','clé',37,38,39,40,41,'Total']];
  for(const id of ['opus','as']){
    const catalog=json(env,'CATALOGUE.'+id);
    for(const cle of catalog.coloris) rows.push([catalog.nom,cle,cle,8,2,0,1,4,'=SUM(D'+(rows.length+1)+':H'+(rows.length+1)+')']);
  }
  const original=structuredClone(rows),osloRows=[];
  const sheets={'Stock':stockSheet(rows)};
  const classeur={
    getSheetByName(nom){return sheets[nom]||null;},
    insertSheet(nom){assert.equal(nom,'Stock Oslo');assert.equal(sheets[nom],undefined);return sheets[nom]=stockSheet(osloRows,nom);}
  };
  let locked=false;
  Object.assign(env,{
    classeurStock:()=>classeur,habillerStock:f=>assert.equal(f.getName(),'Stock Oslo'),
    LockService:{getScriptLock:()=>({waitLock(){assert.equal(locked,false);locked=true;},releaseLock(){locked=false;}})},
    SpreadsheetApp:{flush(){}},CacheService:{getScriptCache:()=>({remove(){}})}
  });
  const run=code=>vm.runInContext(code,env),read=()=>json(env,'lireStock()');
  assert.deepEqual(read().opus.beige,[8,2,0,1,4]);
  assert.equal(read().oslo,undefined);
  assert.deepEqual(Object.keys(sheets),['Stock']);
  const mixed=JSON.stringify([{id:'opus',cle:'beige',pointure:41,q:2},{id:'oslo',cle:'beige',pointure:36,q:5}]);
  assert.match(run('retirerDuStock('+mixed+')'),/Stock introuvable/);
  assert.deepEqual(rows,original);
  assert.equal(run('installerCollectionOslo()'),8);
  assert.equal(locked,false);
  assert.deepEqual(rows,original);
  assert.equal(rows.length,13);
  assert.equal(osloRows.length,9);
  assert.deepEqual(osloRows[0],['Modèle','Cuir','clé','36','37','38','39','40','Total']);
  assert.deepEqual(osloRows.map(r=>r.length),Array(9).fill(9));
  assert.deepEqual(read().oslo,osloExpected);
  assert.equal(Object.values(read().oslo).flat().reduce((a,b)=>a+b,0),223);
  assert.equal(run('retirerDuStock('+mixed+')'),null);
  assert.deepEqual(read().opus.beige,[8,2,0,1,2]);
  assert.deepEqual(read().as.noir,[8,2,0,1,4]);
  assert.deepEqual(read().oslo.beige,[0,5,5,4,4]);
  const after=structuredClone(rows);
  assert.match(run('retirerDuStock('+mixed+')'),/épuisé/);
  assert.deepEqual(rows,after);
  assert.equal(run('installerCollectionOslo()'),0);
  assert.deepEqual(read().oslo.beige,[0,5,5,4,4]);
  assert.equal(run("caseStock(feuilleStockOslo(),'oslo','beige',41)"),null);
  assert.equal(run("caseStock(feuilleStock(),'opus','beige',36)"),null);
  const trio={items:[{id:'oslo',colorKey:'taupe',size:36,q:2},{id:'oslo',colorKey:'burgundy',size:40,q:1}],
    customer:{name:'Test local',phone:'0600000000',email:'essai@example.invalid',addr:'Test',city:'Fès'},expectedTotal:799};
  env.trioInput=JSON.stringify(trio);
  const cmd=run('construireCommande(JSON.parse(trioInput)).commande');
  assert.equal(cmd.total,799);
  env.trioLines=cmd.lignes;
  assert.equal(run('retirerDuStock(trioLines)'),null);
  assert.deepEqual(read().oslo.taupe,[3,5,5,5,5]);
  assert.deepEqual(read().oslo.burgundy,[5,5,5,5,4]);
  assert.deepEqual(rows,after);
  const osl=sheets['Stock Oslo'], getRange=osl.getRange.bind(osl);
  osl.getRange=function(r,c,h,w) {
    const range=getRange(r,c,h,w);
    if(r===2 && c===4) range.setValue=()=>{throw Error('Onglet protégé');};
    return range;
  };
  env.console={warn(){}};
  const blocked=JSON.stringify([{id:'opus',cle:'beige',pointure:41,q:1},{id:'oslo',cle:'noir',pointure:36,q:1}]);
  assert.throws(()=>run('retirerDuStock('+blocked+')'),/Onglet protégé/);
  assert.deepEqual(rows,after);
  assert.deepEqual(read().oslo.noir,[10,10,10,10,10]);
});

test('Oslo : panier Oslo + deux Opus au tarif unitaire et trio Oslo à 799 DH dans les deux services',()=>{
  const apps=vm.createContext({});
  vm.runInContext(fs.readFileSync('integrations/tableur.gs','utf8'),apps);
  const node=serverEnv();
  assert.deepEqual(json(node,'grille("oslo")'),osloExpected);
  const customer={name:'Test local',phone:'0600000000',email:'essai@example.invalid',addr:'Test',city:'Fès',country:'Maroc'};
  const input={items:[{id:'oslo',colorKey:'taupe',size:36,q:1,unit:1},{id:'opus',colorKey:'beige',size:41,q:2}],customer,expectedTotal:857};
  for(const [env,expression,key,err] of [[apps,'construireCommande(JSON.parse(input))','commande','erreur'],[node,'buildOrder(JSON.parse(input),"boutique")','order','error']]){
    env.input=JSON.stringify(input);
    const order=json(env,expression)[key];
    assert.equal(order.total,857);assert.equal(order.packs,0);
    for (const [id,size,c] of [['oslo',41,'taupe'],['opus',36,'noir'],['as',36,'camel']]) {
      env.input=JSON.stringify({items:[{id,colorKey:c,size,q:1}],customer});
      assert.match(json(env,expression)[err],/Pointure invalide/);
    }
    env.input=JSON.stringify({items:[{id:'oslo',colorKey:'noir',size:40,q:3}],customer,expectedTotal:897});
    assert.match(json(env,expression)[err],/montant/i);
    env.input=JSON.stringify({items:[{id:'oslo',colorKey:'noir',size:40,q:3}],customer,expectedTotal:799});
    assert.equal(json(env,expression)[key].total,799);
  }
  assert.deepEqual(json(node,"grille('oslo').taupe"),[4,5,5,5,5]);
  assert.deepEqual(json(node,"grille('oslo').noir"),[10,10,10,10,7]);
});
