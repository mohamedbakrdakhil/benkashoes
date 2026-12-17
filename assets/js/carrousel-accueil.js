(() => {
  const carousel = document.getElementById('home-carousel');
  if (!carousel) return;
  const track = carousel.querySelector('[data-carousel-track]');
  const controls = carousel.querySelector('[data-carousel-controls]');
  const current = carousel.querySelector('[data-carousel-current]');
  const playback = carousel.querySelector('[data-carousel-playback]');
  const previous = carousel.querySelector('[data-carousel-prev]');
  const next = carousel.querySelector('[data-carousel-next]');
  const thumbnails = controls.querySelectorAll('[data-carousel-to]');
  const slides = Array.from(track.querySelectorAll('[data-carousel-slide]'));
  if (slides.length < 2) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = -1;
  let target = null;
  let playing = Boolean(playback) && !reducedMotion.matches;
  let onScreen = !window.IntersectionObserver;
  let pointerHeld = false;
  let hovering = false;
  let timer;

  function schedule() {
    window.clearTimeout(timer);
    if (!playing || !onScreen || document.hidden || pointerHeld || hovering) return;
    timer = window.setTimeout(() => move(1), 5000);
  }

  function setPlayback(enabled) {
    playing = enabled;
    const label = enabled ? 'Mettre le diaporama en pause' : 'Lancer le diaporama';
    playback.setAttribute('aria-label', label);
    playback.title = label;
    playback.toggleAttribute('data-paused', !enabled);
    current.parentElement.setAttribute('aria-live', enabled ? 'off' : 'polite');
    schedule();
  }

  function sync() {
    const width = track.clientWidth;
    if (!width) return;
    // Chaque photo occupe une largeur de piste. Safari peut dépasser les
    // extrémités pendant un geste élastique.
    const position = track.scrollLeft / width;
    const index = Math.max(0, Math.min(slides.length - 1, Math.round(position)));
    if (index !== visible) {
      visible = index;
      current.textContent = String(index + 1).padStart(2, '0');
      slides.forEach((slide, i) => { slide.inert = i !== index; });
      thumbnails.forEach(button => {
        button.setAttribute('aria-pressed', String(Number(button.dataset.carouselTo) === index));
      });
    }
    if (target === index && Math.abs(track.scrollLeft - index * width) < 2) target = null;
  }

  // Activer l’aimantation dès le premier geste ou le premier changement de vue.
  // La largeur initiale de la piste peut encore varier sur Safari.
  function enableSnap() {
    track.setAttribute('data-snap', '');
  }
  function goTo(index) {
    enableSnap();
    target = (index + slides.length) % slides.length;
    const wrap = Math.abs(target - visible) > 1;
    if (wrap && !reducedMotion.matches && track.animate) {
      track.animate([{opacity: .4}, {opacity: 1}], {duration: 320, easing: 'ease-out'});
    }
    track.scrollTo({
      left: target * track.clientWidth,
      behavior: reducedMotion.matches || wrap ? 'instant' : 'smooth'
    });
    sync();
    schedule();
  }

  // Une seconde pression pendant l'animation part de la photo demandée.
  const move = step => goTo((target ?? visible) + step);
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  thumbnails.forEach(button => {
    button.addEventListener('click', () => goTo(Number(button.dataset.carouselTo)));
  });

  function navigateWithKeyboard(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    switch (event.key) {
      case 'ArrowLeft': move(-1); break;
      case 'ArrowRight': move(1); break;
      case 'Home': goTo(0); break;
      case 'End': goTo(slides.length - 1); break;
      default: return;
    }
    event.preventDefault();
  }
  track.addEventListener('keydown', navigateWithKeyboard);
  controls.addEventListener('keydown', navigateWithKeyboard);

  track.addEventListener('pointerdown', () => {
    enableSnap();
    target = null;
    pointerHeld = true;
    schedule();
  }, {passive: true});
  function releasePointer() {
    if (!pointerHeld) return;
    pointerHeld = false;
    schedule();
  }
  window.addEventListener('pointerup', releasePointer, {passive: true});
  window.addEventListener('pointercancel', releasePointer, {passive: true});
  track.addEventListener('wheel', () => { enableSnap(); target = null; schedule(); }, {passive: true});
  track.addEventListener('scroll', sync, {passive: true});
  window.addEventListener('resize', sync);
  sync();
  controls.hidden = false;
  if (!playback) return;

  playback.addEventListener('click', () => setPlayback(!playing));
  carousel.addEventListener('focusin', event => {
    if (event.target !== playback && event.target.matches(':focus-visible')) setPlayback(false);
  });
  track.addEventListener('pointerenter', event => {
    hovering = event.pointerType === 'mouse';
    schedule();
  });
  track.addEventListener('pointerleave', () => { hovering = false; schedule(); });
  document.addEventListener('visibilitychange', () => {
    pointerHeld = false;
    schedule();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) setPlayback(false);
  });
  if (window.IntersectionObserver) {
    const observer = new window.IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting && entry.intersectionRatio >= .15;
      schedule();
    }, {threshold: .15});
    observer.observe(track);
  }
  playback.hidden = false;
  setPlayback(playing);
})();
