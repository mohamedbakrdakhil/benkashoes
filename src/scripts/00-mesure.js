/* ===================== mesure : le pixel Meta =====================

   Les événements produits et commandes servent à mesurer les campagnes.
   Leur échec ne doit jamais interrompre la boutique.

   Vide = aucune mesure, aucun octet chargé, et csp.py referme la politique
   de sécurité sur le site lui-même. */
const META_PIXELS=["2324082461765253","1500315425356970"];

/* Le code officiel de Meta est volontairement illisible. Celui-ci fait
   exactement la même chose, en clair : une file d'attente qui encaisse les
   appels jusqu'à ce que le vrai script soit arrivé. */
(function(w,d){
  if(!META_PIXELS.length||w.fbq)return;
  const n=w.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments);};
  if(!w._fbq)w._fbq=n;
  n.push=n;n.loaded=true;n.version='2.0';n.queue=[];
  const t=d.createElement('script');t.async=true;
  t.onerror=()=>{n.disabled=true;n.queue.length=0;};
  t.src='https://connect.facebook.net/en_US/fbevents.js';
  (d.head||d.documentElement).appendChild(t);
})(window,document);
if(META_PIXELS.length){
  for(const id of META_PIXELS)fbq('init',id);
  // Meta distribue chaque appel track à tous les pixels initialisés.
  fbq('track','PageView');
}

/* Un seul point de passage, et jamais d'exception qui remonte : une erreur
   de mesure ne doit pas pouvoir casser une vente. */
function mesure(nom,donnees,id){
  // Conserver la clé d'achat pour la déduplication sur les pixels qui
  // reçoivent aussi une confirmation de l'API Conversions.
  try{if(META_PIXELS.length&&window.fbq&&!window.fbq.disabled)fbq('track',nom,donnees||{},id?{eventID:id}:undefined);}catch(e){}
}
/* L'identifiant d'un article, le même ici et dans le flux catalogue — c'est
   ce qui permet à Meta de remontrer LA paire regardée, pas une autre. */
const refMeta=(id,c)=>id+'-'+c;
