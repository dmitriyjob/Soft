// One entrance per element. Scrolling, anchors and touch remain browser-native.
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window)) return;

  const targets = document.querySelectorAll([
    'header', '.hero', '.hero-content > *', '.portrait', '.stats > div',
    '#course > .label', '#course > h2', '.cards > article',
    '.exam', '.exam > .label', '.exam-heading > *', '.exam-choices > button',
    '.exam-chart', '.exam-source', '.about > .art', '.about > div:last-child > *',
    '.lab', '.lab > *', '.faq > div:first-child', '.faq details',
    '.call', '.call > *', 'footer',
    '.article > *', '.page-shell .hero > *', '#programs > *',
    '.program-content > .system-panel', '.program-content > .setup-panel'
  ].join(','));

  const observer = new IntersectionObserver(entries => {
    // Stagger only items entering together, never a whole page of delays.
    const groups = new Map();
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      const group = target.parentElement;
      const rank = groups.get(group) || 0;
      groups.set(group, rank + 1);
      target.style.setProperty('--arrival-delay', Math.min(4, rank) * 80 + 'ms');
      target.classList.replace('arrival-pending', 'arrival-active');
    }
  }, {rootMargin:'0px 0px -32px 0px'});

  for (const target of targets) {
    observer.observe(target);
    target.classList.add('arrival-pending');
  }

  function finish(target) {
    observer.unobserve(target);
    target.classList.remove('arrival-pending', 'arrival-active');
    target.style.removeProperty('--arrival-delay');
  }
  document.addEventListener('animationend', event => {
    if (event.animationName.startsWith('arrival-')) finish(event.target);
  });
  // Keyboard navigation must never move focus to invisible controls.
  document.addEventListener('focusin', event => {
    for (let el = event.target; el; el = el.parentElement) {
      if (el.matches('.arrival-pending,.arrival-active')) finish(el);
    }
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      observer.disconnect();
      targets.forEach(finish);
    }
  });
})();
