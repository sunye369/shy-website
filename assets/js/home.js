/**
 * Home page interactions.
 * Uses plain DOM code so the static page never disappears if Vue/CDN parsing fails.
 */
(function initHomePage() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initTypewriter() {
    const target = document.getElementById('typewriter-text');
    if (!target) return;

    const keywords = ['全栈开发者', '数字创作者', '生活美学探索者', '终身学习者'];
    let keywordIndex = 0;
    let charIndex = 0;
    let isDeleting = false;

    function tick() {
      const current = keywords[keywordIndex];

      if (!isDeleting) {
        charIndex += 1;
        target.textContent = current.slice(0, charIndex);
        if (charIndex >= current.length) {
          isDeleting = true;
          window.setTimeout(tick, 1600);
          return;
        }
        window.setTimeout(tick, 90 + Math.random() * 35);
        return;
      }

      charIndex -= 1;
      target.textContent = current.slice(0, charIndex);
      if (charIndex <= 0) {
        isDeleting = false;
        keywordIndex = (keywordIndex + 1) % keywords.length;
        window.setTimeout(tick, 320);
        return;
      }
      window.setTimeout(tick, 45 + Math.random() * 20);
    }

    tick();
  }

  function revealHero() {
    const heroLines = document.querySelectorAll('.hero-line');
    if (heroLines.length > 0 && !prefersReducedMotion && typeof gsap !== 'undefined') {
      gsap.fromTo(heroLines,
        { y: 34, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.75, stagger: 0.12, delay: 0.15, ease: 'power3.out' }
      );
      return;
    }

    heroLines.forEach((line) => {
      line.classList.remove('opacity-0');
      line.style.opacity = '1';
      line.style.transform = 'none';
    });
  }

  function setupScrollReveal() {
    const revealEls = document.querySelectorAll('.scroll-reveal');

    if (prefersReducedMotion || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      revealEls.forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    revealEls.forEach((el, index) => {
      gsap.fromTo(el,
        { y: 34, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          delay: Math.min(index * 0.04, 0.18),
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 88%',
            toggleActions: 'play none none none',
          },
        }
      );
    });

    const timelineLine = document.getElementById('timeline-line');
    const timelineDots = document.querySelectorAll('.timeline-dot-target');
    const timelineCards = document.querySelectorAll('.timeline-card-target');
    if (!timelineLine || timelineDots.length === 0) return;

    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: '#timeline-container',
        start: 'top 75%',
        toggleActions: 'play none none none',
      },
    });

    timeline.fromTo(timelineLine,
      { height: 0 },
      { height: '100%', duration: 1.1, ease: 'power2.inOut' }
    );

    timelineDots.forEach((dot, index) => {
      timeline.fromTo(dot,
        { scale: 0, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.35,
          ease: 'back.out(1.7)',
          onComplete: () => dot.classList.add('active'),
        },
        index === 0 ? '-=0.45' : '-=0.25'
      );
    });

    timeline.fromTo(timelineCards,
      { x: -18, opacity: 0 },
      { x: 0, opacity: 1, duration: 0.5, stagger: 0.22, ease: 'power3.out' },
      '-=0.75'
    );
  }

  function start() {
    initTypewriter();
    revealHero();
    setupScrollReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
    return;
  }

  start();
})();
