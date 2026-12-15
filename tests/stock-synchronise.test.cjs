const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const settle = () => new Promise(resolve => setImmediate(resolve));

// Les deux onglets et le GET Apps Script tournent en mémoire, sans appel réseau.
function tableur() {
  const app = vm.createContext({
    CacheService: {getScriptCache: () => ({get: () => null, put() {}})}
  });
  vm.runInContext(fs.readFileSync('integrations/tableur.gs', 'utf8'), app);
  const sheets = {}, lignes = {};
  for (const [name, ids, headers] of [
    ['Stock', ['opus','as'], app.COL_STOCK],
    ['Stock Oslo', ['oslo'], app.COL_STOCK_OSLO]
  ]) {
    const rows = [headers];
    for (const id of ids) {
      lignes[id] = {};
      for (const cle of app.CATALOGUE[id].coloris) {
        const row = app.ligneStock(id, cle, rows.length + 1);
        lignes[id][cle] = row;
        rows.push(row);
      }
    }
    sheets[name] = {
      getName: () => name, getLastRow: () => rows.length,
      getRange(r,c,h=1,w=1) {
        return {
          getValues: () => rows.slice(r-1,r-1+h).map(row => row.slice(c-1,c-1+w)),
          getValue: () => rows[r-1][c-1]
        };
      }
    };
  }
  app.classeurStock = () => ({getSheetByName: name => sheets[name]});
  app.reponse = data => structuredClone(data);
  return {lignes, get: () => app.doGet(), retirer: ligne => app.retirerDuStock([ligne])};
}

function boutique() {
  const sheet = tableur(), events = {}, store = new Map(), requests = [];
  let tick, draws = 0;
  const listen = (name,fn) => { events[name] = fn; };
  const document = {hidden:false, visibilityState:'visible', querySelector:()=>null, addEventListener:listen};
  const ctx = vm.createContext({
    document, addEventListener:listen, navigator:{onLine:true}, location:{pathname:'/collection/',hash:'#as-by-benka'},
    AbortController, setTimeout, clearTimeout,
    setInterval(fn,ms) { assert.equal(ms,30000); tick = fn; return 1; },
    SHOP:{tableur:'https://example.invalid/stock'}, STATIC:true, HASCLAUDE:false,
    draw(){draws++;}, nbPhotos:()=>1, visuel:()=>'<img>',
    localStorage:{getItem:key=>store.get(key), setItem:(key,value)=>store.set(key,value)},
    fetch(url,options) {
      return new Promise((resolve,reject)=>{
        requests.push({url,options,ok:()=>resolve({ok:true,json:async()=>sheet.get()}),reject});
      });
    }
  });
  ctx.window = ctx;
  const run = code => vm.runInContext(code,ctx);
  for (const name of ['02-catalogue','02b-black-friday-prix','04-outils','06-collection','07-fiche','08-panier','14b-stock']) {
    run(fs.readFileSync('src/scripts/'+name+'.js','utf8'));
  }
  run('S.panel="sheet"; S.sheet={id:"as",c:"camel",s:37}; suivreStockTableur()');
  async function answer() { requests.at(-1).ok(); await settle(); }
  return {
    sheet,run,requests,answer,tick:()=>tick(),draws:()=>draws,
    cache:()=>JSON.parse(store.get('benkashoes.stock')),
    fire:(type,event={})=>events[type](event),
    hide(hidden) {
      document.hidden=hidden;
      document.visibilityState=hidden?'hidden':'visible';
      events.visibilitychange();
    }
  };
}

test('édition D:H dans les deux onglets : baisse, rupture et réassort sur la fiche ouverte',async()=>{
  const h=boutique(), {as,opus,oslo}=h.sheet.lignes;
  as.camel[3]=7;
  await h.answer();
  assert.match(h.run('sheetHTML()'),/37 · 7 en stock/);
  assert.equal(h.run('commandable(prod("oslo"))'),true);
  as.camel[3]=2;
  opus.beige[4]='Rupture';
  oslo.noir[3]=0;
  h.tick(); await h.answer();
  assert.match(h.run('sheetHTML()'),/37 · 2 en stock/);
  assert.equal(h.run('stockCol(prod("opus"),"beige",1)'),0);
  assert.equal(h.run('stockCol(prod("oslo"),"noir",0)'),0);
  assert.match(h.sheet.retirer({id:'opus',cle:'beige',pointure:38,q:1}),/épuisé/);
  as.camel.fill('rupture',3,8);
  h.tick(); await h.answer();
  assert.match(h.run('sheetHTML()'),/data-act="show-restock"/);
  assert.match(h.run('productCard(prod("as"),"camel",0)'),/Indisponible en ligne/);
  as.camel[3]=4;
  h.tick(); await h.answer();
  assert.equal(h.cache().stock.as.camel[0],4);
  assert.match(h.run('sheetHTML()'),/data-act="add"/);
  assert.doesNotMatch(h.run('productCard(prod("as"),"camel",0)'),/Indisponible en ligne/);
  assert.equal(h.draws(),4);
});

test('une réponse identique ou une panne préserve la fiche et le dernier stock valide',async()=>{
  const h=boutique();
  h.sheet.lignes.as.camel[3]=1;
  await h.answer();
  h.tick(); await h.answer();
  h.tick(); h.requests.at(-1).reject(new Error('hors ligne')); await settle();
  assert.equal(h.draws(),1);
  assert.equal(h.cache().stock.as.camel[0],1);
  assert.match(h.run('sheetHTML()'),/37 · 1 en stock/);
  h.sheet.lignes.as.camel[3]=8;
  h.fire('online'); await h.answer();
  assert.match(h.run('sheetHTML()'),/37 · 8 en stock/);
});

test('pas de requêtes concurrentes ni de lecture périodique en arrière-plan, reprise au retour',async()=>{
  const h=boutique();
  h.tick(); h.fire('online'); h.fire('pageshow',{persisted:true});
  assert.equal(h.requests.length,1);
  assert.equal(h.requests[0].url,'https://example.invalid/stock');
  assert.equal(h.requests[0].options.cache,'no-store');
  await h.answer();
  h.hide(true); h.tick();
  assert.equal(h.requests.length,1);
  h.sheet.lignes.as.camel[3]=3;
  h.hide(false);
  assert.equal(h.requests.length,2);
  await h.answer();
  assert.match(h.run('sheetHTML()'),/37 · 3 en stock/);
  h.fire('pageshow',{persisted:true});
  assert.equal(h.requests.length,3);
  await h.answer();
});

test('un panier trop rempli conserve les paires et la livraison redevient possible au réassort',async()=>{
  const h=boutique();
  const ligne=h.sheet.lignes.as.camel;
  ligne[3]=3;
  await h.answer();
  h.run('S.panel="cart"; S.cart=[{id:"as",c:"camel",s:37,q:3}]; function actionsPartageTrio(){return "";}');
  assert.match(h.run('cartHTML()'),/Passer à la livraison/);
  ligne[3]=1;
  h.tick();await h.answer();
  const html=h.run('cartHTML()');
  assert.match(html,/Camel · 37 : 1 en stock/);
  assert.match(html,/data-act="next" disabled/);
  assert.equal(h.run('S.cart[0].q'),3);
  h.run(`S.step=2;
    const form={value:"  Saisie en cours  "},alertBox={},submit={};
    document.querySelector=s=>s==='#checkout-livraison'?form:s.includes('checkout-error')?alertBox:submit;`);
  const avant=h.draws();
  ligne[3]='rupture';
  h.tick();await h.answer();
  assert.match(h.run('alertBox.textContent'),/rupture de stock/);
  assert.equal(h.run('submit.disabled'),true);
  ligne[3]=4;
  h.tick();await h.answer();
  assert.equal(h.run('submit.disabled'),false);
  assert.equal(h.run('alertBox.hidden'),true);
  assert.equal(h.run('form.value'),'  Saisie en cours  ');
  assert.equal(h.draws(),avant);
});

test('dernière paire : une réponse perdue permet seulement la même tentative de commande',async()=>{
  const h=boutique();
  h.sheet.lignes.as.camel[3]=1;
  await h.answer();
  h.run(`S.cart=[{id:'as',c:'camel',s:37,q:1}];S.panel='cart';S.step=2;
    const MODE='local',envois=[],client={name:'Test',phone:'0600000000',email:'test@example.invalid',addr:'Rue',city:'Fès',country:'Maroc'};
    function readForm(){return {...client};}
    function afficherErreursLivraison(){} function toast(){} function saveLocal(){} function mesurerAchat(){}
    function cleCommande(){return 'cle-'+envois.length;}
    function newRef(){return 'BS-TEST';}
    async function envoyerAuTableur(o,cle){
      envois.push(cle);
      return envois.length===1?{ok:false,incertain:true,message:'À vérifier'}:{ok:true,ref:'BS-TEST'};
    }`);
  await h.run('placeOrder()');
  h.sheet.lignes.as.camel[3]=0;
  h.tick();await h.answer();
  await h.run('client.city="Rabat";placeOrder()');
  assert.equal(h.run('envois.length'),1);
  await h.run('client.city="Fès";S.step=2;placeOrder()');
  assert.deepEqual(Array.from(h.run('envois')),['cle-0','cle-0']);
  assert.equal(h.run('S.step'),3);
});
