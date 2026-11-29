const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('assets/js/carrousel-accueil.js', 'utf8');

function monter(reducedMotion = false) {
  const carousel = new EventTarget();
  const track = new EventTarget();
  const previous = new EventTarget();
  const next = new EventTarget();
  const controls = new EventTarget();
  controls.hidden = true;
  const thumbnails = [0, 1, 2].map(index => Object.assign(new EventTarget(), {
    dataset: {carouselTo: String(index)},
    setAttribute(name, value) { this[name] = value; }
  }));
  controls.querySelectorAll = () => thumbnails;
  const current = {textContent: '01'};
  const slides = [{}, {}, {}];
  const requests = [];
  const window = new EventTarget();
  const elements = {track, controls, current, prev: previous, next};
  carousel.querySelector = selector => elements[selector.slice('[data-carousel-'.length, -1)];
  track.querySelectorAll = () => slides;
  track.clientWidth = 390;
  track.scrollLeft = 0;
  track.scrollTo = options => { requests.push(options); };
  window.matchMedia = () => ({matches: reducedMotion});
  vm.runInNewContext(source, {document: {getElementById: () => carousel}, window});
  function scroll(left) {
    track.scrollLeft = left;
    track.dispatchEvent(new Event('scroll'));
  }
  function key(value, modifiers, target = track) {
    const event = Object.assign(new Event('keydown', {cancelable: true}), {key: value}, modifiers);
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }
  return {carousel, track, controls, current, slides, thumbnails, previous, next, requests, window, scroll, key};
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
