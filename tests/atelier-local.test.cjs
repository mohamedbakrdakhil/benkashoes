/* Recette du serveur facultatif, avec un répertoire temporaire et une session
   de test. Le serveur utilisé ici n'écoute que sur la boucle locale. */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {randomBytes}=require('node:crypto');
const {mkdtemp,readFile,writeFile,rm,stat}=require('node:fs/promises');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {tmpdir}=require('node:os');
const path=require('node:path');

async function isoler(t,initial){
  const dossier=await mkdtemp(path.join(tmpdir(),'benka-atelier-'));
  const fichier=path.join(dossier,'boutique.json');
  const password=randomBytes(32).toString('hex');
  if(initial)await writeFile(fichier,initial);
  const serveur=spawn(process.execPath,['server.js'],{
    env:{ADMIN_PASSWORD:password,DATA_DIR:dossier,PORT:'0',BIND_ADDRESS:'127.0.0.1'},
    stdio:['ignore','pipe','pipe']
  });
  const fin=once(serveur,'exit');
  t.after(async()=>{
    if(serveur.exitCode===null)serveur.kill();
    await fin;
    await rm(dossier,{recursive:true,force:true});
  });
  let journal='';
  serveur.stderr.on('data',d=>journal+=d);
  for await(const ligne of serveur.stdout.iterator({destroyOnReturn:false})){
    journal+=ligne;
    const port=journal.match(/en écoute sur le port (\d+)/)?.[1];
    if(!port)continue;
    serveur.stdout.resume();
    const requete=async(route,corps,session)=>{
      const headers={};
      if(session)headers.authorization='Bearer '+session;
      if(corps)headers['content-type']='application/json';
      return fetch('http://127.0.0.1:'+port+route,{
        method:corps?'POST':'GET',headers,body:corps&&JSON.stringify(corps),
        redirect:'error',signal:AbortSignal.timeout(3500)
      });
    };
    return {requete,password,fichier};
  }
  return {fichier,code:(await fin)[0]};
}

test('Atelier isolé : protections HTTP, session révocable, vente fictive et inventaire privé',{timeout:15000},async t=>{
  const {requete,password,fichier}=await isoler(t);
  const page=await requete('/collection/');
  assert.equal(page.status,200);
  assert.equal(page.headers.get('x-content-type-options'),'nosniff');
  assert.equal(page.headers.get('referrer-policy'),'strict-origin');
  assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);
  assert.match(page.headers.get('content-security-policy'),/connect-src 'self'/);
  assert.match(await page.text(),/benka-api/);
  const catalogue=await requete('/api/catalog');
  const stockAvant=(await catalogue.json()).stock.as.camel[0];
  const commande={items:[{id:'as',colorKey:'camel',size:37,q:1}],
    customer:{name:'Essai isolé',email:'essai@example.invalid',phone:'0600000000',addr:'Test local',city:'Fès',country:'Maroc'},
    expectedTotal:299};
  const rep=await requete('/api/orders',commande);
  assert.equal(rep.status,201);
  assert.equal((await rep.json()).order.total,299);
  assert.equal((await (await requete('/api/catalog')).json()).stock.as.camel[0],stockAvant-1);
  if(process.platform!=='win32')assert.equal((await stat(fichier)).mode&0o077,0);
  const connexion=await requete('/api/login',{password});
  assert.match(connexion.headers.get('cache-control'),/no-store/);
  const {token}=await connexion.json();
  const recu=await requete('/api/orders',null,token);
  assert.equal(recu.status,200);
  assert.equal((await recu.json()).orders.length,1);
  const fin=await requete('/api/logout',{},token);
  assert.equal(fin.status,200);
  assert.equal((await requete('/api/session',null,token)).status,401);
});
test('Atelier isolé : une base illisible reste intacte et suspend le démarrage',{timeout:10000},async t=>{
  const initial='{"orders":[';
  const {fichier,code}=await isoler(t,initial);
  assert.equal(code,1);
  assert.equal(await readFile(fichier,'utf8'),initial);
});
