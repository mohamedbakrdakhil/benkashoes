/* La galerie native garde le geste de balayage, y compris sans animation.
   Chaque écouteur appartient à la fiche qui l'a créé. */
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

// Un dialogue natif isole clavier, focus et défilement de la fiche. Le grand
// format n'est demandé que lorsque la cliente agrandit une vue.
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
    // Sur WebKit, la surface défilable peut grandir après le premier rendu.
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
