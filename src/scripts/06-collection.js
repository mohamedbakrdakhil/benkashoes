/* ======================= boutique ======================= */
function prixAffiche(p){
  const prix=priceOf(p);
  return Number.isFinite(prix)?fmt(prix):'Prix à venir';
}
function prixModeleHTML(p){
  const prix=prixAffiche(p);
  if(!p.regularPrice||p.regularPrice<=priceOf(p))return prix;
  return `<span class="offer-price"><span class="sr-only">Prix de référence </span><del>${fmt(p.regularPrice)}</del> <span class="sr-only">Prix de lancement </span><strong>${prix}</strong></span>`;
}
// Le nuancier partage le stock et le contrôle de tarif de la fiche.
// Une réponse partielle ne fait pas passer les tailles inconnues pour épuisées.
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
// Les deux photos de fin de page sont hors du premier écran, même sur tablette.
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
// Les mesures de ce tableau sont celles d’Opus et AS uniquement.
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
// Les ancres de famille sont aussi utilisées par les anciens favoris et les trios.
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
  // Le compte des cuirs affichés, sous les pastilles. role="status" : un
  // lecteur d'écran annonce le nouveau total quand on filtre, sinon le
  // changement se produit en silence.
  const compte=$('#collection-count');
  if(compte){
    compte.textContent=!S.colorFilter&&!S.sizeFilter
      ?disponibles.length+' coloris disponible'+(disponibles.length>1?'s':'')+' sur '+opus.colors.length
      :colorisAffiches.length+' coloris'+(S.sizeFilter?' en pointure '+S.sizeFilter:'');
  }
  const html=!colorisAffiches.length?`<div class="empty" style="grid-column:1/-1;background:var(--surface)"><h4>Aucune paire disponible avec ces filtres</h4><p>Essayez une autre pointure ou découvrez les autres coloris.</p><button class="btn btn-out" data-act="filters-reset">Réinitialiser les filtres</button></div>`:colorisAffiches.map((c,i)=>productCard(opus,c,i)).join('');
  // Une quantité du panier ou une pointure ne doit pas reconstruire la collection.
  if(html===grilleRendue)return false;
  grid.innerHTML=html;grilleRendue=html;return true;
}
function productCard(p,c,i){
    const out=totStockCol(p,c)===0;
    // Le bandeau du modèle ne se répète pas sur chaque coloris.
    const ruban=out?`<span class="card-flag out">'+(p.id==='opus'&&c==='taupe'?'Rupture':'Indisponible en ligne')+''</span>`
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
  // Le compteur seul ne dit rien à qui n'a pas l'écran.
  $('#cartbtn')?.setAttribute('aria-label','Panier, '+cartCount()+' article(s)');
  lsSet('benkashoes.cart',S.cart);}
