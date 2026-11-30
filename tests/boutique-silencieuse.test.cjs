const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('les pages et leurs scripts actifs ne proposent ni ne lancent de musique de fond', () => {
  const ambient = /data-noel-audio|benka\.noel\.audio|noel-a-fes\.mp3|<audio\b/i;
  for (const root of ['.', 'public']) {
    for (const route of ['', 'collection', 'showroom', 'maison', 'aide']) {
      const html = fs.readFileSync(path.join(root, route, 'index.html'), 'utf8');
      assert.doesNotMatch(html, ambient);
      for (const [, src] of html.matchAll(/<script\b[^>]*\bsrc="(\/assets\/[^"]+)"/g)) {
        const file = new URL(src, 'https://www.benkashoes.ma').pathname;
        assert.doesNotMatch(fs.readFileSync(path.join(root, file), 'utf8'), ambient);
      }
    }
    assert.equal(fs.existsSync(path.join(root, 'assets/audio/noel-a-fes.mp3')), false);
  }
});
