const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const vm=require('node:vm');
const lire=f=>fs.readFileSync(f,'utf8');
const empreinte=(alg,bytes)=>alg+'-'+crypto.createHash(alg).update(bytes).digest('base64');

for(const racine of ['','public/']){
  const version=racine?'serveur atelier':'vitrine statique';
  test(version+' : politiques et intégrité vérifiées sur six pages construites',()=>{
    for(const section of ['','collection/','aide/','maison/','showroom/','confidentialite/']){
      const page=lire(racine+section+'index.html');
      const politique=page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
      for(const directive of ['object-src','base-uri','form-action','frame-src','script-src-attr','worker-src']){
        assert.ok(politique.includes(directive+" 'none'"),directive);
      }
      assert.doesNotMatch(politique.match(/script-src [^;]+/)[0],/unsafe-|data:|\*/);
      for(const inline of page.matchAll(/<script>([\s\S]*?)<\/script>/g)){
        assert.ok(politique.includes(empreinte('sha256',inline[1])),section+' routage');
      }
      assert.equal(page.includes('name="benka-api"'),!!racine);
      assert.ok(page.includes('name="referrer" content="strict-origin"'));
      assert.doesNotMatch(page,/<(?:img|script)[^>]+(?:facebook\.com\/tr|connect\.facebook\.net|www\.googletagmanager\.com)/i);
      const fichiers=Array.from(page.matchAll(/<(?:script\b[^>]*\bsrc|link rel="stylesheet" href)="([^"]+)"[^>]*>/g));
      assert.ok(fichiers.length>=2);
      for(const [balise,url] of fichiers){
        assert.match(url,/^\/assets\//);
        const fichier=racine+url.slice(1).split('?')[0];
        assert.ok(balise.includes('integrity="'+empreinte('sha384',fs.readFileSync(fichier))+'"'),fichier);
      }
    }
  });
  test(version+' : le moteur du riad est vérifié à son ouverture',()=>{
    const page=lire(racine+'showroom/index.html');
    const fichier=page.match(/<script defer src="\/(assets\/js\/boutique-\w+\.js)"/)[1];
    const script=lire(racine+fichier);
    const moteur=script.match(/SHOWROOM_SOURCE=['"]\/(assets\/js\/showroom-\w+\.js)['"]/)[1];
    assert.equal(script.match(/SHOWROOM_INTEGRITE=['"]([^'"]+)/)[1],empreinte('sha384',fs.readFileSync(racine+moteur)));
    assert.ok(!page.includes(moteur));
  });
}
test('Accueil : la pointure respecte chaque grille, le stock confirmé et la fermeture manuelle',()=>{
  const ctx=vm.createContext({});
  const run=code=>vm.runInContext(code,ctx);
  for(const module of ['02-catalogue','04-outils','06-collection'])run(lire('src/scripts/'+module+'.js'));
  run("const m=prod('oslo'),o=prod('opus');S.ov.stock={oslo:{noir:[1,1,0,0,0]},opus:{taupe:[0,1,1,0,0]}}");
  assert.equal(run('colorisAccueil(m,null).length'),8);
  assert.equal(run('colorisAccueil(m,41).length'),0);
  assert.equal(run('colorisAccueil(o,36).length'),0);
  assert.equal(run('colorisAccueil(m,37)'),null);
  run('S.stockRecu={oslo:true,opus:true}');
  assert.equal(run('colorisAccueil(m,37)'),null);
  run('confirmerTarifOslo(m.price,S.ov.stock,m.sizes);o.rupture={taupe:[38]}');
  assert.deepEqual(Array.from(run('colorisAccueil(m,36)')),['noir']);
  assert.equal(run('colorisAccueil(m,38).length'),0);
  assert.equal(run('colorisAccueil(o,38).length'),0);
  assert.deepEqual(Array.from(run('colorisAccueil(o,39)')),['taupe']);
  run('S.stockRecu={}');
  assert.equal(run('colorisAccueil(o,39)'),null);
});
test('Version publique : les commandes ne sont jamais des données persistantes du navigateur',()=>{
  const sources=fs.readdirSync('src/scripts').filter(f=>f.endsWith('.js')).map(f=>lire('src/scripts/'+f)).join('\n');
  assert.doesNotMatch(sources,/(?:lsSet|lsGet|setItem|getItem)\(\s*['"]benkashoes\.(?:token|orders|customers|form)['"]/);
  assert.match(sources,/lsSet\('benkashoes\.cart',S\.cart\)/);
});
