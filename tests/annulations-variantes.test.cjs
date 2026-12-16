const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Exécuter les deux scripts dans le même contexte, comme dans Apps Script.
// Les seules entrées sont des commandes fictives, sans appel à Google Sheets.
const app = vm.createContext({});
for (const file of ['tableur.gs', 'annulations.gs']) {
  vm.runInContext(fs.readFileSync('integrations/' + file, 'utf8'), app, {filename:file});
}

function commande(...items) {
  app.synthetic = JSON.stringify({
    customer:{name:'Test',phone:'0000000000',addr:'Test',city:'Test',email:'test@example.invalid'},
    items
  });
  const result = vm.runInContext('construireCommande(JSON.parse(synthetic))', app);
  assert.ok(result.commande, result.erreur);
  const {articles, paires, lignes} = result.commande;
  return [articles, paires, lignes.map(l => [l.modele,l.coloris,l.pointure,l.q])];
}

function restitution(texte, nombre, details) {
  app.inputs = JSON.stringify([texte,nombre,details]);
  return structuredClone(vm.runInContext('pairesAnnulation_(...JSON.parse(inputs))', app));
}

test('les 100 variantes commandables reviennent dans leurs modèle, coloris et pointure exacts',()=>{
  let count = 0;
  for (const [id,modele] of Object.entries(app.CATALOGUE)) {
    for (const cle of modele.coloris) {
      for (const pointure of modele.pointures || app.POINTURES) {
        const input = commande({id,colorKey:cle,size:pointure,q:1});
        assert.deepEqual(restitution(...input), [{id,cle,pointure,q:1}], input[0]);
        count++;
      }
    }
  }
  assert.equal(count,100);
});

test('un trio mixte conserve les variantes même si les lignes Articles ont été triées',()=>{
  const [texte,nombre,details] = commande(
    {id:'oslo',colorKey:'tabac',size:36,q:1},
    {id:'opus',colorKey:'taupe',size:41,q:1},
    {id:'as',colorKey:'cognac',size:37,q:1}
  );
  const attendu = [
    {id:'as',cle:'cognac',pointure:37,q:1},
    {id:'opus',cle:'taupe',pointure:41,q:1},
    {id:'oslo',cle:'tabac',pointure:36,q:1}
  ];
  assert.deepEqual(restitution(texte,nombre,details.reverse()),attendu);
  // doPost conserve la commande si l'écriture dans Articles échoue.
  assert.deepEqual(restitution(texte,nombre,[]),attendu);
});

test('les lignes scindées par les arrondis des trios AS et Oslo restituent trois paires une seule fois',()=>{
  for (const id of ['as','oslo']) {
    const [texte,nombre,details] = commande({id,colorKey:'noir',size:38,q:3});
    assert.equal(details.length,2);
    assert.deepEqual(restitution(texte,nombre,details),[{id,cle:'noir',pointure:38,q:3}]);
  }
});

test('les 27 compositions ordonnées de trois paires conservent leurs quantités, avec ou sans remise',()=>{
  const modeles=['as','opus','oslo'];
  for (const a of modeles) for (const b of modeles) for (const c of modeles) {
    const ids=[a,b,c];
    const input=commande(...ids.map(id=>({id,colorKey:'noir',size:39,q:1})));
    const attendu=modeles.filter(id=>ids.includes(id)).map(id=>({
      id,cle:'noir',pointure:39,q:ids.filter(x=>x===id).length
    }));
    assert.deepEqual(restitution(...input),attendu,input[0]);
  }
});

test('deux lignes identiques se cumulent sans fusionner les autres modèles ou pointures',()=>{
  const paire={id:'as',colorKey:'noir',size:38,q:1};
  const input=commande(paire,{...paire,size:39},{...paire,id:'oslo'},{...paire,q:2});
  assert.deepEqual(restitution(...input),[
    {id:'as',cle:'noir',pointure:38,q:3},
    {id:'as',cle:'noir',pointure:39,q:1},
    {id:'oslo',cle:'noir',pointure:38,q:1}
  ]);
});

test('référence, pointure ou quantité invalide dans Commandes : aucun retour partiel',()=>{
  const valide='1 × Opus Noir — pointure 39';
  for (const [texte,nombre] of [
    [valide,2], [valide,0], ['',1],
    ['1 × Modèle inconnu Noir — pointure 39',1],
    ['1 × AS by BENKA Beige — pointure 39',1],
    ['1 × Oslo Noir — pointure 41',1],
    ['1 × Opus Noir — pointure 36',1],
    [valide+' | ligne illisible',1],
    [valide+' | 0 × Oslo Noir — pointure 38',1]
  ]) assert.throws(()=>restitution(texte,nombre,[]),texte);
});

test('un détail présent mais incomplet ou contradictoire bloque la restitution, même à total identique',()=>{
  const [texte,nombre] = commande({id:'oslo',colorKey:'bleu-marine',size:36,q:2});
  for (const detail of [
    ['Oslo','Bleu marine',36,1],
    ['Oslo','Bleu marine',37,2],
    ['Oslo','Noir',36,2],
    ['Inconnu','Bleu marine',36,2],
    ['Oslo','Inconnu',36,2]
  ]) assert.throws(()=>restitution(texte,nombre,[detail]),detail.join(' '));
});
