/* ===================== l'origine de chaque commande =====================

   D'où vient ce visiteur ? On le lit à son arrivée (étiquettes utm du lien,
   identifiant de clic, site précédent), on le garde pendant la visite, et on
   le joint à la commande uniquement après accord.

   derniere  ce qui l'a amené cette fois-ci
   premiere  ce qui l'a amené la toute première fois, gardé 90 jours,
             seulement s'il a accepté le suivi */
const CLE_ORIGINE='benka.origine',DUREE_ORIGINE=90*864e5;
function propre(v,max){
  const s=String(v||'').replace(/[^\p{L}\p{N} ._+:|()\/-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,max||80);
  // Un numéro ou une adresse e-mail n'a rien à faire dans une étiquette.
  return /(?:^|\D)(?:0|\+?212)[ .()/-]*(?:\d[ .()/-]*){8,14}(?:\D|$)/.test(s)||/@|%40/i.test(String(v||''))?'':s;
}
/* Fonction pure, pour pouvoir la tester : adresse, site précédent, navigateur. */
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
  // Les applis Instagram, Facebook et TikTok ouvrent souvent le site sans dire
  // d'où vient le visiteur. Leur navigateur, lui, se nomme.
  const appli=/Instagram/i.test(ua)?'Instagram':/FBAN|FBAV|FB_IAB/.test(ua)?'Facebook':/musical_ly|BytedanceWebview|TikTok/i.test(ua)?'TikTok':'';
  let canal='',indice='';
  if(source){canal=connu(source)||'Autre lien suivi';indice='lien marqué';}
  else if(clicGoogle){canal='Google';indice='clic Google Ads';}
  else if(q.has('ttclid')){canal='TikTok';indice='clic TikTok';}
  else if(hote){canal=/gemini\.google/.test(hote)?'Assistant IA':connu(hote)||'Autre site';indice='site précédent';}
  else if(q.has('fbclid')){canal=appli||'Facebook';indice='clic Meta';}
  else if(appli){canal=appli;indice='application';}
  else canal='Direct ou inconnu';
  // fbclid et ttclid existent aussi hors publicité : seuls l'étiquette du
  // lien ou Google Ads prouvent un clic payé.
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
/* Une arrivée directe n'efface jamais une origine connue dans la même visite. */
function noterOrigine(){
  if(!suiviAutorise()||!adresseMesurable())return;
  let referent=document.referrer;
  try{referent=sessionStorage.getItem('benka.referent')||referent;sessionStorage.removeItem('benka.referent');}catch(e){}
  const o=lireOrigine(location.href,referent,navigator.userAgent);if(!o)return;
  o.t=Date.now();
  try{
    const avant=lireStock(sessionStorage);
    // Une application se reconnaît à chaque page : ce n'est pas une nouvelle arrivée.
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
/* Ce qui part avec la commande. */
function origineCommande(){
  try{
    if(choixSuivi()==='non')return {derniere:{canal:'Suivi refusé'}};
    if(!suiviAutorise()||!adresseMesurable())return undefined;
    const ua=navigator.userAgent;
    return {derniere:lireStock(sessionStorage)||undefined,premiere:lireStock(localStorage)||undefined,
      appareil:/iPhone|iPod/.test(ua)?'iPhone':/iPad|Tablet/i.test(ua)?'Tablette':/Android/.test(ua)?'Android':'Ordinateur'};
  }catch(e){return undefined;}
}
/* Le script Google déjà en place range la note dans la feuille, mais ignore le
   champ « origine ». Tant qu'integrations/origine.gs n'y est pas installé, on
   ajoute donc l'origine à la fin de la note. Le texte du client passe d'abord :
   s'il ne reste pas la place (500 caractères côté Google), on n'ajoute rien. */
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

/* ---------- le bandeau ---------- */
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
