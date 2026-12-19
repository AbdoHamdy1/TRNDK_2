// Reveals existing sections as they enter view without hiding content when JavaScript is unavailable.
export const motionManager = {
  init() {
    const targets = [...document.querySelectorAll('[data-reveal]')];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!targets.length || reducedMotion.matches || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('reveal-visible');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.08, rootMargin: '0px 0px -36px 0px' });

    for (const target of targets) {
      target.classList.add('reveal-pending');
      observer.observe(target);
    }

    const revealFocused = (event) => {
      const target = event.target.closest?.('[data-reveal].reveal-pending');
      if (!target) return;
      target.classList.add('reveal-visible');
      observer.unobserve(target);
    };
    document.addEventListener('focusin', revealFocused);

    reducedMotion.addEventListener?.('change', (event) => {
      if (!event.matches) return;
      observer.disconnect();
      targets.forEach(target => target.classList.add('reveal-visible'));
      document.removeEventListener('focusin', revealFocused);
    }, { once: true });
  }
};
