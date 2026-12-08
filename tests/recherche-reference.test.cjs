const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function boutique() {
  const location = {pathname:'/collection/', hash:''};
  const context = vm.createContext({
    location,
    document:{addEventListener(){}, querySelector(){return null;}},
    addEventListener(){}
  });
  for(const file of ['02-catalogue','04-outils','14-evenements']){
    vm.runInContext(fs.readFileSync('src/scripts/'+file+'.js','utf8'),context);
  }
  return vm.runInContext('({CATALOG,sizesOf,articleReference,trouverArticles,depuisLien,S,location})',context);
}

test('chaque référence imprimée donne un seul résultat avec le modèle, le coloris et la pointure correspondants',()=>{
  const {CATALOG,sizesOf,articleReference,trouverArticles} = boutique();
  for(const product of CATALOG){
    for(const color of product.colors){
      for(const size of [null,...sizesOf(product)]){
        const results = trouverArticles(articleReference(product,color,size));
        assert.equal(results.length,1);
        assert.equal(results[0].product,product);
        assert.equal(results[0].color,color);
        assert.equal(results[0].size,size);
      }
    }
  }
  assert.equal(trouverArticles('4101/001/36').length,0);
  assert.equal(trouverArticles('4101/001/380').length,0);
  assert.equal(trouverArticles('4101/999').length,0);
  assert.equal(trouverArticles('oslo cognac')[0].color,'tabac');
  assert.equal(trouverArticles('NOIRES').length,3);
});

test('la recherche par code présélectionne uniquement une pointure actuellement en stock',()=>{
  const {S,depuisLien,location} = boutique();
  location.hash='#oslo-bleu-marine/36';
  assert.equal(depuisLien().s,36);
  S.ov.stock.oslo={'bleu-marine':[0,5,5,5,5]};
  const fiche = depuisLien();
  assert.equal(fiche.id,'oslo');
  assert.equal(fiche.c,'bleu-marine');
  assert.equal(fiche.s,null);
  location.hash='#oslo-bleu-marine/41';
  assert.equal(depuisLien(),null);
});
