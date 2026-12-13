(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const staggered = ['.worry-card', '.service-card', '.guide-card', '.flow-steps > li'];
  const targets = new Map();

  document.querySelectorAll(
    '.content-section:not(.faq, .contact) .section-title, #flow-title, .profile-grid, .profile-stats, .faq, .contact'
  ).forEach(element => targets.set(element, 0));
  staggered.forEach(selector => {
    document.querySelectorAll(selector).forEach((element, index) => targets.set(element, index));
  });

  function reveal(element, delay = 0) {
    element.dataset.reveal = delay;
    function finish(event) {
      if (event.target !== element || event.animationName !== 'site-reveal') return;
      delete element.dataset.reveal;
      element.removeEventListener('animationend', finish);
      element.removeEventListener('animationcancel', finish);
    }

    element.addEventListener('animationend', finish);
    element.addEventListener('animationcancel', finish);
  }

  function skipDestination() {
    const target = document.querySelector(':target');
    const section = target?.closest('section') || target;
    if (!section || section === document.documentElement) return;

    for (const element of targets.keys()) {
      if (section.contains(element) || element.contains(section)) {
        observer.unobserve(element);
        targets.delete(element);
        delete element.dataset.reveal;
      }
    }
  }

  if (motion.matches || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!targets.has(target) || !isIntersecting) continue;
      const { top, bottom } = target.getBoundingClientRect();
      if (top >= innerHeight || bottom <= 0) continue;

      observer.unobserve(target);
      if (!motion.matches && !target.matches(':focus-within')) reveal(target, targets.get(target));
    }
  });

  skipDestination();
  targets.forEach((_, element) => observer.observe(element));
  window.addEventListener('hashchange', skipDestination);

  // When opening a deep link, the first view may be outside the hero.
  if (!location.hash) {
    document.querySelectorAll('.hero-intro, .hero-action').forEach(element => reveal(element));
  }
})();
