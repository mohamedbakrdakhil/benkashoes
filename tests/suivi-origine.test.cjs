const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const mesure=fs.readFileSync('src/scripts/00-mesure.js','utf8'),origine=fs.readFileSync('src/scripts/00c-origine.js','utf8');
const magasin=(init={})=>{const m=new Map(Object.entries(init));return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m}};
function page({url='https://www.benkashoes.ma/',referrer='',ua='Mozilla/5.0 (Linux; Android 14)',local={},session={},ids={}}={}){
  const scripts=[],u=new URL(url);let recharge=0;
  const env=vm.createContext({URL,Date,JSON,console,navigator:{userAgent:ua},localStorage:magasin(local),sessionStorage:magasin(session),
    location:{href:url,hash:u.hash,reload(){recharge++}},document:{referrer,cookie:'',createElement:()=>({}),head:{appendChild:e=>scripts.push(e.src)}}});
  vm.runInContext('window=globalThis',env);
  vm.runInContext(mesure.replace(/const MESURE=\{[^}]*\}/,'const MESURE='+JSON.stringify({ga4:'',clarity:'',tiktok:'',...ids}))+'\n'+origine,env);
  return {env,scripts,run:c=>vm.runInContext(c,env),rechargements:()=>recharge};
}
const oui={'benka.suivi':JSON.stringify({choix:'oui',t:Date.now()})},non={'benka.suivi':JSON.stringify({choix:'non',t:Date.now()})};
const IDS={ga4:'G-TEST123456',clarity:'abcdefghij',tiktok:'ABCDEFGHIJKLMNOPQRST'};
const lire=(url,ref='',ua='')=>{const p=page();p.env.a=[url,ref,ua];return JSON.parse(p.run('JSON.stringify(lireOrigine(...a))'))};
const S='https://www.benkashoes.ma/';

test('chaque provenance courante tombe dans le bon canal',()=>{
  for(const [url,ref,ua,canal,type] of [
    [S+'?utm_source=ig&utm_medium=paid&utm_campaign=Trio+Oslo','','','Instagram','Publicité'],
    [S+'?utm_source=fb&utm_medium=paid','','','Facebook','Publicité'],
    [S+'?utm_source=tiktok&utm_medium=paid','','','TikTok','Publicité'],
    [S+'?utm_source=instagram&utm_medium=influence&utm_campaign=salma','','','Instagram','Influence'],
    [S+'?gclid=x','https://www.google.com/','','Google','Publicité'],
    [S,'https://www.google.co.ma/','','Google','Gratuit ou non marqué'],
    [S,'android-app://com.google.android.googlequicksearchbox/','','Google','Gratuit ou non marqué'],
    [S+'?fbclid=x','https://l.instagram.com/','','Instagram','Gratuit ou non marqué'],
    [S+'?fbclid=x','','','Facebook','Gratuit ou non marqué'],
    [S+'?fbclid=x','','iPhone Instagram 300.0','Instagram','Gratuit ou non marqué'],
    [S,'','iPhone [FBAN/FBIOS;FBAV/450]','Facebook','Gratuit ou non marqué'],
    [S,'','musical_ly_2023 BytedanceWebview','TikTok','Gratuit ou non marqué'],
    [S,'https://chatgpt.com/','','Assistant IA','Gratuit ou non marqué'],
    [S,'https://gemini.google.com/','','Assistant IA','Gratuit ou non marqué'],
    [S,'https://www.avito.ma/x','','Autre site','Gratuit ou non marqué'],
    [S,'https://benkashoes.ma/aide/','','Direct ou inconnu','Inconnu'],
    [S,'','','Direct ou inconnu','Inconnu'],
    [S,'https://notfacebook.com/','','Autre site','Gratuit ou non marqué'],
  ]){const o=lire(url,ref,ua);assert.equal(o.canal,canal,url+' '+ref+' '+ua);assert.equal(o.type,type,url+' '+ref);}
});
test('une étiquette ne transporte ni e-mail, ni téléphone, ni formule',()=>{
  assert.equal(lire(S+'?utm_source=ig&utm_campaign=amina@exemple.ma').campagne,'');
  assert.equal(lire(S+'?utm_source=ig&utm_campaign=0612345678').campagne,'');
  assert.equal(lire(S+'?utm_source=ig&utm_campaign=20261205').campagne,'20261205');
  assert.doesNotMatch(lire(S+'?utm_source=ig&utm_campaign=%3DIMPORTXML(%22x%22)').campagne,/^[=@]|["<>]/);
  assert.equal(lire(S+'?utm_source=ig&utm_campaign='+'a'.repeat(500)).campagne.length,80);
});
test('la navigation interne et une page suivante gardent l’origine de la visite',()=>{
  const a=page({url:S+'?utm_source=ig&utm_medium=paid&utm_campaign=noel',local:oui});
  const session=Object.fromEntries(a.env.sessionStorage.m),local=Object.fromEntries(a.env.localStorage.m);
  const b=page({url:S+'collection/',referrer:S,session,local});
  const o=b.run('origineCommande()');
  assert.equal(o.derniere.campagne,'noel');assert.equal(o.premiere.campagne,'noel');assert.equal(o.appareil,'Android');
  const c=page({url:S,referrer:'https://www.google.com/',local}).run('origineCommande()');
  assert.equal(c.derniere.canal,'Google');assert.equal(c.premiere.canal,'Instagram');
});
test('le site précédent survit à la redirection des anciennes adresses',()=>{
  const o=page({url:S+'collection/#opus-beige',referrer:S,session:{'benka.referent':'https://l.instagram.com/'}}).run('origineCommande()');
  assert.equal(o.derniere.canal,'Instagram');
});
test('sans réponse au bandeau : Meta seul, et rien de gardé d’une visite à l’autre',()=>{
  const p=page({url:S+'?utm_source=ig',ids:IDS});
  assert.deepEqual(p.scripts,['https://connect.facebook.net/en_US/fbevents.js']);
  assert.equal(p.env.localStorage.m.has('benka.origine'),false);
  assert.equal(p.run('origineCommande()').derniere.canal,'Instagram');
});
test('refus : aucun outil chargé, aucune origine jointe',()=>{
  const p=page({url:S+'?utm_source=ig',local:non,ids:IDS});
  assert.deepEqual(p.scripts,[]);p.run("mesure('AddToCart',{})");
  assert.equal(JSON.stringify(p.run('origineCommande()')),'{"derniere":{"canal":"Suivi refusé"}}');
});
test('accord : les trois outils se chargent une fois, puis un refus les coupe',()=>{
  const p=page({ids:IDS});p.run("repondreSuivi('oui');demarrerSuivi()");
  assert.equal(p.scripts.length,4);
  for(const h of ['googletagmanager.com','clarity.ms','analytics.tiktok.com'])assert.equal(p.scripts.filter(s=>s.includes(h)).length,1,h);
  p.run("repondreSuivi('non')");assert.equal(p.run('fbq.disabled'),true);assert.equal(p.rechargements(),1);
});
test('l’écran des commandes ne charge ni Google, ni Clarity, ni TikTok',()=>{
  assert.equal(page({url:S+'#admin',local:oui,ids:IDS}).scripts.filter(s=>!s.includes('facebook')).length,0);
});
test('un achat arrive chez Google avec la référence de la commande et sans coordonnée',()=>{
  const p=page({local:oui,ids:IDS});
  p.run("mesure('Purchase',{content_ids:['opus-beige'],value:279,currency:'MAD'},'cle-1',{ref:'BS-2612-ABCDE',articles:[{id:'opus-beige',nom:'Opus Beige',pointure:38,prix:279,q:1}]})");
  const e=Array.from(p.env.dataLayer).map(a=>Array.from(a)).find(a=>a[1]==='purchase');
  assert.equal(e[2].transaction_id,'BS-2612-ABCDE');assert.equal(e[2].currency,'MAD');assert.equal(e[2].value,279);
  assert.equal(JSON.stringify(e[2].items),'[{"item_id":"opus-beige","item_name":"Opus Beige","item_variant":"38","price":279,"quantity":1}]');
});

test('l’origine suit la note du client sans jamais la couper',()=>{
  const n=(note,url,local={})=>{const p=page({url,local});p.env.note=note;return p.run('noteAvecOrigine(note,origineCommande())')};
  const pub=S+'?utm_source=ig&utm_medium=paid&utm_campaign=trio-noel';
  assert.equal(n('',pub),'[Origine : Instagram · Publicité · trio-noel]');
  assert.equal(n('Pied large',pub),'Pied large\n[Origine : Instagram · Publicité · trio-noel]');
  assert.equal(n('',S),'[Origine : Direct ou inconnu]');
  assert.equal(n('Pied large',pub,non),'Pied large');
  const longue='a'.repeat(490);assert.equal(n(longue,pub),longue);
  assert.equal(page().run("noteAvecOrigine('x',undefined)"),'x');
});

function script(){
  const lignes=[],formules=[];
  const plage={setNumberFormat(){return this},setFontWeight(){return this},setBackground(){return this},setValues(v){lignes.push(v[0]);return this},setFormulas(v){formules.push(v[0]);return this}};
  const f={getLastRow:()=>lignes.length,getRange:()=>plage,setFrozenRows(){}};let cree=false;
  const classeur={getSheetByName:()=>cree?f:null,insertSheet:()=>{cree=true;return f},getNumSheets:()=>4};
  const env=vm.createContext({console:{error(){}}});
  vm.runInContext(fs.readFileSync('integrations/tableur.gs','utf8')+'\n'+fs.readFileSync('integrations/origine.gs','utf8'),env);
  env.feuille=()=>({getParent:()=>classeur});
  return {env,lignes,formules};
}
test('Apps Script : l’origine est écrite à part et une formule reste du texte',()=>{
  const s=script();s.env.o={derniere:{canal:'Instagram',type:'Publicité',campagne:'=IMPORTXML("x")',t:1},premiere:'n’importe quoi',appareil:'iPhone'};
  vm.runInContext("ecrireOrigine(new Date(0),'BS-1',o)",s.env);
  assert.equal(s.lignes[0].length,17);const l=s.lignes[1];
  assert.equal(l.length,15);assert.equal(l[1],'BS-1');assert.equal(l[2],'Instagram');assert.equal(l[6],'\'=IMPORTXML("x")');assert.equal(l[12],'');
  assert.match(s.formules[0][0],/MATCH\(B2,Commandes!B:B,0\)/);
  for(const o of ['undefined','null','"x"','[]','{derniere:null}'])vm.runInContext("ecrireOrigine(new Date(0),'BS-2',"+o+")",s.env);
  assert.equal(s.lignes.at(-1)[2],'Non transmis');
});
test('Apps Script : une panne de l’onglet Origine ne perd pas la commande',()=>{
  const {env}=script();let ecrites=0;
  env.refDejaVue=()=>({ref:null,retenir(){}});env.reponse=v=>v;env.tropDeCommandes=()=>false;env.nouvelleReference=()=>'BS-OK';
  env.construireCommande=()=>({commande:{lignes:[],client:{},articles:'',total:279,livraison:0}});
  env.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};env.retirerDuStock=()=>null;env.ecrireArticles=()=>{};
  env.feuille=()=>({appendRow(){ecrites++},getLastRow:()=>2,getRange:()=>({setNumberFormat(){}})});
  env.MailApp={sendEmail(){}};env.envoyerAchatAMeta=()=>{};env.ecrireOrigine=()=>{throw Error('panne')};
  env.e={postData:{contents:JSON.stringify({cle:'test-only',origine:{}})}};
  const r=vm.runInContext('doPost(e)',env);assert.equal(r.ok,true);assert.equal(r.ref,'BS-OK');assert.equal(ecrites,1);
});
