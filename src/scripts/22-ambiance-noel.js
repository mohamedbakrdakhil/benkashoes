/* Ambiance du site. La pause et la position sont propres à l’onglet. */
(function(){
  const button=document.querySelector('[data-noel-audio]');
  if(!button||typeof window.Audio!=='function')return;
  const key='benka.noel.audio.v2';
  const label=button.lastElementChild;
  let audio=null, enabled=true, position=0, pending=false, attempt=0, away=false;
  let awaitingGesture=false, mediaFailed=false;

  function restore(){
    try{
      let saved=JSON.parse(sessionStorage.getItem(key));
      if(!saved){
        saved=JSON.parse(sessionStorage.getItem('benka.noel.audio.v1'));
        if(!saved)return;
        // L’ancien lecteur enregistrait aussi « désactivé à 0 s » après une visite silencieuse.
        enabled=saved.enabled!==false||!(saved.position>0);
      }else{
        enabled=saved.enabled!==false;
      }
      position=Number.isFinite(saved.position)&&saved.position>=0?saved.position:0;
    }catch{/* La lecture fonctionne aussi quand le stockage est indisponible. */}
  }
  function save(){
    if(audio&&audio.readyState>=1)position=audio.currentTime;
    try{sessionStorage.setItem(key,JSON.stringify({enabled,position}));}catch{}
  }
  function show(playing){
    button.setAttribute('aria-pressed',String(playing));
    button.title=playing?'Mettre la musique de Noël en pause':mediaFailed?'Réessayer la lecture':'Écouter la musique de Noël';
    button.setAttribute('aria-label',mediaFailed?'Réessayer la musique de Noël':'Musique de Noël');
    if(label)label.textContent=mediaFailed?'Réessayer le son':'Musique de Noël';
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
  function onMediaError(){
    mediaFailed=true;
    waitingForGesture(false);
    stop();
  }
  function onGesture(event){
    if(!audible()||button.contains(event.target))return;
    if(event.type==='keydown'&&(event.repeat||event.metaKey||event.ctrlKey||event.altKey||
      ['Escape','Shift','Control','Alt','Meta'].includes(event.key)))return;
    // Appeler play pendant le geste lui-même, notamment dans Safari sur iPhone.
    play();
  }
  const gestureEvents=['click','touchend','keydown'];
  function waitingForGesture(waiting){
    if(awaitingGesture===waiting)return;
    awaitingGesture=waiting;
    for(const type of gestureEvents){
      if(waiting)document.addEventListener(type,onGesture,{capture:true,passive:true});
      else document.removeEventListener(type,onGesture,true);
    }
  }
  async function play(){
    if(!enabled||mediaFailed||!audible()||pending||(audio&&!audio.paused))return;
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
          if(enabled&&!pending&&!awaitingGesture&&audible()){enabled=false;save();}
        });
        audio.addEventListener('error',onMediaError);
        audio.src='/assets/audio/noel-a-fes.mp3';
      }else if(audio.error)audio.load();
      await audio.play();
      if(current!==attempt)return;
      pending=false;
      if(!audio.paused){waitingForGesture(false);show(true);save();}
    }catch(error){
      if(current!==attempt)return;
      pending=false;
      if(error.name==='NotAllowedError'){
        waitingForGesture(true);
        show(false);
      }else{
        onMediaError();
      }
    }
  }
  function sync(){
    if(away)return;
    if(enabled&&audible()){
      if(!awaitingGesture)play();
    }else if(audio||pending)stop();
  }

  button.hidden=false;
  restore();
  button.addEventListener('click',()=>{
    if(pending||(audio&&!audio.paused)){
      enabled=false;
      waitingForGesture(false);
      stop();
    }else{
      enabled=true;
      mediaFailed=false;
      play();
    }
  });
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('hashchange',sync);
  window.addEventListener('pagehide',()=>{away=true;waitingForGesture(false);stop();});
  window.addEventListener('pageshow',event=>{
    if(!event.persisted)return;
    away=false;
    restore();
    seek();
    sync();
  });
  sync();
})();
