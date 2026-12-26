const PHOTOS_AUTO={"opus":{"beige":{"b":"/assets/produits/opus-beige","j":[320,480,640,960],"p":[320,480,640,960],"n":[1,2,3,4,5],"w":320,"h":424},"burgundy":{"b":"/assets/produits/opus-burgundy","j":[320,480,640,960],"p":[320,480,640,960],"n":[1,2,3],"w":320,"h":424},"gris":{"b":"/assets/produits/opus-gris","j":[320,480,640,960],"p":[320,480,640,960],"n":[1,2,3,4,5],"w":320,"h":427},"marine":{"b":"/assets/produits/opus-marine","j":[320,480,640,960],"p":[320,480,640,960],"n":[1,2,3,4,5],"w":320,"h":423},"marron":{"b":"/assets/produits/opus-marron","j":[320,480,640,960],"p":[320,480,640,960],"n":[1],"w":320,"h":429},"noir":{"b":"/assets/produits/opus-noir","j":[320,480,640,960],"p":[320,480,640,960],"n":[1,2],"w":320,"h":422},"tabac":{"b":"/assets/produits/opus-tabac","j":[320,480,640,960],"p":[320,480,640,960],"n":[1,2],"w":320,"h":423},"taupe":{"b":"/assets/produits/opus-taupe","j":[320,480,640,960],"p":[320,480,640,960],"n":[1],"w":320,"h":425}}};
const SHOWROOM_SOURCE='/assets/js/showroom-8c7815b5be47.js';
const SHOWROOM_INTEGRITE='sha384-W7HRklJFUW+5/W0CRBcFaMcBwWOJXunrgnyhzsmPn8qIZOCnjc0EnOLjkdev6RIL';
const META_PIXELS=["2324082461765253","1500315425356970"];
const MESURE={"ga4":"G-LCR13BN4DX","clarity":"","tiktok":""};
const CLE_SUIVI='benka.suivi',DUREE_SUIVI=182*864e5;
let choixEnMemoire=null;
function choixSuivi(){
  try{
    const v=choixEnMemoire||JSON.parse(localStorage.getItem(CLE_SUIVI));
    const age=v&&Date.now()-v.t;
    if(v&&Number.isFinite(v.t)&&age>=0&&age<DUREE_SUIVI&&(v.choix==='oui'||v.choix==='non'))return v.choix;
  }catch(e){}
  return '';
}
function vitrineMesurable(){
  return location.hash!=='#admin'&&!window.claude?.use&&!document.querySelector?.('meta[name="benka-api"]');
}
function suiviAutorise(){return choixSuivi()==='oui'&&vitrineMesurable();}
function adresseMesurable(){
  try{
    const url=new URL(location.href);
    for(const cle of url.searchParams.keys()){
      if(!/^(?:utm_(?:source|medium|campaign|content|term|id)|gclid|gbraid|wbraid|fbclid|ttclid|gad_source|gad_campaignid|srsltid|igsh|igshid|ref)$/i.test(cle))return false;
      for(const valeur of url.searchParams.getAll(cle)){
        if(/@|%40|(?:^|\D)(?:0|\+?212)[ .()/-]*(?:\d[ .()/-]*){8,14}(?:\D|$)/i.test(valeur))return false;
      }
    }
    return !/[@?]|%40/i.test(decodeURIComponent(url.hash+url.pathname))&&!/[@]|%40/i.test(document.referrer||'');
  }catch(e){return false;}
}
function demarrerMeta(w,d){
  if(!META_PIXELS.length||w.fbq)return;
  const n=w.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments);};
  if(!w._fbq)w._fbq=n;
  n.push=n;n.loaded=true;n.version='2.0';n.queue=[];
  const t=d.createElement('script');t.async=true;
  t.onerror=()=>{n.disabled=true;n.queue.length=0;};
  t.src='https://connect.facebook.net/en_US/fbevents.js';
  (d.head||d.documentElement).appendChild(t);
  for(const id of META_PIXELS)w.fbq('init',id);
  w.fbq('track','PageView');
}
function chargerScript(src){
  const t=document.createElement('script');t.async=true;t.src=src;
  (document.head||document.documentElement).appendChild(t);
}
let suiviActif=false,mesureSuspendue=false;
function demarrerSuivi(){
  if(suiviActif||!suiviAutorise()||!adresseMesurable())return;
  suiviActif=true;
  if(mesureSuspendue){
    mesureSuspendue=false;
    try{if(window.fbq){fbq.disabled=false;fbq('consent','grant');}}catch(e){}
    try{if(MESURE.ga4&&window.gtag){
      window['ga-disable-'+MESURE.ga4]=false;
      gtag('consent','update',{analytics_storage:'granted'});
    }}catch(e){}
    return;
  }
  try{demarrerMeta(window,document);}catch(e){}
  if(MESURE.ga4)try{
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){dataLayer.push(arguments);};
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js',new Date());
    const adresse=new URL(location.href);
    gtag('config',MESURE.ga4,{allow_google_signals:false,allow_ad_personalization_signals:false,
      page_location:adresse.origin+adresse.pathname+adresse.search,
      page_referrer:document.referrer?new URL(document.referrer).origin:''});
    chargerScript('https://www.googletagmanager.com/gtag/js?id='+MESURE.ga4);
  }catch(e){}
  if(MESURE.clarity)try{
    const c=window.clarity=window.clarity||function(){(c.q=c.q||[]).push(arguments);};
    chargerScript('https://www.clarity.ms/tag/'+MESURE.clarity);
  }catch(e){}
  if(MESURE.tiktok)try{
    window.TiktokAnalyticsObject='ttq';
    const q=window.ttq=window.ttq||[],url='https://analytics.tiktok.com/i18n/pixel/events.js',id=MESURE.tiktok;
    for(const m of ['page','track','identify','instances','debug','on','off','once','ready','alias','group','enableCookie','disableCookie'])
      q[m]=function(){q.push([m].concat(Array.from(arguments)));};
    q._i={[id]:[]};q._i[id]._u=url;q._t={[id]:Date.now()};q._o={[id]:{}};
    chargerScript(url+'?sdkid='+id+'&lib=ttq');
    q.page();
  }catch(e){}
}
function repondreSuivi(choix){
  if(choix!=='oui'&&choix!=='non')return;
  const reponse={choix,t:Date.now()};
  choixEnMemoire=reponse;
  try{
    localStorage.setItem(CLE_SUIVI,JSON.stringify(reponse));
    choixEnMemoire=null;
  }catch(e){}
  if(choix==='oui'){
    if(typeof noterOrigine==='function')noterOrigine();
    demarrerSuivi();return;
  }
  couperSuivi();
}
function couperSuivi(){
  const charge=suiviActif;
  if(charge)mesureSuspendue=true;
  suiviActif=false;
  try{if(window.fbq){fbq('consent','revoke');fbq.disabled=true;}}catch(e){}
  try{if(MESURE.ga4&&window.gtag){
    gtag('consent','update',{analytics_storage:'denied'});
    window['ga-disable-'+MESURE.ga4]=true;
  }}catch(e){}
  try{localStorage.removeItem('benka.origine');}catch(e){}
  try{sessionStorage.removeItem('benka.origine');sessionStorage.removeItem('benka.referent');}catch(e){}
  try{
    for(const c of document.cookie.split(';')){
      const nom=c.split('=')[0].trim();
      if(/^(_ga|_gid|_fbp|_fbc|_clck|_clsk|_ttp|_tt_)/.test(nom))for(const dom of ['','; domain=.benkashoes.ma'])
        document.cookie=nom+'=; Max-Age=0; path=/'+dom;
    }
  }catch(e){}
  if(charge&&!choixEnMemoire&&!(typeof S!=='undefined'&&(S.envoi||S.panel==='cart'||S.form)))location.reload();
}
const EVENEMENTS_GA={ViewContent:'view_item',AddToCart:'add_to_cart',InitiateCheckout:'begin_checkout',Purchase:'purchase'};
const EVENEMENTS_TT={ViewContent:'ViewContent',AddToCart:'AddToCart',InitiateCheckout:'InitiateCheckout',Purchase:'PlaceAnOrder'};
function mesure(nom,donnees,id,detail){
  if(!suiviActif||!suiviAutorise()||!adresseMesurable())return;
  if(!Object.prototype.hasOwnProperty.call(EVENEMENTS_GA,nom))return;
  const d={},x=detail||{};
  for(const k of ['content_type','content_ids','content_name','num_items','currency','value']){
    if(donnees&&Object.prototype.hasOwnProperty.call(donnees,k))d[k]=donnees[k];
  }
  try{if(META_PIXELS.length&&window.fbq&&!window.fbq.disabled)fbq('track',nom,d,id?{eventID:id}:undefined);}catch(e){}
  try{
    if(MESURE.ga4&&EVENEMENTS_GA[nom]){
      const items=(x.articles||(d.content_ids||[]).map(i=>({id:i,nom:d.content_name,prix:d.value,q:1})))
        .map(a=>({item_id:a.id,item_name:a.nom,item_variant:a.pointure?String(a.pointure):undefined,price:a.prix,quantity:a.q}));
      const p={currency:d.currency,value:d.value,items};
      if(nom==='Purchase')p.transaction_id=x.ref||id;
      gtag('event',EVENEMENTS_GA[nom],p);
    }
  }catch(e){}
  try{if(MESURE.clarity&&window.clarity)clarity('event',nom);}catch(e){}
  try{
    if(MESURE.tiktok&&EVENEMENTS_TT[nom])ttq.track(EVENEMENTS_TT[nom],{currency:d.currency,value:d.value,
      contents:(d.content_ids||[]).map(i=>({content_id:i,content_type:'product',content_name:d.content_name}))},
      id?{event_id:id}:undefined);
  }catch(e){}
}
function mesurerGeste(nom,p){
  if(!suiviActif||!suiviAutorise()||!adresseMesurable())return;
  const champs={demande_reassort:['produit'],choix_pointure:['produit','pointure'],
    formulaire_incomplet:['champs'],commande_refusee:['raison']};
  if(!Object.prototype.hasOwnProperty.call(champs,nom))return;
  const detail={};
  for(const k of champs[nom])if(typeof p?.[k]==='string')detail[k]=p[k];
  try{if(MESURE.ga4)gtag('event',nom,detail);}catch(e){}
  try{if(MESURE.clarity&&window.clarity)clarity('event',nom);}catch(e){}
}
const refMeta=(id,c)=>id+'-'+c;
demarrerSuivi();
const CLE_ORIGINE='benka.origine',DUREE_ORIGINE=90*864e5;
function propre(v,max){
  const s=String(v||'').replace(/[^\p{L}\p{N} ._+:|()\/-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,max||80);
  return /(?:^|\D)(?:0|\+?212)[ .()/-]*(?:\d[ .()/-]*){8,14}(?:\D|$)/.test(s)||/@|%40/i.test(String(v||''))?'':s;
}
function lireOrigine(adresse,referent,agent){
  let u,q;try{u=new URL(adresse);q=u.searchParams;}catch(e){return null;}
  let hote='';try{hote=new URL(referent).hostname.replace(/^www\./,'').toLowerCase();}catch(e){}
  if(hote===u.hostname.replace(/^www\./,'').toLowerCase())hote='';
  const source=propre(q.get('utm_source')).toLowerCase(),support=propre(q.get('utm_medium')).toLowerCase();
  const ua=String(agent||'');
  const connu=t=>
    /^(ig|instagram)\b|instagram\.com$/.test(t)?'Instagram':
    /^(fb|facebook|msg|messenger|an)$|(^|\.)(facebook|messenger)\.com$/.test(t)?'Facebook':
    /^tiktok|(^|\.)tiktok\.com$/.test(t)?'TikTok':
    /^whatsapp|^wa$|(^|\.)(whatsapp\.com|wa\.me)$/.test(t)?'WhatsApp':
    /^google|(^|\.)google\.[a-z.]+$|^com\.google\./.test(t)?'Google':
    /^bing|(^|\.)(bing|duckduckgo|yahoo|ecosia|qwant|yandex)\.[a-z.]+$/.test(t)?'Autre moteur':
    /^(youtube|snapchat|pinterest|linkedin)|(^|\.)(youtube|snapchat|pinterest|linkedin)\.com$/.test(t)?'Autre réseau':
    /(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com)$/.test(t)?'Assistant IA':'';
  const clicGoogle=['gclid','gbraid','wbraid'].some(k=>q.has(k));
  const appli=/Instagram/i.test(ua)?'Instagram':/FBAN|FBAV|FB_IAB/.test(ua)?'Facebook':/musical_ly|BytedanceWebview|TikTok/i.test(ua)?'TikTok':'';
  let canal='',indice='';
  if(source){canal=connu(source)||'Autre lien suivi';indice='lien marqué';}
  else if(clicGoogle){canal='Google';indice='clic Google Ads';}
  else if(q.has('ttclid')){canal='TikTok';indice='clic TikTok';}
  else if(hote){canal=/gemini\.google/.test(hote)?'Assistant IA':connu(hote)||'Autre site';indice='site précédent';}
  else if(q.has('fbclid')){canal=appli||'Facebook';indice='clic Meta';}
  else if(appli){canal=appli;indice='application';}
  else canal='Direct ou inconnu';
  const paye=clicGoogle||/^(paid|cpc|ppc|ads?|pub|publicite|paid[_ -]?social)$/.test(support);
  const type=paye?'Publicité':/^(influence|influenceuse|influenceur|influencer)$/.test(support)?'Influence':
    canal==='Direct ou inconnu'?'Inconnu':'Gratuit ou non marqué';
  return {canal,type,indice,source,support,campagne:propre(q.get('utm_campaign')),contenu:propre(q.get('utm_content')),
    site:hote.slice(0,80),page:u.pathname.slice(0,80)};
}
function lireStock(magasin){
  try{
    const v=JSON.parse(magasin.getItem(CLE_ORIGINE));
    if(!v||!Number.isFinite(v.t)||v.t>Date.now()||Date.now()-v.t>=DUREE_ORIGINE)return null;
    const o={t:v.t};
    for(const k of ['canal','type','indice','source','support','campagne','contenu','site','page']){
      o[k]=typeof v[k]==='string'?propre(v[k]):'';
    }
    return o.canal?o:null;
  }catch(e){return null;}
}
function noterOrigine(){
  if(!suiviAutorise()||!adresseMesurable())return;
  let referent=document.referrer;
  try{referent=sessionStorage.getItem('benka.referent')||referent;sessionStorage.removeItem('benka.referent');}catch(e){}
  const o=lireOrigine(location.href,referent,navigator.userAgent);if(!o)return;
  o.t=Date.now();
  try{
    const avant=lireStock(sessionStorage);
    if(!avant||(o.indice&&o.indice!=='application'))sessionStorage.setItem(CLE_ORIGINE,JSON.stringify(o));
  }catch(e){}
  garderPremiere();
}
function garderPremiere(){
  if(!suiviAutorise()||!adresseMesurable())return;
  try{
    const o=lireStock(sessionStorage),p=lireStock(localStorage);
    if(o&&(!p||Date.now()-p.t>DUREE_ORIGINE))localStorage.setItem(CLE_ORIGINE,JSON.stringify(o));
  }catch(e){}
}
function origineCommande(){
  try{
    if(choixSuivi()==='non')return {derniere:{canal:'Suivi refusé'}};
    if(!suiviAutorise()||!adresseMesurable())return undefined;
    const ua=navigator.userAgent;
    return {derniere:lireStock(sessionStorage)||undefined,premiere:lireStock(localStorage)||undefined,
      appareil:/iPhone|iPod/.test(ua)?'iPhone':/iPad|Tablet/i.test(ua)?'Tablette':/Android/.test(ua)?'Android':'Ordinateur'};
  }catch(e){return undefined;}
}
function noteAvecOrigine(note,origine){
  const n=String(note||''),d=origine&&origine.derniere;
  if(!d||!d.canal||d.canal==='Suivi refusé')return n;
  const type=d.type==='Publicité'||d.type==='Influence'?d.type:'';
  const nom=d.canal==='Autre lien suivi'?d.source:d.canal==='Autre site'||d.canal==='Autre réseau'?d.site||d.source:'';
  const ligne='[Origine : '+[d.canal,nom,type,d.campagne,d.contenu].filter(Boolean).join(' · ')+']';
  const tout=n?n+'\n'+ligne:ligne;
  return tout.length<=500?tout:n;
}
noterOrigine();
function initSuivi(){
  const b=document.getElementById('bandeau-suivi');if(!b)return;
  const outils=META_PIXELS.length||MESURE.ga4||MESURE.clarity||MESURE.tiktok;
  const racine=document.documentElement;
  function afficher(visible){
    b.hidden=!visible;
    if(window.scrollY<50)racine.toggleAttribute('data-choix-attendu',visible);
  }
  if(!outils||!vitrineMesurable()){racine.removeAttribute('data-choix-attendu');return;}
  afficher(!choixSuivi());
  function synchroniser(){
    choixEnMemoire=null;
    const choix=choixSuivi();afficher(!choix);
    if(choix!=='oui')couperSuivi();
    else if(!suiviActif){noterOrigine();demarrerSuivi();}
  }
  window.addEventListener('storage',e=>{if(e.key===CLE_SUIVI||e.key===null)synchroniser();});
  window.addEventListener('pageshow',e=>{if(e.persisted)synchroniser();});
  document.addEventListener('click',e=>{
    const t=e.target.closest&&e.target.closest('[data-suivi]');if(!t)return;
    e.preventDefault();
    if(t.dataset.suivi==='ouvrir'){afficher(true);b.querySelector('button').focus();return;}
    afficher(false);repondreSuivi(t.dataset.suivi);
  });
}
const SHOP={
  email:'benkashoes@gmail.com',   // votre vraie adresse e-mail
  phone:'',                       // ex. '+212 6 12 34 56 78'  (vide = masqué)
  whatsapp:'',                    // ex. '2126XXXXXXXX' indicatif SANS le +  (vide = bouton masqué)
  site:'www.benkashoes.ma',      // l'adresse affichée en bas de page
  // ex. ['https://www.instagram.com/benkashoes/','https://www.facebook.com/benkashoes']
  reseaux:[],
  tableur:'https://script.google.com/macros/s/AKfycbyKIXldC3avykJrboBcLLyYBL0xjefbvN7sZXuF55bztMTadznsNQL7XruExX-1mhPj/exec'
};
const BRAND={logo:'/assets/marque/benka.png',logoClair:'/assets/marque/benka-clair.png',
  larg:440,haut:120};
const VIDEOS={};
const PHOTOS={as:{camel:'/assets/as-by-benka/camel.jpg',cognac:'/assets/as-by-benka/cognac.jpg',noir:'/assets/as-by-benka/noir.jpg',chocolat:'/assets/as-by-benka/chocolat.jpg'}};
function photoDe(id,c){
  if(id==='oslo'&&CATALOG.find(p=>p.id===id).colors.includes(c))return {b:'/assets/oslo/'+c,views:['','-2','-3'],w:960,h:1200};
  const m=PHOTOS[id], manuel=m&&(m[c]||m._);
  if(manuel) return {brut:manuel};
  const a=(typeof PHOTOS_AUTO!=='undefined'&&PHOTOS_AUTO[id])||null;
  return (a&&(a[c]||a._))||null;
}
const jeuSrc=(base,larg,ext)=>larg.map(w=>`${base}-${w}.${ext} ${w}w`).join(',');
const basePhoto=(ph,i)=>ph.n&&ph.n.length?`${ph.b}-${ph.n[Math.min(i||0,ph.n.length-1)]}`:ph.b;
function nbPhotos(id,c){const ph=photoDe(id,c);return ph?.views?.length||ph?.n?.length||(ph?1:0);}
function visuel(p,c,lite,i,sizes){
  const ph=photoDe(p.id,c);
  if(!ph) return sandal(p.style,c,p.platform,lite);
  const alt=att(`${p.name} — ${colorName(p,c)}`);
  if(ph.views){
    const base=ph.b+ph.views[i||0];
    const places=sizes||(lite?'(max-width:700px) 46vw, 300px':'(max-width:700px) 46vw, 480px');
    return `<img class="pv" width="${ph.w}" height="${ph.h}" src="${base}.jpg" srcset="${jeuSrc(base,[480,640,960],'webp')}" sizes="${att(places)}" alt="${alt}" loading="lazy" decoding="async">`;
  }
  if(ph.brut){
    const responsive=p.id==='as'?` srcset="${jeuSrc(ph.brut.replace(/\.jpg$/,''),[480,640,960],'webp')}" sizes="${att(sizes||`(max-width:700px) 46vw, ${lite?'300px':'480px'}`)}"`:'';
    return `<img class="pv" width="960" height="1280" src="${ph.brut}"${responsive} alt="${alt}" loading="lazy" decoding="async">`;
  }
  const B=basePhoto(ph,i);
  const places=sizes||(lite?'(max-width:700px) 46vw, (max-width:860px) 80vw, 300px'
                          :'(max-width:700px) 46vw, (max-width:860px) 92vw, 480px');
  const dim=ph.w&&ph.h?` width="${ph.w}" height="${ph.h}"`:'';
  const repli=ph.j[ph.j.length-1];
  const jeu=ph.p.length?jeuSrc(B,ph.p,'webp'):jeuSrc(B,ph.j,'jpg');
  return `<img class="pv"${dim} src="${B}-${repli}.jpg" srcset="${jeu}" sizes="${att(places)}"`
    +` alt="${alt}" loading="lazy" decoding="async">`;
}
function logoHTML(){
  return '<span class="logo" role="img" aria-label="benka">'
    +'<span class="logo-mot" aria-hidden="true">benka</span>'
    +'<svg class="logo-pied" viewBox="0 0 40 34" aria-hidden="true">'
    +'<ellipse cx="10.8" cy="23.2" rx="7.2" ry="9.6" transform="rotate(19 10.8 23.2)"/>'
    +'<circle cx="22.2" cy="12.8" r="4"/><circle cx="28.8" cy="7.8" r="3.2"/>'
    +'<circle cx="34" cy="4" r="2.5"/><circle cx="37.8" cy="1.7" r="1.9"/>'
    +'</svg></span>';
}
function poserLogo(){
  document.querySelectorAll('.brand').forEach(el=>{
    const clair=!!el.closest('.ftr,.adm-hd,.hero');
    el.innerHTML=BRAND.logo
      ? `<img class="brand-logo" src="${(clair&&BRAND.logoClair)||BRAND.logo}"`
        +` width="${BRAND.larg}" height="${BRAND.haut}" alt="Benkashoes">`
      : logoHTML();
  });
}
const HASCLAUDE=!!(window.claude&&window.claude.use);
const STATIC=!HASCLAUDE;
const SERVEUR=typeof document!=='undefined'&&!!document.querySelector?.('meta[name="benka-api"]');
const DEMO=!SHOP.tableur&&typeof location!=='undefined'&&
  (location.protocol==='file:'||['127.0.0.1','localhost','[::1]'].includes(location.hostname));
const MODE=HASCLAUDE?'artifact':SERVEUR?'api':DEMO?'local':'vitrine';
function espaceAtelier(){return MODE!=='vitrine'&&location.hash==='#admin';}
function fermerSessionAtelier(){
  if(TOKEN){
    fetch('/api/logout',{method:'POST',headers:{authorization:'Bearer '+TOKEN,'content-type':'application/json'},
      body:'{}',mode:'same-origin',redirect:'error',cache:'no-store',keepalive:true}).catch(()=>{});
  }
  TOKEN='';S.canAdmin=false;S.orders=[];S.manual=null;S.openRow=null;
  if(S.panel==='manual')S.panel=null;
}
let TOKEN='';
async function api(route,opt={}){
  const head=Object.assign({},opt.headers||{});
  if(opt.body!==undefined)head['content-type']='application/json';
  if(TOKEN&&espaceAtelier()&&route!=='login')head.authorization='Bearer '+TOKEN;
  const r=await fetch('/api/'+route,{method:opt.method||'GET',headers:head,cache:'no-store',mode:'same-origin',redirect:'error',
    body:opt.body!==undefined?JSON.stringify(opt.body):undefined});
  let d={};try{d=await r.json();}catch(e){}
  if(!r.ok){if(r.status===401&&TOKEN)fermerSessionAtelier();const err=new Error(d.error||'Le serveur n\'a pas répondu.');err.status=r.status;throw err;}
  return d;}
const SIZES=[37,38,39,40,41];
const sizesOf=product=>product.sizes||SIZES;
const colorName=(product,key)=>product.colorNames?.[key]||COLORS[key].n;
const MM={37:238,38:245,39:251,40:258,41:264};
function footRangeMM(size){
  const index=SIZES.indexOf(size);
  const next=SIZES[index+1];
  return [MM[size],next?MM[next]-1:MM[size]+6];
}
const COLORS={
  camel:{ref:'010',n:'Camel',c:'#a17a40',d:'#79582d'},
  cognac:{ref:'011',n:'Cognac',c:'#824a2a',d:'#582e19'},
  chocolat:{ref:'012',n:'Chocolat',c:'#47302c',d:'#291b19'},
  noir:{ref:'001',n:'Noir',c:'#272421',d:'#131211'},
  beige:{ref:'002',n:'Beige',c:'#cdb595',d:'#a48c6c'},
  marron:{ref:'003',n:'Marron',c:'#6b4529',d:'#45290f'},
  taupe:{ref:'004',n:'Marron taupe',c:'#837567',d:'#5e5347'},
  tabac:{ref:'005',n:'Tabac',c:'#9a6433',d:'#6c4318'},
  burgundy:{ref:'006',n:'Burgundy',c:'#8e3b40',d:'#5e2126'},
  gris:{ref:'007',n:'Gris',c:'#7e8389',d:'#575c61'},
  'bleu-marine':{ref:'009',n:'Bleu marine',c:'#27374f',d:'#16202f'},
  marine:{ref:'008',n:'Marine',c:'#27374f',d:'#16202f'}
};
function articleReference(product,color,size=null){
  if(!product.colors.includes(color))return null;
  const reference=product.ref+'/'+COLORS[color].ref;
  if(size==null)return reference;
  return sizesOf(product).includes(Number(size))?reference+'/'+Number(size):null;
}
const FAMS=[['tous','Tous les coloris']];
const CATALOG=[
  {id:'opus',ref:'4101',hold:4,use:'Tous les jours',name:'Opus',sub:'Mocassin-mule à bride penny',fam:'penny',style:'penny',price:279,
   colors:['beige','taupe','marron','tabac','burgundy','gris','marine','noir'],
   stock:{noir:     [2,7,6,7,4],
          marron:   [2,9,12,9,5],
          marine:   [1,8,7,8,4],
          gris:     [1,8,9,10,5],
          burgundy: [1,1,4,2,1],
          taupe:    [0,0,1,0,2],
          beige:    [8,7,11,10,3],
          tabac:    [9,11,7,12,5]},
   flag:'Le plus porté',
   vedette:'tabac',
   blurb:"La bride penny ajourée, posée sur un daim souple monté à la main sur forme. Talon ouvert : on l’enfile d’un geste, il tient par le cou-de-pied. Huit daims au choix, du beige au noir, c’est le modèle sur lequel l’atelier a bâti sa réputation.",
   spec:[['Tige','Daim de veau, monté sur forme'],['Bride','Penny ajourée, surpiquée main'],['Semelle','EVA souple']]},
  {id:'as',ref:'4102',hold:4,use:'Tous les jours',name:'AS by BENKA',sub:'Mule à boucle et clous argentés',fam:'boucle',style:'boucle',price:299,
   colors:['camel','cognac','noir','chocolat'],
   stock:{camel:[6,6,6,6,6],cognac:[6,6,6,6,6],noir:[12,12,12,12,12],chocolat:[6,6,6,6,6]},
   blurb:"Une boucle affirmée, une bride ponctuée de clous argentés et un bout fermé aux lignes arrondies. AS by BENKA se décline en quatre teintes : Camel, Cognac, Noir et Chocolat.",
   spec:[['Modèle','Mule à bout fermé'],['Bride','Boucle et clous argentés'],['Coloris','Camel, Cognac, Noir et Chocolat']]},
  {id:'oslo',ref:'4103',name:'Oslo',sub:'Mule à boucle carrée',fam:'boucle',style:'boucle',price:299,regularPrice:349,
   colors:['noir','gris','bleu-marine','burgundy','marron','tabac','beige','taupe'],
   colorNames:{tabac:'Tabac cognac',taupe:'Taupe'},sizes:[36,37,38,39,40],
   stock:{noir:[10,10,10,10,10],gris:[5,5,5,5,5],'bleu-marine':[5,5,5,5,5],burgundy:[5,5,5,5,5],
          marron:[5,5,5,5,5],tabac:[5,5,5,5,5],beige:[5,5,5,4,4],taupe:[5,5,5,5,5]},
   blurb:'Une mule à bout arrondi et talon ouvert, avec une large bride et sa boucle carrée en métal. Choisissez votre coloris, du beige au bleu marine.',
   spec:[['Modèle','Mule à talon ouvert'],['Bride','Boucle carrée en métal'],['Coloris','8 teintes']]}
];
const FAQ=[
 ['Comment choisir ma pointure ?',
  "Mesurez les deux pieds debout, du talon à l’orteil le plus long. Comparez la plus grande mesure au guide des pointures de la fiche produit. Si vous hésitez, écrivez à l’atelier en précisant le modèle et la longueur mesurée."],
 ['La mule tient-elle vraiment au pied ?',
  "Oui, parce que la tige est montée sur forme : elle épouse le cou-de-pied au lieu de pincer les orteils. Les premiers jours on a le réflexe de crisper le pied, puis le daim se fait et la mule suit la marche toute seule. Ce n\u2019est pas une chaussure de course, c\u2019est une chaussure de journée."],
 ['Comment entretenir le daim ?',
  "Brosse en crêpe à sec, jamais d\u2019eau. Une tache fraîche part à la gomme à daim, une auréole se traite à la vapeur puis au brossage. Passez un spray imperméabilisant deux fois par an : le daim boit tout, mieux vaut le protéger avant la pluie qu\u2019après."],
 ['La première en mousse change-t-elle avec le temps ?',
  "C\u2019est même le principe. La mousse épouse la forme du pied sous l\u2019appui et finit par en garder le creux. Au bout de deux ou trois semaines, la première n\u2019est plus plate : elle est à vous. C\u2019est l\u2019empreinte du logo."],
 ['Puis-je payer en ligne ?',
  "Pas encore. Vous composez votre panier et vous le validez : la commande arrive directement à l\u2019atelier avec une référence. On vous rappelle pour confirmer la disponibilité dans votre pointure, puis vous réglez à la livraison ou par virement."],
 ['Livrez-vous en dehors du Maroc ?',
  "Oui, sur demande. L\u2019expédition sous 48 h et la livraison offerte ne valent que pour le Maroc. Pour l\u2019étranger, contactez-nous par e-mail avant de commander pour obtenir un devis de livraison."]
];
const STATUS={nouvelle:'Nouvelle',confirmee:'Confirmée',expediee:'Expédiée',livree:'Livrée',annulee:'Annulée'};
const SHIPFREE=0, SHIPCOST=0;
const PRIX_TRIOS_BLACK_FRIDAY = {opus:699, as:799, oslo:799, mixte:749, 'oslo-as':799, 'oslo-mixte':749};
const COMPOSITIONS_BLACK_FRIDAY = [
  {pack:'opus',       opus:3, as:0, oslo:0},
  {pack:'as',         opus:0, as:3, oslo:0},
  {pack:'oslo',       opus:0, as:0, oslo:3},
  {pack:'mixte',      opus:1, as:2, oslo:0},
  {pack:'mixte',      opus:2, as:1, oslo:0},
  {pack:'oslo-as',    opus:0, as:2, oslo:1},
  {pack:'oslo-mixte', opus:1, as:1, oslo:1}
];
function prixBlackFriday(items, active = true) {
  const unitPrices = {opus:279, as:299, oslo:299};
  const counts = {opus:0, as:0, oslo:0};
  let quantity = 0;
  let gross = 0;
  let allEligible = true;
  for (const item of items) {
    quantity += item.q;
    gross += item.unit * item.q;
    if (Number.isInteger(item.q) && item.q > 0 && Object.prototype.hasOwnProperty.call(unitPrices, item.id) && unitPrices[item.id] === item.unit) {
      counts[item.id] += item.q;
    } else {
      allEligible = false;
    }
  }
  const {opus:opusCount, as:asCount, oslo:osloCount} = counts;
  const count = opusCount + asCount + osloCount;
  const offer = active && allEligible && quantity === 3 && COMPOSITIONS_BLACK_FRIDAY.find(
    trio => trio.opus === opusCount && trio.as === asCount && trio.oslo === osloCount
  );
  const pack = offer ? offer.pack : null;
  const packs = pack ? 1 : 0;
  const sub = pack ? PRIX_TRIOS_BLACK_FRIDAY[pack] : gross;
  let net = items.map(item => ({...item}));
  if (packs) {
    const pairs = [];
    items.forEach((item, row) => {
      for (let n = 0; n < item.q; n++) pairs.push({row, unit:Math.floor(sub * item.unit / gross), remainder:(sub * item.unit) % gross});
    });
    const rest = sub - pairs.reduce((n, i) => n + i.unit, 0);
    [...pairs].sort((a, b) => b.remainder - a.remainder).slice(0, rest).forEach(i => i.unit++);
    net = [];
    items.forEach((item, row) => {
      const grouped = new Map();
      pairs.filter(i => i.row === row).forEach(i => grouped.set(i.unit, (grouped.get(i.unit) || 0) + 1));
      grouped.forEach((q, unit) => net.push({...item, q, unit}));
    });
  }
  return {items:net, count, quantity, opusCount, asCount, osloCount, packs, pack, gross, sub, discount:gross - sub};
}
if (typeof module !== 'undefined' && module.exports) module.exports = {prixBlackFriday};
const SOLE="M100 14C136 14 168 40 172 84C176 116 166 152 156 190C148 220 142 248 142 276C142 308 146 340 146 368C146 404 128 430 100 430C72 430 54 404 54 368C54 340 58 308 58 276C58 248 52 220 44 190C34 152 24 116 28 84C32 40 64 14 100 14Z";
const WTAB=[[14,2],[40,34],[70,56],[100,68],[130,74],[160,71],[190,57],[220,51],[250,46],[280,42],[310,42],[340,44],[370,46],[400,43],[430,2]];
function halfW(y){for(let i=1;i<WTAB.length;i++){if(y<=WTAB[i][0]){const a=WTAB[i-1],b=WTAB[i];return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0]);}}return 3;}
let _uid=0;
function band(y,h,bow){const w=halfW(y+h/2);const x0=100-w+1,x1=100+w-1;
  return `M${x0} ${y}Q100 ${y-bow} ${x1} ${y}L${x1} ${y+h}Q100 ${y+h-bow} ${x0} ${y+h}Z`;}
function stitch(y,h,bow){return [y+3.4,y+h-3.4].map(v=>{const w=halfW(v);
  return `<path d="M${100-w+6} ${v}Q100 ${v-bow} ${100+w-6} ${v}" fill="none" stroke="rgba(255,255,255,.28)" stroke-width=".9" stroke-dasharray="3.5 3.5"/>`;}).join('');}
function buckle(y,h,u){const w=halfW(y+h/2);const x=100-w+5;
  return `<g><rect x="${x}" y="${y-4.5}" width="17" height="${h+9}" rx="2.4" fill="url(#m${u})" stroke="rgba(0,0,0,.45)" stroke-width=".8"/>`
   +`<rect x="${x+4.2}" y="${y+.5}" width="8.6" height="${h-1}" rx="1.2" fill="rgba(0,0,0,.4)"/>`
   +`<rect x="${x+7.6}" y="${y-8}" width="2.2" height="${h+16}" rx="1.1" fill="url(#m${u})" stroke="rgba(0,0,0,.35)" stroke-width=".45"/>`
   +`<circle cx="${x+8.7}" cy="${y-7}" r="1.9" fill="url(#m${u})" stroke="rgba(0,0,0,.35)" stroke-width=".45"/></g>`;}
function strapOf(st,u,col){
  const L=`url(#l${u})`, S='stroke="rgba(0,0,0,.34)" stroke-width="1"';
  if(st==='plain')   // bande pleine
    return `<path d="M50 138H150V176H50Z" fill="${L}" ${S}/>`
      +`<path d="M54 144H146M54 170H146" stroke="rgba(255,255,255,.22)" stroke-width="1" stroke-dasharray="4 4"/>`;
  if(st==='western') // bande surpiquée, bord dentelé
    return `<path d="M48 134H152V180H48Z" fill="${L}" ${S}/>`
      +`<path d="M48 157H152" stroke="rgba(0,0,0,.3)" stroke-width="1.4"/>`
      +`<path d="M52 140H148M52 174H148" stroke="rgba(255,255,255,.26)" stroke-width="1" stroke-dasharray="3 3"/>`
      +`<path d="M62 146l6 8-6 8M138 146l-6 8 6 8" fill="none" stroke="rgba(255,255,255,.2)" stroke-width="1.2"/>`;
  return `<path d="M50 136H150V178H50Z" fill="${L}" ${S}/>`
    +`<path d="M74 150h14l6 6 6-6h14l6 7-6 7h-14l-6-6-6 6H74l-6-7Z" fill="rgba(0,0,0,.42)"/>`
    +`<path d="M54 142H146M54 172H146" stroke="rgba(255,255,255,.24)" stroke-width="1" stroke-dasharray="4 4"/>`
    +`<path d="M58 136v42M142 136v42" stroke="rgba(0,0,0,.28)" stroke-width="1"/>`;
}
function mule(st,colorKey,u,lite){
  const col=COLORS[colorKey]||COLORS.noir;
  const TIGE="M58 292C50 244 32 172 34 118C38 58 66 22 100 22C134 22 162 58 166 118"
    +"C168 172 150 244 142 292C120 304 80 304 58 292Z"
    +"M100 72C127 72 137 102 135 150C133 212 123 266 100 270C77 266 67 212 65 150C63 102 73 72 100 72Z";
  let s=`<g><path d="M100 76C125 76 134 104 132 150C130 208 121 262 100 266C79 262 70 208 68 150C66 104 75 76 100 76Z" fill="url(#d${u})"/>`
    +`<path d="${TIGE}" fill="url(#l${u})" fill-rule="evenodd" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/>`;
  if(!lite) s+=`<path d="M62 286C54 240 38 170 40 120C44 64 70 29 100 29C130 29 156 64 160 120C162 170 146 240 138 286" fill="none" stroke="rgba(255,255,255,.26)" stroke-width="1" stroke-dasharray="5 5"/>`
    +`<path d="M100 79C123 79 131 105 129 150C127 206 119 259 100 263C81 259 73 206 71 150C69 105 77 79 100 79Z" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1" stroke-dasharray="4 4"/>`;
  return s+strapOf(st,u,col)+`</g>`;
}
function sandal(st,colorKey,platform,lite){
  const u=++_uid, col=COLORS[colorKey]||COLORS.noir;
  const lift=platform?14:9;
  let s=`<svg viewBox="-6 0 212 478" role="img" aria-label="Mocassin Benkashoes, ${col.n}"><defs>`
   +`<linearGradient id="l${u}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${col.c}"/><stop offset="1" stop-color="${col.d}"/></linearGradient>`
   +`<linearGradient id="d${u}" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#c9ab7d"/><stop offset="1" stop-color="#a98a5e"/></linearGradient>`
   +`<linearGradient id="k${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f6a3a"/><stop offset=".45" stop-color="#bb9358"/><stop offset="1" stop-color="#7e5c30"/></linearGradient>`
   +`<linearGradient id="b${u}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#d9bf95"/><stop offset=".55" stop-color="#c7a675"/><stop offset="1" stop-color="#b08f5c"/></linearGradient>`
   +`<clipPath id="sc${u}"><path d="${SOLE}"/></clipPath></defs>`
   +`<ellipse cx="100" cy="${450+lift}" rx="64" ry="11" fill="rgba(30,16,8,.22)"/>`
   +`<path d="${SOLE}" transform="translate(-4.6,${lift+2.5}) scale(1.046)" fill="#2a2420"/>`;
  for(let i=2;i>=1;i--) s+=`<path d="${SOLE}" transform="translate(${(-3.4*i/2).toFixed(2)},${(lift*i/2-2.6*i/2).toFixed(2)}) scale(${(1+.034*i/2).toFixed(3)})" fill="url(#k${u})" stroke="rgba(40,26,8,.34)" stroke-width=".7"/>`;
  s+=`<path d="${SOLE}" fill="url(#b${u})"/><g clip-path="url(#sc${u})">`;
  if(!lite){
    [.86,.7,.54,.38].forEach(k=>{s+=`<path d="${SOLE}" transform="translate(100,222) scale(${k}) translate(-100,-222)" fill="none" stroke="rgba(92,62,24,.14)" stroke-width="1"/>`;});
    s+=`<g transform="translate(100,344)" opacity=".5"><text text-anchor="middle" font-family="Archivo, sans-serif" font-weight="700" font-size="21" fill="#4a3312" letter-spacing="-.5">benka</text>`
      +`<g fill="#4a3312"><ellipse cx="36" cy="-14" rx="4.6" ry="6"/><circle cx="42" cy="-22" r="2"/><circle cx="46.5" cy="-26.5" r="1.6"/><circle cx="50" cy="-30.5" r="1.2"/></g></g>`;
  }
  s+=`<path d="M58 316Q100 294 142 316Q147 382 100 398Q53 382 58 316Z" fill="rgba(70,46,16,.12)"/></g>`
   +`<path d="${SOLE}" fill="none" stroke="rgba(62,42,16,.32)" stroke-width="1.2"/>`
   +mule(st,colorKey,u,lite)+`</svg>`;
  return s;
}
function anatomySVG(){
  const g=(y,c,h,lab)=>`<rect x="34" y="${y}" width="214" height="${h}" rx="3" fill="${c}" stroke="rgba(0,0,0,.2)"/>`;
  return `<svg viewBox="0 0 330 250" role="img" aria-label="Coupe d'une mule Benkashoes, quatre pièces">
  <defs><linearGradient id="ck" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b2844a"/><stop offset=".5" stop-color="#cfa56a"/><stop offset="1" stop-color="#a87b40"/></linearGradient></defs>
  <path d="M34 44Q90 20 150 30Q210 40 248 34" fill="none" stroke="var(--line-2)" stroke-width="1" stroke-dasharray="3 4"/>
  <text x="34" y="16" font-family="Archivo, sans-serif" font-size="9" letter-spacing="1.6" fill="var(--fg-soft)">COUPE LONGITUDINALE · POINTURE 40</text>
  ${g(34,'#c9a977',13)}${g(47,'url(#ck)',26)}${g(73,'#bba77e',8)}${g(81,'#36332f',14)}
  <path d="M34 34h214" stroke="rgba(255,255,255,.4)"/>
  <path d="M248 34v61" stroke="var(--line-2)"/><path d="M34 34v61" stroke="var(--line-2)"/>
  ${[[40,'01'],[60,'02'],[77,'03'],[88,'04']].map(([y,n])=>`<g><circle cx="268" cy="${y}" r="9" fill="var(--bg)" stroke="var(--accent)"/><text x="268" y="${y+3.2}" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="700" font-size="8" fill="var(--accent-text)">${n}</text><path d="M252 ${y}h7" stroke="var(--accent)"/></g>`).join('')}
  <g font-family="Archivo, sans-serif" font-size="8.5" fill="var(--fg-soft)" letter-spacing=".6">
  <path d="M34 112h214" stroke="var(--line-2)"/><text x="34" y="126">AVANT-PIED</text><text x="118" y="126">COU-DE-PIED</text><text x="210" y="126">TALON OUVERT</text>
  <path d="M100 100v18" stroke="var(--line-2)" stroke-dasharray="2 3"/><path d="M196 100v18" stroke="var(--line-2)" stroke-dasharray="2 3"/></g>
  <g transform="translate(34,150)">
    <text font-family="Archivo, sans-serif" font-size="9" letter-spacing="1.6" fill="var(--fg-soft)">ÉPAISSEURS</text>
    ${[['Tige en daim','1,6 mm'],['Doublure cuir','0,8 mm'],['Première mousse','6 mm'],['Semelle EVA','9 mm']].map((r,i)=>
      `<g transform="translate(0,${18+i*18})"><rect width="214" height="1" y="13" fill="var(--line)"/><text font-family="Newsreader, serif" font-size="11.5" fill="var(--fg)">${r[0]}</text><text x="214" text-anchor="end" font-family="Archivo, sans-serif" font-weight="600" font-size="10.5" fill="var(--accent-text)">${r[1]}</text></g>`).join('')}
  </g></svg>`;
}
const S={cart:[],sheet:null,panel:null,step:1,filter:'tous',colorFilter:null,sizeFilter:null,
  ov:{prices:{},stock:{}},orders:[],db:null,user:null,canAdmin:false,dbTried:false,
  admTab:'commandes',openRow:null,lastOrder:null,manual:null,me:'',envoi:false};
const $=s=>document.querySelector(s);
const fmt=n=>new Intl.NumberFormat('fr-MA',{minimumFractionDigits:0,maximumFractionDigits:0}).format(Math.round(n))+' DH';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const att=s=>esc(s).replace(/`/g,'&#96;');
const txt=(v,m)=>String(v??'').replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').trim().slice(0,m);
const prod=id=>CATALOG.find(p=>p.id===id);
const priceOf=p=>p.id==='oslo'?p.price:(S.ov.prices[p.id]??p.price);
const commandable=p=>p.id!=='oslo'||(Number.isFinite(p.price)&&p.price>0&&S.prixOsloConfirme===p.price);
function confirmerTarifOslo(price,stock,sizes){
  const p=prod('oslo');
  S.prixOsloConfirme=stock?.oslo && Array.isArray(sizes) && sizes.length===p.sizes.length &&
    sizes.every((size,i)=>size===p.sizes[i]) && price===p.price && price>0 ? price : null;
}
function appliquerCatalogueServeur(data){
  S.ov=nettoyerCatalogue(data);
  S.stockRecu=Object.fromEntries(Object.keys(S.ov.stock).map(id=>[id,true]));
  const oslo=prod('oslo');
  confirmerTarifOslo(S.ov.prices.oslo,S.ov.stock,oslo.sizes);
}
const grilleStock=p=>{const o=S.ov.stock&&S.ov.stock[p.id];
  return (o&&!Array.isArray(o))?o:p.stock;};
const stockOf=(p,c,i)=>{const l=grilleStock(p)[c];return (l&&l[i])??0;};
const enRupture=(p,c,t)=>!!(p.rupture&&p.rupture[c]&&p.rupture[c].indexOf(t)>=0);
const stockCol=(p,c,i)=>enRupture(p,c,sizesOf(p)[i])?0:stockOf(p,c,i);
const totStockCol=(p,c)=>sizesOf(p).reduce((a,_,i)=>a+stockCol(p,c,i),0);
const totStock=p=>p.colors.reduce((a,c)=>a+totStockCol(p,c),0);
const totBrutCol=(p,c)=>sizesOf(p).reduce((a,_,i)=>a+stockOf(p,c,i),0);
const totBrut=p=>p.colors.reduce((a,c)=>a+totBrutCol(p,c),0);
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
function nettoyerCommande(o){
  if(!o||typeof o!=='object')return null;
  const items=(Array.isArray(o.items)?o.items:[]).slice(0,40).map(i=>{
    if(!i||typeof i!=='object')return null;
    const p=prod(i.id);if(!p)return null;
    const size=Number(i.size),q=Math.floor(Number(i.q)),u=Number(i.unit);
    if(!sizesOf(p).includes(size)||!(q>=1&&q<=99))return null;
    const ck=p.colors.includes(i.colorKey)?i.colorKey:p.colors[0];
    return {id:p.id,name:p.name,colorKey:ck,color:colorName(p,ck),size:size,q:q,
      unit:Number.isFinite(u)&&u>=0&&u<=1e6?u:priceOf(p)};
  }).filter(Boolean);
  if(!items.length)return null;
  const c=(o.customer&&typeof o.customer==='object')?o.customer:{};
  const sub=items.reduce((a,i)=>a+i.unit*i.q,0);
  const num=(v,d)=>{const x=Number(v);return Number.isFinite(x)&&x>=0&&x<=1e9?x:d;};
  return {ref:/^[A-Za-z0-9-]{1,24}$/.test(String(o.ref||''))?String(o.ref):'BS-SANS-REF',
    createdAt:isNaN(Date.parse(o.createdAt))?new Date().toISOString():String(o.createdAt).slice(0,40),
    status:STATUS[o.status]?o.status:'nouvelle',
    source:o.source==='atelier'?'atelier':'boutique',
    items:items,
    customer:{name:txt(c.name,80),phone:txt(c.phone,40),email:txt(c.email,120),
      addr:txt(c.addr,200),zip:txt(c.zip,20),city:txt(c.city,80),country:txt(c.country,60)||'Maroc'},
    note:txt(o.note,500),sub:num(o.sub,sub),ship:num(o.ship,0),total:num(o.total,sub),
    discount:num(o.discount,0),packs:num(o.packs,0),stockDeducted:!!o.stockDeducted,saved:!!o.saved};
}
const nettoyerListe=v=>(Array.isArray(v)?v:[]).slice(0,2000).map(nettoyerCommande).filter(Boolean);
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function toast(m){const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),3500);}
function newRef(){const d=new Date();const y=String(d.getFullYear()).slice(2)+String(d.getMonth()+1).padStart(2,'0');
  const alphabet='ACDEFHJKLMNPRTUVWXY34789';
  let r='';for(let i=0;i<6;i++)r+=alphabet[Math.floor(Math.random()*alphabet.length)];return `BS-${y}-${r}`;}
function nettoyerCatalogue(v){
  const net={prices:{},stock:{}};
  if(!v||typeof v!=='object')return net;
  CATALOG.forEach(p=>{
    const prix=v.prices?.[p.id];
    if(typeof prix==='number'&&Number.isFinite(prix)&&prix>=0&&prix<=1e6)net.prices[p.id]=prix;
    const grille=v.stock?.[p.id];
    if(!grille||typeof grille!=='object'||Array.isArray(grille))return;
    const g={};
    p.colors.forEach(c=>{
      const ligne=grille[c];
      if(Array.isArray(ligne)&&ligne.length===sizesOf(p).length&&ligne.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=10000))g[c]=ligne.map(Math.floor);
    });
    if(Object.keys(g).length===p.colors.length)net.stock[p.id]=g;
  });
  return net;
}
function nettoyerPanier(v){
  const lignes=[];
  (Array.isArray(v)?v:[]).slice(0,40).forEach(i=>{
    const p=i&&prod(i.id),q=Number(i?.q);
    if(!p||!p.colors.includes(i.c)||!sizesOf(p).includes(i.s)||!Number.isFinite(q)||q<1)return;
    const max=Math.min(10,stockCol(p,i.c,sizesOf(p).indexOf(i.s)));
    if(max<1)return;
    const ex=lignes.find(l=>l.id===i.id&&l.c===i.c&&l.s===i.s);
    if(ex)ex.q=Math.min(max,ex.q+Math.floor(q));
    else lignes.push({id:i.id,c:i.c,s:i.s,q:Math.min(max,Math.floor(q))});
  });
  return lignes;
}
const LIVR_PHRASE = () => (SHIPCOST===0||SHIPFREE===0)
  ? 'livraison offerte'
  : `livraison ${fmt(SHIPCOST)}, offerte dès ${fmt(SHIPFREE)}`;
function prixAffiche(p){
  const prix=priceOf(p);
  return Number.isFinite(prix)?fmt(prix):'Prix à venir';
}
function prixModeleHTML(p){
  const prix=prixAffiche(p);
  if(!p.regularPrice||p.regularPrice<=priceOf(p))return prix;
  return `<span class="offer-price"><span class="sr-only">Prix de référence </span><del>${fmt(p.regularPrice)}</del> <span class="sr-only">Prix de lancement </span><strong>${prix}</strong></span>`;
}
function colorisAccueil(p,taille){
  if(!taille)return p.colors;
  const indice=sizesOf(p).indexOf(taille);
  if(indice<0)return [];
  if(!commandable(p)||!S.stockRecu?.[p.id])return null;
  return p.colors.filter(c=>stockCol(p,c,indice)>0);
}
let actualiserAccueil=null;
function preparerNuanciers(pieces){
  const choix=$('#pointure-accueil'),fiches=[];
  let taille=null;
  for(const piece of pieces.querySelectorAll('[data-piece]')){
    const p=prod(piece.dataset.piece),initial=piece.dataset.tint;
    if(!p?.colors.includes(initial))continue;
    const cadre=piece.querySelector('.edition-produit-photo'),modele=piece.querySelector('.edition-modele');
    const famille=modele.getAttribute('href'),detail=piece.querySelector('.edition-detail');
    const legende=detail.textContent.split('·')[0].trim(),zone=piece.querySelector('.edition-palette');
    zone.innerHTML='<div class="edition-tons" role="group" aria-label="Aperçu des coloris '+att(p.name)+'">'+
      p.colors.map(c=>'<button type="button" aria-label="'+att(colorName(p,c))+'" title="'+att(colorName(p,c))+
      '" aria-pressed="false" style="--ton:'+COLORS[c].c+'" data-ton="'+att(c)+'"></button>').join('')+'</div><a></a>';
    const fiche=zone.querySelector('a'),tons=zone.querySelectorAll('[data-ton]');
    let preference=null;
    function afficher(){
      const couleurs=colorisAccueil(p,taille),valide=!!couleurs?.length;
      const c=valide?[preference,initial,...couleurs].find(k=>couleurs.includes(k)):preference||initial;
      const nom=colorName(p,c),lien='/collection/#'+p.id+'-'+c+(taille&&valide?'/'+taille:'');
      fiche.textContent=nom;fiche.href=lien;
      fiche.setAttribute('aria-label','Voir '+p.name+' '+nom+(taille&&valide?' en '+taille:''));
      modele.href=valide&&(taille||preference)?lien:famille;
      piece.classList.toggle('sans-pointure',!!taille&&!!couleurs&&!valide);
      const compte=valide?couleurs.length+' coloris'+(taille?' en '+taille:''):
        couleurs?'Indisponible en '+taille:'Pointure à vérifier';
      detail.textContent=legende+' · '+compte;
      for(const bouton of tons){
        bouton.disabled=!!couleurs&&!couleurs.includes(bouton.dataset.ton);
        bouton.setAttribute('aria-pressed',String(bouton.dataset.ton===c&&!bouton.disabled));
      }
      if(c!==piece.dataset.tint){
        const photo=cadre.querySelector('img'),contenu=document.createElement('template');
        contenu.innerHTML=visuel(p,c,false,0,photo.sizes);
        const apercu=contenu.content.querySelector('img');
        if(apercu){
          piece.dataset.tint=c;
          photo.alt=apercu.alt;
          photo.srcset=apercu.srcset;
          photo.src=apercu.getAttribute('src');
          if(photo.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
            photo.decode().then(()=>{
              if(piece.dataset.tint===c)photo.animate([{opacity:.68},{opacity:1}],{duration:320,easing:'ease-out'});
            }).catch(()=>{});
          }
        }
      }
      return couleurs?.length;
    }
    zone.addEventListener('click',event=>{
      const bouton=event.target.closest('[data-ton]');
      if(bouton&&!bouton.disabled&&p.colors.includes(bouton.dataset.ton)){
        preference=bouton.dataset.ton;afficher();
      }
    });
    fiches.push(afficher);
  }
  if(!choix){fiches.forEach(afficher=>afficher());return;}
  const groupe=choix.querySelector('[role="group"]'),annonce=choix.querySelector('[role="status"]');
  const tailles=[...new Set(CATALOG.flatMap(p=>sizesOf(p)))].sort((a,b)=>a-b);
  groupe.innerHTML=[0,...tailles].map(t=>'<button type="button" data-pointure="'+t+'" aria-pressed="'+(!t)+'">'+(t||'Toutes')+'</button>').join('');
  choix.hidden=false;
  actualiserAccueil=()=>{
    const counts=fiches.map(afficher=>afficher());
    const total=counts.reduce((a,n)=>a+(n||0),0);
    const phrase=!taille?'':counts.includes(undefined)?
      (S.stockRecu?'Certaines disponibilités restent à vérifier.':'Vérification des disponibilités…'):
      total?total+' coloris '+(total===1?'disponible':'disponibles')+' en '+taille:'Aucun coloris disponible en '+taille;
    if(annonce.textContent!==phrase)annonce.textContent=phrase;
  };
  groupe.addEventListener('click',event=>{
    const b=event.target.closest('[data-pointure]');if(!b)return;
    taille=tailles.find(t=>t===Number(b.dataset.pointure))||null;
    for(const t of groupe.querySelectorAll('button'))t.setAttribute('aria-pressed',String(t===b));
    actualiserAccueil();
    if(pieces.scrollLeft)pieces.scrollLeft=0;
  });
  actualiserAccueil();
}
function preparerRecits(){
  const cadres=document.querySelectorAll('template[data-photo-maison]');
  if(!cadres.length)return;
  let observation;
  function charger(cadre){
    const modele=cadre.querySelector('template');
    if(!modele)return;
    observation?.unobserve(cadre);
    cadre.replaceChildren(modele.content);
  }
  function toutCharger(){cadres.forEach(t=>{if(t.parentElement)charger(t.parentElement);});}
  if(!window.IntersectionObserver){toutCharger();return;}
  observation=new IntersectionObserver(entrees=>{
    for(const e of entrees)if(e.isIntersecting)charger(e.target);
  },{rootMargin:'720px 0px'});
  for(const modele of cadres){
    const cadre=modele.parentElement;
    observation.observe(cadre);
    cadre.closest('a')?.addEventListener('focus',()=>charger(cadre),{once:true});
  }
  window.addEventListener('beforeprint',toutCharger,{once:true});
}
function renderStatic(){
  const topo=$('#herotopo');
  if(topo)topo.innerHTML=[1.6,1.3,1.05,.82,.6,.4,.22].map((k,i)=>
    `<g transform="translate(600,310) scale(${k*2.1},${k*1.25}) translate(-100,-230)"><path d="${SOLE}" fill="none" stroke="rgba(207,149,73,${(.3-i*.03).toFixed(2)})" stroke-width="${(1.6/k).toFixed(2)}"/></g>`).join('');
  poserLogo();
  const pieces=$('.edition-modeles');
  if(pieces){preparerNuanciers(pieces);preparerRecits();}
  const anatomy=$('#anatfig');if(anatomy)anatomy.innerHTML=anatomySVG();
  const filters=$('#filters');if(filters)filters.innerHTML=`<div class="color-filters" role="group" aria-label="Couleur"><button class="color-chip" data-act="filters-reset" aria-pressed="true">Tous les coloris</button>`
    +Object.entries(COLORS).filter(([k])=>prod('opus').colors.includes(k)).map(([k,c])=>`<button class="color-chip" data-act="col" data-k="${k}" aria-pressed="false"><i style="background:linear-gradient(135deg,${c.c},${c.d})" aria-hidden="true"></i>${c.n}</button>`).join('')+`</div>`;
  const footerModels=$('#ftrmodels');if(footerModels)footerModels.innerHTML=CATALOG.map(p=>`<li><a href="/collection/${ancreModele(p.id)}">${p.name} — ${prixAffiche(p)}</a></li>`).join('');
  const contact=$('#ftrcontact');if(contact)contact.innerHTML=`<h2>Nous écrire</h2>
    <div class="copybox"><a id="mailtxt" class="contact-email" href="mailto:${encodeURIComponent(SHOP.email).replace('%40','@')}">${esc(SHOP.email)}</a><button type="button" class="btn btn-sm btn-ghost" aria-label="Copier l’adresse e-mail" data-copy="mailtxt">Copier</button></div>
    ${SHOP.phone?`<div class="copybox"><code id="teltxt">${esc(SHOP.phone)}</code><button class="btn btn-sm btn-ghost" data-copy="teltxt" style="margin-left:auto">Copier</button></div>`:''}
    ${SHOP.whatsapp?`<a class="btn btn-ghost btn-sm" href="https://wa.me/${esc(SHOP.whatsapp)}" target="_blank" rel="noopener" style="width:100%;justify-content:center">Écrire sur WhatsApp</a>`:''}
    <p class="note" style="color:var(--band-soft);margin-top:9px">Atelier ouvert du lundi au vendredi, 9 h – 18 h.</p>`;
  const copyright=$('#ftrcopy');if(copyright)copyright.textContent=`© ${new Date().getFullYear()} Benkashoes — ${SHOP.site}`;
  renderFAQ();
  const sizes=$('#sizebody');if(sizes)preparerGuide(sizes);
}
function pointurePourLongueur(valeur){
  const mm=String(valeur).trim();
  if(!/^\d{3}$/.test(mm))return null;
  return SIZES.find(s=>{
    const [min,max]=footRangeMM(s);
    return Number(mm)>=min&&Number(mm)<=max;
  })??null;
}
function preparerGuide(sizes){
  const form=$('#foot-guide'),champ=$('#foot-length'),resultat=$('#foot-result');
  if(!form||!champ||!resultat||!form.hidden)return;
  form.hidden=false;
  function indiquer(taille,message){
    for(const ligne of sizes.rows)ligne.classList.toggle('help-match',Number(ligne.dataset.eu)===taille);
    resultat.textContent=message;
  }
  champ.addEventListener('input',()=>{indiquer(null,'');champ.removeAttribute('aria-invalid');});
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const taille=pointurePourLongueur(champ.value);
    if(taille){
      champ.removeAttribute('aria-invalid');
      indiquer(taille,'Pour Opus et AS, nous vous conseillons le '+taille+' EU.');
    }else if(!/^\d{3}$/.test(champ.value.trim())){
      champ.setAttribute('aria-invalid','true');
      indiquer(null,'Indiquez la longueur en millimètres entiers, par exemple 252.');
      champ.focus();
    }else{
      indiquer(null,'Cette mesure est hors du tableau. Demandez conseil à l’atelier.');
    }
  });
}
function renderFAQ(){
  const el=$('#faqlist'); if(!el)return;
  el.innerHTML=FAQ.map((q,i)=>`<div class="qa" data-open="0">
    <button class="qa-q" data-act="qa" data-i="${i}" aria-expanded="false" aria-controls="faq-answer-${i}">${q[0]}<span class="pm" aria-hidden="true"></span></button>
    <div class="qa-a" id="faq-answer-${i}" aria-hidden="true"><div><p>${q[1]}</p></div></div></div>`).join('');
}
function ancreModele(id){
  return {opus:'#modeles',as:'#as-by-benka',oslo:'#oslo'}[id];
}
function modeleCollection(){
  const family=CATALOG.find(product=>ancreModele(product.id)===location.hash);
  return family?.id||depuisLien()?.id||'';
}
let grilleRendue=null;
function renderGrid(){
  const grid=$('#grid');
  if(!grid)return false;
  const model=modeleCollection();
  if((document.body.dataset.collectionModel||'')!==model){
    if(model)document.body.dataset.collectionModel=model;
    else delete document.body.dataset.collectionModel;
    for(const gallery of document.querySelectorAll('[data-family]')){
      gallery.toggleAttribute('data-active',gallery.dataset.family===model);
    }
  }
  for(const product of CATALOG){
    const node=$('#look-'+product.id+'-price');
    const value=prixAffiche(product);
    if(node&&!product.regularPrice&&node.textContent!==value)node.textContent=value;
  }
  if(!model)return false;
  if(model!=='opus')return renderModelGrid(model);
  const opus=prod('opus');
  const disponibles=[], epuises=[];
  if(S.filter==='tous'||S.filter===opus.fam){
    for(const coloris of opus.colors){
      if(S.colorFilter&&S.colorFilter!==coloris)continue;
      if(S.sizeFilter&&stockCol(opus,coloris,SIZES.indexOf(S.sizeFilter))===0)continue;
      const groupe=totStockCol(opus,coloris)>0?disponibles:epuises;
      groupe.push(coloris);
    }
  }
  const colorisAffiches=disponibles.concat(epuises);
  $('#filters')?.querySelectorAll('[data-act="fam"]').forEach(b=>b.setAttribute('aria-pressed',S.filter===b.dataset.k));
  $('#filters')?.querySelectorAll('[data-act="col"]').forEach(b=>b.setAttribute('aria-pressed',S.colorFilter===b.dataset.k));
  $('#filters')?.querySelector('[data-act="filters-reset"]')?.setAttribute('aria-pressed',!S.colorFilter&&!S.sizeFilter);
  if($('#size-filter'))$('#size-filter').value=S.sizeFilter||'';
  const compte=$('#collection-count');
  if(compte){
    compte.textContent=!S.colorFilter&&!S.sizeFilter
      ?disponibles.length+' coloris disponible'+(disponibles.length>1?'s':'')+' sur '+opus.colors.length
      :colorisAffiches.length+' coloris'+(S.sizeFilter?' en pointure '+S.sizeFilter:'');
  }
  const html=!colorisAffiches.length?`<div class="empty" style="grid-column:1/-1;background:var(--surface)"><h4>Aucune paire disponible avec ces filtres</h4><p>Essayez une autre pointure ou découvrez les autres coloris.</p><button class="btn btn-out" data-act="filters-reset">Réinitialiser les filtres</button></div>`:colorisAffiches.map((c,i)=>productCard(opus,c,i)).join('');
  if(html===grilleRendue)return false;
  grid.innerHTML=html;grilleRendue=html;return true;
}
function productCard(p,c,i){
    const out=totStockCol(p,c)===0;
    const ruban=out?'<span class="card-flag out">'+(p.id==="opus"&&c==="taupe"?"Rupture":"Indisponible en ligne")+'</span>'
                   :((p.vedette?c===p.vedette:i===0)&&p.flag
                       ?`<span class="card-flag">${p.flag}</span>`:'');
    return `<button class="card" data-act="open" data-id="${p.id}" data-c="${c}">
      <div class="card-art">${ruban}${visuel(p,c)}</div>
      <div><div class="card-name"><h3 aria-level="2">${p.name} <span>${colorName(p,c)}</span></h3><span class="p num">${prixModeleHTML(p)}</span></div>
      <div class="card-meta"><span>${out?'Aucune pointure disponible en ligne':sizesOf(p).filter((s,i)=>stockCol(p,c,i)>0).join(' · ')+' EU'}</span><span class="dots"><i style="background:linear-gradient(135deg,${COLORS[c].c},${COLORS[c].d})"></i></span></div><span class="card-choose">${out?'Voir la fiche du coloris':'Choisir ma pointure'} <b aria-hidden="true">↗</b></span></div>
    </button>`;}
function renderModelGrid(id){
  const el=$('#'+id+'-grid'),p=prod(id);if(!el||!p)return false;
  const size=id==='oslo'?S.osloSizeFilter:S.sizeFilter;
  const colors=p.colors.filter(c=>!size||stockCol(p,c,sizesOf(p).indexOf(size))>0);
  const filter=$('#'+id+'-size-filter');if(filter)filter.value=size||'';
  const count=$('#'+id+'-collection-count');if(count)count.textContent=colors.length+' coloris'+(size?' en pointure '+size:'');
  const html=colors.length?colors.map((c,i)=>productCard(p,c,i)).join(''):`<div class="empty" style="grid-column:1/-1"><h4>Aucun coloris disponible dans cette pointure</h4><button class="btn btn-out" data-act="filters-reset">Voir toutes les pointures</button></div>`;
  if(html===el._benkaGridHTML)return false;
  el.innerHTML=html;el._benkaGridHTML=html;return true;
}
function cartCount(){return S.cart.reduce((a,i)=>a+i.q,0);}
function cartPricing(){
  return prixBlackFriday(S.cart.map(i=>{const p=prod(i.id);return {
    id:p.id,name:p.name,color:colorName(p,i.c),colorKey:i.c,size:i.s,q:i.q,unit:priceOf(p)
  };}));
}
function cartSub(){return cartPricing().sub;}
function shipCost(){return S.cart.length===0?0:(cartSub()>=SHIPFREE?0:SHIPCOST);}
function syncCart(){const count=$('#cartcount');if(count)count.textContent=cartCount();
  $('#cartbtn')?.setAttribute('aria-label','Panier, '+cartCount()+' article(s)');
  lsSet('benkashoes.cart',S.cart);}
const ROT_N=24, ROT_COLS=6, ROT_RANGS=4;
let rotorNettoyer=null, rotorGeneration=0;
function rotorHTML(p,c){
  const n=(COLORS[c]||{}).n||c;
  return `<div class="rotor" tabindex="0" role="img"
    aria-label="${att(p.name+' en daim '+n+', à faire tourner')}"
    data-src="/assets/produits/rotor-${att(c)}.webp"
    data-repli="/assets/produits/rotor-${att(c)}.jpg">
    <div class="rotor-vue"></div>
    <span class="rotor-aide" aria-hidden="true">Glissez pour tourner</span></div>`;
}
function majRotor(){
  const generation=++rotorGeneration;
  if(rotorNettoyer)rotorNettoyer();
  const r=document.querySelector('.rotor');
  if(!r)return;
  if(r.closest('details')&&!r.closest('details').open)return;
  const co=navigator.connection||{};
  if(co.saveData===true||/^(slow-)?2g$/.test(co.effectiveType||'')){r.remove();return;}
  const vue=r.querySelector('.rotor-vue'),boutique=document.querySelector('#shopview');
  const img=new Image();
  img.decoding='async';
  let repli=false,pret=false,muet=false,tenu=false,nettoye=false;
  let i=0,x0=0,i0=0,auto=null,observateur=null;
  let enVue=!self.IntersectionObserver;
  const ecouteurs=[];
  const valide=()=>!nettoye&&generation===rotorGeneration&&r.isConnected
    &&document.querySelector('.rotor')===r;
  const pause=()=>{if(auto!==null){clearInterval(auto);auto=null;}};
  const pose=k=>{
    i=((k%ROT_N)+ROT_N)%ROT_N;
    vue.style.backgroundPosition=
      `${(i%ROT_COLS)/(ROT_COLS-1)*100}% ${Math.floor(i/ROT_COLS)/(ROT_RANGS-1)*100}%`;
  };
  const animer=()=>{
    if(!valide()){nettoyer();return;}
    if(!pret||!MOTION||muet||!enVue||document.hidden||boutique?.classList.contains('bf-paused')){pause();return;}
    if(auto===null)auto=setInterval(()=>{
      if(!valide()){nettoyer();return;}
      if(document.hidden||!enVue){pause();return;}
      if(!tenu)pose(i+1);
    },110);
  };
  function nettoyer(){
    if(nettoye)return;
    nettoye=true;pause();observateur?.disconnect();
    img.onload=null;img.onerror=null;
    document.removeEventListener('visibilitychange',animer);
    document.removeEventListener('benka:motionchange',animer);
    ecouteurs.forEach(([nom,fn])=>r.removeEventListener(nom,fn));
    if(rotorNettoyer===nettoyer)rotorNettoyer=null;
  }
  rotorNettoyer=nettoyer;
  document.addEventListener('visibilitychange',animer);
  document.addEventListener('benka:motionchange',animer);
  if(self.IntersectionObserver){
    observateur=new IntersectionObserver(entries=>{
      if(!valide()){nettoyer();return;}
      enVue=entries.some(entry=>entry.target===r&&entry.isIntersecting);
      animer();
    });
    observateur.observe(r);
  }
  const ecouter=(nom,fn)=>{r.addEventListener(nom,fn);ecouteurs.push([nom,fn]);};
  const taire=()=>{muet=true;pause();r.classList.add('touche');};
  img.onerror=()=>{
    if(!valide())return;
    if(!repli&&r.dataset.repli){repli=true;r.dataset.src=r.dataset.repli;img.src=r.dataset.repli;return;}
    nettoyer();r.remove();
  };
  img.onload=()=>{
    if(!valide()||pret)return;
    pret=true;
    vue.style.backgroundImage=`url("${r.dataset.src}")`;
    r.classList.add('prete');pose(0);
    ecouter('pointerdown',e=>{
      tenu=true;taire();x0=e.clientX;i0=i;
      r.setPointerCapture(e.pointerId);r.classList.add('prise');
    });
    ecouter('pointermove',e=>{
      if(tenu)pose(i0+Math.round((e.clientX-x0)/14));
    });
    const lacher=()=>{tenu=false;r.classList.remove('prise');};
    ecouter('pointerup',lacher);ecouter('pointercancel',lacher);
    ecouter('keydown',e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        taire();pose(i+(e.key==='ArrowRight'?1:-1));e.preventDefault();
      }
    });
    animer();
  };
  img.src=r.dataset.src;
}
function galerie(p,c){
  const n=nbPhotos(p.id,c);
  const sizes='(max-width:700px) 90vw, (max-width:899px) 85vw, 48vw';
  if(n<=1) return `<div class="galerie" tabindex="0" role="group" aria-label="Photos du produit"><div class="sheet-art">${visuel(p,c,false,0,sizes)}</div></div>`;
  let h='';
  for(let i=0;i<n;i++) h+=`<div class="sheet-art">${visuel(p,c,false,i,sizes)}</div>`;
  return `<div class="galerie" tabindex="0" role="group" aria-label="Photos du produit">${h}</div>`;
}
function fitGuideHTML(selected,product){
  if(product?.id==='oslo')return `<details class="fit-guide"><summary>Quelle pointure choisir&nbsp;?</summary><div class="fit-body"><p>Oslo est proposé du 36 au 40 EU. Pour un conseil, indiquez à l’atelier votre pointure habituelle et la longueur de votre pied.</p><a href="mailto:${att(SHOP.email)}?subject=Conseil%20pointure%20Oslo">Demander un conseil</a></div></details>`;
  const rows=SIZES.map(size=>{
    const [min,max]=footRangeMM(size);
    return `<tr${size===selected?' class="fit-selected"':''}><th scope="row">${size} EU</th><td>${min} à ${max} mm</td></tr>`;
  }).join('');
  return `<details class="fit-guide"><summary>Quelle pointure choisir&nbsp;?</summary>
    <div class="fit-body"><p>Debout, talon contre un mur, mesurez chaque pied jusqu’à l’orteil le plus long. Utilisez la plus grande des deux mesures.</p>
    <table><caption class="sr-only">Correspondance entre la pointure Benka et la longueur du pied</caption>
      <thead><tr><th scope="col">Pointure</th><th scope="col">Longueur du pied</th></tr></thead>
      <tbody>${rows}</tbody>
    </table><a href="/aide/#tailles">Voir aussi les largeurs</a></div></details>`;
}
function offreFiche(p,pack){
  if(pack)return `<div class="sheet-offer"><b>${blackFridayPackLabel(pack)}</b>
    <span>Les 3 paires à <strong>${fmt(PRIX_TRIOS_BLACK_FRIDAY[pack])}</strong></span><small>Livraison offerte au Maroc.</small></div>`;
  if(p.id==='oslo')return `<div class="sheet-offer"><b>Les trios avec Oslo</b>
    <span>3 Oslo · <strong>${fmt(PRIX_TRIOS_BLACK_FRIDAY.oslo)}</strong></span>
    <span>1 Oslo + 2 AS · <strong>${fmt(PRIX_TRIOS_BLACK_FRIDAY['oslo-as'])}</strong></span><span>1 Oslo + 1 AS + 1 Opus · <strong>${fmt(PRIX_TRIOS_BLACK_FRIDAY['oslo-mixte'])}</strong></span><small>Livraison offerte au Maroc.</small></div>`;
  if(p.id!=='opus'&&p.id!=='as')return '';
  return `<div class="sheet-offer"><b>Le trio · ${p.name}</b>
    <span>3 ${p.id==='as'?'AS':'Opus'} à <strong>${fmt(PRIX_TRIOS_BLACK_FRIDAY[p.id])}</strong> · Livraison offerte</span>
    <small>Ou composez un trio mixte Opus + AS à <strong>${fmt(PRIX_TRIOS_BLACK_FRIDAY.mixte)}</strong>. Couleurs et pointures au choix, pour un panier d’exactement 3 paires.</small></div>`;
}
function sheetHTML(referenceOpen=false){
  const p=prod(S.sheet.id),c=S.sheet.c,si=S.sheet.s;
  const reference=articleReference(p,c,si);
  const sizes=sizesOf(p),st=si==null?null:stockCol(p,c,sizes.indexOf(si));
  const opus=p.id==='opus';
  let selectedSizeLabel='Choisissez votre pointure';
  if(si){
    const availability=opus?'Disponible':st+' en stock';
    selectedSizeLabel=si+' · '+(st>0?availability:'épuisé');
  }
  const canBuy=commandable(p),inPack=S.packMode&&modelesRestants(S.packMode,S.cart).some(modele=>modele.id===p.id);
  let action='add',label='Commande bientôt disponible';
  if(canBuy){
    if(si&&st>0){
      label=inPack?`Ajouter à mon trio · paire ${Math.min(3,cartCount()+1)}/3`:`Ajouter au panier — ${prixAffiche(p)}`;
    }else if(totStockCol(p,c)>0){
      action='choose-size';
      label=si?'Pointure épuisée — choisir une autre pointure':'Choisir ma pointure';
    }else{
      action='show-restock';
      label='Me prévenir du réassort';
    }
  }
  return `<div class="panel plein" data-product="${p.id}" role="dialog" aria-modal="true" aria-label="${p.name}">
    <div class="panel-hd"><span class="eyebrow" id="product-panel-title" tabindex="-1">${p.id==='as'?'AS by BENKA · LA COLLECTION':'BENKA · LA COLLECTION '+p.name.toUpperCase()}</span>
      <button class="close" data-act="closep" style="margin-left:auto" aria-label="Fermer">✕</button></div>
    ${inPack?`<div class="sheet-pack-step">Votre trio · Paire ${Math.min(3,cartCount()+1)} sur 3 <span>— choisissez le coloris et la pointure</span></div>`:''}
    <div class="panel-bd">
      <div class="sheet-media" data-color="${c}">
        <div class="sheet-gallery">
          ${galerie(p,c)}
          <button class="gallery-zoom" type="button" aria-label="Agrandir la photo" aria-haspopup="dialog">
            <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="10" cy="10" r="7.5"/><path d="m16 16 6 6M6 10h8m-4-4v8"/></svg>
          </button>
          ${nbPhotos(p.id,c)>1?`<div class="gallery-controls">
            <button type="button" data-act="photos" data-d="-1" aria-label="Photo précédente">←</button>
            <span class="gallery-position" aria-live="polite" aria-atomic="true">1 / ${nbPhotos(p.id,c)}</span>
            <button type="button" data-act="photos" data-d="1" aria-label="Photo suivante">→</button>
          </div><div class="gallery-thumbs" role="group" aria-label="Choisir une vue"></div>`:''}
        </div>
        ${p.id==='opus'?`<details class="product-360"><summary>Explorer la vue à 360° <span aria-hidden="true">＋</span></summary>${rotorHTML(p,c)}</details>`:''}
      </div>
      <div class="sheet-details"><span class="eyebrow">${p.id==='as'?'Mule à boucle · Clous argentés':p.id==='oslo'?p.sub:'Daim de veau · Atelier de Fès'}</span>
      <div class="sheet-top"><h2>${p.name}</h2><span class="sheet-price num">${prixModeleHTML(p)}</span></div>
      <div class="fld"><div class="fld-lab"><span class="t">Coloris</span><span class="v">${colorName(p,c)}</span></div>
        <div class="colrow" role="group" aria-label="Coloris">${p.colors.map(k=>`<button class="colopt" data-act="setcol" data-k="${k}" title="${att(colorName(p,k))}" aria-pressed="${k===c}"><i aria-hidden="true" style="background:linear-gradient(135deg,${COLORS[k].c},${COLORS[k].d})"></i><span class="sr-only">${colorName(p,k)}</span></button>`).join('')}</div></div>
      <div class="fld"><div class="fld-lab"><span class="t">Pointure EU</span><span class="v">${selectedSizeLabel}</span></div>
        <div class="sizegrid" id="product-sizes" role="group" aria-label="Pointures EU">${sizes.map((s,i)=>{
          const quantity=stockCol(p,c,i);
          let detail=quantity>0?'':'Rupture';
          if(quantity>0){
            if(opus)detail='Disponible';
            else if(quantity<=3)detail=quantity+' rest.';
          }
          return `<button class="sizebtn" data-act="setsize" data-s="${s}" aria-pressed="${si===s}" ${quantity>0?'':'disabled'}>${s}${detail?`<small>${detail}</small>`:''}</button>`;}).join('')}</div>
        ${typeof restockLink==='function'?restockLink(p,c):''}
        ${fitGuideHTML(si,p)}</div>
      <details class="sheet-reference"${referenceOpen?' open':''}>
        <summary id="product-reference-summary"><span>Référence</span> <span class="reference-value num">${esc(reference)}</span><span class="sr-only"> · Code-barres</span></summary>
        <img src="/assets/references/${att(reference.replaceAll('/','-'))}.svg" alt="Code-barres de la référence ${att(reference)}" loading="lazy">
      </details>
      <p class="serif">${p.blurb}</p>${offreFiche(p,inPack?S.packMode:null)}
      <div class="tabs" role="tablist">
        ${[['fiche','Fiche technique'],['entretien','Entretien'],['livraison','Livraison']].map(([k,l])=>
          `<button role="tab" id="tab-${k}" aria-controls="product-tab" tabindex="${(S.tab||'fiche')===k?0:-1}" data-act="tab" data-k="${k}" aria-selected="${(S.tab||'fiche')===k}">${l}</button>`).join('')}
      </div>
      <div class="tabpane" role="tabpanel" id="product-tab" aria-labelledby="tab-${S.tab||'fiche'}">${sheetTab(p)}</div></div>
    </div>
    <div class="panel-ft">
      <button class="btn btn-pri" data-act="${action}" ${!canBuy?'disabled':action==='choose-size'?'aria-controls="product-sizes"':''} style="justify-content:center">${label}</button>
      <p class="note" style="text-align:center">Expédition 48 h · ${LIVR_PHRASE()}</p>
    </div></div>`;
}
function sheetTab(p){
  const tab=S.tab||'fiche';
  if(tab==='entretien'&&p.id==='oslo')return '<p class="serif" style="padding-top:16px">Dépoussiérez votre paire avec une brosse douce et laissez-la sécher à l’air libre, à l’écart d’une source de chaleur.</p>';
  if(tab==='entretien') return `<p class="serif" style="padding-top:16px">Brossez le daim à sec avec une brosse en crêpe, jamais à l\u2019eau. Une tache fraîche part à la gomme à daim ; une auréole, à la vapeur suivie d\u2019un brossage. Imperméabilisez en début de saison, le daim boit tout.</p>
    <ul class="spec"><li><span>Daim</span><span>Brosse en crêpe, à sec</span></li>
    <li><span>Taches</span><span>Gomme à daim, puis brossage</span></li>
    <li><span>À éviter</span><span>Eau, soleil direct, radiateur</span></li>
    <li><span>Protection</span><span>Spray imperméabilisant, 2 fois l\u2019an</span></li></ul>`;
  if(tab==='livraison') return `<p class="serif" style="padding-top:16px">Expédition le jour même pour toute commande confirmée avant 14 h. Vous réglez à la livraison ou par virement : votre commande est confirmée par l’atelier avant son expédition.</p>
    <ul class="spec"><li><span>Expédition</span><span>Sous 48 h au Maroc</span></li>
    <li><span>Frais de port</span><span>${SHIPCOST===0||SHIPFREE===0?'offerts':`${fmt(SHIPCOST)}, offerts dès ${fmt(SHIPFREE)}`}</span></li>
    <li><span>Paiement</span><span>À la livraison ou par virement</span></li></ul>`;
  return `<ul class="spec" style="border-top:0">${p.spec.map(r=>`<li><span>${r[0]}</span><span>${r[1]}</span></li>`).join('')}
    ${p.id==='opus'?'<li><span>Montage</span><span>Sur forme</span></li>':''}
    ${p.id==='opus'?`<li><span>Travail</span><span>${p.hold} sur 5 — ${p.use.toLowerCase()}</span></li>`:''}
    <li><span>Pointures</span><span>${sizesOf(p)[0]} à ${sizesOf(p).at(-1)}</span></li></ul>`;
}
function installerGalerie(panneau){
  const cadre=panneau.querySelector('.sheet-gallery');
  if(!cadre)return;
  const piste=cadre.querySelector('.galerie'),photos=[...piste.querySelectorAll('img')];
  const zoom=cadre.querySelector('.gallery-zoom');
  if(!photos.length){zoom.hidden=true;return;}
  const n=photos.length,temoins=cadre.querySelector('.gallery-thumbs');
  const compteur=cadre.querySelector('.gallery-position');
  const index=()=>Math.min(n-1,Math.max(0,Math.round(piste.scrollLeft/(piste.clientWidth||1))));
  const afficher=(i,instant=false)=>{
    const position=(i+n)%n;
    piste.scrollTo({left:position*piste.clientWidth,behavior:!instant&&MOTION?'smooth':'instant'});
  };
  const agrandir=()=>ouvrirPhoto(photos,index(),afficher,zoom);
  zoom.addEventListener('click',agrandir);
  piste.addEventListener('click',agrandir);
  piste.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==='Enter'||e.key===' ')agrandir();
    else if(n>1 && ['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
      afficher(e.key==='Home'?0:e.key==='End'?n-1:index()+(e.key==='ArrowRight'?1:-1));
    }else return;
    e.preventDefault();
  });
  if(n===1){piste.removeAttribute('tabindex');return;}
  const miniatures=photos.map((photo,i)=>{
    const bouton=document.createElement('button');
    bouton.type='button';
    bouton.setAttribute('aria-label',`Voir la photo ${i+1} sur ${n}`);
    bouton.addEventListener('click',()=>afficher(i));
    const img=photo.cloneNode();
    img.alt='';img.className='';img.sizes='60px';img.loading='lazy';
    bouton.append(img);temoins.append(bouton);
    return bouton;
  });
  let visible=-1;
  function synchroniser(){
    const i=index();
    if(i===visible)return;
    visible=i;
    compteur.textContent=`${i+1} / ${n}`;
    miniatures.forEach((bouton,j)=>bouton.setAttribute('aria-pressed',String(i===j)));
  }
  cadre.querySelectorAll('[data-act="photos"]').forEach(bouton=>{
    bouton.addEventListener('click',()=>afficher(index()+Number(bouton.dataset.d)));
  });
  piste.addEventListener('scroll',synchroniser,{passive:true});
  synchroniser();
}
function ouvrirPhoto(photos,debut,afficher,retour){
  const boite=document.createElement('dialog');
  boite.className='photo-dialog';
  boite.setAttribute('aria-label','Photos agrandies');
  boite.innerHTML=`
    <div class="photo-bar">
      <span role="status"></span>
      <button type="button" class="photo-scale" aria-pressed="false">Zoom ×2</button>
      <button type="button" class="photo-exit" aria-label="Fermer la photo" autofocus>✕</button>
    </div>
    <div class="photo-frame" tabindex="0" role="group" aria-label="Photo du produit"></div>
    ${photos.length>1?'<div class="photo-switch"><button type="button" aria-label="Photo précédente">←</button><button type="button" aria-label="Photo suivante">→</button></div>':''}`;
  const cadre=boite.querySelector('.photo-frame');
  const grossir=boite.querySelector('.photo-scale');
  let position=debut;
  function zoomer(actif,x=.5,y=.5){
    grossir.setAttribute('aria-pressed',String(actif));
    cadre.classList.toggle('detail',actif);
    if(actif)cadre.firstElementChild.sizes='200vw';
    function centrer(){
      if(!boite.open||actif!==cadre.classList.contains('detail'))return;
      cadre.scrollTo({
        left:actif?(2*x-.5)*cadre.clientWidth:0,
        top:actif?(2*y-.5)*cadre.clientHeight:0,
        behavior:'instant'
      });
    }
    if(actif&&cadre.scrollWidth<=cadre.clientWidth){
      requestAnimationFrame(()=>requestAnimationFrame(centrer));
    }else centrer();
  }
  function montrer(i){
    position=(i+photos.length)%photos.length;
    const photo=photos[position].cloneNode();
    photo.loading='eager';photo.sizes='100vw';photo.className='';
    cadre.replaceChildren(photo);zoomer(false);
    boite.querySelector('[role="status"]').textContent=`${photo.alt} · ${position+1} / ${photos.length}`;
  }
  boite.querySelector('.photo-exit').addEventListener('click',()=>boite.close());
  boite.querySelectorAll('.photo-switch button').forEach((bouton,i)=>{
    bouton.addEventListener('click',()=>montrer(position+(i?1:-1)));
  });
  cadre.addEventListener('click',e=>{
    const rect=cadre.getBoundingClientRect();
    zoomer(!cadre.classList.contains('detail'),(e.clientX-rect.x)/rect.width,(e.clientY-rect.y)/rect.height);
  });
  grossir.addEventListener('click',()=>{
    zoomer(!cadre.classList.contains('detail'));
    cadre.focus({preventScroll:true});
  });
  boite.addEventListener('keydown',e=>{
    if(e.key==='Escape'||e.key==='Tab'){e.stopPropagation();return;}
    if(cadre.classList.contains('detail')||e.altKey||e.metaKey||e.ctrlKey)return;
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();montrer(position+(e.key==='ArrowLeft'?-1:1));
    }
  });
  boite.addEventListener('close',()=>{
    boite.remove();
    if(retour.isConnected){
      afficher(position,true);
      if(boite.dataset.actualiserStock){
        afficherStockActuel();
        $('#overlays .gallery-zoom')?.focus({preventScroll:true});
      }else retour.focus({preventScroll:true});
    }
  },{once:true});
  retour.closest('.sheet-gallery').append(boite);
  montrer(debut);boite.showModal();
}
function stockLigne(i){
  const p=prod(i.id);
  return stockCol(p,i.c,sizesOf(p).indexOf(i.s));
}
function alerteStockPanier(){
  const i=S.cart.find(l=>S.ov?.stock?.[l.id]&&stockLigne(l)<l.q);
  if(!i)return '';
  const p=prod(i.id),reste=stockLigne(i);
  const ref=p.name+' · '+colorName(p,i.c)+' · '+i.s;
  if(!reste)return ref+' est en rupture de stock. Retirez cette paire du panier.';
  return ref+' : '+(i.id==='opus'?'stock insuffisant':reste+' en stock')+'. Réduisez la quantité dans le panier.';
}
function tentativeEnAttente(){
  return S.tentative?.incertaine&&S.tentative.panier===JSON.stringify(S.cart);
}
function disponibilitePanier(){
  const alerte=tentativeEnAttente()?'':alerteStockPanier();
  return {alerte,achatOuvert:!alerte&&S.cart.every(i=>commandable(prod(i.id)))};
}
function afficherStockActuel(){
  if(S.panel==='sheet'){
    const photo=$('#overlays .photo-dialog[open]');
    if(photo){photo.dataset.actualiserStock='1';return;}
  }
  if(S.panel==='cart'&&S.step===2&&$('#checkout-livraison')){
    const {alerte,achatOuvert}=disponibilitePanier();
    const message=$('#overlays .checkout-error');
    message.textContent=alerte||S.checkoutError||'';
    message.hidden=!message.textContent;
    $('#overlays [data-act="place"]').disabled=!achatOuvert;
    return;
  }
  draw();
}
function cartHTML(){
  const pricing=cartPricing(),sub=pricing.sub,ship=shipCost();
  const {alerte,achatOuvert}=disponibilitePanier();
  let body,foot;
  if(S.step===3&&S.lastOrder){const o=S.lastOrder;
    body=`<div class="order-recap">
      <div class="okmark"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 12.5l5.2 5L20 6.5"/></svg></div>
      <span class="eyebrow">${o.saved?'Commande reçue':'Récapitulatif à transmettre'}</span><div class="ordref">${esc(o.ref)}</div>
      <p class="note" style="max-width:34ch;margin:8px auto 0">${o.canal==='tableur'
        ? `L’atelier a reçu votre commande. Nous vous rappellerons au <b>${esc(o.customer.phone)}</b> pour confirmer la disponibilité et la livraison.`
        : o.saved
        ? `Votre commande a bien été enregistrée. Conservez cette référence pour le suivi auprès de l’atelier.`
        : `Votre récapitulatif est prêt. Envoyez-le à l'atelier : il confirme la disponibilité et vous rappelle pour la livraison.`}</p>
      ${o.saved?'':`<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:16px">
        ${waLink(o)?`<a class="btn btn-pri btn-sm" href="${waLink(o)}" target="_blank" rel="noopener">Envoyer sur WhatsApp</a>`:''}
        <a class="btn btn-out btn-sm" href="${mailLink(o)}">Envoyer par e-mail</a></div>
        <p class="note" style="margin-top:10px">ou copiez le texte ci-dessous et envoyez-le à ${esc(SHOP.email)}</p>`}</div>
      ${o.saved?'':`<div class="callout" style="margin-top:20px"><b>Pourquoi cette étape ?</b> Le paiement en ligne n'est pas encore branché sur cette boutique. L'atelier confirme la disponibilité, puis vous réglez à la livraison ou par virement.</div>
      <textarea id="summ" readonly style="width:100%;height:176px;margin-top:14px;padding:12px;border:1px solid var(--line);border-radius:3px;background:var(--surface);font-size:.8rem;font-family:var(--fu);line-height:1.55">${esc(orderText(o))}</textarea>`}
      ${o.discount?`<p class="bf-cart-saved">Trio Benka · ${fmt(o.discount)} économisés · prix remisés ci-dessous</p>`:''}<ul class="spec" style="margin-top:18px">${o.items.map(i=>`<li><span>${i.q} × ${esc(i.name)} · ${esc(i.color)} · ${i.size}</span><span class="num">${fmt(i.unit*i.q)}</span></li>`).join('')}
        <li><span>Livraison</span><span class="num">${o.ship?fmt(o.ship):'Offerte'}</span></li>
        <li style="font-weight:700"><span>Total</span><span class="num">${fmt(o.total)}</span></li></ul>`;
    foot=`${o.saved?'':`<button class="btn btn-pri" data-act="copysum" style="justify-content:center">Copier le récapitulatif</button>`}
      <button class="btn btn-out" data-act="closep" style="justify-content:center">Continuer mes achats</button>`;
  } else if(S.step===2){
    const f=S.form||{};
    body=`<div class="steps" style="margin-bottom:20px"><button type="button" class="checkout-return" data-act="back" aria-label="Retour au panier"><span aria-hidden="true">←</span> Panier</button><i></i><b data-on="1" aria-current="step">Livraison</b><i></i><b>Confirmation</b></div>
      <p class="checkout-intro">Vos coordonnées pour la livraison. Aucun paiement en ligne.</p>
      <p class="checkout-error" role="alert" ${alerte||S.checkoutError?'':'hidden'}>${esc(alerte||S.checkoutError||'')}</p>
      <form class="form" id="checkout-livraison" novalidate>
      <label class="f full">Nom et prénom<input id="f_name" required aria-required="true" maxlength="80" value="${esc(f.name)}" autocomplete="name" placeholder="Amina Benali"></label>
      <label class="f">Téléphone<input id="f_phone" required aria-required="true" type="tel" inputmode="tel" maxlength="20" value="${esc(f.phone)}" autocomplete="tel" placeholder="06 12 34 56 78"></label>
      <label class="f">E-mail<input id="f_email" required aria-required="true" type="email" maxlength="120" value="${esc(f.email)}" autocomplete="email" placeholder="amina@exemple.fr"></label>
      <label class="f full">Adresse<input id="f_addr" required aria-required="true" maxlength="200" value="${esc(f.addr)}" autocomplete="street-address" placeholder="12 rue Tahar Sebti"></label>
      <label class="f full">Ville<input id="f_city" required aria-required="true" maxlength="80" value="${esc(f.city)}" autocomplete="address-level2" placeholder="Casablanca"></label>
      <label class="f full">Pays<select id="f_country"><option selected>Maroc</option></select></label>
      <p class="full checkout-international">Livraison hors Maroc : <a href="mailto:${att(SHOP.email)}">demandez un devis à l’atelier</a>.</p>
      <label class="f full">Note pour l'atelier <span style="text-transform:none;letter-spacing:0;font-weight:400">(optionnel)</span><textarea id="f_note" maxlength="500" placeholder="Pied large, livrer après 18 h…">${esc(f.note)}</textarea></label>
      <input id="f_site" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">
      </form>
      <p class="checkout-privacy">Vos coordonnées servent à préparer votre commande et à vous contacter pour sa livraison.</p>
      <div class="callout" style="margin-top:18px"><b>Aucun paiement maintenant.</b> L'atelier vérifie la disponibilité, vous recevez la confirmation, puis vous réglez à la livraison ou par virement.</div>`;
    foot=`<div class="totals"><div><span>Sous-total</span><span class="num">${fmt(pricing.gross)}</span></div>${pricing.discount?`<div class="bf-discount"><span>Offre trio · ${blackFridayPackLabel(pricing.pack)}</span><span class="num">−${fmt(pricing.discount)}</span></div>`:''}
      <div><span>Livraison</span><span class="num">${ship?fmt(ship):'Offerte'}</span></div>
      <div class="grand"><span>Total</span><span class="num">${fmt(sub+ship)}</span></div></div>
      <button class="btn btn-pri" data-act="place" type="submit" form="checkout-livraison" ${achatOuvert?'':'disabled'} style="justify-content:center">Valider la commande</button>`;
  } else if(!S.cart.length){
    body=`<div class="empty"><h4>Votre panier est vide</h4><p>Choisissez Oslo, Opus ou AS by BENKA, puis votre coloris et votre pointure.</p>
      <a class="btn btn-out btn-sm" href="/collection/" data-act="closep" style="margin-top:18px">Voir la collection</a></div>`;
    foot='';
  } else {
    body=blackFridayCartNote(pricing)+`<div class="steps" style="margin-bottom:16px"><b data-on="1" aria-current="step">Panier</b><i></i><b>Livraison</b><i></i><b>Confirmation</b></div>`
      +(alerte?`<p class="checkout-error" role="alert">${esc(alerte)}</p>`:'')
      +S.cart.map((it,n)=>{const p=prod(it.id);return `<div class="citem">
        <div class="cthumb">${visuel(p,it.c)}</div>
        <div><h4>${p.name}</h4><div class="meta">${colorName(p,it.c)} · Pointure ${it.s}</div>
          <div class="qty"><button data-act="qty" data-n="${n}" data-d="-1" aria-label="Retirer une paire de ${p.name} ${colorName(p,it.c)}, ${it.s}">−</button><span class="num">${it.q}</span><button data-act="qty" data-n="${n}" data-d="1" aria-label="Ajouter une paire de ${p.name} ${colorName(p,it.c)}, ${it.s}" ${it.q>=Math.min(10,stockLigne(it))?'disabled':''}>+</button></div></div>
        <div class="right"><b class="num">${fmt(priceOf(p)*it.q)}</b><button class="lnk" data-act="rm" data-n="${n}" aria-label="Retirer ${p.name} ${colorName(p,it.c)}, ${it.s} du panier">Retirer</button></div></div>`;}).join('')
      +actionsPartageTrio()
      +`<button class="continue-shopping" data-act="continue-shopping">Continuer à choisir mes paires <span aria-hidden="true">↗</span></button><p class="note" style="margin-top:16px">${SHIPFREE===0||SHIPCOST===0?'Livraison offerte, partout au Maroc.':(sub>=SHIPFREE?'Livraison offerte sur cette commande.':`Encore ${fmt(SHIPFREE-sub)} pour la livraison offerte.`)}</p>`;
    foot=`<div class="totals"><div><span>Sous-total</span><span class="num">${fmt(pricing.gross)}</span></div>${pricing.discount?`<div class="bf-discount"><span>Offre trio · ${blackFridayPackLabel(pricing.pack)}</span><span class="num">−${fmt(pricing.discount)}</span></div>`:''}
      <div><span>Livraison</span><span class="num">${ship?fmt(ship):'Offerte'}</span></div>
      <div class="grand"><span>Total</span><span class="num">${fmt(sub+ship)}</span></div></div>
      <button class="btn btn-pri" data-act="next" ${achatOuvert?'':'disabled'} style="justify-content:center">${achatOuvert?'Passer à la livraison':alerte?'Ajustez votre panier':'La commande d’Oslo est momentanément indisponible'}</button>`;
  }
  return `<div class="panel left" role="dialog" aria-modal="true" aria-labelledby="cart-panel-title">
    <div class="panel-hd"><h3 id="cart-panel-title" tabindex="-1">${S.step===3?(S.lastOrder?.saved?'Merci':'Votre récapitulatif'):S.step===2?'Livraison':'Votre panier'}</h3>
      ${S.step===1?'<span id="cart-feedback" role="status"></span>':''}
      <button class="close" data-act="closep" aria-label="Fermer">✕</button></div>
    <div class="panel-bd"${S.step>1?' data-clarity-mask="True"':''}>${body}</div>${foot?`<div class="panel-ft">${foot}</div>`:''}</div>`;
}
function blackFridayPackLabel(pack){
  return {opus:'Trio Opus',as:'Trio AS by BENKA',oslo:'Trio Oslo',mixte:'Trio mixte', 'oslo-as':'Trio Oslo + 2 AS','oslo-mixte':'Trio Oslo + AS + Opus'}[pack]||'Votre trio';
}
function blackFridayCartNote(pricing){
  if(pricing.packs){
    return `<div class="bf-cart-offer"><b>${blackFridayPackLabel(pricing.pack)} · ${fmt(pricing.sub)}</b>
      <p>${fmt(pricing.discount)} économisés · Livraison offerte.</p></div>`;
  }
  const possibles=pricing.quantity<3&&pricing.count===pricing.quantity
    ? COMPOSITIONS_BLACK_FRIDAY.filter(r=>r.oslo>=pricing.osloCount&&r.as>=pricing.asCount&&r.opus>=pricing.opusCount) : [];
  const missing=3-pricing.quantity;
  const message=possibles.length
    ? `Encore ${missing} paire${missing>1?'s':''} pour composer votre trio.`
    : 'Tarif normal appliqué à cette sélection.';
  const prix=[...new Set(possibles.map(r=>PRIX_TRIOS_BLACK_FRIDAY[r.pack]))].sort((a,b)=>a-b);
  return `<div class="bf-cart-offer"><b>Les trios Benka</b><p>${message}</p>
    ${prix.length?`<small>${prix.map(fmt).join(' · ')} selon les modèles choisis</small>`:''}</div>`;
}
function waLink(o){return SHOP.whatsapp?`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(orderText(o))}`:'';}
function mailLink(o){return `mailto:${SHOP.email}?subject=${encodeURIComponent('Commande '+o.ref)}&body=${encodeURIComponent(orderText(o))}`;}
function orderText(o){
  return `COMMANDE ${o.ref} — ${SHOP.site}\n${new Date(o.createdAt).toLocaleString('fr-FR')}\n\n`
    +o.items.map(i=>`${i.q} × ${i.name} — ${i.color} — pointure ${i.size} — ${fmt(i.unit*i.q)}`).join('\n')
    +(o.discount?`\nTrio Benka · ${fmt(o.discount)} économisés (prix remisés ci-dessus).`:'')
    +`\n\nLivraison : ${o.ship?fmt(o.ship):'offerte'}\nTOTAL : ${fmt(o.total)}\n\n`
    +`${o.customer.name}\n${o.customer.phone}\n${o.customer.email}\n${o.customer.addr}\n${o.customer.city}\n${o.customer.country}`
    +(o.note?`\n\nNote : ${o.note}`:'');
}
function readForm(){
  const g=id=>($('#'+id)?.value||'').trim();
  return {name:g('f_name'),phone:g('f_phone'),email:g('f_email'),addr:g('f_addr'),
    zip:'',city:g('f_city'),country:$('#f_country')?.value||'Maroc',note:g('f_note'),
    site:g('f_site')};   // piège à robots : un humain ne voit pas ce champ
}
function cleCommande(){
  const a=new Uint8Array(12);
  if(self.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);
  else for(let i=0;i<a.length;i++)a[i]=Math.random()*256|0;
  return Array.from(a,b=>('0'+b.toString(16)).slice(-2)).join('');
}
function messageRefusCommande(message,items){
  const refus=/^Il ne reste que (\d+) paire\(s\) de (.+) en pointure (\d+)\.$/.exec(message);
  if(!refus)return message;
  const [,reste,coloris,pointure]=refus;
  const opusConcerne=items.some(item=>item.id==='opus'&&String(item.size)===pointure&&
    item.q>Number(reste)&&colorName(prod('opus'),item.colorKey)===coloris);
  if(!opusConcerne)return message;
  return 'La quantité demandée pour le coloris '+coloris+' en pointure '+pointure+' dépasse le stock disponible. Ajustez votre panier.';
}
async function envoyerAuTableur(o,cle,leurre){
  const items=o.requestItems||o.items.map(i=>({id:i.id,colorKey:i.colorKey,size:i.size,q:i.q}));
  const osloTrio=o.discount>0&&items.some(item=>item.id==='oslo');
  const trioOsloSeul=osloTrio&&items.every(item=>item.id==='oslo');
  const pricingVersion=osloTrio?'bf-trios-oslo-v1':'bf-trios-opus-as-mixte-v3';
  if(o.discount){
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const check=await fetch(SHOP.tableur,{method:'GET',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
      const data=await check.json();
      const availableVersion=osloTrio?data?.promotion?.osloPacksVersion:data?.promotion?.packsVersion;
      const tarifConfirme=!trioOsloSeul||data?.promotion?.packs?.oslo===o.total;
      if(!check.ok||availableVersion!==pricingVersion||!tarifConfirme)throw new Error('offre indisponible');
    }catch(e){return {ok:false,refus:true,message:'Le tarif du trio est momentanément indisponible. Votre panier est conservé. Réessayez dans un moment.'};}
    finally{clearTimeout(timeout);}
  }
  const origine=typeof origineCommande==='function'?origineCommande():undefined;
  const note=typeof noteAvecOrigine==='function'?noteAvecOrigine(o.note,origine):o.note;
  const charge=JSON.stringify({cle,items,
    accordMesure:typeof suiviAutorise==='function'&&suiviAutorise(),
    customer:o.customer,note,expectedTotal:o.total,pricingVersion,site:leurre||'',
    origine});
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),25000);
  try{
    const r=await fetch(SHOP.tableur,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal,
      headers:{'Content-Type':'text/plain;charset=utf-8'},body:charge});
    let d=null;try{d=await r.json();}catch(e){}
    if(r.ok&&d?.ok===true&&/^[A-Za-z0-9-]{1,24}$/.test(d.ref||''))return {ok:true,ref:d.ref};
    if(d&&typeof d.erreur==='string')return {ok:false,refus:true,message:messageRefusCommande(d.erreur,items)};
  }catch(e){/* Une réponse absente ne prouve ni le succès ni l'échec du dépôt. */}
  finally{clearTimeout(timeout);}
  return {ok:false,incertain:true,message:'La réception de votre commande n’a pas pu être confirmée. Votre panier est conservé. Réessayez ici : la même référence d’envoi sera utilisée.'};
}
function signatureCommande(o){
  return JSON.stringify([o.requestItems,o.customer,o.note,o.total]);
}
function clePourCommande(o){
  const signature=signatureCommande(o);
  if(S.tentative?.signature===signature)return S.tentative.cle;
  const cle=cleCommande();S.tentative={signature,cle,panier:JSON.stringify(S.cart)};return cle;
}
function erreursLivraison(f){
  const e={};
  for(const k of ['name','phone','email','addr','city'])if(!f[k])e[k]='Ce champ est obligatoire.';
  if(f.phone&&(!/^[0-9+().\s-]+$/.test(f.phone)||!/^\d{8,15}$/.test(f.phone.replace(/\D/g,''))))e.phone='Indiquez un numéro de téléphone valide.';
  if(f.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(f.email))e.email='Indiquez une adresse e-mail valide.';
  return e;
}
function afficherErreursLivraison(erreurs){
  document.querySelectorAll('.field-error').forEach(el=>el.remove());
  document.querySelectorAll('label.f').forEach(l=>l.classList.remove('bad'));
  for(const k of ['name','phone','email','addr','city']){
    const el=$('#f_'+k);if(!el)continue;
    el.setAttribute('aria-invalid',String(!!erreurs[k]));el.removeAttribute('aria-describedby');
    if(!erreurs[k])continue;
    const note=document.createElement('span');note.className='field-error';note.id='error-'+k;note.textContent=erreurs[k];
    el.closest('label')?.appendChild(note);el.closest('label')?.classList.add('bad');el.setAttribute('aria-describedby',note.id);
  }
  const premier=Object.keys(erreurs)[0];if(premier)$('#f_'+premier)?.focus();
}
const articlesMesure=items=>(items||[]).map(i=>({id:refMeta(i.id,i.colorKey),nom:i.name+' '+i.color,pointure:i.size,prix:i.unit,q:i.q}));
function mesurerAchat(o,id){
  mesure('Purchase',{content_type:'product',
    content_ids:(o.items||[]).map(i=>refMeta(i.id,i.colorKey)),
    num_items:(o.items||[]).reduce((a,i)=>a+i.q,0),
    value:o.total,currency:'MAD'},id,{ref:o.ref,articles:articlesMesure(o.items)});
}
async function placeOrder(){
  if(S.envoi||!S.cart.length)return;
  if(!S.cart.every(i=>commandable(prod(i.id)))){S.step=1;draw();return;}
  const f=readForm();S.form=f;
  const erreurs=erreursLivraison(f);afficherErreursLivraison(erreurs);
  if(Object.keys(erreurs).length){
    if(typeof mesurerGeste==='function')mesurerGeste('formulaire_incomplet',{champs:Object.keys(erreurs).join(',')});
    return;
  }
  if(f.country!=='Maroc'){S.checkoutError='Pour une livraison hors Maroc, contactez l’atelier pour un devis.';draw();return;}
  const pricing=cartPricing(),sub=pricing.sub,ship=shipCost();
  const o={ref:newRef(),createdAt:new Date().toISOString(),status:'nouvelle',source:'boutique',
    items:pricing.items,requestItems:S.cart.map(i=>({id:i.id,colorKey:i.c,size:i.s,q:i.q})),
    customer:{name:f.name,phone:f.phone,email:f.email,addr:f.addr,zip:f.zip,city:f.city,country:f.country},
    note:f.note,discount:pricing.discount,packs:pricing.packs,sub,ship,total:sub+ship,currency:'MAD'};
  if(alerteStockPanier()&&!(tentativeEnAttente()&&S.tentative.signature===signatureCommande(o))){
    S.step=1;draw();return;
  }
  const cle=clePourCommande(o);
  S.envoi=true;S.checkoutError='';draw();
  try{
    if(MODE==='api'){
      const r=await api('orders',{method:'POST',body:{items:o.requestItems,customer:o.customer,note:o.note,expectedTotal:o.total}});
      S.lastOrder=Object.assign({},nettoyerCommande(r.order)||o,{saved:true});
      await refreshCatalog();
    }else if(SHOP.tableur){
      const r=await envoyerAuTableur(o,cle,f.site);
      if(!r.ok){S.tentative.incertaine=!!r.incertain;S.checkoutError=r.message;toast(r.message);
        if(typeof mesurerGeste==='function')mesurerGeste('commande_refusee',{raison:r.incertain?'sans reponse':'refus'});return;}
      o.ref=r.ref;S.lastOrder=Object.assign({},nettoyerCommande(o),{saved:true,canal:'tableur'});
    }else{
      let saved=false;
      if(S.db){await S.db.doc('orders/'+o.ref).set(o);saved=true;}
      S.lastOrder=Object.assign({},nettoyerCommande(o),{saved});
    }
    if(S.lastOrder.saved)mesurerAchat(o,cle);
    S.cart=[];S.packMode=null;syncCart();S.step=3;S.form=null;S.tentative=null;
    if(MODE==='local'&&!SHOP.tableur)S.orders=[S.lastOrder].concat(S.orders);
    if(!S.panel)toast(S.lastOrder.saved?'Commande reçue : '+S.lastOrder.ref:'Votre récapitulatif est disponible dans le panier.');
  }catch(e){S.checkoutError='L’envoi n’a pas pu être confirmé. Votre panier et vos coordonnées sont conservés ; réessayez dans un moment.';toast(S.checkoutError);}
  finally{S.envoi=false;draw();}
}
const ENCADRE=(function(){try{return STATIC&&window.top!==window.self;}catch(e){return STATIC;}})();
function admHTML(){
  if(ENCADRE) return `<div class="wrap gate"><div style="text-align:center">
    <h2 style="font-size:1.5rem;margin-bottom:10px">Espace commandes bloqué</h2>
    <p class="serif">Cette page est affichée à l'intérieur d'un autre site. Pour votre sécurité, l'espace commandes ne s'ouvre qu'à l'adresse ${esc(SHOP.site)} dans une fenêtre à lui.</p>
    <a class="btn btn-pri" href="https://${esc(SHOP.site)}/#admin" target="_blank" rel="noopener" style="margin-top:22px">Ouvrir la vraie page</a></div></div>`;
  const hd=`<div class="adm-hd"><div class="wrap adm-hd-in">
    <span class="brand">BENKASHOES<i></i><small>Daim &amp; Cuir</small></span>
    <span class="badge-adm">Espace commandes</span>
    <div class="adm-tabs">
      <button data-act="admtab" data-k="commandes" aria-pressed="${S.admTab==='commandes'}">Commandes</button>
      <button data-act="admtab" data-k="catalogue" aria-pressed="${S.admTab==='catalogue'}">Catalogue</button>
      ${MODE==='api'&&S.canAdmin?'<button data-act="logout">Se déconnecter</button>':''}
      <button data-act="toshop">↩ Boutique</button>
    </div></div></div>`;
  if(!S.canAdmin&&MODE==='api') return hd+loginHTML();
  if(!S.canAdmin) return hd+`<div class="wrap gate"><div style="text-align:center">
    <div class="okmark"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></div>
    <h2 style="font-size:1.5rem;margin-bottom:10px">Réservé à l'atelier</h2>
    <p class="serif">Cet espace affiche les commandes et le stock. Il s'ouvre uniquement pour le compte propriétaire de la boutique${S.me?` — vous êtes connecté comme ${esc(S.me)}, sans droit d'édition sur cette page.`:', connecté sur claude.ai.'}</p>
    <a class="btn btn-out" href="#top" data-act="toshop" style="margin-top:22px">Retour à la boutique</a></div></div>`;
  const warn=MODE==='local'?'<div class="wrap"><div class="callout">Aperçu local. Les commandes de démonstration disparaissent à la fermeture de la page.</div></div>':'';
  if(S.admTab==='catalogue') return hd+warn+admCatalogue();
  return hd+warn+admOrders();
}
function loginHTML(){
  return `<div class="wrap gate"><div style="text-align:center">
    <div class="okmark"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></div>
    <h2 style="font-size:1.5rem;margin-bottom:10px">Espace atelier</h2>
    <p class="serif">Entrez le mot de passe de la boutique pour voir les commandes et le stock.</p>
    <div style="max-width:300px;margin:24px auto 0;display:flex;flex-direction:column;gap:10px">
      <input id="pw" type="password" autocomplete="current-password" placeholder="Mot de passe"
        style="height:44px;padding:0 12px;border:1px solid var(--line);border-radius:3px;background:var(--surface);font-size:.95rem;text-align:center">
      <button class="btn btn-pri" data-act="login" style="justify-content:center">Se connecter</button>
      <p class="note" id="loginerr" style="color:var(--bad);min-height:1.2em"></p>
    </div>
    <a class="btn btn-out btn-sm" href="#top" data-act="toshop">Retour à la boutique</a>
  </div></div>`;}
function admOrders(){
  const os=S.orders,live=os.filter(o=>o.status!=='annulee');
  const ca=live.reduce((a,o)=>a+(o.total||0),0);
  const todo=os.filter(o=>o.status==='nouvelle'||o.status==='confirmee').length;
  const avg=live.length?ca/live.length:0;
  const kpis=[['Commandes',os.length,`${todo} à traiter`],['Chiffre d’affaires',fmt(ca),'hors commandes annulées'],
    ['À traiter',todo,'nouvelles + confirmées'],['Panier moyen',live.length?fmt(avg):'—',`${live.reduce((a,o)=>a+o.items.reduce((b,i)=>b+i.q,0),0)} paires vendues`]];
  const list=S.stFilter?os.filter(o=>o.status===S.stFilter):os;
  let table;
  if(MODE==='artifact'&&!S.db) table=`<div class="empty" style="background:var(--surface);border:1px solid var(--line)"><h4>Stockage indisponible dans cette vue</h4><p>Les commandes sont enregistrées côté serveur et ne se chargent pas ici. Ouvrez la page en étant connecté à votre compte claude.ai.</p></div>`;
  else if(!os.length) table=`<div class="empty" style="background:var(--surface);border:1px solid var(--line)">
    <h4>Aucune commande pour l'instant</h4><p>Les commandes passées sur la boutique arrivent ici automatiquement.<br>Celles reçues par téléphone ou WhatsApp, saisissez-les avec « Nouvelle commande ».</p>
    <button class="btn btn-pri btn-sm" data-act="manual" style="margin-top:18px">Nouvelle commande</button></div>`;
  else table=`<div class="scroll-x"><table class="tbl"><thead><tr>
    <th>Référence</th><th>Date</th><th>Client</th><th>Articles</th><th class="r">Total</th><th>Statut</th><th></th></tr></thead><tbody>`
    +list.map(o=>{const open=S.openRow===o.ref;const d=new Date(o.createdAt);
      return `<tr class="${open?'open':''}" data-act="row" data-r="${att(o.ref)}" style="cursor:pointer">
        <td class="ref">${esc(o.ref)}</td>
        <td class="num" style="color:var(--fg-soft);white-space:nowrap">${d.toLocaleDateString('fr-FR',{day:'2-digit',month:'short'})} · ${d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</td>
        <td><b style="font-weight:600">${esc(o.customer.name)}</b><br><span style="color:var(--fg-soft);font-size:.78rem">${esc(o.customer.city)}, ${esc(o.customer.country)}</span></td>
        <td class="num" style="color:var(--fg-soft)">${o.items.reduce((a,i)=>a+i.q,0)} art.</td>
        <td class="r" style="font-weight:600">${fmt(o.total)}</td>
        <td><span class="st ${att(o.status)}">${STATUS[o.status]||'—'}</span></td>
        <td style="color:var(--fg-soft);text-align:right">${open?'▲':'▼'}</td></tr>`
      +(open?`<tr class="det"><td colspan="7">${admDetail(o)}</td></tr>`:'');}).join('')
    +`</tbody></table></div>`;
  return `<div class="wrap" style="padding-block:4px 60px">
    <div class="kpis">${kpis.map(k=>`<div class="kpi"><div class="k">${k[0]}</div><div class="v">${k[1]}</div><div class="s">${k[2]}</div></div>`).join('')}</div>
    <div class="filters">
      <button class="chip" data-act="stf" data-k="" aria-pressed="${!S.stFilter}">Toutes (${os.length})</button>
      ${Object.entries(STATUS).map(([k,l])=>`<button class="chip" data-act="stf" data-k="${k}" aria-pressed="${S.stFilter===k}">${l} (${os.filter(o=>o.status===k).length})</button>`).join('')}
      <span style="margin-left:auto;display:flex;gap:8px">
        <button class="btn btn-out btn-sm" data-act="excel" ${os.length?'':'disabled'}>Exporter Excel</button>
        <button class="btn btn-out btn-sm" data-act="csv" ${os.length?'':'disabled'}>CSV</button>
        ${MODE!=='artifact'?`<button class="btn btn-out btn-sm" data-act="backup" ${os.length?'':'disabled'}>Sauvegarder</button>`:''}
        ${MODE==='local'?`<button class="btn btn-out btn-sm" data-act="restore">Restaurer</button>
        <input type="file" id="impfile" accept="application/json,.json" hidden>`:''}
        <button class="btn btn-pri btn-sm" data-act="manual">Nouvelle commande</button></span>
    </div>${table}</div>`;
}
function admDetail(o){
  const next={nouvelle:['confirmee','annulee'],confirmee:['expediee','annulee'],expediee:['livree'],livree:[],annulee:['nouvelle']};
  return `<div class="detbox">
    <div><h5>Client &amp; livraison</h5><div class="kv">
      <span>Nom</span><span>${esc(o.customer.name)}</span>
      <span>Téléphone</span><span class="num">${esc(o.customer.phone)}</span>
      <span>E-mail</span><span>${esc(o.customer.email)}</span>
      <span>Adresse</span><span>${esc(o.customer.addr)}<br>${esc(o.customer.zip)} ${esc(o.customer.city)}<br>${esc(o.customer.country)}</span>
      <span>Origine</span><span>${o.source==='atelier'?'Saisie atelier':'Boutique en ligne'}</span>
      ${o.note?`<span>Note</span><span style="font-family:var(--fb)">${esc(o.note)}</span>`:''}
      ${o.stockDeducted?`<span>Stock</span><span style="color:var(--ok)">déduit du catalogue</span>`:''}
    </div></div>
    <div><h5>Articles</h5><ul>${o.items.map(i=>`<li><span>${i.q} × ${esc(i.name)}<br><span style="color:var(--fg-soft);font-size:.78rem">${esc(i.color)} · pointure ${i.size}</span></span><span class="num" style="font-weight:600">${fmt(i.unit*i.q)}</span></li>`).join('')}
      <li><span>Livraison</span><span class="num">${o.ship?fmt(o.ship):'Offerte'}</span></li>
      <li style="font-weight:700;border-bottom:0"><span>Total</span><span class="num">${fmt(o.total)}</span></li></ul></div>
    <div class="actrow">
      <span class="eyebrow" style="margin-right:4px">Faire passer à</span>
      ${next[o.status].map(k=>`<button class="btn btn-sm ${k==='annulee'?'btn-out':'btn-pri'}" data-act="setst" data-r="${att(o.ref)}" data-k="${k}">${STATUS[k]}</button>`).join('')||'<span class="note">Commande clôturée.</span>'}
      <span style="margin-left:auto;display:flex;gap:8px">
        ${o.stockDeducted?'':`<button class="btn btn-out btn-sm" data-act="deduct" data-r="${att(o.ref)}">Déduire du stock</button>`}
        <button class="btn btn-out btn-sm" data-act="copyord" data-r="${att(o.ref)}">Copier</button>
        <button class="btn btn-out btn-sm" data-act="del" data-r="${att(o.ref)}" style="border-color:var(--bad);color:var(--bad)">Supprimer</button></span>
    </div></div>`;
}
function admCatalogue(){
  const sizes=[...new Set(CATALOG.flatMap(sizesOf))].sort((a,b)=>a-b);
  return `<div class="wrap" style="padding-block:26px 60px">
    <div class="sec-head" style="margin-bottom:20px"><div><span class="eyebrow">Catalogue</span><h2 style="font-size:1.7rem;margin-top:10px">Prix et stock par pointure</h2></div>
      <p class="serif" style="max-width:46ch">Modifiez les quantités dans Google Sheets, onglet <b>Stock</b> pour Opus et AS ou <b>Stock Oslo</b> pour Oslo. Saisissez 0 ou « rupture » sous la pointure pour suspendre sa vente, puis un nombre positif au réassort. La boutique se met à jour automatiquement.</p></div>
    ${(MODE!=='artifact'||S.db)?'':`<div class="callout" style="margin-bottom:18px;border-left-color:var(--bad)"><b>Enregistrement indisponible.</b> Vos modifications ne seront pas conservées dans cette vue.</div>`}
    <div class="scroll-x"><table class="tbl"><thead><tr><th>Cuir</th><th>Prix</th>${sizes.map(s=>`<th class="r">${s}</th>`).join('')}<th class="r">Total</th></tr></thead><tbody>
    ${CATALOG.map(p=>p.colors.map((c,ci)=>`<tr><td><b style="font-weight:600">${ci===0?p.name:'&nbsp;'}</b> <span style="color:var(--fg-soft);font-size:.76rem">${colorName(p,c)}</span></td>
      <td>${ci===0?p.id==='oslo'?prixAffiche(p):`<input class="pricei" type="number" min="0" step="1" value="${priceOf(p)}" data-ch="price" data-id="${p.id}" aria-label="Prix ${p.name}">`:''}</td>
      ${sizes.map(s=>{const i=sizesOf(p).indexOf(s);
        if(i<0)return '<td class="r">—</td>';
        const k=stockOf(p,c,i);
        return `<td class="r"><input class="stocki ${k?'':'zero'}" type="number" value="${k}" readonly tabindex="-1" aria-readonly="true" aria-label="Stock ${p.name} ${colorName(p,c)} pointure ${s}"></td>`;}).join('')}
      <td class="r" style="font-weight:700">${totBrutCol(p,c)}</td></tr>`).join('')
      +`<tr><td colspan="2" style="font-weight:700">Total ${p.name}</td>${sizes.map(s=>`<td class="r" style="font-weight:700">${sizesOf(p).includes(s)?p.colors.reduce((a,c)=>a+stockOf(p,c,sizesOf(p).indexOf(s)),0):'—'}</td>`).join('')}<td class="r" style="font-weight:700">${totBrut(p)}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="filters" style="margin-top:18px"><button class="btn btn-out btn-sm" data-act="resetcat">Rétablir les valeurs de départ</button></div></div>`;
}
function manualHTML(){
  const m=S.manual;
  return `<div class="panel right wide" role="dialog" aria-modal="true" aria-label="Nouvelle commande">
    <div class="panel-hd"><h3>Nouvelle commande</h3><button class="close" data-act="closep" aria-label="Fermer">✕</button></div>
    <div class="panel-bd">
      <p class="note" style="margin-bottom:16px">Pour une commande reçue par téléphone, WhatsApp ou en atelier.</p>
      <div class="form">
        <label class="f full">Nom du client<input id="m_name" value="${esc(m.name)}" placeholder="Amina Benali"></label>
        <label class="f">Téléphone<input id="m_phone" value="${esc(m.phone)}" placeholder="06 12 34 56 78"></label>
        <label class="f">E-mail<input id="m_email" value="${esc(m.email)}" placeholder="amina@exemple.fr"></label>
        <label class="f full">Adresse<input id="m_addr" value="${esc(m.addr)}" placeholder="12 rue Tahar Sebti"></label>
        <label class="f">Code postal<input id="m_zip" value="${esc(m.zip)}"></label>
        <label class="f">Ville<input id="m_city" value="${esc(m.city)}"></label>
        <label class="f full">Pays<select id="m_country">${['Maroc','France','Belgique','Espagne','Algérie','Tunisie','Canada','Autre'].map(c=>`<option ${m.country===c?'selected':''}>${c}</option>`).join('')}</select></label>
      </div>
      <div class="fld"><div class="fld-lab"><span class="t">Articles</span><button class="btn btn-out btn-sm" data-act="mline">+ Ajouter une ligne</button></div>
      ${m.lines.length?m.lines.map((l,n)=>{const p=prod(l.id);return `<div style="display:grid;grid-template-columns:1fr 1fr 70px 62px 30px;gap:7px;margin-bottom:7px;align-items:center">
        <select data-mch="id" data-n="${n}" style="height:38px;border:1px solid var(--line);border-radius:3px;background:var(--surface);padding:0 8px;font-size:.84rem">${CATALOG.map(q=>`<option value="${q.id}" ${commandable(q)?'':'disabled'} ${q.id===l.id?'selected':''}>${q.name}</option>`).join('')}</select>
        <select data-mch="c" data-n="${n}" style="height:38px;border:1px solid var(--line);border-radius:3px;background:var(--surface);padding:0 8px;font-size:.84rem">${p.colors.map(k=>`<option value="${k}" ${k===l.c?'selected':''}>${colorName(p,k)}</option>`).join('')}</select>
        <select data-mch="s" data-n="${n}" style="height:38px;border:1px solid var(--line);border-radius:3px;background:var(--surface);padding:0 8px;font-size:.84rem">${sizesOf(p).map(s=>`<option value="${s}" ${s===l.s?'selected':''}>${s}</option>`).join('')}</select>
        <input type="number" min="1" value="${l.q}" data-mch="q" data-n="${n}" style="height:38px;border:1px solid var(--line);border-radius:3px;background:var(--surface);text-align:center;font-size:.84rem">
        <button class="lnk" data-act="mrm" data-n="${n}" aria-label="Retirer la ligne">✕</button></div>`;}).join('')
        :'<p class="note">Aucun article. Ajoutez au moins une ligne.</p>'}
      </div>
      <label class="f" style="margin-top:18px">Note<textarea id="m_note">${esc(m.note)}</textarea></label>
    </div>
    <div class="panel-ft">
      <div class="totals"><div class="grand"><span>Total</span><span class="num">${fmt(m.lines.reduce((a,l)=>a+priceOf(prod(l.id))*l.q,0))}</span></div></div>
      <button class="btn btn-pri" data-act="msave" ${m.lines.length?'':'disabled'} style="justify-content:center">Enregistrer la commande</button>
    </div></div>`;
}
const TABX={};
TABX.crcTable=(()=>{const t=new Uint32Array(256);
  for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}
  return t;})();
TABX.crc32=u=>{let c=0xFFFFFFFF;
  for(let i=0;i<u.length;i++)c=TABX.crcTable[(c^u[i])&0xFF]^(c>>>8);
  return (c^0xFFFFFFFF)>>>0;};
TABX.octets=s=>new TextEncoder().encode(s);
TABX.zip=fichiers=>{
  const parts=[],central=[];let decalage=0;
  const ent=(n,v)=>{const b=new Uint8Array(n);for(let i=0;i<n;i++)b[i]=(v>>>(8*i))&0xFF;return b;};
  for(const f of fichiers){
    const nom=TABX.octets(f.nom), data=f.data, crc=TABX.crc32(data);
    const tete=[ent(4,0x04034b50),ent(2,20),ent(2,0),ent(2,0),ent(2,0),ent(2,0),
      ent(4,crc),ent(4,data.length),ent(4,data.length),ent(2,nom.length),ent(2,0),nom];
    const nTete=tete.reduce((a,x)=>a+x.length,0);
    parts.push(...tete,data);
    central.push({nom,crc,taille:data.length,decalage});
    decalage+=nTete+data.length;
  }
  const debutCentral=decalage;let tailleCentral=0;
  for(const c of central){
    const e=[ent(4,0x02014b50),ent(2,20),ent(2,20),ent(2,0),ent(2,0),ent(2,0),ent(2,0),
      ent(4,c.crc),ent(4,c.taille),ent(4,c.taille),ent(2,c.nom.length),
      ent(2,0),ent(2,0),ent(2,0),ent(2,0),ent(4,0),ent(4,c.decalage),c.nom];
    tailleCentral+=e.reduce((a,x)=>a+x.length,0);
    parts.push(...e);
  }
  parts.push(ent(4,0x06054b50),ent(2,0),ent(2,0),ent(2,central.length),ent(2,central.length),
    ent(4,tailleCentral),ent(4,debutCentral),ent(2,0));
  const total=parts.reduce((a,x)=>a+x.length,0);
  const out=new Uint8Array(total);let p=0;
  for(const x of parts){out.set(x,p);p+=x.length;}
  return out;
};
TABX.xml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
TABX.jour=d=>{const t=d instanceof Date?d:new Date(d);
  return isNaN(t)?null:(t.getTime()-t.getTimezoneOffset()*60000)/86400000+25569;};
TABX.colonne=n=>{let s='';n++;while(n>0){const r=(n-1)%26;s=String.fromCharCode(65+r)+s;n=(n-r-1)/26;}return s;};
TABX.classeur=(colonnes,lignes,nomFeuille)=>{
  const cols=colonnes.map((c,i)=>
    `<col min="${i+1}" max="${i+1}" width="${c.largeur||16}" customWidth="1"/>`).join('');
  const entete='<row r="1" s="1">'+colonnes.map((c,i)=>
    `<c r="${TABX.colonne(i)}1" s="1" t="inlineStr"><is><t xml:space="preserve">${TABX.xml(c.titre)}</t></is></c>`).join('')+'</row>';
  const corps=lignes.map((l,n)=>{
    const r=n+2;
    const cells=l.map((v,i)=>{
      const ref=TABX.colonne(i)+r, t=colonnes[i]&&colonnes[i].type;
      if(t==='date'){const j=TABX.jour(v);
        return j===null?'':`<c r="${ref}" s="2"><v>${j}</v></c>`;}
      if(t==='nombre'){const x=Number(v);
        return Number.isFinite(x)?`<c r="${ref}" s="3"><v>${x}</v></c>`:'';}
      const s=String(v??''); if(!s)return '';
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${TABX.xml(s)}</t></is></c>`;
    }).join('');
    return `<row r="${r}">${cells}</row>`;
  }).join('');
  const feuille=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${cols}</cols><sheetData>${entete}${corps}</sheetData>
<autoFilter ref="A1:${TABX.colonne(colonnes.length-1)}${lignes.length+1}"/></worksheet>`;
  const styles=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy\\ hh:mm"/><numFmt numFmtId="165" formatCode="#,##0\\ &quot;DH&quot;"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF3F0EA"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
</cellXfs></styleSheet>`;
  const nom=TABX.xml((nomFeuille||'Feuille').slice(0,31));
  return TABX.zip([
    {nom:'[Content_Types].xml',data:TABX.octets(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`)},
    {nom:'_rels/.rels',data:TABX.octets(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`)},
    {nom:'xl/workbook.xml',data:TABX.octets(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="${nom}" sheetId="1" r:id="rId1"/></sheets></workbook>`)},
    {nom:'xl/_rels/workbook.xml.rels',data:TABX.octets(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`)},
    {nom:'xl/styles.xml',data:TABX.octets(styles)},
    {nom:'xl/worksheets/sheet1.xml',data:TABX.octets(feuille)},
  ]);
};
function classeurCommandes(commandes){
  const colonnes=[
    {titre:'Reçue le',largeur:18,type:'date'},
    {titre:'Référence',largeur:16},
    {titre:'Statut',largeur:12},
    {titre:'Nom',largeur:24},
    {titre:'Téléphone',largeur:16},
    {titre:'E-mail',largeur:26},
    {titre:'Adresse',largeur:32},
    {titre:'Code postal',largeur:12},
    {titre:'Ville',largeur:16},
    {titre:'Pays',largeur:12},
    {titre:'Articles',largeur:46},
    {titre:'Sous-total',largeur:13,type:'nombre'},
    {titre:'Livraison',largeur:12,type:'nombre'},
    {titre:'Total',largeur:13,type:'nombre'},
    {titre:'Note',largeur:30},
  ];
  const lignes=commandes.map(o=>[
    o.createdAt,o.ref,(STATUS[o.status]||o.status),
    o.customer.name,o.customer.phone,o.customer.email,o.customer.addr,
    o.customer.zip,o.customer.city,o.customer.country,
    o.items.map(i=>`${i.q}× ${i.name} / ${i.color} / ${i.size}`).join(' · '),
    o.sub,o.ship,o.total,o.note||'']);
  return TABX.classeur(colonnes,lignes,'Commandes');
}
const MOTION=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function initMotion(){
  if(!MOTION)return;
  const hero=document.querySelector('.hero'),glow=$('#heroglow');
  if(hero&&glow)hero.addEventListener('pointermove',e=>{
    const r=hero.getBoundingClientRect();
    glow.style.setProperty('--mx',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');
    glow.style.setProperty('--my',((e.clientY-r.top)/r.height*100).toFixed(1)+'%');
  },{passive:true});
  const topo=$('#herotopo');
  if(topo){let yPrec=-1;
    avancer((dt,sy)=>{const y=Math.min(sy,900);
      if(Math.abs(y-yPrec)>.5){yPrec=y;
        topo.style.transform=`translate3d(0,${(y*.22).toFixed(1)}px,0) scale(${(1+y*.00022).toFixed(4)})`;}
      return false;});}
}
function initNav(){
  const nav=$('#nav'),ink=$('#navink');if(!nav||!ink)return;
  const links=[...nav.querySelectorAll('a')];
  const place=a=>{if(!a){ink.classList.remove('on');return;}
    ink.style.width=a.offsetWidth+'px';ink.style.transform=`translateX(${a.offsetLeft}px)`;ink.classList.add('on');};
  const current=new URL(location.href),normalise=p=>p.replace(/index\.html$/,'').replace(/\/+$/,'')||'/';
  const entries=links.map(link=>{try{return {link,url:new URL(link.getAttribute('href'),current.href)};}catch(e){return null;}})
    .filter(entry=>entry&&entry.url.origin===current.origin&&normalise(entry.url.pathname)===normalise(current.pathname));
  const page=entries.find(entry=>!entry.url.hash)?.link||null;
  const mark=anchor=>{
    links.forEach(link=>link.removeAttribute('aria-current'));
    const chosen=anchor||page;if(chosen)chosen.setAttribute('aria-current',anchor?'location':'page');place(chosen);
  };
  mark(null);
  const sections=entries.filter(entry=>entry.url.hash).map(entry=>{
    let id;try{id=decodeURIComponent(entry.url.hash.slice(1));}catch(e){return null;}
    const section=document.getElementById(id);return section?{...entry,section}:null;
  }).filter(Boolean);
  if('IntersectionObserver' in window&&sections.length){
    const vus=new Map();
    const io=new IntersectionObserver(es=>{
      es.forEach(e=>vus.set(e.target.id,e.intersectionRatio));
      let best=null,r=0;vus.forEach((v,k)=>{if(v>r){r=v;best=k;}});
      mark(r>.04?sections.find(entry=>entry.section.id===best)?.link:null);
    },{threshold:[0,.05,.25,.5,.75,1],rootMargin:'-80px 0px -45% 0px'});
    sections.forEach(entry=>io.observe(entry.section));
  }
  addEventListener('resize',()=>place(links.find(x=>x.hasAttribute('aria-current'))),{passive:true});
}
function initCounters(){
  const els=[...document.querySelectorAll('[data-count]')]; if(!els.length)return;
  const run=el=>{const to=+el.dataset.count,suf=el.dataset.suffix||'';
    if(!MOTION){el.textContent=to+suf;return;}
    const t0=performance.now(),d=1100;
    const tick=t=>{const p=Math.min(1,(t-t0)/d),e=1-Math.pow(1-p,3);
      el.textContent=Math.round(to*e)+suf; if(p<1)requestAnimationFrame(tick);};
    requestAnimationFrame(tick);};
  if(!('IntersectionObserver' in window)){els.forEach(run);return;}
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){run(e.target);io.unobserve(e.target);}}),{threshold:.4});
  els.forEach(el=>io.observe(el));
}
function initProgress(){
  const bar=$('#prog'); if(!bar)return;
  if(CSS.supports&&CSS.supports('animation-timeline','scroll()'))return;
  let raf=0;
  const up=()=>{raf=0;const max=document.documentElement.scrollHeight-innerHeight;
    bar.style.transform='scaleX('+(max>0?Math.min(1,scrollY/max):0).toFixed(4)+')';};
  addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(up);},{passive:true});up();
}
let RV=[];
function revelations(){
  if(!MOTION)return;
  document.querySelectorAll('.rv,.anat-item,.pledge,.grid .card').forEach(el=>{
    if(el.dataset.rv)return;
    el.dataset.rv='1'; el.style.transform='translateY(22px)'; RV.push(el);
  });
  mesurerRV(); reveiller();
}
function mesurerRV(){
  const sy=scrollY;
  for(const el of RV) el._y=el.getBoundingClientRect().top+sy;
}
function tacheRevelations(dt,sy){
  if(!RV.length)return false;
  const limite=sy+GEO.vh*0.92;
  for(let i=RV.length-1;i>=0;i--){
    const el=RV[i];
    if(el._y<limite){
      el.style.transform='';
      el.style.animation='riseUp .65s cubic-bezier(.16,1,.3,1)';
      el.addEventListener('animationend',()=>{el.style.animation='';},{once:true});
      RV.splice(i,1);
    }
  }
  return false;
}
function bumpCart(){const b=$('#cartbtn');if(!b||!MOTION)return;b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump');}
function fondVideo(){
  if(typeof VIDEOS!=='object'||!VIDEOS) return;
  const noms=Object.keys(VIDEOS); if(!noms.length) return;
  const co=navigator.connection||{};
  const lente=co.saveData===true||/^(slow-)?2g$/.test(co.effectiveType||'')||co.effectiveType==='3g';
  const etroit=matchMedia('(max-width:900px)').matches;
  noms.forEach(id=>{
    const sec=document.getElementById(id), base=VIDEOS[id];
    if(!sec||!base) return;
    const large=`${base}-affiche.jpg`, etroite=etroit?`${base}-affiche-etroite.jpg`:'';
    const couche=document.createElement('div');
    couche.className='fond-video';
    couche.style.backgroundImage=`url("${etroite||large}")`;
    if(etroite){
      const sonde=new Image();
      sonde.onerror=()=>{couche.style.backgroundImage=`url("${large}")`;};
      sonde.src=etroite;
    }
    sec.prepend(couche);
    sec.classList.add('a-fond');
    if(getComputedStyle(sec).position==='static') sec.style.position='relative';
    if(etroit||lente||!MOTION||!('IntersectionObserver' in window)) return;   // l'affiche suffira
    const io=new IntersectionObserver(e=>{
      if(!e[0].isIntersecting) return;
      io.disconnect();
      const v=document.createElement('video');
      v.muted=true; v.loop=true; v.playsInline=true; v.preload='none';
      v.setAttribute('aria-hidden','true'); v.tabIndex=-1;
      v.src=base+'.mp4';
      v.addEventListener('canplay',()=>{couche.appendChild(v);requestAnimationFrame(()=>v.classList.add('vu'));},{once:true});
      v.addEventListener('error',()=>v.remove(),{once:true});
      v.load(); v.play().catch(()=>{});   // un refus d'autoplay laisse l'affiche
    },{rootMargin:'300px'});
    io.observe(sec);
  });
}
const MOTEUR={taches:[],actif:false,t:0,raf:0,timer:0};
const GEO={};
function mesurerEcranMobile(){
  if(!matchMedia('(max-width:860px)').matches)return;
  const root=document.documentElement,v=window.visualViewport;
  const entete=$('.hdr');
  const hauteur=(entete?.getBoundingClientRect().height||62)+(entete?(parseFloat(getComputedStyle(entete).top)||0):0);
  root.style.setProperty('--mobile-header',hauteur+'px');
  if(!v||v.scale===1){root.style.setProperty('--mobile-screen',(v?.height||innerHeight)+'px');
    root.style.setProperty('--mobile-screen-top',(v?.offsetTop||0)+'px');}
}
let mesureMobileRaf=0;
function planifierMesureMobile(){
  if(mesureMobileRaf)return;
  mesureMobileRaf=requestAnimationFrame(()=>{mesureMobileRaf=0;mesurerEcranMobile();});
}
window.visualViewport?.addEventListener('resize',planifierMesureMobile,{passive:true});
window.visualViewport?.addEventListener('scroll',()=>{
  const v=window.visualViewport;
  if(v&&v.scale===1)document.documentElement.style.setProperty('--mobile-screen-top',v.offsetTop+'px');
},{passive:true});
function mesurer(){
  mesurerEcranMobile();
  GEO.vw=innerWidth; GEO.vh=innerHeight;
  if(typeof RV!=='undefined'&&RV.length)mesurerRV();
  const v=$('#visite'),vStage=$('.visite-stage');
  if(v&&vStage){const decalage=parseFloat(getComputedStyle(vStage).top)||0;GEO.vTop=v.offsetTop-decalage;GEO.vSpan=Math.max(1,v.offsetHeight-vStage.offsetHeight);}
}
function avancer(fn){
  MOTEUR.taches.push(fn);
  return ()=>{const i=MOTEUR.taches.indexOf(fn);if(i>=0)MOTEUR.taches.splice(i,1);};
}
function tourner(ts){
  MOTEUR.raf=0;
  if(document.hidden){MOTEUR.actif=false;return;}
  const dt=Math.min(.1,(ts-MOTEUR.t)/1000||.016); MOTEUR.t=ts;
  const sy=scrollY;
  let delai=Infinity;
  for(let i=0;i<MOTEUR.taches.length;i++){
    const suite=MOTEUR.taches[i](dt,sy);
    if(suite===true)delai=0;
    else if(typeof suite==='number'&&suite>0)delai=Math.min(delai,suite);
  }
  if(delai===0)MOTEUR.raf=requestAnimationFrame(tourner);
  else if(Number.isFinite(delai)){
    MOTEUR.timer=setTimeout(()=>{
      MOTEUR.timer=0;
      if(document.hidden){MOTEUR.actif=false;return;}
      MOTEUR.raf=requestAnimationFrame(tourner);
    },Math.max(0,delai-16));
  }else MOTEUR.actif=false;
}
function reveiller(){
  if(document.hidden||!MOTEUR.taches.length)return;
  if(MOTEUR.timer){clearTimeout(MOTEUR.timer);MOTEUR.timer=0;}
  if(MOTEUR.raf)return;
  if(!MOTEUR.actif)MOTEUR.t=performance.now();
  MOTEUR.actif=true;MOTEUR.raf=requestAnimationFrame(tourner);
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return;
  if(MOTEUR.raf)cancelAnimationFrame(MOTEUR.raf);
  if(MOTEUR.timer)clearTimeout(MOTEUR.timer);
  MOTEUR.raf=0;MOTEUR.timer=0;MOTEUR.actif=false;
});
document.addEventListener('benka:motionchange',reveiller);
const borne=(v,a,b)=>v<a?a:v>b?b:v;
const RIAD_ARTWORK={"portail":{"src":"/assets/visite/riad/portail.6a4e2420bd8e.svg","w":1000,"h":1200},"niche":{"src":"/assets/visite/riad/niche.41f59ae88395.svg","w":230,"h":420},"frise":{"src":"/assets/visite/riad/frise.db97f022ec65.svg","w":1000,"h":160},"lanterne":{"src":"/assets/visite/riad/lanterne.5682ee7ba713.svg","w":180,"h":420},"fontaine":{"src":"/assets/visite/riad/fontaine.95d1d8cc0946.svg","w":500,"h":500},"moucharabieh":{"src":"/assets/visite/riad/moucharabieh.b9ed71ebd119.svg","w":400,"h":600},"rosace":{"src":"/assets/visite/riad/rosace.a438928a67a3.svg","w":400,"h":400}};
function riadImage(nom){
  const a=RIAD_ARTWORK[nom];
  return `<img class="riad-svg" src="${a.src}" width="${a.w}" height="${a.h}" alt="" aria-hidden="true" draggable="false" decoding="async" fetchpriority="low">`;
}
function riadPortalSVG(){return riadImage('portail');}
function riadNicheSVG(){return riadImage('niche');}
function riadFriezeSVG(){return riadImage('frise');}
function riadLanternSVG(){return riadImage('lanterne');}
function riadFountainSVG(){return riadImage('fontaine');}
function riadScreenSVG(){return riadImage('moucharabieh');}
function riadMedallionSVG(){return riadImage('rosace');}
function initShowroomDemande(){
  const section=$('#visite'),stage=$('#showroom-stage'),button=$('#showroom-start');
  if(!section||!stage||!button||!MOTION)return;
  const cover=section.querySelector('.showroom-cover'),status=$('#showroom-status'),world=$('#world');
  let chargement=null,arreter=null,actif=false;
  function charger(){
    if(chargement)return chargement;
    chargement=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=SHOWROOM_SOURCE;script.async=true;
      if(typeof SHOWROOM_INTEGRITE!=='undefined')script.integrity=SHOWROOM_INTEGRITE;
      script.onload=()=>resolve();
      script.onerror=()=>{script.remove();chargement=null;reject(new Error('chargement du showroom'));};
      document.head.appendChild(script);
    });
    return chargement;
  }
  function fermer(revenir=false){
    if(!actif)return;
    arreter?.();arreter=null;actif=false;
    stage.hidden=true;cover.hidden=false;
    section.classList.add('visite-preview');section.dataset.showroomActive='false';
    world.replaceChildren();world.removeAttribute('style');
    button.setAttribute('aria-expanded','false');
    mesurer();reveiller();
    if(revenir){section.scrollIntoView({block:'start',behavior:'instant'});button.focus({preventScroll:true});}
  }
  button.hidden=false;
  button.addEventListener('click',async()=>{
    if(actif||button.disabled)return;
    button.disabled=true;status.textContent='Ouverture du showroom…';
    try{
      await charger();
      cover.hidden=true;stage.hidden=false;actif=true;
      section.classList.remove('visite-preview');section.dataset.showroomActive='true';
      button.setAttribute('aria-expanded','true');
      section.scrollIntoView({block:'start',behavior:'instant'});
      arreter=initVisite();
      $('#showroom-close')?.focus({preventScroll:true});
      status.textContent='';
    }catch(err){
      fermer();status.textContent='La visite est indisponible. La collection reste accessible via « Aller à la collection ».';
      console.warn('[benka] showroom :',err);
    }finally{button.disabled=false;}
  });
  $('#showroom-close')?.addEventListener('click',()=>fermer(true));
  section.addEventListener('benka:showroomclose',()=>fermer());
}
function initAtelier(){
  const track=$('#attrack'), controls=$('.at-controls'),bar=$('#atbar');
  if(!track||!controls||!bar)return;
  const photos=Array.from(track.children);
  if(!photos.length)return;
  const position=$('#atelier-position');
  const [prec,suiv]=controls.querySelectorAll('button');
  let debut=0, dernier=0, pas=0, frame=0;
  function actualiser(){
    frame=0;
    debut=Math.max(0,Math.min(dernier,Math.round(track.scrollLeft/pas)));
    prec.setAttribute('aria-disabled',String(debut===0));
    suiv.setAttribute('aria-disabled',String(debut===dernier));
    const fin=debut+photos.length-dernier;
    bar.style.width=(100*fin/photos.length)+'%';
    const etat=fin===debut+1?`Photo ${fin}`:`Photos ${debut+1} à ${fin}`;
    const annonce=`${etat} sur ${photos.length}`;
    if(position.textContent!==annonce)position.textContent=annonce;
  }
  function mesurerGalerie(){
    pas=photos[1]?photos[1].offsetLeft-photos[0].offsetLeft:1;
    if(pas<1)return;
    dernier=Math.max(0,Math.round((track.scrollWidth-track.clientWidth)/pas));
    controls.hidden=dernier===0;
    actualiser();
  }
  function aller(i){
    track.scrollTo({left:Math.max(0,Math.min(dernier,i))*pas,behavior:MOTION?'smooth':'instant'});
  }
  controls.addEventListener('click',e=>{
    const button=e.target.closest('button[data-at-step]');
    if(button&&button.getAttribute('aria-disabled')!=='true')aller(debut+Number(button.dataset.atStep));
  });
  track.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const cible={ArrowLeft:debut-1,ArrowRight:debut+1,Home:0,End:dernier}[e.key];
    if(typeof cible==='number'){e.preventDefault();aller(cible);}
  });
  track.addEventListener('scroll',()=>{
    if(!frame)frame=requestAnimationFrame(actualiser);
  },{passive:true});
  if(typeof ResizeObserver==='function')new ResizeObserver(mesurerGalerie).observe(track);
  else window.addEventListener('resize',mesurerGalerie);
  mesurerGalerie();
}
let panneauAffiche=null,etapePanierAffichee=null,retourFocus=null;
function draw(){
  const mobile=matchMedia('(max-width:860px)').matches;
  const memePanneau=S.panel&&S.panel===panneauAffiche;
  const nouvelleEtape=memePanneau&&S.panel==='cart'&&S.step!==etapePanierAffichee;
  const memeVue=memePanneau&&!nouvelleEtape;
  if(S.panel==='cart'&&S.step===2&&$('#f_name'))S.form=readForm();
  const defilement=$('#overlays .panel-bd')?.scrollTop||0;
  const anciennePhoto=$('#overlays .sheet-media');
  const memeColoris=S.panel==='sheet'&&anciennePhoto?.dataset.color===S.sheet.c
    &&anciennePhoto.closest('[data-product]').dataset.product===S.sheet.id;
  const galerieX=memeColoris?anciennePhoto.querySelector('.galerie').scrollLeft:0;
  const focus=document.activeElement;
  const action=focus?.dataset.act;
  const cle=focus?.dataset.k,taille=focus?.dataset.s;
  const ligne=focus?.dataset.n,sens=focus?.dataset.d,focusId=focus?.id;
  const selection=focus&&['text','email','tel'].includes(focus.type)?[focus.selectionStart,focus.selectionEnd]:null;
  if(S.panel&&!panneauAffiche)retourFocus=focus;
  const adm=espaceAtelier();
  $('#shopview').hidden=adm;$('#admview').hidden=!adm;
  if(adm)$('#admview').innerHTML=admHTML();
  else{
    if($('#admview').hasChildNodes())$('#admview').replaceChildren();
    if(renderGrid())revelations();
  }
  poserLogo();
  actualiserRecherche();
  const o=$('#overlays');
  if(S.panel==='sheet'&&S.sheet.s!=null){
    const p=prod(S.sheet.id);
    if(stockCol(p,S.sheet.c,sizesOf(p).indexOf(S.sheet.s))<=0)S.sheet.s=null;
  }
  const referenceOpen=S.panel==='sheet'&&o.querySelector('.sheet-reference[open]')?.closest('[data-product]')?.dataset.product===S.sheet.id;
  o.innerHTML=S.panel==='sheet'?sheetHTML(referenceOpen):S.panel==='cart'?cartHTML():S.panel==='manual'?manualHTML():'';
  if(nouvelleEtape)o.querySelector('.panel-bd')?.classList.add('checkout-etape-entree');
  $('#shopview').inert=!!S.panel;$('#admview').inert=!!S.panel;
  if(memePanneau)o.classList.add('panel-update');else o.classList.remove('panel-update');
  if(S.panel){o.insertAdjacentHTML('afterbegin','<div class="scrim" data-act="closep"></div>');
    let cible=memeVue&&focusId?document.getElementById(focusId):null;
    if(memeVue&&action){
      cible=[...o.querySelectorAll('[data-act]')].find(el=>el.dataset.act===action&&el.dataset.k===cle&&el.dataset.s===taille&&el.dataset.n===ligne&&el.dataset.d===sens&&!el.disabled);
    }
    (cible||o.querySelector('#product-panel-title, #cart-panel-title, .close'))?.focus({preventScroll:true});
    if(cible&&selection&&selection[0]!==null)try{cible.setSelectionRange(...selection);}catch(e){}
  }
  if(memeVue){
    const bd=o.querySelector('.panel-bd'),g=o.querySelector('.galerie');
    if(bd)bd.scrollTop=defilement;if(g)g.scrollLeft=galerieX;
  }
  if(S.panel==='sheet'){
    installerGalerie(o);
    if(memePanneau&&!memeColoris)o.querySelector('.sheet-gallery')?.classList.add('nouveau-ton');
  }
  panneauAffiche=S.panel;etapePanierAffichee=S.panel==='cart'?S.step:null;
  if(!S.panel&&retourFocus){
    const retour=retourFocus.isConnected?retourFocus:$('#cartbtn');
    retour?.focus({preventScroll:true});retourFocus=null;
  }
  if(S.envoi&&S.panel==='cart'){
    o.querySelectorAll('input,select,textarea,[data-act="place"],[data-act="back"],[data-act="qty"],[data-act="rm"],[data-act="next"]').forEach(el=>el.disabled=true);
    o.querySelector('.panel')?.setAttribute('aria-busy','true');
    const b=o.querySelector('[data-act="place"]');if(b)b.textContent='Envoi en cours…';
  }
  if(mobile)mesurerEcranMobile();
  majRotor();
  document.body.style.overflow=S.panel?'hidden':'';
  $('#cartcount').textContent=cartCount();
  renderPackGuide();
  reveiller();
}
async function copy(t){try{await navigator.clipboard.writeText(t);return true}catch(e){
  const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';
  document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}a.remove();return ok;}}
const use=n=>(window.claude&&window.claude.use)?window.claude.use(n).catch(()=>null):Promise.resolve(null);
async function dlFile(name,text,mime){
  if(!STATIC){const dl=await use('downloads');
    if(dl){try{await dl.save({filename:name,data:text});return true;}catch(e){if(e&&e.code==='declined')return true;}}
    return await copy(text);}
  try{const b=new Blob([text],{type:mime});const u=URL.createObjectURL(b);
    const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(u),3000);return true;}catch(e){return await copy(text);}
}
async function refreshCatalog(){try{const c=await api('catalog');appliquerCatalogueServeur(c);}catch(e){}}
async function loadOrders(){
  if(MODE!=='api'||!TOKEN||!espaceAtelier()||!S.canAdmin)return;
  const session=TOKEN;
  try{
    const r=await api('orders');
    if(TOKEN===session&&espaceAtelier())S.orders=nettoyerListe(r.orders);
  }catch(e){if(e.status===401)fermerSessionAtelier();}
}
async function saveCat(){
  if(MODE==='api'){try{const r=await api('catalog',{method:'PUT',body:{prices:S.ov.prices,stock:S.ov.stock}});
    S.ov={prices:r.prices,stock:r.stock};}catch(e){toast(e.message);}return;}
  if(MODE==='local'){lsSet('benkashoes.catalog',S.ov);return;}
  if(!S.db)return;try{await S.db.doc('settings/catalog').set({prices:S.ov.prices,stock:S.ov.stock,at:new Date().toISOString()});}
  catch(e){toast('Enregistrement refusé');}}
async function patchOrder(ref,patch){const o=S.orders.find(x=>x.ref===ref);if(!o)return;
  Object.assign(o,patch);draw();
  if(MODE==='api'){try{await api('orders/'+ref,{method:'PATCH',body:patch});}
    catch(e){toast(e.message);await loadOrders();draw();}return;}
  if(MODE==='local')return;
  if(S.db){try{await S.db.doc('orders/'+ref).update(patch);}catch(e){toast('Modification non enregistrée');}}}
async function exportExcel(){
  if(!S.orders.length){toast('Aucune commande à exporter');return;}
  try{
    const bin=classeurCommandes(S.orders);
    const nom='benkashoes-commandes-'+new Date().toISOString().slice(0,10)+'.xlsx';
    const b=new Blob([bin],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    if(STATIC){
      const u=URL.createObjectURL(b);const a=document.createElement('a');
      a.href=u;a.download=nom;document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(u),3000);
    }else{
      const dl=await use('downloads');
      if(!dl){toast('Téléchargement indisponible ici');return;}
      await dl.save({filename:nom,data:bin});
    }
    toast('Classeur Excel prêt');
  }catch(e){toast('Export impossible');}
}
async function exportCSV(){
  const H=['Référence','Date','Statut','Client','Téléphone','E-mail','Adresse','CP','Ville','Pays','Articles','Sous-total','Livraison','Total','Note'];
  const rows=[H].concat(S.orders.map(o=>[o.ref,new Date(o.createdAt).toLocaleString('fr-FR'),STATUS[o.status],
    o.customer.name,o.customer.phone,o.customer.email,o.customer.addr,o.customer.zip,o.customer.city,o.customer.country,
    o.items.map(i=>`${i.q}x ${i.name} / ${i.color} / ${i.size}`).join(' | '),o.sub,o.ship,o.total,o.note||'']));
  const cell=c=>{const v=String(c??'').replace(/[\r\n\t]+/g,' ');
    return '"'+(/^[=+\-@]/.test(v)?"'"+v:v).replace(/"/g,'""')+'"';};
  const csv='﻿'+rows.map(r=>r.map(cell).join(';')).join('\r\n');
  if(await dlFile('benkashoes-commandes.csv',csv,'text/csv;charset=utf-8'))toast('Export prêt');else toast('Export indisponible ici');
}
document.addEventListener('click',async e=>{
  const cp=e.target.closest('[data-copy]');
  if(cp){const ok=await copy($('#'+cp.dataset.copy).textContent.trim());toast(ok?'Copié':'Copie refusée par le navigateur');return;}
  if(e.target.closest('#cartbtn')){S.panel='cart';S.step=!S.cart.length&&S.lastOrder?3:1;draw();return;}
  const t=e.target.closest('[data-act]');if(!t)return;const a=t.dataset.act,d=t.dataset;
  if(S.envoi&&['add','qty','rm','next','place'].includes(a)){toast('Votre commande est en cours d’envoi.');return;}
  if(a==='pack-start'){e.preventDefault();startPack(d.pack);}
  else if(a==='pack-stop'){S.packMode=null;renderPackGuide();$('#cartbtn')?.focus({preventScroll:true});}
  else if(a==='pack-cart'){S.panel='cart';S.step=1;draw();}
  else if(a==='pack-continue'){goPackCollection();}
  else if(a==='continue-shopping'){
    if(S.packMode)goPackCollection();
    else if(!document.getElementById('grid'))location.assign('/collection/');
    else fermerPanneau();
  }
  else if(a==='skipvisite'){
    e.preventDefault();
    document.getElementById('visite')?.dispatchEvent(new Event('benka:showroomclose'));
    const m=$('#as-by-benka');
    if(!m){location.assign('/collection/');return;}
    if(m){
      const entete=$('.hdr')?.getBoundingClientRect().bottom||62;
      window.scrollTo({top:Math.max(0,m.getBoundingClientRect().top+window.scrollY-entete-12),behavior:MOTION?'smooth':'auto'});
    }
  }
  else if(a==='qa'){const qa=t.closest('.qa');const o=qa.dataset.open==='1';
    qa.parentElement.querySelectorAll('.qa').forEach(x=>{x.dataset.open='0';x.querySelector('.qa-q').setAttribute('aria-expanded','false');x.querySelector('.qa-a').setAttribute('aria-hidden','true');});
    if(!o){qa.dataset.open='1';t.setAttribute('aria-expanded','true');qa.querySelector('.qa-a').setAttribute('aria-hidden','false');}}
  else if(a==='tab'){S.tab=d.k;draw();}
  else if(a==='fam'){S.filter=d.k;draw();}
  else if(a==='col'){S.colorFilter=S.colorFilter===d.k?null:d.k;draw();}
  else if(a==='filters-reset'){S.colorFilter=null;S.sizeFilter=null;S.osloSizeFilter=null;S.filter='tous';draw();}
  else if(a==='open'){const p=prod(d.id),c=d.c||p.colors[0];
    if(t.tagName==='A'&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;
    e.preventDefault();
    if(t.closest('#visite')&&t.tagName==='A')t.focus({preventScroll:true});
    const filter=p.id==='oslo'?S.osloSizeFilter:S.sizeFilter;
    S.sheet={id:p.id,c:c,s:filter&&stockCol(p,c,sizesOf(p).indexOf(filter))>0?filter:null};S.tab='fiche';S.panel='sheet';draw();
    poserLien('#'+p.id+'-'+c);
    mesure('ViewContent',{content_type:'product',content_ids:[refMeta(p.id,c)],
      content_name:p.name+' '+colorName(p,c),value:priceOf(p),currency:'MAD'});}
  else if(a==='closep'){fermerPanneau();}
  else if(a==='setcol'){poserLien('#'+S.sheet.id+'-'+d.k);S.sheet.c=d.k;
    if(S.sheet.s&&!stockCol(prod(S.sheet.id),d.k,sizesOf(prod(S.sheet.id)).indexOf(S.sheet.s)))S.sheet.s=null;draw();}
  else if(a==='choose-size'){
    const choice=$('#product-sizes button:not(:disabled)');
    choice?.focus({preventScroll:true});
    choice?.scrollIntoView({block:'center',behavior:MOTION?'smooth':'instant'});
  }
  else if(a==='show-restock'){
    if(S.sheet)mesurerGeste('demande_reassort',{produit:refMeta(S.sheet.id,S.sheet.c)});
    const details=$('#overlays .reassort-details');
    if(details){
      details.open=true;
      details.querySelector('summary')?.focus({preventScroll:true});
      details.scrollIntoView({block:'center',behavior:MOTION?'smooth':'instant'});
    }
  }
  else if(a==='setsize'){S.sheet.s=+d.s;draw();
    mesurerGeste('choix_pointure',{produit:refMeta(S.sheet.id,S.sheet.c),pointure:String(S.sheet.s)});}
  else if(a==='add'){const{id,c,s}=S.sheet;
    const product=prod(id);
    if(!product||!product.colors.includes(c)||!sizesOf(product).includes(s)){toast('Choisissez une pointure');return;}
    if(!commandable(product)){toast('La commande de ce modèle sera bientôt disponible.');return;}
    if(S.packMode&&packProgress(S.cart).count>=3){S.panel='cart';S.step=1;draw();toast('Votre trio est complet. Ajustez votre sélection dans le panier.');return;}
    const ex=S.cart.find(i=>i.id===id&&i.c===c&&i.s===s);
    const max=Math.min(10,stockCol(product,c,sizesOf(product).indexOf(s)));
    if(max<1){toast('Cette pointure est épuisée. Choisissez-en une autre.');draw();return;}
    if(ex&&ex.q>=max){toast('Stock atteint pour cette pointure');return;}
    if(S.packMode&&!modelesRestants(S.packMode,S.cart).some(modele=>modele.id===id))S.packMode=null;
    if(ex)ex.q++;else S.cart.push({id,c,s,q:1});
    syncCart();S.step=1;
    if(S.packMode&&packProgress(S.cart).missing>0)goPackCollection();
    else{
      S.panel='cart';draw();
      const avis=$('#cart-feedback');
      if(avis){
        avis.textContent=S.packMode?'Trio prêt':'Paire ajoutée';
        setTimeout(()=>{avis.textContent='';},3500);
      }
    }
    bumpCart();
    const pr=prod(id);
    mesure('AddToCart',{content_type:'product',content_ids:[refMeta(id,c)],
      content_name:pr.name+' '+colorName(pr,c),value:priceOf(pr),currency:'MAD'});}
  else if(a==='qty'){const i=S.cart[+d.n];if(!i)return;
    if(+d.d>0&&i.q>=Math.min(10,stockLigne(i))){toast('Stock atteint');return;}
    i.q+=+d.d;if(i.q<1)S.cart.splice(+d.n,1);syncCart();draw();}
  else if(a==='rm'){S.cart.splice(+d.n,1);syncCart();draw();}
  else if(a==='next'){if(!S.cart.length||!disponibilitePanier().achatOuvert)return;S.checkoutError='';S.step=2;draw();
    mesure('InitiateCheckout',{content_type:'product',
      content_ids:S.cart.map(i=>refMeta(i.id,i.c)),
      num_items:cartCount(),value:cartSub()+shipCost(),currency:'MAD'},undefined,{articles:articlesMesure(cartPricing().items)});}
  else if(a==='back'){S.form=readForm();S.step=1;draw();}
  else if(a==='copysum'){const ok=await copy(orderText(S.lastOrder));toast(ok?'Récapitulatif copié':'Sélectionnez le texte pour le copier');}
  else if(!espaceAtelier()||(!S.canAdmin&&a!=='login'&&a!=='toshop'))return;
  else if(a==='admtab'){S.admTab=d.k;S.openRow=null;draw();}
  else if(a==='toshop'){if(MODE==='api')fermerSessionAtelier();location.hash='';draw();}
  else if(a==='stf'){S.stFilter=d.k||null;draw();}
  else if(a==='row'){S.openRow=S.openRow===d.r?null:d.r;draw();}
  else if(a==='setst'){patchOrder(d.r,{status:d.k});toast('Statut : '+STATUS[d.k]);}
  else if(a==='deduct'){const o=S.orders.find(x=>x.ref===d.r);if(!o)return;
    o.items.forEach(i=>{const p=prod(i.id);if(!p)return;
      const ix=sizesOf(p).indexOf(i.size);if(ix<0)return;
      const g=grilleStock(p),n={};
      p.colors.forEach(k=>n[k]=(g[k]||[]).slice());
      const l=n[i.colorKey]||n[i.c];if(!l)return;
      l[ix]=Math.max(0,(l[ix]??0)-i.q);
      S.ov.stock[p.id]=n;});
    saveCat();patchOrder(d.r,{stockDeducted:true});toast('Stock mis à jour');}
  else if(a==='del'){if(t.dataset.sure!=='1'){t.dataset.sure='1';t.textContent='Confirmer ?';return;}
    S.orders=S.orders.filter(x=>x.ref!==d.r);S.openRow=null;draw();
    if(MODE==='api'){try{await api('orders/'+d.r,{method:'DELETE'});}catch(err){toast(err.message);await loadOrders();draw();}return;}
    if(MODE==='local')return;
    if(S.db){try{await S.db.doc('orders/'+d.r).delete();}catch(err){toast('Suppression non enregistrée');}}}
  else if(a==='copyord'){const o=S.orders.find(x=>x.ref===d.r);const ok=await copy(orderText(o));toast(ok?'Commande copiée':'Copie refusée');}
  else if(a==='excel'){exportExcel();}
  else if(a==='csv'){exportCSV();}
  else if(a==='backup'){await dlFile('benkashoes-sauvegarde-'+new Date().toISOString().slice(0,10)+'.json',
    JSON.stringify({version:1,exportedAt:new Date().toISOString(),orders:S.orders,catalog:S.ov},null,2),'application/json');
    toast('Sauvegarde enregistrée');}
  else if(a==='restore'){$('#impfile')?.click();}
  else if(a==='login'&&MODE==='api'){const el=$('#loginerr');if(el)el.textContent='';
    try{const r=await api('login',{method:'POST',body:{password:$('#pw')?.value||''}});
      if(!espaceAtelier()||!r.token)return;
      TOKEN=r.token;S.canAdmin=true;await loadOrders();draw();if(S.canAdmin)toast('Bienvenue dans l\'atelier');}
    catch(err){if(el)el.textContent=err.message;$('#pw')?.focus();}}
  else if(a==='logout'){fermerSessionAtelier();draw();toast('Déconnecté');}
  else if(a==='resetcat'){S.ov={prices:{},stock:{}};saveCat();draw();toast('Valeurs de départ rétablies');}
  else if(a==='manual'){S.manual={name:'',phone:'',email:'',addr:'',zip:'',city:'',country:'Maroc',note:'',
    lines:[{id:CATALOG[0].id,c:CATALOG[0].colors[0],s:40,q:1}]};S.panel='manual';draw();}
  else if(a==='mline'){readManual();S.manual.lines.push({id:CATALOG[0].id,c:CATALOG[0].colors[0],s:40,q:1});draw();}
  else if(a==='mrm'){readManual();S.manual.lines.splice(+d.n,1);draw();}
  else if(a==='msave'){saveManual();}
});
document.addEventListener('submit',event=>{
  if(event.target.id!=='checkout-livraison')return;
  event.preventDefault();
  if(S.panel==='cart'&&S.step===2)placeOrder();
});
function readManual(){const m=S.manual;if(!m)return;
  ['name','phone','email','addr','zip','city','note'].forEach(k=>{const el=$('#m_'+k);if(el)m[k]=el.value.trim();});
  if($('#m_country'))m.country=$('#m_country').value;}
async function saveManual(){readManual();const m=S.manual;
  if(!m.name){toast('Indiquez au moins le nom du client');$('#m_name')?.focus();return;}
  if(!m.lines.length||m.lines.some(l=>!commandable(prod(l.id)))){toast('La vente de ce modèle n’est pas ouverte.');return;}
  const items=m.lines.map(l=>{const p=prod(l.id);return{id:p.id,name:p.name,color:colorName(p,l.c),colorKey:l.c,size:l.s,q:l.q,unit:priceOf(p)};});
  const sub=items.reduce((a,i)=>a+i.unit*i.q,0),ship=sub>=SHIPFREE?0:SHIPCOST;
  const o={ref:newRef(),createdAt:new Date().toISOString(),status:'confirmee',source:'atelier',items,
    customer:{name:m.name,phone:m.phone,email:m.email,addr:m.addr,zip:m.zip,city:m.city,country:m.country},
    note:m.note,sub,ship,total:sub+ship,currency:'MAD'};
  if(MODE==='api'){
    try{const r=await api('orders',{method:'PUT',body:{items:o.items,customer:o.customer,note:o.note}});
      S.orders=nettoyerListe([r.order]).concat(S.orders);await refreshCatalog();
      S.panel=null;S.manual=null;S.openRow=r.order.ref;draw();toast('Commande '+r.order.ref+' enregistrée');return;}
    catch(e){toast(e.message);return;}}
  if(MODE==='local'){S.orders=[o].concat(S.orders);}
  else if(S.db){try{await S.db.doc('orders/'+o.ref).set(o);}catch(err){toast("Commande non enregistrée — droits insuffisants");return;}}
  else{S.orders=[o].concat(S.orders);}
  S.panel=null;S.manual=null;S.openRow=o.ref;draw();toast('Commande '+o.ref+' enregistrée');
}
document.addEventListener('change',e=>{
  if(e.target.id==='oslo-size-filter'){const size=+e.target.value;S.osloSizeFilter=sizesOf(prod('oslo')).includes(size)?size:null;draw();return;}
  if(e.target.id==='size-filter'||e.target.id==='as-size-filter'){S.sizeFilter=SIZES.includes(+e.target.value)?+e.target.value:null;draw();return;}
  if(!espaceAtelier()||!S.canAdmin)return;
  const c=e.target.closest('[data-ch]');
  if(c){const v=Math.max(0,Math.round(+e.target.value||0));
    if(c.dataset.ch==='price'){S.ov.prices[c.dataset.id]=v;}
    else{const p=prod(c.dataset.id),g=grilleStock(p),n={};
      p.colors.forEach(k=>n[k]=(g[k]||[]).slice());
      (n[c.dataset.c]||(n[c.dataset.c]=[]))[+c.dataset.i]=v;S.ov.stock[p.id]=n;}
    saveCat();draw();return;}
  const m=e.target.closest('[data-mch]');
  if(m){readManual();const l=S.manual.lines[+m.dataset.n],k=m.dataset.mch;
    if(k==='q')l.q=Math.max(1,Math.round(+e.target.value||1));
    else if(k==='s')l.s=+e.target.value;
    else if(k==='c')l.c=e.target.value;
    else{l.id=e.target.value;const product=prod(l.id);l.c=product.colors[0];
      if(!sizesOf(product).includes(l.s))l.s=sizesOf(product)[0];}
    draw();}
});
document.addEventListener('change',e=>{
  if(MODE!=='local'||!espaceAtelier()||!S.canAdmin||e.target.id!=='impfile'||!e.target.files||!e.target.files[0])return;
  const fr=new FileReader();
  fr.onload=()=>{try{const v=JSON.parse(fr.result);
    if(!v||!Array.isArray(v.orders))throw 0;
    const seen=new Set(S.orders.map(o=>o.ref));
    const add=nettoyerListe(v.orders).filter(o=>!seen.has(o.ref));
    S.orders=add.concat(S.orders).sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));
    if(v.catalog)S.ov=nettoyerCatalogue(v.catalog);
    lsSet('benkashoes.catalog',S.ov);draw();
    toast(add.length+' commande(s) restaurée(s)');
  }catch(err){toast('Fichier de sauvegarde illisible');}};
  fr.readAsText(e.target.files[0]);e.target.value='';
});
function trouverArticles(recherche){
  const normalise=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const otherColorNames={burgundy:'bordeaux',marine:'bleu marine',noir:'noire noires noirs'};
  const code=recherche.trim(),phrase=normalise(code);
  if(!phrase)return [];
  const tokens=phrase.split(' '),matches=[];
  const sizeToken=!code.includes('/')&&tokens.find(word=>/^\d{2}$/.test(word));
  const words=sizeToken?tokens.filter(word=>word!==sizeToken&&word!=='eu'&&word!=='pointure'&&word!=='taille'):tokens;
  const description=words.join(' ');
  for(const product of CATALOG){
    if(sizeToken&&!sizesOf(product).includes(Number(sizeToken)))continue;
    for(const color of product.colors){
      const name=product.name+' · '+colorName(product,color);
      const reference=articleReference(product,color);
      const size=code.startsWith(reference+'/')
        ?sizesOf(product).find(s=>articleReference(product,color,s)===code):null;
      if(code!==reference&&!size){
        const terms=normalise([name,product.sub,otherColorNames[color]||''].join(' '));
        if(!words.every(word=>terms.includes(word)))continue;
      }
      const item={product,color,name,size:size||Number(sizeToken)||null};
      if(description===normalise(name))return [item];
      matches.push(item);
    }
  }
  return matches;
}
let actualiserRecherche=()=>{};
(function initMobileMenu(){
  const menu=$('#navmob'), toggle=$('#menubtn'), search=$('#searchbtn');
  if (!menu || !toggle || !search) return;
  const query=$('#menu-query'), destinations=$('#menu-destinations');
  const results=$('#menu-results'), status=$('#menu-search-status');
  const close=menu.querySelector('.menu-fermer'), allModels=$('#menu-tout');
  const erase=menu.querySelector('.menu-effacer');
  let opener=toggle;
  let items=[];
  actualiserRecherche=()=>{
    for(const {product,color,size,details,price} of items){
      const unavailable=size&&stockCol(product,color,sizesOf(product).indexOf(size))<=0;
      details.textContent=colorName(product,color)+(size?' · '+size+' EU':'')+(unavailable?' · Épuisé':'');
      price.innerHTML=prixModeleHTML(product);
    }
  };
  function updateResults(){
    const phrase=query.value.trim();
    items=[];
    results.replaceChildren();
    erase.hidden=!query.value;
    menu.scrollTop=0;
    status.textContent='';
    destinations.hidden=Boolean(phrase);
    results.hidden=!phrase;
    allModels.hidden=true;
    if (!phrase) return;
    const matches=trouverArticles(phrase);
    for (const {product,color,size} of matches) {
      const link=document.createElement('a');
      link.href='/collection/#'+product.id+'-'+color+(size?'/'+size:'');
      const thumbnail=document.createElement('span');
      thumbnail.className='menu-thumbnail';
      thumbnail.setAttribute('aria-hidden','true');
      thumbnail.innerHTML=visuel(product,color,true,0,'48px');
      const label=document.createElement('div');
      const title=document.createElement('strong');
      title.textContent=product.name;
      const details=document.createElement('div');
      label.append(title,details);
      const price=document.createElement('small');
      items.push({product,color,size,details,price});
      link.append(thumbnail,label,price);
      results.append(link);
    }
    actualiserRecherche();
    allModels.hidden=matches.length>0;
    status.textContent=matches.length ? matches.length+(matches.length===1?' paire trouvée':' paires trouvées') : 'Aucune paire trouvée. Vérifiez la référence ou essayez un modèle ou un coloris.';
  }
  function placeMenu(){
    menu.style.setProperty('--menu-top',Math.round(menu.parentElement.getBoundingClientRect().bottom-1)+'px');
  }
  function setOpen(open){
    if(open){
      placeMenu();
      addEventListener('scroll',placeMenu,{passive:true});
      addEventListener('resize',placeMenu,{passive:true});
    }else{
      removeEventListener('scroll',placeMenu);
      removeEventListener('resize',placeMenu);
    }
    menu.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    search.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Fermer le menu':'Ouvrir le menu');
    if (!open) {query.value='';updateResults();menu.scrollTop=0;}
  }
  toggle.addEventListener('click',()=>{
    opener=toggle;
    setOpen(menu.hidden);
    if (!menu.hidden) menu.querySelector('.nav-feature').focus({preventScroll:true});
  });
  search.addEventListener('click',()=>{
    const open=menu.hidden||opener!==search;
    opener=search;
    setOpen(open);
    if(open)query.focus({preventScroll:true});
  });
  close.addEventListener('click',()=>{setOpen(false);opener.focus();});
  erase.addEventListener('click',()=>{query.value='';updateResults();query.focus();});
  query.addEventListener('input',updateResults);
  query.addEventListener('keydown',event=>{
    if(!results.firstElementChild)return;
    if(event.key==='ArrowDown'){event.preventDefault();results.firstElementChild.focus();return;}
    if(event.key!=='Enter')return;
    event.preventDefault();
    if (results.childElementCount===1) results.firstElementChild.click();
    else results.firstElementChild.focus();
  });
  results.addEventListener('keydown',event=>{
    if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
    const link=event.target.closest('a');
    if(!link)return;
    event.preventDefault();
    const next=event.key==='ArrowDown'?link.nextElementSibling:(link.previousElementSibling||query);
    next?.focus();
  });
  menu.addEventListener('click',e=>{if(e.target.closest('a'))setOpen(false);});
  function closeOutside(e){
    if (!menu.hidden && !menu.contains(e.target) && !toggle.contains(e.target) && !search.contains(e.target)) setOpen(false);
  }
  document.addEventListener('click',closeOutside);
  document.addEventListener('focusin',closeOutside);
  addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!menu.hidden){setOpen(false);opener.focus();}
  });
  matchMedia('(max-width:860px)').addEventListener('change',()=>{if(!menu.hidden)setOpen(false);});
})();
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='pw'){e.preventDefault();document.querySelector('[data-act="login"]')?.click();return;}
  if(e.target.closest?.('.photo-dialog'))return;
  if(e.key==='Escape'&&S.panel){fermerPanneau();return;}
  if(e.key==='Tab'&&S.panel){
    const els=[...document.querySelectorAll('#overlays .panel button:not([disabled]),#overlays .panel a[href],#overlays .panel input:not([disabled]),#overlays .panel select:not([disabled]),#overlays .panel textarea:not([disabled]),#overlays .panel summary,#overlays .panel [tabindex]')].filter(el=>el.tabIndex>=0&&el.getClientRects().length&&!el.closest('[hidden]'));
    const premier=els[0],dernier=els[els.length-1];
    if(e.shiftKey&&document.activeElement===premier){e.preventDefault();dernier?.focus();}
    else if(!e.shiftKey&&document.activeElement===dernier){e.preventDefault();premier?.focus();}
  }
});
function fermerPanneau(effacerLien=true){
  if(S.panel==='cart'&&S.step===2&&$('#f_name'))S.form=readForm();
  S.panel=null;S.manual=null;draw();if(effacerLien&&depuisLien())poserLien('');
}
function depuisLien(){
  let h;try{h=decodeURIComponent(location.hash||'').replace(/^#/,'');}catch(e){return null;}
  if(!h||h==='admin')return null;
  if(h.startsWith('riad-')&&dansLeRiad())h=h.slice(5);
  const split=h.indexOf('-');
  if(split<1)return null;
  const p=prod(h.slice(0,split)),[c,taille,...suite]=h.slice(split+1).split('/');
  if(!p||!p.colors.includes(c)||suite.length)return null;
  if(taille===undefined)return {id:p.id,c,s:null};
  const index=sizesOf(p).findIndex(size=>String(size)===taille);
  if(index<0)return null;
  return {id:p.id,c,s:stockCol(p,c,index)>0?sizesOf(p)[index]:null};
}
let lienInterne=false;
function dansLeRiad(){
  return /^\/showroom(?:\/index\.html|\/)?$/.test(location.pathname||'');
}
function poserLien(h){
  if(dansLeRiad()){
    if(h){
      const cible='#riad-'+h.slice(1);
      if(location.hash===cible)return;
      if(location.hash.startsWith('#riad-'))history.replaceState(history.state,'',cible);
      else history.pushState({benkaPieceDuRiad:true},'',cible);
    }else if(history.state?.benkaPieceDuRiad){
      history.back();
    }else{
      history.replaceState(null,'',location.pathname+location.search);
    }
    return;
  }
  if(/^\/collection(?:\/index\.html|\/)?$/.test(location.pathname)){
    const fiche=depuisLien();
    if(h){
      if(location.hash===h)return;
      if(fiche)history.replaceState(history.state,'',h);
      else history.pushState({benkaFicheCollection:true},'',h);
    }else if(history.state?.benkaFicheCollection){
      history.back();
    }else if(fiche){
      history.replaceState(null,'',ancreModele(fiche.id));
      const card=document.querySelector('[data-family][data-active] [data-c="'+fiche.c+'"]');
      card?.focus();
    }
    return;
  }
  if((location.hash||'')===h)return;
  lienInterne=true;
  if(h)location.hash=h;
  else history.replaceState(null,'',location.pathname+location.search);
  setTimeout(()=>{lienInterne=false;},0);
}
let ancienAdmin=location.hash==='#admin';
addEventListener('hashchange',()=>{
  if(lienInterne)return;
  if(redirigerAncienneAncre())return;
  if(S.panel==='cart'&&S.step===2&&$('#f_name'))S.form=readForm();
  const admin=espaceAtelier();
  if(!admin&&MODE==='api')fermerSessionAtelier();
  const fiche=depuisLien();
  if(fiche){S.sheet=fiche;S.tab='fiche';S.panel='sheet';draw();ancienAdmin=admin;return;}
  const previousModel=document.body.dataset.collectionModel;
  S.panel=null;draw();
  if($('#collection')&&previousModel!==document.body.dataset.collectionModel){
    const target=document.getElementById(location.hash.slice(1))||$('#collection');
    target.scrollIntoView({block:'start',behavior:'instant'});
    const focus=target.id==='collection'&&previousModel
      ? target.querySelector('a[href="'+ancreModele(previousModel)+'"]') : target;
    focus?.focus({preventScroll:true});
  }
  if(admin||ancienAdmin)window.scrollTo(0,0);
  ancienAdmin=admin;
});
document.addEventListener('toggle',e=>{if(e.target.matches?.('.product-360'))majRotor();},true);
document.addEventListener('keydown',e=>{
  const tab=e.target.closest('[role="tab"]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const tabs=[...tab.parentElement.querySelectorAll('[role="tab"]')],i=tabs.indexOf(tab);
  const suivant=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  e.preventDefault();S.tab=tabs[suivant].dataset.k;draw();$('#tab-'+S.tab)?.focus({preventScroll:true});
});
function suivreStockTableur(){
  if(!SHOP.tableur||document.querySelector('meta[name="benka-api"]'))return;
  let enCours=false;
  async function actualiser(){
    if(enCours||document.hidden||S.envoi)return;
    enCours=true;
    let inventaire=null;
    const controller=new AbortController();
    const limite=setTimeout(()=>controller.abort(),15000);
    try{
      const r=await fetch(SHOP.tableur,{method:'GET',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
      if(!r.ok)return;
      const data=await r.json();
      if(S.envoi||document.hidden||controller.signal.aborted)return;
      const frais=nettoyerCatalogue(data).stock;
      if(!Object.keys(frais).length)return;
      const tarif=S.prixOsloConfirme;
      confirmerTarifOslo(data.catalogue?.oslo?.prix,frais,data.catalogue?.oslo?.pointures);
      const change=Object.keys(frais).some(id=>JSON.stringify(frais[id])!==JSON.stringify(S.ov.stock[id]));
      if(change){
        Object.assign(S.ov.stock,frais);
        S.stockCacheSignature=JSON.stringify(S.ov.stock);
        lsSet('benkashoes.stock',{stock:S.ov.stock});
      }
      inventaire=Object.fromEntries(Object.keys(frais).map(id=>[id,true]));
      if(change||tarif!==S.prixOsloConfirme)afficherStockActuel();
    }catch(e){/* Hors ligne ou réponse illisible : conserver le dernier stock. */}
    finally{
      clearTimeout(limite);enCours=false;
      if(!S.envoi&&!document.hidden){
        S.stockRecu=inventaire||{};
        if(typeof actualiserAccueil==='function')actualiserAccueil();
      }
    }
  }
  document.addEventListener('visibilitychange',actualiser);
  window.addEventListener('online',actualiser);
  window.addEventListener('pageshow',event=>{if(event.persisted)actualiser();});
  setInterval(actualiser,30000);
  actualiser();
}
;(function personnaliserBenka(){
  const boutique=document.querySelector('#shopview');
  if(!boutique || !/^https?:$/.test(location.protocol))return;
  const page=boutique.dataset.page;
  const titres='#home-title,.edition-heading h2,.edition-recit h3,.house-story h1,'+
    '#liege .sec-head h2,.at-intro h2,.showroom-cover-copy h1,#store-title,.help-intro h1,#faq .sec-head h2';
  const paragraphes='.edition-copy .edition-kicker,.edition-heading .edition-kicker,.edition-recit p,'+
    '.house-story p,.at-intro p,.showroom-cover-copy>p:not([role]),.collection-kicker,.collection-guide p,.ftr .serif';
  const liens='.edition-cover-link,.edition-underlink,.edition-link,.showroom-collection,.collection-guide a';
  const textes=[titres,paragraphes,liens,'#nav>a','#menu-destinations>a:not(.nav-offer)'].join(',');
  const zones=new Map([
    ['showroom','a[href="/showroom/"]'],
    ['maison','a[href="/maison/"]'],
    ['packs','#packs,.edition-trios,a[href="/collection/#packs"],a[href="#packs"]'],
    ['carousel','#home-carousel']
  ]);
  const couleur=v=>typeof v==='string' && /^#[\da-f]{6}$/i.test(v);
  const court=(s,n)=>typeof s==='string' && s.trim() && s.length<=n;
  function contraste(hex){
    const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255)
      .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b>.179?'#000':'#fff';
  }
  const themes=new Map([
    ['background',v=>'#shopview,#contenu{background-color:'+v+'!important}'],
    ['titles',v=>'#shopview :is('+titres+'),#shopview :is('+titres+') em{color:'+v+'!important}'],
    ['text',v=>'#shopview :is('+paragraphes+'){color:'+v+'!important}'],
    ['buttons',v=>'#shopview :is('+liens+',#showroom-start,.showroom-exit .btn,#packs .bf-trio .btn)'+
      '{background-color:'+v+'!important;color:'+contraste(v)+'!important}'],
    ['header',v=>'#shopview>.hdr{background-color:'+v+'!important}#shopview>.hdr :is(.nav a,.menubtn,.mobile-search-trigger){color:'+contraste(v)+'!important}']
  ]);
  let precedent='[]',retours=[];
  function restaurer(){
    while(retours.length)retours.pop()();
  }
  function changer(noeud,valeur){
    if(noeud.data===valeur)return;
    const avant=noeud.data;
    retours.push(()=>{noeud.data=avant;});
    noeud.data=valeur;
  }
  function remplacer(element,regles){
    const noeuds=[];
    function parcourir(el){
      for(const enfant of el.childNodes){
        if(enfant.nodeType===3)noeuds.push(enfant);
        else if(enfant.nodeType===1 && enfant.matches('em,strong,span:not([aria-hidden]):not(.sr-only)'))parcourir(enfant);
      }
    }
    parcourir(element);
    for(const {from,to} of regles){
      const contenu=noeuds.map(n=>n.data).join('');
      if(!contenu.includes(from))continue;
      const resultat=contenu.replaceAll(from,()=>to);
      if(resultat.length>600)continue;
      if(noeuds.some(n=>n.data.includes(from))){
        for(const n of noeuds)changer(n,n.data.replaceAll(from,()=>to));
      }else{
        noeuds.forEach((n,i)=>changer(n,i===0?resultat:''));
      }
    }
  }
  function afficher(actions){
    const signature=JSON.stringify(actions);
    if(signature===precedent)return;
    restaurer();
    precedent='[]';
    const styles=[],masques=new Set(),regles=[];
    let titre,bandeau;
    for(const a of actions){
      if(!a || typeof a!=='object')continue;
      if(a.type==='banner' && court(a.text,180) && couleur(a.color) && couleur(a.background))bandeau=a;
      if(a.type==='title' && page==='home' && court(a.text,150))titre=a.text;
      if(a.type==='replace' && (a.page==='all'||a.page===page) && court(a.from,180) &&
         typeof a.to==='string' && a.to.length<=180)regles.push(a);
      if(a.type==='theme' && themes.has(a.target) && couleur(a.value))styles.push(themes.get(a.target)(a.value));
      if(a.type==='visibility' && zones.has(a.target) && typeof a.hidden==='boolean'){
        if(a.hidden)masques.add(a.target);else masques.delete(a.target);
      }
    }
    if(regles.length)boutique.querySelectorAll(textes).forEach(el=>remplacer(el,regles));
    if(titre){
      const h=boutique.querySelector('#home-title');
      if(h){
        const enfants=[...h.childNodes];
        retours.push(()=>h.replaceChildren(...enfants));
        h.textContent=titre;
        const taille=titre.length>80?'clamp(1.55rem,6vw,3.4rem)':titre.length>32?'clamp(2rem,8vw,5rem)':'clamp(3rem,12vw,8rem)';
        styles.push('#home-title{overflow-wrap:anywhere;text-wrap:balance;line-height:1;font-size:'+taille+'}');
      }
    }
    if(bandeau){
      const barre=boutique.querySelector('.edition-service');
      if(barre){
        const enfants=[...barre.childNodes],message=document.createElement('span');
        retours.push(()=>barre.replaceChildren(...enfants));
        message.textContent=bandeau.text;
        barre.replaceChildren(message);
        styles.push('#shopview>.edition-service{background:'+bandeau.background+';color:'+bandeau.color+
          ';font:500 12px/1.5 var(--fu);overflow-wrap:anywhere;display:block}');
      }
    }
    for(const zone of masques)styles.push('#shopview :is('+zones.get(zone)+'){display:none!important}');
    if(masques.has('showroom')&&masques.has('maison'))styles.push('#shopview .edition-maison{display:none!important}');
    if(styles.length){
      const feuille=document.createElement('style');
      feuille.textContent=styles.join('\n');
      document.head.append(feuille);
      retours.push(()=>feuille.remove());
    }
    precedent=signature;
  }
  let enCours=false;
  async function relire(){
    if(document.hidden || enCours)return;
    enCours=true;
    const controle=new AbortController(),limite=setTimeout(()=>controle.abort(),12000);
    try{
      const r=await fetch('/pilotage/config.json',{cache:'no-store',mode:'same-origin',credentials:'omit',
        redirect:'error',signal:controle.signal});
      if(r.status===404 || r.status===410){afficher([]);return;}
      if(!r.ok)return;
      const config=await r.json();
      if(config?.version===1 && typeof config.revision==='string' && Array.isArray(config.actions)){
        afficher(config.actions);
      }
    }catch(e){/* Conserver le dernier affichage valide pendant une interruption réseau. */}
    finally{clearTimeout(limite);enCours=false;}
  }
  document.addEventListener('visibilitychange',relire);
  window.addEventListener('pageshow',e=>{if(e.persisted)relire();});
  window.addEventListener('online',relire);
  setInterval(relire,60000);
  relire();
})();
function degrader(raison){
  if($('#visite')&&typeof construirePlans==='function'){MODE2D=true;construirePlans();}
  document.documentElement.classList.add('degrade');
  MOTEUR.taches.length=0;
  document.querySelectorAll('[data-rv]').forEach(el=>{el.style.opacity='';el.style.transform='';});
  console.warn('[benka] affichage simplifié :',raison);
}
preparerPanierLocal();
try{initSuivi();}catch(e){}
try{
  renderStatic();
  initMotion();initShowroomDemande();initAtelier();initNav();initCounters();initProgress();
  fondVideo();
  avancer(tacheRevelations);revelations();
}catch(err){ degrader(err&&err.message||err); }
addEventListener('load',()=>{
  if(location.hash==='#admin') return;
  const st=$('.visite-stage');
  if(st && !st.hidden && st.getBoundingClientRect().height<Math.min(260,innerHeight-80)) degrader('scène sans hauteur');
});
mesurer();
addEventListener('scroll',reveiller,{passive:true});
addEventListener('resize',()=>{mesurer();reveiller();},{passive:true});
document.addEventListener('visibilitychange',reveiller);
addEventListener('load',()=>{mesurer();reveiller();});
reveiller();
draw();
(function(){const f=depuisLien();
  if(f){S.sheet=f;S.tab='fiche';S.panel='sheet';draw();
    const p=prod(f.id);
    mesure('ViewContent',{content_type:'product',content_ids:[refMeta(f.id,f.c)],
      content_name:p.name+' '+colorName(p,f.c),value:priceOf(p),currency:'MAD'});}})();
if(MODE==='local'){
  S.canAdmin=true;draw();
}
if(MODE==='api'){
  try{localStorage.removeItem('benkashoes.token');}catch(e){}
  refreshCatalog().then(()=>{S.stockRecu??={};actualiserAccueil?.();draw();});
  setInterval(()=>{if(S.canAdmin&&espaceAtelier()&&!S.panel&&S.admTab==='commandes')
    loadOrders().then(draw);},20000);
  addEventListener('pagehide',()=>{
    fermerSessionAtelier();
    document.getElementById('admview').replaceChildren();
    if(espaceAtelier())draw();
  });
}
suivreStockTableur();
(async function(){
  if(STATIC)return;
  const [db,user]=await Promise.all([use('db'),use('user')]);
  S.db=db;S.user=user;
  if(user){try{S.canAdmin=await user.canEdit();}catch(e){}
    try{const me=await user.me();S.me=(me&&me.name)||'';}catch(e){}}
  if(db){
    try{const snap=await db.doc('settings/catalog').get();
      if(snap.exists)S.ov=nettoyerCatalogue(snap.data());}catch(e){}
    if(S.canAdmin)db.collection('orders').orderBy('createdAt','desc').limit(500).onSnapshot(
      s=>{S.orders=nettoyerListe(s.docs.map(d=>d.data()));draw();},
      ()=>{});
  }
  draw();
})();
function lireSelectionPanier(value){
  const cart=[];
  (Array.isArray(value)?value:[]).slice(0,40).forEach(item=>{
    const product=item&&prod(item.id),quantity=Number(item?.q);
    if(!product||!product.colors.includes(item.c)||!sizesOf(product).includes(item.s)||!Number.isFinite(quantity)||quantity<1)return;
    const q=Math.min(10,Math.floor(quantity));
    const existing=cart.find(line=>line.id===item.id&&line.c===item.c&&line.s===item.s);
    if(existing)existing.q=Math.min(10,existing.q+q);
    else cart.push({id:product.id,c:item.c,s:item.s,q});
  });
  return cart;
}
function chargerStockCache(){
  const cache=nettoyerCatalogue(lsGet('benkashoes.stock'));
  const signature=JSON.stringify(cache.stock);
  if(signature===S.stockCacheSignature)return false;
  S.stockCacheSignature=signature;
  if(!Object.keys(cache.stock).length)return false;
  S.ov.stock=Object.assign({},S.ov.stock,cache.stock);return true;
}
function preparerPanierLocal(){
  if(typeof MODE!=='undefined'&&MODE==='local')S.ov=nettoyerCatalogue(lsGet('benkashoes.catalog'));
  chargerStockCache();
  S.cart=lireSelectionPanier(lsGet('benkashoes.cart'));
  syncCart();
}
function restaurerPanierPartage(){
  if(S.envoi)return;
  const stockChange=chargerStockCache();
  const cart=lireSelectionPanier(lsGet('benkashoes.cart'));
  const cartChange=JSON.stringify(cart)!==JSON.stringify(S.cart);
  if(!cartChange&&!stockChange)return;
  if(S.panel==='cart'&&S.step===2&&$('#f_name'))S.form=readForm();
  if(!cartChange){draw();return;}
  S.cart=cart;
  if(!cart.length&&S.step===2)S.step=1;
  syncCart();draw();
}
addEventListener('pageshow',event=>{if(event.persisted)restaurerPanierPartage();});
addEventListener('storage',event=>{if(event.key==='benkashoes.cart'||event.key==='benkashoes.stock'||event.key===null)restaurerPanierPartage();});
(function(){
  const section=document.getElementById('visite');
  const stage=section?.querySelector('.visite-stage');
  const select=document.getElementById('riad-chapter');
  const nav=section?.querySelector('.riad-tour-nav');
  if(!section||!stage||!select||!nav)return;
  nav.hidden=false;
  const caps=[...section.querySelectorAll('.vcap')];
  const prev=document.getElementById('tour-prev'),next=document.getElementById('tour-next'),position=document.getElementById('tour-position');
  const picker=section.querySelector('#riad-picker'),variant=section.querySelector('#riad-variant'),openPiece=section.querySelector('#riad-open-piece');
  function selectPiece(){
    const option=variant.selectedOptions[0];
    if(!option)return;
    const id=option.dataset.id,c=option.value;
    openPiece.dataset.id=id;openPiece.dataset.c=c;
    openPiece.href='/collection/#'+id+'-'+c;
    openPiece.setAttribute('aria-label','Voir la fiche de '+option.textContent);
  }
  function populatePieces(){
    for(const product of CATALOG){
      const group=document.createElement('optgroup');group.label=product.name;
      for(const color of product.colors){
        const option=document.createElement('option');
        option.value=color;option.dataset.id=product.id;
        option.textContent=product.name+' · '+colorName(product,color);
        option.selected=product.id==='opus'&&color==='tabac';
        group.append(option);
      }
      variant.append(group);
    }
    selectPiece();
  }
  variant.addEventListener('change',selectPiece);
  stage.addEventListener('click',event=>{
    const piece=event.target.closest('.riad-wall-piece');
    if(!piece||picker.hidden)return;
    const option=Array.from(variant.options).find(item=>item.dataset.id===piece.dataset.id&&item.value===piece.dataset.c);
    if(option){
      option.selected=true;selectPiece();
      openPiece.focus({preventScroll:true});
    }
  });
  const sync=()=>{
    const index=select.selectedIndex;
    if(prev)prev.disabled=index===0;
    if(next)next.disabled=index===select.options.length-1;
    if(position)position.textContent=String(index+1).padStart(2,'0')+' / '+String(select.options.length).padStart(2,'0');
    const inGallery=index>=7;
    stage.classList.toggle('riad-gallery-active',inGallery);
    if(inGallery){
      if(!variant.options.length)populatePieces();
      if(picker.parentElement!==caps[index])caps[index].append(picker);
    }
    picker.hidden=!inGallery;
  };
  const jump=()=>{
    const offset=parseFloat(getComputedStyle(stage).top)||0;
    const start=section.getBoundingClientRect().top+scrollY-offset;
    const span=Math.max(1,section.offsetHeight-stage.offsetHeight);
    section.dispatchEvent(new Event('benka:visitejump'));
    window.scrollTo({top:Math.max(0,start+Number(select.value)*span),behavior:'instant'});
    sync();reveiller();
  };
  select.addEventListener('change',jump);
  prev?.addEventListener('click',()=>{select.selectedIndex=Math.max(0,select.selectedIndex-1);jump();});
  next?.addEventListener('click',()=>{select.selectedIndex=Math.min(select.options.length-1,select.selectedIndex+1);jump();});
  sync();
  let previous=-1;
  avancer((dt,sy)=>{
    if(section.dataset.showroomActive!=='true'||!MOTION||document.documentElement.classList.contains('degrade'))return false;
    const progress=borne((sy-GEO.vTop)/GEO.vSpan,0,1);
    const index=caps.findIndex(cap=>progress>=Number(cap.dataset.a)&&progress<Number(cap.dataset.b));
    if(index!==previous&&index>=0){select.selectedIndex=index;previous=index;sync();}
    return false;
  });
})();
addEventListener('pageshow',async()=>{
  if(location.hash!=='#as-by-benka')return;
  if(document.fonts)await document.fonts.ready;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(location.hash==='#as-by-benka'&&!S.panel)
      document.getElementById('as-by-benka')?.scrollIntoView({behavior:'instant',block:'start'});
  }));
});
function packProgress(cart){
  const count=cart.reduce((n,i)=>n+i.q,0);
  return {count,missing:Math.max(0,3-count),complete:count===3,over:count>3};
}
const MODELES_GUIDE=[
  {id:'oslo',nom:'Oslo',ancre:'#oslo'},
  {id:'as',nom:'AS',ancre:'#as-by-benka'},
  {id:'opus',nom:'Opus',ancre:'#modeles'}
];
function modelesRestants(mode,cart){
  const quantites={oslo:0,as:0,opus:0};
  for(const ligne of cart)quantites[ligne.id]+=ligne.q;
  const possibles=COMPOSITIONS_BLACK_FRIDAY.filter(recette=>
    recette.pack===mode&&MODELES_GUIDE.every(({id})=>quantites[id]<=recette[id]));
  return MODELES_GUIDE.filter(({id})=>possibles.some(recette=>quantites[id]<recette[id]))
    .sort((a,b)=>quantites[a.id]-quantites[b.id]);
}
function packDestination(mode,cart){
  return modelesRestants(mode,cart)[0]?.ancre||'#packs';
}
function goPackCollection(){
  const target=packDestination(S.packMode,S.cart);
  const section=document.querySelector(target);
  if(!section){location.assign('/collection/'+target);return;}
  if(location.hash!==target){
    if(S.panel)fermerPanneau(false);
    location.hash=target;
    return;
  }
  if(S.panel)fermerPanneau();
  section.scrollIntoView({behavior:MOTION?'smooth':'auto',block:'start'});
  section.focus({preventScroll:true});
}
function startPack(mode){
  if(!COMPOSITIONS_BLACK_FRIDAY.some(recette=>recette.pack===mode))return;
  if(packProgress(S.cart).count>=3){
    S.packMode=null;S.panel='cart';S.step=1;draw();return;
  }
  if(!modelesRestants(mode,S.cart).length){
    S.packMode=null;S.panel='cart';S.step=1;draw();
    toast('Ajustez les modèles de votre panier pour composer ce trio.');return;
  }
  S.packMode=mode;
  draw();goPackCollection();
}
function renderPackGuide(){
  afficherTrioPartage();
  const el=document.getElementById('pack-guide');if(!el)return;
  const restants=S.packMode?modelesRestants(S.packMode,S.cart):[];
  const price=S.packMode?cartPricing():null;
  if(S.packMode&&!restants.length&&price.pack!==S.packMode)S.packMode=null;
  const on=!!S.packMode&&location.hash!=='#admin';
  document.body.classList.toggle('pack-guiding',on);
  el.hidden=!on||!!S.panel;
  if(!on)return;
  const progress=packProgress(S.cart);
  const title=blackFridayPackLabel(S.packMode)+' · '+fmt(PRIX_TRIOS_BLACK_FRIDAY[S.packMode]);
  const hint=price.packs?'Offre appliquée · Livraison offerte':progress.count+(progress.count===1?' paire choisie':' paires choisies')+' sur 3';
  const liens=restants.map(m=>`<a href="${m.ancre}">Choisir ${m.nom}</a>`).join('');
  const pairs=S.cart.flatMap(i=>Array.from({length:Math.min(3,i.q)},()=>i)).slice(0,3);
  const slots=[0,1,2].map(n=>{
    const ligne=pairs[n];
    return `<span class="pack-guide-slot ${ligne?'filled':''}">${ligne?visuel(prod(ligne.id),ligne.c,true,0,'46px'):n+1}</span>`;
  }).join('');
  const html=`<div><div class="pack-guide-title" role="status" aria-live="polite"><b>${title}</b><small>${hint}</small></div><div class="pack-guide-links">${liens}</div></div><div class="pack-guide-slots" aria-hidden="true">${slots}</div><button class="btn" data-act="pack-cart">${progress.count>=3?'Voir mon trio →':'Voir mon panier'}</button><button class="pack-guide-close" data-act="pack-stop" aria-label="Quitter le guide du trio, conserver mon panier">✕</button>`;
  if(el.innerHTML!==html)el.innerHTML=html;
}
function encoderTrio(lignes){
  const paires=[];
  if(!Array.isArray(lignes)||!lignes.length||lignes.length>3)return null;
  for(const ligne of lignes){
    const p=ligne&&prod(ligne.id);
    if(!p||!p.colors.includes(ligne.c)||!sizesOf(p).includes(ligne.s)
      ||!Number.isInteger(ligne.q)||ligne.q<1||paires.length+ligne.q>3)return null;
    for(let i=0;i<ligne.q;i++)paires.push([p.id,ligne.c,ligne.s].join('-'));
  }
  return '#trio=v1.'+paires.join(',');
}
function decoderTrio(hash){
  if(typeof hash!=='string'||hash.length>100||!hash.startsWith('#trio=v1.'))return null;
  const refs=hash.slice('#trio=v1.'.length).split(',');
  if(refs.length>3)return null;
  const paires=[];
  for(const ref of refs){
    const parts=/^(opus|as|oslo)-([a-z]+(?:-[a-z]+)*)-(\d{2})$/.exec(ref);
    if(!parts)return null;
    const [,id,c,taille]=parts,s=Number(taille);
    const p=prod(id);
    if(!p?.colors.includes(c)||!sizesOf(p).includes(s))return null;
    paires.push({id,c,s,q:1});
  }
  return paires;
}
function lienPartageTrio(){
  const hash=encoderTrio(S.cart);
  if(!hash)return null;
  const origin=/^https?:$/.test(location.protocol)?location.origin:'https://'+SHOP.site;
  return new URL('/collection/'+hash,origin).href;
}
function actionsPartageTrio(){
  const url=lienPartageTrio();
  if(!url)return '';
  const whatsapp='https://wa.me/?text='+encodeURIComponent('Ma sélection Benka Shoes\n'+url);
  return `<details class="trio-share"><summary>Partager ma sélection <span aria-hidden="true">↗</span></summary>
    <div class="trio-share-body"><p>Envoyez les modèles et les pointures de votre sélection.</p>
    <div class="trio-share-options"><a href="${att(whatsapp)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
    <button type="button" data-trio-action="copy">Copier le lien</button>
    ${typeof navigator.share==='function'?'<button type="button" data-trio-action="share">Autres options</button>':''}</div>
    <label class="trio-copy-fallback" hidden>Lien de la sélection<input readonly value="${att(url)}"></label></div></details>`;
}
function lignesTrio(paires){
  const lignes=[];
  for(const paire of paires){
    const ligne=lignes.find(l=>l.id===paire.id&&l.c===paire.c&&l.s===paire.s);
    if(ligne)ligne.q++;
    else lignes.push({...paire,q:1});
  }
  return lignes;
}
function trioDisponible(lignes){
  return lignes.every(ligne=>{
    const p=prod(ligne.id);
    return commandable(p)&&stockCol(p,ligne.c,sizesOf(p).indexOf(ligne.s))>=ligne.q;
  });
}
function cartePairePartagee(paire,index){
  const p=prod(paire.id),coloris=colorName(p,paire.c);
  const couleurs=p.colors.map(c=>`<option value="${c}"${c===paire.c?' selected':''}>${esc(colorName(p,c))}</option>`).join('');
  const tailles=sizesOf(p).map((taille,n)=>{
    const dispo=stockCol(p,paire.c,n)>0;
    return `<option value="${taille}"${taille===paire.s?' selected':''}${dispo?'':' disabled'}>${taille}${dispo?'':' · épuisée'}</option>`;
  }).join('');
  const nom=esc(p.name);
  return `<li class="shared-pair"><div class="shared-pair-photo">${visuel(p,paire.c,true,0,'86px')}</div>
    <div class="shared-pair-choice"><strong>${nom}</strong><div class="shared-pair-fields">
    <label>Coloris<select id="trio-c-${index}" data-trio-field="c" data-pair="${index}">${couleurs}</select></label>
    <label>Pointure<select id="trio-s-${index}" data-trio-field="s" data-pair="${index}">${tailles}</select></label></div></div>
    <button class="shared-remove" id="trio-remove-${index}" type="button" data-trio-action="remove" data-pair="${index}" aria-label="Retirer ${nom} ${esc(coloris)}, pointure ${paire.s}">Retirer</button></li>`;
}
function afficherTrioPartage(){
  const el=document.getElementById('shared-trio');
  if(!el)return;
  const hash=location.hash;
  if(!hash.startsWith('#trio=')){el.hidden=true;S.trioRecu=null;return;}
  if(S.trioRecu?.hash!==hash)S.trioRecu={hash,paires:decoderTrio(hash)};
  const recu=S.trioRecu;
  let html;
  if(!recu.paires?.length){
    html=`<h2 id="shared-trio-title">Sélection indisponible</h2><p>Retrouvez les modèles dans la collection pour composer votre trio.</p>
      <button type="button" class="btn btn-out" data-trio-action="dismiss">Voir la collection</button>`;
  }else{
    const lignes=lignesTrio(recu.paires),dispo=trioDisponible(lignes);
    const prix=prixBlackFriday(lignes.map(l=>({...l,unit:priceOf(prod(l.id))})));
    if(recu.panierAConfirmer!==JSON.stringify(S.cart))recu.panierAConfirmer=null;
    const confirmation=!!recu.panierAConfirmer;
    const indisponible=lignes.some(ligne=>!commandable(prod(ligne.id)))
      ? 'La commande d’Oslo est momentanément indisponible.'
      : 'La quantité choisie dépasse le stock dans une pointure. Changez la couleur, la pointure ou retirez une paire.';
    html=`<div class="shared-trio-copy"><span class="eyebrow">Trio Benka</span><h2 id="shared-trio-title">Une sélection pour vous.</h2>
      <p>Ajustez les couleurs et les pointures avant d’ajouter cette sélection à votre panier.</p></div>
      <div class="shared-trio-edit"><ul class="shared-pairs">${recu.paires.map(cartePairePartagee).join('')}</ul>
      <div class="shared-trio-total"><span>${prix.pack?blackFridayPackLabel(prix.pack):prix.quantity+' paire'+(prix.quantity>1?'s':'')}</span><strong>${fmt(prix.sub)}</strong></div>
      ${!dispo?`<p class="shared-warning" role="status">${indisponible}</p>`:''}
      ${confirmation?`<p class="shared-warning" role="status">Votre panier contient ${cartCount()} paire${cartCount()>1?'s':''}. Voulez-vous le remplacer par cette sélection ?</p>`:''}
      <div class="shared-buttons"><button class="btn btn-pri" type="button" data-trio-action="apply"${dispo&&!S.envoi?'':' disabled'}>${confirmation?'Confirmer le remplacement':'Reprendre cette sélection'}</button>
      <button class="btn btn-out" type="button" data-trio-action="dismiss">${confirmation?'Garder mon panier':'Voir la collection'}</button></div></div>`;
  }
  el.hidden=false;
  if(el._htmlTrio!==html){
    const focus=el.contains(document.activeElement)?document.activeElement.id:'';
    el.innerHTML=html;el._htmlTrio=html;
    if(focus)document.getElementById(focus)?.focus({preventScroll:true});
  }
}
function quitterTrioPartage(){
  if(location.hash.startsWith('#trio='))history.replaceState(null,'',location.pathname+location.search);
  S.trioRecu=null;
  const el=document.getElementById('shared-trio');if(el)el.hidden=true;
}
function importerTrio(){
  const recu=S.trioRecu;
  if(S.envoi||!recu?.paires?.length||recu.hash!==location.hash)return;
  const lignes=lignesTrio(recu.paires);
  if(!trioDisponible(lignes)){afficherTrioPartage();return;}
  const signature=JSON.stringify(S.cart);
  if(S.cart.length&&encoderTrio(S.cart)!==encoderTrio(lignes)&&recu.panierAConfirmer!==signature){
    recu.panierAConfirmer=signature;
    afficherTrioPartage();
    document.querySelector('#shared-trio [data-trio-action="apply"]')?.focus();
    return;
  }
  S.cart=lignes;
  S.packMode=cartPricing().pack;
  S.step=1;S.panel='cart';S.checkoutError='';
  quitterTrioPartage();syncCart();draw();
}
document.addEventListener('change',event=>{
  const field=event.target.closest('[data-trio-field]'),recu=S.trioRecu;
  if(!field||!recu?.paires||recu.hash!==location.hash)return;
  const paire=recu.paires[Number(field.dataset.pair)];if(!paire)return;
  if(field.dataset.trioField==='c'&&prod(paire.id).colors.includes(field.value))paire.c=field.value;
  else if(field.dataset.trioField==='s'&&sizesOf(prod(paire.id)).includes(Number(field.value)))paire.s=Number(field.value);
  recu.panierAConfirmer=null;afficherTrioPartage();
});
document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-trio-action]');if(!button)return;
  const action=button.dataset.trioAction;
  if(action==='share'||action==='copy'){
    const url=lienPartageTrio();if(!url)return;
    if(action==='share'&&typeof navigator.share==='function'){
      try{await navigator.share({title:'Ma sélection Benka Shoes',url});return;}
      catch(error){if(error.name==='AbortError')return;}
    }
    if(await copy(url)){toast('Lien du trio copié');return;}
    const label=button.closest('.trio-share')?.querySelector('.trio-copy-fallback');
    if(label){label.hidden=false;const field=label.querySelector('input');field.focus();field.select();}
    return;
  }
  if(action==='apply'){importerTrio();return;}
  if(action==='remove'&&S.trioRecu?.paires){
    const n=Number(button.dataset.pair);
    if(!Number.isInteger(n)||!S.trioRecu.paires[n])return;
    S.trioRecu.paires.splice(n,1);S.trioRecu.panierAConfirmer=null;
    if(S.trioRecu.paires.length){
      afficherTrioPartage();
      document.getElementById('trio-c-'+Math.min(n,S.trioRecu.paires.length-1))?.focus();
      return;
    }
  }
  if(action==='dismiss'||action==='remove'){
    const revenir=!!S.trioRecu?.panierAConfirmer;
    quitterTrioPartage();
    if(revenir){S.step=1;S.panel='cart';draw();return;}
    const titre=document.getElementById('store-title');
    if(titre){titre.tabIndex=-1;titre.focus();}
  }
});
function restockLink(product, color){
  const sizes=sizesOf(product).filter((size,index)=>stockCol(product,color,index)===0);
  if(!sizes.length)return '';
  const form=SHOP.reassortForm;
  const links=sizes.map(size=>{
    const variant=product.name+' · '+colorName(product,color)+' · '+size;
    let url;
    if(form){
      url=new URL(form.url);
      url.searchParams.set(form.field,variant);
    }else{
      const subject='Réassort Benka · '+variant;
      url='mailto:'+SHOP.email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent('Bonjour, je souhaite être prévenu(e) par e-mail du retour de '+variant+'. Merci.');
    }
    return '<a href="'+att(String(url))+'"'+(form?' target="_blank" rel="noopener noreferrer"':'')+' aria-label="'+att('Demander une alerte pour '+variant)+'">'+size+' <span aria-hidden="true">↗</span></a>';
  }).join('');
  return '<details class="reassort-details"><summary>Recevoir une alerte pour une pointure indisponible</summary><p>'+ (form?'Choisissez votre pointure pour recevoir un e-mail à son retour. Le formulaire s’ouvre dans un nouvel onglet.':'Choisissez votre pointure puis envoyez la demande de réassort à l’atelier depuis votre messagerie.')+'</p><div class="reassort-sizes">'+links+'</div></details>';
}