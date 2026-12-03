const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function storefront(){
  const ctx=vm.createContext({window:{},document:{querySelector:()=>null},location:{pathname:'/collection/',hash:''},URL});
  const run=code=>vm.runInContext(code,ctx);
  for(const file of ['01-reglages','02-catalogue','02b-black-friday-prix','04-outils','06-collection','07-fiche','21-reassort']){
    run(fs.readFileSync('src/scripts/'+file+'.js','utf8'));
  }
  return {ctx,run};
}

test('Collection : aucune grille au départ, puis seulement les couleurs du modèle ouvert',()=>{
  const {ctx, run} = storefront();
  const grids = {'#grid':{innerHTML:''}, '#as-grid':{innerHTML:''}, '#oslo-grid':{innerHTML:''}};
  const families = ['as', 'opus', 'oslo'].map(family => ({
    dataset:{family}, active:false,
    toggleAttribute(name, active){if(name === 'data-active') this.active = active;}
  }));
  ctx.document.body = {dataset:{}};
  ctx.document.querySelector = selector => grids[selector] || null;
  ctx.document.querySelectorAll = selector => selector === '[data-family]' ? families : [];
  ctx.visuel = () => '<img>';
  const events = fs.readFileSync('src/scripts/14-evenements.js', 'utf8');
  run(events.slice(events.indexOf('function depuisLien(){'), events.indexOf('/* Nos propres')));
  function navigate(hash){
    ctx.location.hash = hash;
    run('renderGrid()');
    return families.filter(family => family.active).map(family => family.dataset.family);
  }
  function count(selector){
    return [...grids[selector].innerHTML.matchAll(/data-act="open"/g)].length;
  }
  assert.deepEqual(navigate(''), []);
  assert.deepEqual([count('#grid'), count('#as-grid'), count('#oslo-grid')], [0, 0, 0]);
  assert.deepEqual(navigate('#oslo'), ['oslo']);
  assert.deepEqual([count('#grid'), count('#as-grid'), count('#oslo-grid')], [0, 0, 8]);
  assert.deepEqual(navigate('#as-by-benka'), ['as']);
  assert.equal(count('#as-grid'), 4);
  assert.deepEqual(navigate('#modeles'), ['opus']);
  assert.equal(count('#grid'), 8);
  const couleursOpus=()=>Array.from(grids['#grid'].innerHTML.matchAll(/data-id="opus" data-c="([^"]+)"/g),m=>m[1]);
  const ordreCatalogue=couleursOpus();
  run("S.ov.stock.opus={...prod('opus').stock,beige:[0,0,0,0,0],marron:[0,0,0,0,0]}");
  navigate('#modeles');
  assert.deepEqual(couleursOpus(),[...ordreCatalogue.filter(c=>c!=='beige'&&c!=='marron'),'beige','marron']);
  run("S.ov.stock.opus.beige[1]=1; S.sizeFilter=38;");
  navigate('#modeles');
  assert.equal(couleursOpus()[0],'beige');
  assert.ok(!couleursOpus().includes('marron'));
  run("S.sizeFilter=null; S.colorFilter='marron';");
  navigate('#modeles');
  assert.deepEqual(couleursOpus(),['marron']);
  assert.match(grids['#grid'].innerHTML,/Indisponible en ligne/);
  run("S.colorFilter=null;");
  assert.deepEqual(navigate('#oslo-bleu-marine'), ['oslo']);
  for(const hash of ['#collection', '#packs', '#trio=v1.invalide']){
    assert.deepEqual(navigate(hash), [], hash);
  }
});

test('Opus affiche la disponibilité sans le nombre de paires et respecte le stock réel',()=>{
  const {ctx,run}=storefront();
  ctx.visuel=()=>'<img>';
  run('S.ov.stock.opus={taupe:[4,0,7,10,1]}; S.sheet={id:"opus",c:"taupe",s:41}');
  const html=run('sheetHTML()');
  assert.equal((html.match(/<small>Disponible<\/small>/g)||[]).length,4);
  assert.match(html,/41 · Disponible/);
  assert.match(html,/data-s="38"[^>]* disabled>38<\/button>/);
  assert.doesNotMatch(html,/\d+ (rest\.|en stock)/);
  assert.equal(run('nettoyerPanier([{id:"opus",c:"taupe",s:41,q:3}])[0].q'),1);
  assert.equal(run('nettoyerPanier([{id:"opus",c:"taupe",s:38,q:1}]).length'),0);
});

test('Oslo : les 223 paires sont attribuées aux huit coloris sur la bonne plage de pointures',()=>{
  const {run}=storefront();
  const oslo=run('prod("oslo")');
  assert.deepEqual(Array.from(oslo.sizes),[36,37,38,39,40]);
  assert.deepEqual(Array.from(oslo.colors),['noir','gris','bleu-marine','burgundy','marron','tabac','beige','taupe']);
  for(const color of oslo.colors){
    const expected=color==='noir'?[10,10,10,10,10]:color==='beige'?[5,5,5,4,4]:[5,5,5,5,5];
    assert.deepEqual(Array.from(oslo.stock[color]),expected);
  }
  assert.equal(run('totStock(prod("oslo"))'),223);
  assert.equal(run('colorName(prod("oslo"),"tabac")'),'Tabac cognac');
  assert.equal(run('colorName(prod("opus"),"tabac")'),'Tabac');
  assert.equal(run('colorName(prod("oslo"),"taupe")'),'Taupe');
  assert.equal(run('colorName(prod("opus"),"taupe")'),'Marron taupe');
  assert.equal(run('nettoyerPanier([{id:"oslo",c:"beige",s:39,q:9}])[0].q'),4);
  assert.equal(run('nettoyerPanier([{id:"oslo",c:"noir",s:41,q:1},{id:"as",c:"noir",s:36,q:1}]).length'),0);
});

test('Oslo : seules les pointures et le prix confirmés par le service ouvrent la vente',()=>{
  const {run}=storefront();
  run('const p=prod("oslo"); S.sheet={id:p.id,c:"bleu-marine",s:36};');
  let fiche=run('sheetHTML()');
  assert.match(fiche,/<del>349 DH<\/del>/);
  assert.match(fiche,/<strong>299 DH<\/strong>/);
  assert.match(fiche,/data-act="add" disabled/);
  assert.doesNotMatch(fiche,/product-360/);
  assert.match(fiche,/3 Oslo · <strong>799 DH[\s\S]*1 Oslo \+ 2 AS · <strong>799 DH/);
  assert.match(fiche,/1 Oslo \+ 1 AS \+ 1 Opus · <strong>749 DH/);
  assert.deepEqual([...fiche.matchAll(/data-act="setsize" data-s="(\d+)"/g)].map(m=>+m[1]),[36,37,38,39,40]);
  assert.equal([...fiche.matchAll(/data-act="setcol"/g)].length,8);
  const apply='confirmerTarifOslo';
  for(const data of ['(349,{oslo:p.stock},p.sizes)','(299,{},p.sizes)','(299,{oslo:p.stock},[37,38,39,40,41])']){
    run(apply+data);
    assert.equal(run('commandable(p)'),false);
  }
  run('appliquerCatalogueServeur({prices:{oslo:299},stock:{oslo:{noir:[2,2,2,2,2]}}})');
  assert.equal(run('commandable(p)'),false);
  run('appliquerCatalogueServeur({prices:{oslo:299},stock:{oslo:p.stock}})');
  fiche=run('sheetHTML()');
  assert.match(fiche,/Ajouter au panier — 299 DH/);
  assert.doesNotMatch(fiche,/data-act="add" disabled/);
  run('S.ov.stock.oslo["bleu-marine"]=[0,2,3,4,5]');
  assert.match(run('sheetHTML()'),/Pointure épuisée/);
  assert.match(decodeURIComponent(run('restockLink(p,"bleu-marine")')),/Oslo · Bleu marine · 36/);
  run('S.cart=[{id:"oslo",c:"noir",s:36,q:2},{id:"as",c:"noir",s:41,q:1}]');
  assert.equal(run('cartPricing().packs'),0);
  assert.equal(run('cartSub()'),897);
});

test('pendant la composition, la fiche AS affiche uniquement le trio choisi avec Oslo',()=>{
  const {ctx,run}=storefront();
  for(const file of ['08-panier','19-parcours-packs'])run(fs.readFileSync('src/scripts/'+file+'.js','utf8'));
  run('S.sheet={id:"as",c:"noir",s:39};');
  for(const [pack,second,prix,nom] of [
    ['oslo-as','as',799,'Trio Oslo + 2 AS'],
    ['oslo-mixte','opus',749,'Trio Oslo + AS + Opus']
  ]){
    ctx.pack=pack;
    run('S.packMode=pack;S.cart=[{id:"oslo",c:"noir",s:36,q:1}]');
    for(const step of [2,3]){
      const fiche=run('sheetHTML()');
      const offre=fiche.match(/<div class="sheet-offer">([\s\S]*?)<\/div>/)[1];
      assert.ok(offre.includes(nom));
      assert.ok(offre.includes('<strong>'+prix+' DH</strong>'));
      assert.ok(offre.includes('Livraison offerte au Maroc.'));
      assert.doesNotMatch(offre,/Ou composez|Le trio Black Friday · AS/);
      assert.ok(fiche.includes('paire '+step+'/3'));
      ctx.second=second;
      if(step===2)run('S.cart.push({id:second,c:second==="as"?"camel":"beige",s:39,q:1})');
    }
  }
  run('S.packMode=null');
  assert.match(run('sheetHTML()'),/Le trio Black Friday · AS by BENKA/);
});

test('les liens directs Oslo gardent le coloris composé et les trois vraies vues de chaque variante',()=>{
  const {ctx,run}=storefront();
  const events=fs.readFileSync('src/scripts/14-evenements.js','utf8');
  run(events.slice(events.indexOf('function depuisLien(){'),events.indexOf('/* Nos propres')));
  const oslo=run('prod("oslo")');
  for(const c of oslo.colors){
    ctx.location.hash='#oslo-'+c;
    assert.equal(run('depuisLien().c'),c);
    ctx.couleur=c;
    const gallery=run('galerie(prod("oslo"),couleur)');
    const files=[...gallery.matchAll(/src="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(run('productCard(prod("oslo"),couleur,0)').match(/src="([^"]+)"/)[1],files[0]);
    assert.deepEqual(files,['','-2','-3'].map(view=>'assets/oslo/'+c+view+'.jpg'));
    for(const file of files)assert.ok(fs.existsSync(file),file);
    const sets=[...gallery.matchAll(/srcset="([^"]+)"/g)].flatMap(m=>m[1].split(',').map(item=>item.split(' ')[0]));
    assert.equal(sets.length,9);
    for(const file of sets)assert.ok(fs.existsSync(file),file);
  }
  ctx.location.pathname='/';ctx.location.hash='#oslo-bleu-marine';ctx.location.search='?source=fiche';
  ctx.location.replace=href=>ctx.redirect=href;
  run(fs.readFileSync('src/scripts/00b-pages.js','utf8'));
  assert.equal(ctx.redirect,'/collection/?source=fiche#oslo-bleu-marine');
});

test('la fiche guide vers les pointures disponibles puis le réassort quand le coloris est épuisé',()=>{
  const {run}=storefront();
  run('const oslo=prod("oslo"); appliquerCatalogueServeur({prices:{oslo:299},stock:{oslo:oslo.stock}}); S.sheet={id:"oslo",c:"noir",s:null}');
  let html=run('sheetHTML()');
  assert.match(html,/data-act="choose-size" aria-controls="product-sizes"/);
  assert.doesNotMatch(html,/data-act="add"/);
  run('S.sheet.s=38');
  html=run('sheetHTML()');
  assert.match(html,/Ajouter au panier — 299 DH/);
  run('S.ov.stock.oslo.noir=[0,0,0,0,0]');
  html=run('sheetHTML()');
  assert.match(html,/data-act="show-restock"/);
  assert.match(html,/class="reassort-details"/);
  assert.doesNotMatch(html,/data-act="add"/);
});

test('les exports de la collection conservent les références et distinguent les deux teintes tabac',()=>{
  const page=fs.readFileSync('collection/index.html','utf8');
  const feed=fs.readFileSync('flux-meta.csv','utf8').split('\n');
  const schema=JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  for(const [id,nom,teinte] of [['oslo','Oslo','Tabac cognac'],['opus','Opus','Tabac']]){
    const ref=id+'-tabac';
    assert.ok(page.includes('<span id="'+ref+'">'+teinte+'</span>'));
    assert.ok(JSON.stringify(schema).includes(JSON.stringify(teinte)));
    const row=feed.find(line=>line.startsWith(ref+','));
    assert.ok(row.startsWith(ref+','+nom+' — '+teinte+','));
    assert.ok(row.includes('/collection/#'+ref+','));
    assert.ok(row.includes(','+teinte+','+id+','));
  }
});
