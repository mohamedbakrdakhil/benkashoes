const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('src/scripts/02-catalogue.js','utf8');
const catalogue = vm.runInNewContext(source + '\n;({CATALOG, sizesOf, articleReference})');
const {CATALOG, sizesOf, articleReference} = catalogue;

// Ces affectations restent valables pour les étiquettes déjà imprimées.
const modelesImprimes = {opus:'4101', as:'4102', oslo:'4103'};
const teintesImprimees = {
  noir:'001', beige:'002', marron:'003', taupe:'004', tabac:'005', burgundy:'006',
  gris:'007', marine:'008', 'bleu-marine':'009', camel:'010', cognac:'011', chocolat:'012'
};

test('les références déjà imprimées gardent leur modèle et leur coloris', () => {
  for (const product of CATALOG) {
    for (const color of product.colors) {
      const model = modelesImprimes[product.id];
      const shade = teintesImprimees[color];
      if (model && shade) assert.equal(articleReference(product,color), model + '/' + shade);
    }
    assert.equal(articleReference(product, 'inconnu'), null);
    assert.equal(articleReference(product, product.colors[0], 99), null);
  }
});

test('chaque article et chaque pointure ont un seul code et une étiquette scannable', () => {
  const references = new Set();
  for (const product of CATALOG) {
    for (const color of product.colors) {
      for (const size of [null, ...sizesOf(product)]) {
        const ref = articleReference(product, color, size);
        assert.match(ref, size === null ? /^\d{4}\/\d{3}$/ : /^\d{4}\/\d{3}\/\d{2}$/);
        assert.equal(references.has(ref), false, 'Référence en double : ' + ref);
        references.add(ref);
        const file = 'assets/references/' + ref.replaceAll('/', '-') + '.svg';
        assert.ok(fs.existsSync(file), 'Code-barres manquant : ' + file);
      }
    }
  }
});
