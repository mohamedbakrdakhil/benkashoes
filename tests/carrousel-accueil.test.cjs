const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('assets/js/carrousel-accueil.js', 'utf8');

function monter(reducedMotion = false) {
  const carousel = new EventTarget();
  const track = new EventTarget();
  track.setAttribute = (key, value) => { track[key] = value; };
  const previous = new EventTarget();
  const next = new EventTarget();
  const controls = new EventTarget();
  controls.hidden = true;
  const thumbnails = [0, 1, 2].map(index => Object.assign(new EventTarget(), {
    dataset: {carouselTo: String(index)},
    setAttribute(name, value) { this[name] = value; }
  }));
  controls.querySelectorAll = () => thumbnails;
  const attributes = {setAttribute(name, value) { this[name] = value; }};
  const playback = Object.assign(new EventTarget(), attributes, {
    toggleAttribute(name, enabled) { this[name] = enabled; }
  });
  const current = {textContent: '01', parentElement: {...attributes}};
  const slides = [{}, {}, {}];
  const requests = [];
  const window = new EventTarget();
  const elements = {track, controls, current, playback, prev: previous, next};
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
  return {carousel, track, controls, current, slides, thumbnails, previous, next, requests, window, scroll, key,
    playback, preference, document, advance, view};
}

test('les flèches enchaînent les pressions rapides et bouclent entre les extrémités', () => {
  const h = monter();
  assert.equal(h.controls.hidden, false);
  assert.equal(h.current.textContent, '01');
  h.next.dispatchEvent(new Event('click'));
  h.next.dispatchEvent(new Event('click'));
  assert.deepEqual(h.requests.map(r => r.left), [390, 780]);
  assert.equal(h.requests[0].behavior, 'smooth');
  h.scroll(780);
  assert.equal(h.current.textContent, '03');
  assert.deepEqual(h.slides.map(s => s.inert), [true, true, false]);
  h.next.dispatchEvent(new Event('click'));
  assert.equal(h.requests.at(-1).left, 0);
  h.scroll(0);
  h.previous.dispatchEvent(new Event('click'));
  assert.equal(h.requests.at(-1).left, 780);
});

test('le diaporama avance toutes les cinq secondes et revient au portrait', () => {
  const h = monter();
  h.advance(4999);
  assert.equal(h.requests.length, 0);
  for (const [ms, left] of [[1,390], [5000,780], [5000,0]]) {
    h.advance(ms);
    assert.equal(h.requests.at(-1).left, left);
    h.scroll(left);
  }
  h.playback.dispatchEvent(new Event('click'));
  h.advance(10000);
  assert.equal(h.requests.length, 3);
  assert.equal(h.current.parentElement['aria-live'], 'polite');
  h.playback.dispatchEvent(new Event('click'));
  h.advance(5000);
  assert.equal(h.requests.length, 4);
  assert.equal(h.current.parentElement['aria-live'], 'off');
});

test('le temps repart après chaque geste, un retour à l’onglet ou à la photo', () => {
  const h = monter();
  h.advance(4900);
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
  h.advance(4999);
  assert.equal(h.requests.length, 0);
  h.advance(1);
  assert.equal(h.requests.length, 1);
  h.track.dispatchEvent(Object.assign(new Event('pointerenter'), {pointerType: 'mouse'}));
  h.advance(6000);
  assert.equal(h.requests.length, 1);
  h.track.dispatchEvent(new Event('pointerleave'));
  h.advance(5000);
  assert.equal(h.requests.length, 2);
});

test('le réglage mouvement réduit et la navigation au clavier laissent la maîtrise aux visiteurs', () => {
  const h = monter(true);
  h.advance(10000);
  assert.equal(h.requests.length, 0);
  assert.equal(h.playback['data-paused'], true);
  h.playback.dispatchEvent(new Event('click'));
  h.advance(5000);
  assert.equal(h.requests[0].behavior, 'instant');
  h.carousel.matches = () => true;
  h.carousel.dispatchEvent(new Event('focusin'));
  h.advance(10000);
  assert.equal(h.requests.length, 1);
  assert.equal(h.playback['data-paused'], true);
  const normal = monter();
  normal.preference.matches = true;
  normal.preference.dispatchEvent(new Event('change'));
  normal.advance(6000);
  assert.equal(normal.requests.length, 0);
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
  assert.equal(h.current.textContent, '02');
  h.track.clientWidth = 200;
  h.track.scrollLeft = 400;
  h.window.dispatchEvent(new Event('resize'));
  assert.equal(h.current.textContent, '03');
  h.key('Home');
  h.key('End');
  assert.deepEqual(h.requests.slice(-2).map(r => r.left), [0, 400]);
  const count = h.requests.length;
  assert.equal(h.key('Tab'), false);
  assert.equal(h.key('ArrowLeft', {altKey: true}), false);
  assert.equal(h.requests.length, count);
});

test('les vignettes ouvrent leur photo et signalent la sélection après un geste', () => {
  const h = monter();
  const selection = () => h.thumbnails.map(button => button['aria-pressed']);
  assert.deepEqual(selection(), ['true', 'false', 'false']);
  h.thumbnails[2].dispatchEvent(new Event('click'));
  assert.equal(h.requests.at(-1).left, 780);
  h.scroll(780);
  assert.deepEqual(selection(), ['false', 'false', 'true']);
  h.scroll(390);
  assert.deepEqual(selection(), ['false', 'true', 'false']);
  assert.equal(h.key('ArrowRight', {}, h.carousel), false);
  assert.equal(h.key('ArrowRight', {}, h.controls), true);
  assert.equal(h.requests.at(-1).left, 780);
});

test('la piste attend un déplacement avant de demander l’alignement natif des photos', () => {
  for (const action of ['wheel','pointerdown','automatique']) {
    const h = monter();
    assert.equal(h.track['data-snap'],undefined);
    if (action === 'automatique') h.advance(5000);
    else h.track.dispatchEvent(new Event(action));
    assert.equal(h.track['data-snap'],'');
  }
});
