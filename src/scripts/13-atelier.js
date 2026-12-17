/* La galerie laisse la page défiler normalement, même sans JavaScript. */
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
