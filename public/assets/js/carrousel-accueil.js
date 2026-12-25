(() => {
  const carousel = document.getElementById('home-carousel');
  if (!carousel) return;
  const track = carousel.querySelector('[data-carousel-track]');
  const controls = carousel.querySelector('[data-carousel-controls]');
  const current = carousel.querySelector('[data-carousel-current]');
  const dots = controls.querySelectorAll('[data-carousel-to]');
  const slides = Array.from(track.querySelectorAll('[data-carousel-slide]'));
  if (slides.length < 2) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = -1;
  let target = null;
  let keyboardFocus = false;
  let onScreen = !window.IntersectionObserver;
  let pointerHeld = false;
  let timer;
  let sortie, entree;
  function terminerFondu() {
    track.toggleAttribute('data-fondu',false);
    sortie?.cancel();
    entree?.cancel();
    sortie = entree = null;
  }

  function schedule() {
    window.clearTimeout(timer);
    const manual = reducedMotion.matches || keyboardFocus;
    current.setAttribute('aria-live', manual ? 'polite' : 'off');
    if (manual || !onScreen || document.hidden || pointerHeld) return;
    timer = window.setTimeout(() => move(1), 2500);
  }

  function sync() {
    const width = track.clientWidth;
    if (!width) return;
    // Chaque photo occupe une largeur de piste. Safari peut dépasser les
    // extrémités pendant un geste élastique.
    const position = track.scrollLeft / width;
    const index = Math.max(0, Math.min(slides.length - 1, Math.round(position)));
    const aligned = Math.abs(track.scrollLeft - index * width) < 2;
    track.toggleAttribute('data-sliding', !aligned);
    if (index !== visible) {
      visible = index;
      current.textContent = slides[index].getAttribute('aria-label');
      slides.forEach((slide, i) => { slide.inert = i !== index; });
      dots.forEach(button => {
        button.setAttribute('aria-pressed', String(Number(button.dataset.carouselTo) === index));
      });
    }
    if (target === index && aligned) target = null;
  }

  // Activer l’aimantation dès le premier geste ou le premier changement de vue.
  // La largeur initiale de la piste peut encore varier sur Safari.
  function enableSnap() {
    track.setAttribute('data-snap', '');
  }
  function goTo(index) {
    enableSnap();
    target = (index + slides.length) % slides.length;
    const precedent = visible, suivant = target;
    const wrap = Math.abs(suivant - precedent) > 1;
    const photo = slides[suivant].querySelector?.('img');
    const fondu = !reducedMotion.matches && precedent >= 0 && precedent !== suivant &&
      photo?.naturalWidth && photo.animate && slides[precedent].animate &&
      Math.abs(track.scrollLeft - precedent * track.clientWidth) < 2;
    terminerFondu();
    // Ne pas laisser la piste réancrer le défilement à la photo sortante.
    if (fondu) track.toggleAttribute('data-fondu',true);
    track.scrollTo({
      left: suivant * track.clientWidth,
      behavior: reducedMotion.matches || wrap || fondu ? 'instant' : 'smooth'
    });
    sync();
    // Superposer brièvement le portrait sortant sans ajouter de doublon au DOM.
    // La piste reste native et le même fondu relie la dernière photo à la première.
    if (fondu && visible === suivant) {
      const decalage = 'translateX(' + (suivant - precedent) * 100 + '%)';
      sortie = slides[precedent].animate([
        {transform:decalage, zIndex:1, opacity:1},
        {transform:decalage, zIndex:1, opacity:0}
      ], {duration:560, easing:'cubic-bezier(.4,0,.2,1)'});
      sortie.onfinish = () => track.toggleAttribute('data-fondu',false);
      entree = photo.animate([{transform:'scale(1.028)'}, {transform:'scale(1)'}],
        {duration:1250, easing:'cubic-bezier(.22,.67,.37,1)'});
    } else track.toggleAttribute('data-fondu',false);
    schedule();
  }

  // Une seconde pression pendant l'animation part de la photo demandée.
  const move = step => goTo((target ?? visible) + step);
  dots.forEach(button => {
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
    terminerFondu();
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
  track.addEventListener('wheel', () => { terminerFondu(); enableSnap(); target = null; schedule(); }, {passive: true});
  track.addEventListener('scroll', sync, {passive: true});
  window.addEventListener('resize', () => { terminerFondu(); sync(); });
  sync();
  controls.hidden = false;

  // Le survol ne bloque pas la boucle. Le clavier garde la main tant
  // que le visiteur parcourt les liens et commandes du carrousel.
  carousel.addEventListener('focusin', event => {
    keyboardFocus = event.target.matches(':focus-visible');
    schedule();
  });
  carousel.addEventListener('focusout', () => {
    keyboardFocus = false;
    schedule();
  });
  document.addEventListener('visibilitychange', () => {
    pointerHeld = false;
    schedule();
  });
  reducedMotion.addEventListener('change', () => { terminerFondu(); schedule(); });
  if (window.IntersectionObserver) {
    const observer = new window.IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting && entry.intersectionRatio >= .15;
      schedule();
    }, {threshold: .15});
    observer.observe(track);
  }
  schedule();
})();
