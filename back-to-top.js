(() => {
  const backToTop = document.querySelector('.back-to-top');
  const logo = document.querySelector('.site-header .brand');
  const hero = document.querySelector('.hero');
  const form = document.querySelector('.contact-form');
  const header = document.querySelector('.site-header');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let pointerActivation = false;

  function updateVisibility() {
    const button = backToTop.getBoundingClientRect();
    const fields = form.getBoundingClientRect();
    const overlapsForm = button.left < fields.right && button.right > fields.left
      && button.top < fields.bottom && button.bottom > fields.top;
    const show = hero.getBoundingClientRect().bottom <= header.getBoundingClientRect().bottom && !overlapsForm;

    if (!show && document.activeElement === backToTop && !pointerActivation) {
      logo.focus({ preventScroll: true });
    }
    backToTop.inert = !show;
  }

  function goToTop(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (event.currentTarget === backToTop) {
      // Keyboard and assistive clicks typically have a zero click count.
      pointerActivation = event.detail > 0;
      if (!pointerActivation) logo.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }

  backToTop.addEventListener('focus', () => { pointerActivation = false; });
  backToTop.addEventListener('click', goToTop);
  logo.addEventListener('click', goToTop);
  window.addEventListener('scroll', updateVisibility, { passive: true });
  window.addEventListener('resize', updateVisibility);
  updateVisibility();

  const layoutObserver = new ResizeObserver(updateVisibility);
  layoutObserver.observe(hero);
  layoutObserver.observe(form);
})();
