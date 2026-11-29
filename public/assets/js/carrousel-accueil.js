(() => {
  const carousel = document.getElementById('home-carousel');
  if (!carousel) return;
  const track = carousel.querySelector('[data-carousel-track]');
  const controls = carousel.querySelector('[data-carousel-controls]');
  const current = carousel.querySelector('[data-carousel-current]');
  const previous = carousel.querySelector('[data-carousel-prev]');
  const next = carousel.querySelector('[data-carousel-next]');
  const thumbnails = controls.querySelectorAll('[data-carousel-to]');
  const slides = Array.from(track.querySelectorAll('[data-carousel-slide]'));
  if (slides.length < 2) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = -1;
  let target = null;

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

  function goTo(index) {
    target = (index + slides.length) % slides.length;
    const wrap = Math.abs(target - visible) > 1;
    track.scrollTo({
      left: target * track.clientWidth,
      behavior: reducedMotion.matches || wrap ? 'instant' : 'smooth'
    });
    sync();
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

  function releaseTarget() { target = null; }
  track.addEventListener('pointerdown', releaseTarget, {passive: true});
  track.addEventListener('wheel', releaseTarget, {passive: true});
  track.addEventListener('scroll', sync, {passive: true});
  window.addEventListener('resize', sync);
  sync();
  controls.hidden = false;
})();
