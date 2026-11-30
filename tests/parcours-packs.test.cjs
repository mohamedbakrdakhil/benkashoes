const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const pricing=fs.readFileSync('src/scripts/02b-black-friday-prix.js','utf8');
const source=fs.readFileSync('src/scripts/19-parcours-packs.js','utf8');
function env(cart=[]){const calls=[];const c=vm.createContext({S:{cart},toast() {},draw:()=>calls.push('draw'),document:{querySelector:()=>null},location:{assign:url=>calls.push(url)},MOTION:false});vm.runInContext(pricing,c);vm.runInContext(source,c);return {c,calls};}
test('le guide compte les quantités et ne promet pas de deuxième pack pour six paires',()=>{
 const {c}=env();for(const [q,complete,over] of [[0,false,false],[1,false,false],[2,false,false],[3,true,false],[4,false,true],[6,false,true]]){
  c.items=[{id:'as',q}];const p=vm.runInContext('packProgress(items)',c);assert.equal(p.count,q);assert.equal(p.complete,complete);assert.equal(p.over,over);assert.equal(p.missing,Math.max(0,3-q));
 }
});
test('commencer un trio conserve les paires déjà choisies et ne change pas leur prix',()=>{
 const cart=[{id:'opus',c:'tabac',s:37,q:1}],{c,calls}=env(cart);vm.runInContext("startPack('mixte')",c);assert.equal(c.S.packMode,'mixte');assert.deepEqual(cart,[{id:'opus',c:'tabac',s:37,q:1}]);assert.deepEqual(calls,['draw','/collection/#as-by-benka']);
});
test('un panier complet est ouvert pour révision, sans ajouter de quatrième paire',()=>{
 const {c,calls}=env([{id:'as',c:'camel',s:37,q:3}]);vm.runInContext("startPack('opus')",c);assert.equal(c.S.panel,'cart');assert.equal(c.S.step,1);assert.equal(c.S.cart[0].q,3);assert.deepEqual(calls,['draw']);
});
test('le trio mixte propose le modèle encore absent',()=>{
 const {c}=env();assert.equal(vm.runInContext("packDestination('mixte',[{id:'as',q:1}])",c),'#modeles');assert.equal(vm.runInContext("packDestination('mixte',[{id:'opus',q:1}])",c),'#as-by-benka');assert.equal(vm.runInContext("packDestination('opus',[])",c),'#modeles');assert.equal(vm.runInContext("packDestination('as',[])",c),'#as-by-benka');
});
test('un mode de pack inconnu ne modifie pas la sélection',()=>{
 const {c,calls}=env([{id:'opus',q:2}]);vm.runInContext("startPack('six')",c);assert.equal(c.S.packMode,undefined);assert.equal(c.S.cart[0].q,2);assert.deepEqual(calls,[]);
});
test('dans la Collection, composer un trio ouvre les coloris et propose le modèle complémentaire après une première paire mixte',()=>{
  const {c, calls} = env();
  const section = {setAttribute(){}, focus(){}, scrollIntoView(){}};
  c.document.querySelector = selector => ['#modeles', '#as-by-benka'].includes(selector) ? section : null;
  c.location.hash = '#packs';
  vm.runInContext("startPack('mixte')", c);
  assert.equal(c.location.hash, '#as-by-benka');
  c.S.cart = [{id:'as', c:'camel', s:38, q:1}];
  c.S.panel = 'cart';
  c.fermerPanneau = () => { c.S.panel = null; };
  vm.runInContext('goPackCollection()', c);
  assert.equal(c.S.panel, null);
  assert.equal(c.location.hash, '#modeles');
  assert.equal(c.S.cart[0].q, 1);
  assert.deepEqual(calls, ['draw'], 'Les liens internes du guide conservent le panier sur la même page');
});
test('AS : filtrer une pointure montre uniquement les coloris disponibles et se réinitialise',()=>{
 const elements={'#as-grid':{innerHTML:''},'#as-size-filter':{},'#as-collection-count':{}};
 const c=vm.createContext({S:{sizeFilter:37},sizesOf:()=>[37,38],$:(s)=>elements[s],prod:()=>({id:'as',colors:['camel','noir']}),stockCol:(_,color,si)=>color==='camel'?1:si,productCard:(_,color)=>color});
 vm.runInContext(fs.readFileSync('src/scripts/06-collection.js','utf8'),c);c.productCard=(_,color)=>color;vm.runInContext("renderModelGrid('as')",c);assert.equal(elements['#as-grid'].innerHTML,'camel');assert.equal(elements['#as-collection-count'].textContent,'1 coloris en pointure 37');
 c.S.sizeFilter=38;vm.runInContext("renderModelGrid('as')",c);assert.equal(elements['#as-grid'].innerHTML,'camelnoir');c.S.sizeFilter=null;vm.runInContext("renderModelGrid('as')",c);assert.equal(elements['#as-size-filter'].value,'');
});

test('le guide Oslo propose uniquement les modèles restant dans le trio choisi',()=>{
  const {c}=env();
  const next=(pack,cart)=>{
    c.pack=pack;c.S.cart=cart;
    return Array.from(vm.runInContext('modelesRestants(pack,S.cart)',c),m=>m.id);
  };
  assert.deepEqual(next('oslo',[{id:'oslo',q:2}]),['oslo']);
  assert.deepEqual(next('oslo',[{id:'oslo',q:3}]),[]);
  assert.deepEqual(next('oslo',[{id:'as',q:1}]),[]);
  assert.deepEqual(next('oslo-as',[]),['oslo','as']);
  assert.deepEqual(next('oslo-as',[{id:'as',q:2}]),['oslo']);
  assert.deepEqual(next('oslo-as',[{id:'oslo',q:1}]),['as']);
  assert.deepEqual(next('oslo-as',[{id:'oslo',q:1},{id:'as',q:1}]),['as']);
  assert.deepEqual(next('oslo-mixte',[{id:'as',q:1},{id:'opus',q:1}]),['oslo']);
  assert.deepEqual(next('oslo-mixte',[{id:'as',q:1},{id:'oslo',q:1}]),['opus']);
  assert.deepEqual(next('oslo-as',[{id:'oslo',q:2}]),[]);
  assert.deepEqual(next('oslo-mixte',[{id:'as',q:2}]),[]);
  vm.runInContext("startPack('oslo-mixte')",c);
  assert.equal(c.S.panel,'cart');
  assert.deepEqual(c.S.cart,[{id:'as',q:2}]);
});
