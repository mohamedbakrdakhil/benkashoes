const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function vitrine(){
  const context = vm.createContext({
    location:{pathname:'/collection/', hash:''},
    document:{addEventListener(){}, querySelector(){return null;}},
    addEventListener(){}
  });
  for(const file of ['02-catalogue','04-outils','06-collection','14-evenements']){
    vm.runInContext(fs.readFileSync('src/scripts/'+file+'.js','utf8'),context);
  }
  return vm.runInContext('({CATALOG,SIZES,sizesOf,footRangeMM,pointurePourLongueur,trouverArticles,colorName,depuisLien,S,location})',context);
}

test('un modèle, un coloris et une pointure mènent à la bonne déclinaison, dans tout le catalogue',()=>{
  const {CATALOG,sizesOf,trouverArticles,colorName}=vitrine();
  for(const product of CATALOG){
    for(const color of product.colors){
      for(const size of sizesOf(product)){
        const words=[product.name,colorName(product,color),'pointure',size,'EU'];
        const matches=trouverArticles(words.join(' ').toUpperCase());
        assert.equal(matches.length,1,words.join(' '));
        assert.equal(matches[0].product,product);
        assert.equal(matches[0].color,color);
        assert.equal(matches[0].size,size);
      }
    }
  }
  assert.equal(trouverArticles('36').length,8);
  assert.equal(trouverArticles('41').length,12);
  assert.equal(trouverArticles('oslo 41').length,0);
  assert.equal(trouverArticles('Opus 36').length,0);
  assert.equal(trouverArticles('oslo noir 38 39').length,0);
  assert.equal(trouverArticles('Opus 38 bleu')[0].color,'marine');
  assert.equal(trouverArticles('38 Bordeaux').length,2);
  assert.equal(trouverArticles('38 Noires').length,3);
  assert.equal(trouverArticles('38 oslo cognac')[0].color,'tabac');
});

test('la fiche retrouvée par couleur conserve le stock réel de la pointure',()=>{
  const {trouverArticles,depuisLien,S,location}=vitrine();
  const item=trouverArticles('Opus marron taupe 38')[0];
  location.hash='#'+item.product.id+'-'+item.color+'/'+item.size;
  S.ov.stock.opus={taupe:[0,0,1,0,2]};
  assert.equal(depuisLien().s,null);
  S.ov.stock.opus.taupe[1]=2;
  assert.equal(depuisLien().s,38);
});

test('le guide Opus et AS couvre toutes les mesures du catalogue et s’arrête à ses limites',()=>{
  const {SIZES,footRangeMM,pointurePourLongueur}=vitrine();
  const aide=fs.readFileSync('aide/index.html','utf8');
  assert.equal((aide.match(/<tr data-eu=/g)||[]).length,SIZES.length);
  for(const size of SIZES){
    const [low,high]=footRangeMM(size);
    assert.ok(aide.includes('<tr data-eu="'+size+'"><th scope="row">'+size+'</th><td>'+low+' – '+high+'</td>'));
    for(let mm=low;mm<=high;mm++)assert.equal(pointurePourLongueur(' '+mm+' '),size);
  }
  for(const input of ['',null,'23.8','25,1','252mm',237,271,'238.5','+240','2e2']){
    assert.equal(pointurePourLongueur(input),null);
  }
});

test('les photos WebP de campagne et d’atelier concordent avec les largeurs annoncées et les deux publications',()=>{
  const pages=['index.html','maison/index.html'].map(file=>fs.readFileSync(file,'utf8')).join('\n');
  const srcsets=[...pages.matchAll(/<source type="image\/webp" [^>]*srcset="([^"]+)"[^>]*>/g)];
  assert.ok(srcsets.length>0);
  for(const [,set] of srcsets){
    let previous=0;
    for(const candidate of set.split(',')){
      const [url,width]=candidate.trim().split(/\s+/);
      if(!url.startsWith('/assets/atelier/')&&!url.startsWith('/assets/campagne/'))continue;
      const file=fs.readFileSync('.'+url);
      assert.ok(file.equals(fs.readFileSync('public'+url)),url);
      assert.equal(file.toString('ascii',8,12),'WEBP',url);
      const header=file.toString('ascii',12,16);
      let pixels;
      if(header==='VP8 ')pixels=file.readUInt16LE(26)&0x3fff;
      if(header==='VP8L')pixels=(file.readUInt16LE(21)&0x3fff)+1;
      if(header==='VP8X')pixels=file.readUIntLE(24,3)+1;
      assert.equal(pixels+'w',width,url);
      assert.ok(pixels>previous,url);
      previous=pixels;
    }
  }
});

test('une actualisation de stock respecte la photo agrandie et reprend à sa fermeture',()=>{
  let dialogue={dataset:{}},dessins=0;
  const context=vm.createContext({
    S:{panel:'sheet'},
    $:selector=>selector==='#overlays .photo-dialog[open]'?dialogue:null,
    draw(){dessins++;}
  });
  vm.runInContext(fs.readFileSync('src/scripts/08-panier.js','utf8'),context);
  context.afficherStockActuel();
  context.afficherStockActuel();
  assert.equal(dialogue.dataset.actualiserStock,'1');
  assert.equal(dessins,0);
  dialogue=null;
  context.afficherStockActuel();
  assert.equal(dessins,1);
});

test('chaque déclinaison AVIF de l’atelier possède le bon format et la même copie publique',()=>{
  const pages=['index.html','maison/index.html'].map(file=>fs.readFileSync(file,'utf8')).join('\n');
  const sets=[...pages.matchAll(/<source type="image\/avif" srcset="([^"]+)"[^>]*>/g)];
  assert.ok(sets.length>0);
  for(const [,set] of sets){
    for(const item of set.split(',')){
      const [url,descriptor]=item.trim().split(/\s+/);
      const file=fs.readFileSync('.'+url);
      assert.ok(file.equals(fs.readFileSync('public'+url)),url);
      assert.equal(file.toString('ascii',4,12),'ftypavif',url);
      const ispe=file.indexOf('ispe');
      assert.ok(ispe>0,url);
      assert.equal(file.readUInt32BE(ispe+8)+'w',descriptor,url);
    }
  }
});
