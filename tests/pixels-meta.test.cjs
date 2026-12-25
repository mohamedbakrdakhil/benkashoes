const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ids = ['2324082461765253', '1500315425356970'];
const source = fs.readFileSync('src/scripts/00-mesure.js', 'utf8');

test('les deux pixels partagent un chargement, une vue et la clé de chaque achat', () => {
  const scripts = [];
  const context = vm.createContext({
    URL, location: new URL('https://example.invalid/'),
    localStorage: {getItem: () => JSON.stringify({choix:'oui',t:Date.now()})},
    document: {createElement: () => ({}), head: {appendChild: el => scripts.push(el)}}
  });
  vm.runInContext('window = globalThis', context);
  vm.runInContext(source, context);
  vm.runInContext("mesure('Purchase',{value:279,currency:'MAD'},'commande-simulee')", context);
  const calls = Array.from(context.fbq.queue, args => Array.from(args));
  assert.deepEqual(scripts.filter(el=>el.src.includes('facebook.net')).map(el=>el.src), ['https://connect.facebook.net/en_US/fbevents.js']);
  assert.deepEqual(calls.slice(0,3), [['init', ids[0]], ['init', ids[1]], ['track','PageView']]);
  assert.equal(calls.length, 4);
  assert.deepEqual(calls[3].slice(0,2), ['track','Purchase']);
  assert.equal(calls[3][3].eventID, 'commande-simulee');
  scripts[0].onerror();
  vm.runInContext("mesure('AddToCart',{})", context);
  assert.equal(context.fbq.queue.length, 0);
});

test('aucune page ne transmet de vue sans JavaScript et sans consentement vérifiable', () => {
  for (const root of ['.', 'public']) {
    for (const route of ['', 'collection', 'showroom', 'maison', 'aide', 'confidentialite']) {
      const html = fs.readFileSync(path.join(root, route, 'index.html'), 'utf8');
      const srcs = html => [...html.matchAll(/<img\b[^>]*\bsrc="(https:\/\/www\.facebook\.com\/tr[^"]*)"/g)].map(m => m[1]);
      const fallback = [...html.matchAll(/<noscript>([\s\S]*?)<\/noscript>/g)].flatMap(m => srcs(m[1]));
      assert.deepEqual(fallback, [], route);
      assert.deepEqual(srcs(html), fallback, route);
      assert.match(html, /script-src [^;]*https:\/\/connect\.facebook\.net/);
      assert.match(html, /img-src [^;]*https:\/\/www\.facebook\.com/);
    }
  }
});
