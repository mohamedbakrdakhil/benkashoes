const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/scripts/22-ambiance-noel.js','utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));

function page({saved=new Map(),denied=false,hash=''}={}){
  const tracks=[];
  const button=Object.assign(new EventTarget(),{hidden:true,lastElementChild:{},setAttribute(n,v){this[n]=v;}});
  const location={hash};
  const document=Object.assign(new EventTarget(),{hidden:false,querySelector:()=>button});
  const window=Object.assign(new EventTarget(),{Audio:class extends EventTarget{
    constructor(){super();Object.assign(this,{paused:true,currentTime:0,readyState:0,duration:26});tracks.push(this);}
    async play(){
      if(denied){denied=false;throw Object.assign(new Error(),{name:'NotAllowedError'});}
      if(!this.readyState){this.readyState=1;this.dispatchEvent(new Event('loadedmetadata'));}
      this.paused=false;
    }
    pause(){this.paused=true;this.dispatchEvent(new Event('pause'));}
  }});
  vm.runInNewContext(source,{document,location,window,sessionStorage:{
    getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)
  }});
  return {window,document,button,tracks,location,saved,click:()=>button.dispatchEvent(new Event('click'))};
}

test('la page ne crée ni piste ni téléchargement avant activation et la pause est réversible',async()=>{
  const p=page();
  assert.equal(p.button.hidden,false);
  assert.equal(p.tracks.length,0);
  p.click();await tick();
  const [track]=p.tracks;
  assert.equal(track.loop,true);
  assert.equal(track.src,'/assets/audio/noel-a-fes.mp3');
  assert.ok(fs.existsSync('.'+track.src));
  assert.equal(p.button['aria-pressed'],'true');
  track.currentTime=7;p.click();
  assert.equal(track.paused,true);
  assert.equal(p.button['aria-pressed'],'false');
  p.click();await tick();
  assert.equal(p.tracks.length,1);
  assert.equal(track.currentTime,7);
  assert.equal(track.paused,false);
});

test('le son est silencieux dans un onglet masqué et dans l’administration',async()=>{
  const p=page();p.click();await tick();
  const [track]=p.tracks;
  p.document.hidden=true;p.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(track.paused,true);
  p.location.hash='#admin';p.document.hidden=false;p.document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(track.paused,true);
  p.location.hash='#packs';p.window.dispatchEvent(new Event('hashchange'));await tick();
  assert.equal(track.paused,false);
  p.location.hash='#admin';p.window.dispatchEvent(new Event('hashchange'));
  assert.equal(track.paused,true);
  const adm=page({saved:p.saved,hash:'#admin'});assert.equal(adm.tracks.length,0);
});

test('une navigation et le cache du bouton retour respectent la position et le choix récents',async()=>{
  const a=page();a.click();await tick();a.tracks[0].currentTime=11;
  a.window.dispatchEvent(new Event('pagehide'));
  const b=page({saved:a.saved});await tick();
  assert.equal(b.tracks[0].currentTime,11);
  b.tracks[0].currentTime=18;b.click();b.window.dispatchEvent(new Event('pagehide'));
  a.document.dispatchEvent(new Event('visibilitychange'));
  const back=Object.assign(new Event('pageshow'),{persisted:true});a.window.dispatchEvent(back);await tick();
  assert.equal(a.tracks[0].paused,true);
  assert.equal(a.tracks[0].currentTime,18);
  const c=page({saved:a.saved});assert.equal(c.tracks.length,0);
});

test('une lecture automatique refusée reste désactivée et le client peut la reprendre',async()=>{
  const a=page();a.click();await tick();a.tracks[0].currentTime=4;a.window.dispatchEvent(new Event('pagehide'));
  const b=page({saved:a.saved,denied:true});await tick();
  assert.equal(b.button['aria-pressed'],'false');
  b.click();await tick();
  assert.equal(b.button['aria-pressed'],'true');assert.equal(b.tracks[0].currentTime,4);
  b.tracks[0].dispatchEvent(new Event('error'));
  assert.equal(b.button['aria-pressed'],'false');
  assert.match(b.button['aria-label'],/Réessayer/);
});
