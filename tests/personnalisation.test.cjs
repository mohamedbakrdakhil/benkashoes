const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('src/scripts/14c-personnalisation.js','utf8');

function element(tag,...enfants) {
  return {
    nodeType:1, tag, childNodes:enfants,
    matches(){return tag==='em';},
    replaceChildren(...values){this.childNodes=values;},
    get textContent(){return this.childNodes.map(v=>v.nodeType===3?v.data:v.textContent).join('');},
    set textContent(s){this.replaceChildren({nodeType:3,data:s});}
  };
}
const texte = data=>({nodeType:3,data});
const config = (...actions)=>({version:1,revision:'v1',actions});
const titre = text=>({type:'title',text});
const remplacer = (from,to,page='all')=>({type:'replace',page,from,to});

function monter(page='home'){
  const h1=element('h1',texte('Jusqu’à '),element('em',texte('minuit.')));
  const lien=element('a',texte('La maison'));
  const barre=element('div',element('a',texte('Livraison offerte au Maroc')));
  const styles=new Set(),appels=[];
  const boutique={
    dataset:{page},
    querySelector:s=>({'#home-title':h1,'.edition-service':barre})[s],
    querySelectorAll(s){
      assert.doesNotMatch(s,/(?:#overlays|#cart|\.grid|\.card-|\.family-|\.edition-prix|#pack-guide|\.bf-trio)/);
      return [h1,lien];
    }
  };
  const document=Object.assign(new EventTarget(),{
    hidden:false,querySelector:s=>s==='#shopview'?boutique:null,createElement:element,
    head:{append(el){styles.add(el);el.remove=()=>styles.delete(el);}}
  });
  const window=new EventTarget();
  let tick,pending;
  const fetch=(url,options)=>{
    appels.push({url,options});
    return new Promise(resolve=>{pending=resolve;});
  };
  const setInterval=(f,ms)=>{assert.equal(ms,60000);tick=f;};
  vm.runInNewContext(source,{document,window,location:{protocol:'https:'},setInterval,
    setTimeout,clearTimeout,fetch,AbortController});
  async function repondre(json,status=200){
    assert.ok(pending,'une seule requête doit être en attente');
    pending({status,ok:status===200,json:async()=>json});
    pending=null;
    await new Promise(resolve=>setImmediate(resolve));
  }
  return {h1,lien,barre,styles,appels,document,window,tick,repondre,
    async actualiser(json,status){tick();await repondre(json,status);}};
}

test('mises à jour et retrait rétablissent les nœuds d’origine, y compris les liens et emphases',async()=>{
  const h=monter(),em=h.h1.childNodes[1],a=h.barre.childNodes[0];
  const bandeau={type:'banner',text:'Portes ouvertes',color:'#ffffff',background:'#112233'};
  const debut=config(bandeau,titre('La fête'),remplacer('La maison','Notre atelier'));
  await h.repondre(debut);
  assert.equal(h.barre.textContent,'Portes ouvertes');
  assert.equal(h.h1.textContent,'La fête');
  assert.equal(h.lien.textContent,'Notre atelier');
  const style=[...h.styles][0];
  await h.actualiser({...debut,revision:'v2'});
  assert.deepEqual([...h.styles],[style]);
  await h.actualiser(config(remplacer('Jusqu’à minuit.','À demain !'),remplacer('La maison','La maison Benka')));
  assert.equal(h.barre.childNodes[0],a);
  assert.equal(h.h1.textContent,'À demain !');
  assert.equal(h.lien.textContent,'La maison Benka');
  assert.equal(h.styles.size,0);
  await h.actualiser(config());
  assert.equal(h.h1.childNodes[1],em);
  assert.equal(h.h1.textContent,'Jusqu’à minuit.');
  assert.equal(h.lien.textContent,'La maison');
});

test('la configuration ne fournit ni code, ni HTML, ni sélecteur ou couleur arbitraire',async()=>{
  const h=monter('maison');
  const brut='<img src=x onerror=alert(1)>$&';
  await h.repondre(config(
    titre('Accueil exclusif'),remplacer('La maison','Erreur','collection'),remplacer('La maison',brut,'maison'),
    {type:'theme',target:'titles',value:'#fff;display:none'},
    {type:'theme',target:'__proto__',value:'#ffffff'},
    {type:'visibility',target:'body',hidden:true},
    {type:'banner',text:brut,color:'#ABCD12',background:'url(https://example.invalid/)'},
    {type:'replace',page:'all',from:'',to:'x'},null));
  assert.equal(h.lien.textContent,brut);
  assert.equal(h.lien.childNodes[0].nodeType,3);
  assert.equal(h.h1.textContent,'Jusqu’à minuit.');
  assert.equal(h.styles.size,0);
  assert.equal(h.barre.textContent,'Livraison offerte au Maroc');
});

test('les styles admis sont réversibles et les échecs temporaires ne défont pas la page',async()=>{
  const h=monter();
  const masquer=hidden=>({type:'visibility',target:'packs',hidden});
  const theme={type:'theme',target:'buttons',value:'#234ABC'};
  await h.repondre(config(theme,masquer(true),titre('Un titre')));
  const css=()=>[...h.styles].map(el=>el.textContent).join('');
  assert.match(css(),/#234ABC/);
  assert.match(css(),/#packs/);
  assert.doesNotMatch(css(),/#overlays|#cartbtn|#pack-guide/);
  await h.actualiser(null,503);
  await h.actualiser({version:2,revision:'autre',actions:[]});
  assert.equal(h.h1.textContent,'Un titre');
  await h.actualiser(config(masquer(true),masquer(false),theme));
  assert.equal(h.styles.size,1);
  assert.doesNotMatch(css(),/#packs,/);
  await h.actualiser(null,404);
  assert.equal(h.styles.size,0);
  assert.equal(h.h1.textContent,'Jusqu’à minuit.');
});

test('un seul GET local sans cache à la fois, pause en arrière-plan et reprise après restauration',async()=>{
  const h=monter();
  const {url,options}=h.appels[0];
  assert.equal(url,'/pilotage/config.json');
  assert.equal(options.mode,'same-origin');
  assert.equal(options.cache,'no-store');
  assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');
  h.tick();
  h.window.dispatchEvent(new Event('online'));
  assert.equal(h.appels.length,1);
  await h.repondre(config());
  h.document.hidden=true;
  h.tick();
  h.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(h.appels.length,1);
  h.document.hidden=false;
  h.document.dispatchEvent(new Event('visibilitychange'));
  await h.repondre(config(titre('Retour')));
  assert.equal(h.h1.textContent,'Retour');
  h.window.dispatchEvent(Object.assign(new Event('pageshow'),{persisted:true}));
  await h.repondre(config());
  assert.equal(h.appels.length,3);
  assert.equal(h.h1.textContent,'Jusqu’à minuit.');
});
