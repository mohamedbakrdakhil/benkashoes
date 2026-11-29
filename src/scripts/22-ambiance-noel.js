/* Musique originale Benka. Le consentement et la position restent dans cet onglet. */
(function(){
  const button=document.querySelector('[data-noel-audio]');
  if(!button||typeof window.Audio!=='function')return;
  const key='benka.noel.audio.v1';
  const label=button.lastElementChild;
  let audio=null, enabled=false, position=0, pending=false, attempt=0, away=false;

  function restore(){
    try{
      const saved=JSON.parse(sessionStorage.getItem(key));
      if(!saved)return;
      enabled=saved.enabled===true;
      position=Number.isFinite(saved.position)&&saved.position>=0?saved.position:0;
    }catch{/* Le bouton fonctionne aussi quand le stockage est bloqué. */}
  }
  function save(){
    if(audio&&audio.readyState>=1)position=audio.currentTime;
    try{sessionStorage.setItem(key,JSON.stringify({enabled,position}));}catch{}
  }
  function show(playing,failed=false){
    button.setAttribute('aria-pressed',String(playing));
    button.title=playing?'Mettre la musique de Noël en pause':failed?'Réessayer la lecture':'Écouter la musique de Noël';
    button.setAttribute('aria-label',failed?'Réessayer la musique de Noël':'Musique de Noël');
    if(label)label.textContent=failed?'Réessayer le son':'Musique de Noël';
  }
  function audible(){return !away&&!document.hidden&&location.hash!=='#admin';}
  function seek(){
    if(audio&&Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=position%audio.duration;
  }
  function stop(){
    attempt++;
    pending=false;
    save();
    if(audio)audio.pause();
    show(false);
  }
  function failure(mediaError){
    enabled=false;
    stop();
    show(false,mediaError);
  }
  async function play(){
    if(!enabled||!audible()||pending||(audio&&!audio.paused))return;
    const current=++attempt;
    pending=true;
    try{
      if(!audio){
        audio=new window.Audio();
        audio.loop=true;
        audio.preload='none';
        audio.volume=.78;
        audio.addEventListener('loadedmetadata',seek);
        audio.addEventListener('pause',()=>{
          if(!audio.paused||audio.error)return;
          show(false);
          if(enabled&&!pending&&audible()){enabled=false;save();}
        });
        audio.addEventListener('error',()=>failure(true));
        audio.src='/assets/audio/noel-a-fes.mp3';
      }else if(audio.error)audio.load();
      await audio.play();
      if(current!==attempt)return;
      pending=false;
      if(!audio.paused){show(true);save();}
    }catch(error){
      if(current===attempt)failure(error.name!=='NotAllowedError');
    }
  }
  function sync(){
    if(away)return;
    if(enabled&&audible())play();
    else if(audio||pending)stop();
  }

  button.hidden=false;
  restore();
  button.addEventListener('click',()=>{
    if(pending||(audio&&!audio.paused)){
      enabled=false;
      stop();
    }else{
      enabled=true;
      play();
    }
  });
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('hashchange',sync);
  window.addEventListener('pagehide',()=>{away=true;stop();});
  window.addEventListener('pageshow',event=>{
    if(!event.persisted)return;
    away=false;
    restore();
    seek();
    sync();
  });
  sync();
})();
