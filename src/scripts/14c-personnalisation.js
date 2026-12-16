/* Les consignes de la vitrine contiennent des données, jamais du HTML ou des
   sélecteurs. Seuls ces textes éditoriaux sont concernés, hors fiches et panier. */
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
  // Conserver les liens, éléments d’emphase et flèches décoratives d'origine.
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
        // Exemple : « Jusqu’à minuit. » est réparti entre le titre et un <em>.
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
