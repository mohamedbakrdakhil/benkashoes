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
function renderStatic(){
  const topo=$('#herotopo');
  if(topo)topo.innerHTML=[1.6,1.3,1.05,.82,.6,.4,.22].map((k,i)=>
    `<g transform="translate(600,310) scale(${k*2.1},${k*1.25}) translate(-100,-230)"><path d="${SOLE}" fill="none" stroke="rgba(207,149,73,${(.3-i*.03).toFixed(2)})" stroke-width="${(1.6/k).toFixed(2)}"/></g>`).join('');
  poserLogo();
  const anatomy=$('#anatfig');if(anatomy)anatomy.innerHTML=anatomySVG();
  const filters=$('#filters');if(filters)filters.innerHTML=`<div class="color-filters" role="group" aria-label="Couleur"><button class="color-chip" data-act="filters-reset" aria-pressed="true">Tous les coloris</button>`
    +Object.entries(COLORS).filter(([k])=>prod('opus').colors.includes(k)).map(([k,c])=>`<button class="color-chip" data-act="col" data-k="${k}" aria-pressed="false"><i style="background:linear-gradient(135deg,${c.c},${c.d})" aria-hidden="true"></i>${c.n}</button>`).join('')+`</div>`;
  const footerModels=$('#ftrmodels');if(footerModels)footerModels.innerHTML=CATALOG.map(p=>`<li><a href="/collection/${ancreModele(p.id)}">${p.name} — ${prixAffiche(p)}</a></li>`).join('');
  const contact=$('#ftrcontact');if(contact)contact.innerHTML=`<h5>Nous écrire</h5>
    <div class="copybox"><a id="mailtxt" class="contact-email" href="mailto:${encodeURIComponent(SHOP.email).replace('%40','@')}">${esc(SHOP.email)}</a><button type="button" class="btn btn-sm btn-ghost" aria-label="Copier l’adresse e-mail" data-copy="mailtxt">Copier</button></div>
    ${SHOP.phone?`<div class="copybox"><code id="teltxt">${esc(SHOP.phone)}</code><button class="btn btn-sm btn-ghost" data-copy="teltxt" style="margin-left:auto">Copier</button></div>`:''}
    ${SHOP.whatsapp?`<a class="btn btn-ghost btn-sm" href="https://wa.me/${esc(SHOP.whatsapp)}" target="_blank" rel="noopener" style="width:100%;justify-content:center">Écrire sur WhatsApp</a>`:''}
    <p class="note" style="color:var(--band-soft);margin-top:9px">Atelier ouvert du lundi au vendredi, 9 h – 18 h.</p>`;
  const copyright=$('#ftrcopy');if(copyright)copyright.textContent=`© ${new Date().getFullYear()} Benkashoes — ${SHOP.site}`;
  renderFAQ();
  const sizes=$('#sizebody');if(sizes)sizes.innerHTML=SIZES.map(s=>{const [mm,fin]=footRangeMM(s);
    return `<tr><td style="font-weight:700" class="num">${s}</td><td class="num">${mm} – ${fin}</td><td class="num">${mm+13} mm</td><td class="num">${Math.round(mm*.372)} mm</td><td class="num">${Math.round(mm*.405)} mm</td></tr>`;}).join('');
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
    const ruban=out?`<span class="card-flag out">Indisponible en ligne</span>`
                   :((p.vedette?c===p.vedette:i===0)&&p.flag
                       ?`<span class="card-flag">${p.flag}</span>`:'');
    const packPrice=priceOf(p)===p.price?PRIX_TRIOS_BLACK_FRIDAY[p.id]:0;
    const ticket=!out&&packPrice?`<span class="bf-card-ticket" aria-hidden="true"><span>BLACK FRIDAY</span><b>TRIO · ${packPrice} DH</b></span>`:'';
    return `<button class="card" data-act="open" data-id="${p.id}" data-c="${c}">
      <div class="card-art">${ruban}${visuel(p,c)}${ticket}<span class="card-discover">Découvrir</span></div>
      <div><div class="card-name"><h3>${p.name} <span>${colorName(p,c)}</span></h3><span class="p num">${prixModeleHTML(p)}</span></div>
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

