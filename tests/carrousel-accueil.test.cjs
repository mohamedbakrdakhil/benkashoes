const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('assets/js/carrousel-accueil.js', 'utf8');

function monter(reducedMotion = false) {
  const carousel = new EventTarget();
  const track = new EventTarget();
  track.setAttribute = (key, value) => { track[key] = value; };
  track.toggleAttribute = (key, enabled) => { track[key] = enabled; };
  const controls = new EventTarget();
  controls.hidden = true;
  const dots = [0, 1, 2].map(index => Object.assign(new EventTarget(), {
    dataset: {carouselTo: String(index)},
    setAttribute(name, value) { this[name] = value; }
  }));
  controls.querySelectorAll = () => dots;
  const current = {textContent: '', setAttribute(name, value) { this[name] = value; }};
  const slides = ['Portrait', 'Opus Gris', 'Opus Burgundy'].map(label => ({
    getAttribute: name => name === 'aria-label' ? label : null
  }));
  const requests = [];
  const window = new EventTarget();
  const elements = {track, controls, current};
  carousel.querySelector = selector => elements[selector.slice('[data-carousel-'.length, -1)];
  track.querySelectorAll = () => slides;
  track.clientWidth = 390;
  track.scrollLeft = 0;
  track.scrollTo = options => { requests.push(options); };
  const preference = Object.assign(new EventTarget(), {matches: reducedMotion});
  const document = Object.assign(new EventTarget(), {getElementById: () => carousel, hidden: false});
  window.matchMedia = () => preference;
  let clock = 0;
  let timer;
  window.setTimeout = (fn, ms) => { timer = {fn, due: clock + ms}; return timer; };
  window.clearTimeout = handle => { if (timer === handle) timer = null; };
  function advance(ms) {
    const end = clock + ms;
    while (timer && timer.due <= end) {
      clock = timer.due;
      const fn = timer.fn;
      timer = null;
      fn();
    }
    clock = end;
  }
  let intersection;
  window.IntersectionObserver = class {
    constructor(callback) { intersection = callback; }
    observe(element) { assert.equal(element, track); }
  };
  const view = visible => intersection([{isIntersecting: visible, intersectionRatio: visible ? 1 : 0}]);
  vm.runInNewContext(source, {document, window});
  view(true);
  function scroll(left) {
    track.scrollLeft = left;
    track.dispatchEvent(new Event('scroll'));
  }
  function key(value, modifiers, target = track) {
    const event = Object.assign(new Event('keydown', {cancelable: true}), {key: value}, modifiers);
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }
  return {carousel, track, controls, current, slides, dots, requests, window, scroll, key,
    preference, document, advance, view};
}

test('les touches du clavier enchaînent les pressions rapides et bouclent entre les extrémités', () => {
  const h = monter();
  assert.equal(h.controls.hidden, false);
  assert.equal(h.current.textContent, 'Portrait');
  h.key('ArrowRight');
  h.key('ArrowRight');
  assert.deepEqual(h.requests.map(r => r.left), [390, 780]);
  assert.equal(h.requests[0].behavior, 'smooth');
  h.scroll(780);
  assert.equal(h.current.textContent, 'Opus Burgundy');
  assert.deepEqual(h.slides.map(s => s.inert), [true, true, false]);
  h.key('ArrowRight');
  assert.equal(h.requests.at(-1).left, 0);
  h.scroll(0);
  h.key('ArrowLeft');
  assert.equal(h.requests.at(-1).left, 780);
});

test('l’accueil ne présente plus de bouton de lecture ou de pause', () => {
  const home = fs.readFileSync('src/pages/home.html', 'utf8');
  assert.doesNotMatch(home, /data-carousel-playback|edition-play|diaporama en pause/);
  assert.equal((home.match(/data-carousel-to=/g) || []).length, 3);
});

test('la navigation visible se limite aux trois pastilles, sans compteur ni flèches', () => {
  const home = fs.readFileSync('src/pages/home.html', 'utf8');
  const controls = home.match(/<div class="edition-controls"[\s\S]*?<\/div>/)[0];
  assert.doesNotMatch(controls, /edition-counter|edition-steps|data-carousel-(next|prev)|<svg/);
  assert.equal(controls.replace(/<[^>]+>/g, '').trim(), '');
  assert.deepEqual([...controls.matchAll(/data-carousel-to="(\d+)"/g)].map(m => m[1]), ['0','1','2']);
  assert.match(controls, /class="sr-only" data-carousel-current/);
  assert.equal((controls.match(/aria-pressed="true"/g) || []).length, 1);
});

test('le diaporama boucle toutes les 2,5 secondes, même sous le pointeur', () => {
  const h = monter();
  h.track.dispatchEvent(Object.assign(new Event('pointerenter'), {pointerType: 'mouse'}));
  for (const [i, left] of [390, 780, 0, 390, 780, 0].entries()) {
    h.advance(2499);
    assert.equal(h.requests.length, i);
    h.advance(1);
    assert.equal(h.requests.length, i + 1);
    assert.equal(h.requests.at(-1).left, left);
    h.scroll(left);
  }
  assert.equal(h.current['aria-live'], 'off');
});

test('le temps repart après chaque geste, un retour à l’onglet ou à la photo', () => {
  const h = monter();
  h.advance(2400);
  h.track.dispatchEvent(new Event('pointerdown'));
  h.advance(6000);
  assert.equal(h.requests.length, 0);
  h.window.dispatchEvent(new Event('pointercancel'));
  h.view(false);
  h.advance(12000);
  assert.equal(h.requests.length, 0);
  h.view(true);
  h.document.hidden = true;
  h.document.dispatchEvent(new Event('visibilitychange'));
  h.advance(12000);
  assert.equal(h.requests.length, 0);
  h.document.hidden = false;
  h.document.dispatchEvent(new Event('visibilitychange'));
  h.advance(2499);
  assert.equal(h.requests.length, 0);
  h.advance(1);
  assert.equal(h.requests.length, 1);
  h.scroll(390);
  h.advance(2300);
  h.key('ArrowRight');
  h.scroll(780);
  h.advance(2499);
  assert.equal(h.requests.length, 2);
  h.advance(1);
  assert.equal(h.requests.at(-1).left, 0);
});

test('la navigation au clavier suspend la boucle jusqu’à la sortie du carrousel', () => {
  const h = monter();
  h.carousel.matches = () => true;
  h.carousel.dispatchEvent(new Event('focusin'));
  h.advance(7500);
  assert.equal(h.requests.length, 0);
  assert.equal(h.current['aria-live'], 'polite');
  h.carousel.dispatchEvent(new Event('focusout'));
  h.advance(2500);
  assert.equal(h.requests.length, 1);
  assert.equal(h.current['aria-live'], 'off');
});

test('le réglage de mouvement réduit reste prioritaire et réversible', () => {
  const h = monter(true);
  h.advance(7500);
  assert.equal(h.requests.length, 0);
  h.key('ArrowRight');
  assert.equal(h.requests[0].behavior, 'instant');
  h.scroll(390);
  h.preference.matches = false;
  h.preference.dispatchEvent(new Event('change'));
  h.advance(2500);
  assert.equal(h.requests.at(-1).left, 780);
  h.preference.matches = true;
  h.preference.dispatchEvent(new Event('change'));
  h.advance(7500);
  assert.equal(h.requests.length, 2);
});

test('le geste manuel, les touches et le redimensionnement suivent la photo visible', () => {
  const h = monter(true);
  assert.equal(h.key('ArrowRight'), true);
  assert.equal(h.requests.at(-1).behavior, 'instant');
  h.track.dispatchEvent(new Event('pointerdown'));
  h.scroll(0);
  h.key('ArrowRight');
  assert.equal(h.requests.at(-1).left, 390);
  h.scroll(389);
  assert.equal(h.current.textContent, 'Opus Gris');
  h.track.clientWidth = 200;
  h.track.scrollLeft = 400;
  h.window.dispatchEvent(new Event('resize'));
  assert.equal(h.current.textContent, 'Opus Burgundy');
  h.key('Home');
  h.key('End');
  assert.deepEqual(h.requests.slice(-2).map(r => r.left), [0, 400]);
  const count = h.requests.length;
  assert.equal(h.key('Tab'), false);
  assert.equal(h.key('ArrowLeft', {altKey: true}), false);
  assert.equal(h.requests.length, count);
});

test('les pastilles ouvrent leur photo et signalent la sélection après un geste', () => {
  const h = monter();
  const selection = () => h.dots.map(button => button['aria-pressed']);
  assert.deepEqual(selection(), ['true', 'false', 'false']);
  h.dots[2].dispatchEvent(new Event('click'));
  assert.equal(h.requests.at(-1).left, 780);
  h.scroll(780);
  assert.deepEqual(selection(), ['false', 'false', 'true']);
  h.scroll(390);
  assert.deepEqual(selection(), ['false', 'true', 'false']);
  assert.equal(h.key('ArrowRight', {}, h.carousel), false);
  assert.equal(h.key('ArrowRight', {}, h.controls), true);
  assert.equal(h.requests.at(-1).left, 780);
});

test('le lien produit s’efface pendant la traversée des pastilles et revient au repos', () => {
  const h = monter();
  assert.equal(h.track['data-sliding'], false);
  h.scroll(180);
  assert.equal(h.track['data-sliding'], true);
  h.scroll(310);
  assert.equal(h.track['data-sliding'], true);
  h.scroll(390);
  assert.equal(h.track['data-sliding'], false);
});

test('la piste attend un déplacement avant de demander l’alignement natif des photos', () => {
  for (const action of ['wheel','pointerdown','automatique']) {
    const h = monter();
    assert.equal(h.track['data-snap'],undefined);
    if (action === 'automatique') h.advance(2500);
    else h.track.dispatchEvent(new Event(action));
    assert.equal(h.track['data-snap'],'');
  }
});
