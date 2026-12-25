/* ===================== mesure : Meta, Google, Clarity, TikTok =====================

   Les événements produits et commandes servent à mesurer les campagnes.
   Leur échec ne doit jamais interrompre la boutique.

   Vide = aucune mesure, aucun octet chargé, et csp.py referme la politique
   de sécurité sur le site lui-même. */
const META_PIXELS=["2324082461765253","1500315425356970"];

/* Les identifiants à coller ici pour allumer chaque outil. Ils sont publics :
   on les lit dans le code de n'importe quel site.
     ga4      Google Analytics → Administration → Flux de données → « G-… »
     clarity  Microsoft Clarity → Settings → Overview → « Project ID »
     tiktok   TikTok Ads → Outils → Événements → identifiant du pixel
   Tous les outils, y compris les deux pixels, attendent un accord explicite. */
const MESURE={"ga4":"G-LCR13BN4DX","clarity":"","tiktok":""};

/* ---------- l'accord du visiteur ----------
   'oui', 'non', ou '' tant qu'il n'a pas répondu. La réponse vaut six mois. */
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
  // L'édition de l'atelier et la version serveur, y compris le passage
  // de la boutique à l'espace de gestion dans le même onglet, restent isolées.
  return location.hash!=='#admin'&&!window.claude?.use&&!document.querySelector?.('meta[name="benka-api"]');
}
function suiviAutorise(){return choixSuivi()==='oui'&&vitrineMesurable();}

/* Les outils tiers voient l'URL de la page. Conserver les liens commerciaux,
   ignorer la mesure si l'adresse contient des coordonnées ou un paramètre privé. */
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
  // Meta distribue chaque appel track à tous les pixels initialisés.
  w.fbq('track','PageView');
}

function chargerScript(src){
  const t=document.createElement('script');t.async=true;t.src=src;
  (document.head||document.documentElement).appendChild(t);
}
/* L'écran #admin affiche les commandes et leurs clients : rien ne s'y charge. */
let suiviActif=false,mesureSuspendue=false;
function demarrerSuivi(){
  if(suiviActif||!suiviAutorise()||!adresseMesurable())return;
  suiviActif=true;
  // Le retrait du consentement en cours de commande ne recharge pas la page.
  // Réactiver les outils déjà initialisés sans charger une seconde copie.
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
    // Mesure d'audience seulement : la publicité Google reste fermée.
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
/* Un changement dans un autre onglet doit également arrêter la mesure.
   La réponse en mémoire permet de respecter un refus en navigation privée. */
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
  // Ne jamais interrompre une validation ou effacer un formulaire en cours.
  if(charge&&!choixEnMemoire&&!(typeof S!=='undefined'&&(S.envoi||S.panel==='cart'||S.form)))location.reload();
}

/* Le nom de chaque événement chez Google et chez TikTok. Les commandes se
   paient à la livraison : TikTok a un événement pour ça, « PlaceAnOrder ». */
const EVENEMENTS_GA={ViewContent:'view_item',AddToCart:'add_to_cart',InitiateCheckout:'begin_checkout',Purchase:'purchase'};
const EVENEMENTS_TT={ViewContent:'ViewContent',AddToCart:'AddToCart',InitiateCheckout:'InitiateCheckout',Purchase:'PlaceAnOrder'};

/* Un seul point de passage, et jamais d'exception qui remonte : une erreur
   de mesure ne doit pas pouvoir casser une vente.
   detail = {ref, articles} : la référence de commande et les articles nommés. */
function mesure(nom,donnees,id,detail){
  if(!suiviActif||!suiviAutorise()||!adresseMesurable())return;
  // Conserver la clé d'achat pour la déduplication sur les pixels qui
  // reçoivent aussi une confirmation de l'API Conversions.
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
/* Les gestes propres à Benka, pour Google Analytics seulement : ils ne
   comptent pas dans les campagnes. Ne jamais y mettre une coordonnée. */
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
/* L'identifiant d'un article, le même ici et dans le flux catalogue — c'est
   ce qui permet à Meta de remontrer LA paire regardée, pas une autre. */
const refMeta=(id,c)=>id+'-'+c;
demarrerSuivi();
