/* Le guide n'altère jamais le panier ni le calcul commercial partagé. */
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
  // Un modèle encore absent est proposé avant une seconde paire identique.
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
    // Éviter le retour à l’ancienne fiche pendant la navigation vers la suivante.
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
