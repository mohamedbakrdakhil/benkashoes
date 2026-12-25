/* ======================= panier & commande ======================= */
function stockLigne(i){
  const p=prod(i.id);
  return stockCol(p,i.c,sizesOf(p).indexOf(i.s));
}
function alerteStockPanier(){
  // Un ancien stock de repli ne doit pas bloquer une paire réassortie.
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
// Actualiser la livraison sur place, sans recréer les champs en cours de saisie.
function afficherStockActuel(){
  // Les données ont déjà été reçues. Garder le dialogue et son zoom intacts,
  // puis contrôler la pointure avant de rendre la main à la fiche.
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
/* ---------- dépôt de la commande dans le tableur de l'atelier ----------
   Envoyé en text/plain : avec un type JSON le navigateur enverrait d'abord
   une requête de contrôle, à laquelle Apps Script ne sait pas répondre.
   Chaque commande porte une clé : si la réponse ne nous revient pas — la
   politique d'origine peut l'empêcher — on peut renvoyer sans créer de
   doublon, le script reconnaît la clé et rend la même référence. */
function cleCommande(){
  const a=new Uint8Array(12);
  if(self.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);
  else for(let i=0;i<a.length;i++)a[i]=Math.random()*256|0;
  return Array.from(a,b=>('0'+b.toString(16)).slice(-2)).join('');
}
function messageRefusCommande(message,items){
  // Le tableur nomme le coloris et la pointure, sans préciser le modèle.
  const refus=/^Il ne reste que (\d+) paire\(s\) de (.+) en pointure (\d+)\.$/.exec(message);
  if(!refus)return message;
  const [,reste,coloris,pointure]=refus;
  const opusConcerne=items.some(item=>item.id==='opus'&&String(item.size)===pointure&&
    item.q>Number(reste)&&colorName(prod('opus'),item.colorKey)===coloris);
  if(!opusConcerne)return message;
  return 'La quantité demandée pour le coloris '+coloris+' en pointure '+pointure+' dépasse le stock disponible. Ajustez votre panier.';
}
async function envoyerAuTableur(o,cle,leurre){
  // Ne jamais envoyer un total remisé à un ancien déploiement qui facturerait
  // encore trois prix unitaires. Cette lecture ne crée aucune commande.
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
      // La première version Oslo ne connaissait que les deux trios mélangés.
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
    // Lue ici et non dans la signature : elle ne doit pas changer la clé d'envoi.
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
/* Les articles en clair pour Google Analytics, avec le prix remisé du trio. */
const articlesMesure=items=>(items||[]).map(i=>({id:refMeta(i.id,i.colorKey),nom:i.name+' '+i.color,pointure:i.size,prix:i.unit,q:i.q}));
/* Appelée une seule fois, quand la commande est vraiment passée. */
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
  // Une commande reçue peut avoir pris la dernière paire. Seule une
  // tentative identique peut encore en récupérer le reçu sans double débit.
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
