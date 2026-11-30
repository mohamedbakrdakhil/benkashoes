const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('src/scripts/22-ambiance-noel.js', 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));

function page({ saved = new Map(), denied = false, hash = '', hidden = false } = {}) {
  const tracks = [];
  const button = Object.assign(new EventTarget(), {
    hidden: true,
    lastElementChild: {},
    contains(node) { return node === this || node === this.lastElementChild; },
    setAttribute(name, value) { this[name] = value; }
  });
  const location = { hash };
  const document = Object.assign(new EventTarget(), { hidden, querySelector: () => button });
  const window = Object.assign(new EventTarget(), {
    Audio: class extends EventTarget {
      constructor() {
        super();
        Object.assign(this, { paused: true, currentTime: 0, readyState: 0, duration: 26, calls: 0, error: null });
        tracks.push(this);
      }
      async play() {
        this.calls++;
        if (denied) {
          denied = false;
          throw Object.assign(new Error(), { name: 'NotAllowedError' });
        }
        if (!this.readyState) {
          this.readyState = 1;
          this.dispatchEvent(new Event('loadedmetadata'));
        }
        this.paused = false;
      }
      pause() {
        if (this.paused) return;
        this.paused = true;
        this.dispatchEvent(new Event('pause'));
      }
      load() { this.error = null; this.readyState = 0; }
    }
  });
  vm.runInNewContext(source, {
    document, location, window,
    sessionStorage: { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) }
  });

  function gesture(type = 'click', target = document, key) {
    const event = new Event(type, { bubbles: true });
    Object.defineProperty(event, 'target', { value: target });
    if (key) Object.defineProperty(event, 'key', { value: key });
    document.dispatchEvent(event);
    if (type === 'click' && button.contains(target)) button.dispatchEvent(new Event('click'));
  }
  return { window, document, button, tracks, location, saved, gesture, click: () => gesture('click', button.lastElementChild) };
}

test('première visite autorisée : la piste de Noël démarre seule et la pause est réversible', async () => {
  const p = page();
  await tick();
  assert.equal(p.button.hidden, false);
  assert.equal(p.tracks.length, 1);
  const [track] = p.tracks;
  assert.equal(track.calls, 1);
  assert.equal(track.paused, false);
  assert.equal(track.loop, true);
  assert.equal(track.src, '/assets/audio/noel-a-fes.mp3');
  assert.ok(fs.existsSync('.' + track.src));
  assert.equal(p.button['aria-pressed'], 'true');

  track.currentTime = 7;
  p.click();
  assert.equal(track.paused, true);
  assert.equal(p.button['aria-pressed'], 'false');
  p.gesture();
  assert.equal(track.calls, 1);
  p.click();
  await tick();
  assert.equal(p.tracks.length, 1);
  assert.equal(track.currentTime, 7);
  assert.equal(track.paused, false);
});

for (const [type, key] of [['click'], ['touchend'], ['keydown', 'Enter']]) {
  test('démarrage refusé : le premier geste ' + type + ' relance la musique une seule fois', async () => {
    const p = page({ denied: true });
    await tick();
    const [track] = p.tracks;
    assert.equal(track.paused, true);
    assert.equal(track.calls, 1);
    assert.equal(p.button['aria-pressed'], 'false');

    p.gesture(type, p.document, key);
    assert.equal(track.calls, 2);
    // Un toucher est habituellement suivi d’un clic sur la même commande.
    p.gesture('click');
    await tick();
    assert.equal(track.calls, 2);
    assert.equal(track.paused, false);
    assert.equal(p.button['aria-pressed'], 'true');
  });
}

test('le bouton musique utilisé comme premier geste ne déclenche pas aussi une pause', async () => {
  const p = page({ denied: true });
  await tick();
  p.gesture('touchend', p.button.lastElementChild);
  p.click();
  await tick();
  assert.equal(p.tracks[0].calls, 2);
  assert.equal(p.tracks[0].paused, false);
});

test('les premières visites en arrière-plan et en administration restent silencieuses', async () => {
  for (const settings of [{ hidden: true }, { hash: '#admin' }]) {
    const p = page(settings);
    p.gesture();
    await tick();
    assert.ok(p.tracks.every(track => track.calls === 0));
    p.document.hidden = false;
    p.location.hash = '#packs';
    p.document.dispatchEvent(new Event('visibilitychange'));
    p.window.dispatchEvent(new Event('hashchange'));
    await tick();
    assert.equal(p.tracks[0].calls, 1);
    assert.equal(p.tracks[0].paused, false);
    p.document.hidden = true;
    p.document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(p.tracks[0].paused, true);
    p.location.hash = '#admin';
    p.document.hidden = false;
    p.document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(p.tracks[0].paused, true);
  }
});

test('navigation et cache du bouton retour honorent la position et la pause la plus récente', async () => {
  const a = page();
  await tick();
  a.tracks[0].currentTime = 11;
  a.window.dispatchEvent(new Event('pagehide'));
  const b = page({ saved: a.saved });
  await tick();
  assert.equal(b.tracks[0].currentTime, 11);
  b.tracks[0].currentTime = 18;
  b.click();
  b.window.dispatchEvent(new Event('pagehide'));
  a.document.dispatchEvent(new Event('visibilitychange'));
  a.window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  a.gesture();
  await tick();
  assert.equal(a.tracks[0].paused, true);
  assert.equal(a.tracks[0].currentTime, 18);
  const c = page({ saved: a.saved });
  c.gesture();
  await tick();
  assert.ok(c.tracks.every(track => track.calls === 0));
});

test('une ancienne visite sans lecture adopte le démarrage auto, une ancienne pause reste silencieuse', async () => {
  for (const position of [0, 7]) {
    const saved = new Map([['benka.noel.audio.v1', JSON.stringify({ enabled: false, position })]]);
    const p = page({ saved });
    await tick();
    p.gesture();
    await tick();
    if (position) assert.ok(p.tracks.every(track => track.calls === 0));
    else assert.equal(p.tracks[0].paused, false);
  }
});

test('une erreur de média indique la reprise manuelle et le bouton réessaie la piste', async () => {
  const p = page();
  await tick();
  const [track] = p.tracks;
  track.error = { code: 2 };
  track.paused = true;
  track.dispatchEvent(new Event('error'));
  track.dispatchEvent(new Event('pause'));
  assert.equal(p.button['aria-pressed'], 'false');
  assert.match(p.button['aria-label'], /Réessayer/);
  p.gesture();
  await tick();
  assert.equal(track.calls, 1);
  p.click();
  await tick();
  assert.equal(track.calls, 2);
  assert.equal(track.paused, false);
  assert.equal(track.error, null);
});
