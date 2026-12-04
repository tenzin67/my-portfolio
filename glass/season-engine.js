import { config, seasons } from './config.js';
import { SpringPetals } from './spring-petals.js';
import { AutumnLeaves } from './autumn-leaves.js';
import { WinterSnow } from './winter-snow.js';

function splitGraphemes(el, text) {
  const segmenter =
    typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  const frag = document.createDocumentFragment();
  const letters = [];

  for (const token of text.split(/(\s+)/u)) {
    if (!token) continue;
    if (/^\s+$/u.test(token)) {
      frag.append(token);
      continue;
    }
    const word = document.createElement('span');
    word.className = 'text-motion-word';
    const graphemes = segmenter ? Array.from(segmenter.segment(token), (item) => item.segment) : Array.from(token);
    for (const g of graphemes) {
      const letter = document.createElement('span');
      letter.className = 'text-motion-letter';
      letter.textContent = g;
      word.append(letter);
      letters.push(letter);
    }
    frag.append(word);
  }

  el.replaceChildren(frag);
  return letters;
}

function animateTextMotion(paused) {
  const targets = document.querySelectorAll('[data-text-motion]');
  if (!targets.length || typeof window.gsap === 'undefined') return;
  const gsap = window.gsap;

  const run = () => {
    targets.forEach((el) => {
      const text = el.getAttribute('data-text-motion') || el.textContent || '';
      if (!text.trim() || el.dataset.textMotionState === 'complete') return;

      if (paused) {
        gsap.fromTo(
          el,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.2,
            ease: 'none',
            onComplete: () => {
              el.dataset.textMotionState = 'complete';
            },
          }
        );
        return;
      }

      const letters = splitGraphemes(el, text);
      gsap.set(letters, { y: '0.45em', opacity: 0, transformOrigin: '50% 50%' });
      gsap.to(letters, {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.03,
        delay: 0.1,
        ease: 'power3.out',
        clearProps: 'opacity,transform,transformOrigin',
        onComplete: () => {
          el.dataset.textMotionState = 'complete';
        },
      });
    });
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(run);
  } else {
    run();
  }
}

function initFourSeasonScrollStage() {
  const stage = document.getElementById('season-stage');
  const sections = Array.from(document.querySelectorAll('.season-section[data-season]'));
  const layers = Array.from(document.querySelectorAll('.season-layer[data-season]'));
  const scrollPill = document.getElementById('season-scroll-pill');
  const scrollLabel = document.getElementById('season-scroll-label');

  if (!stage || !sections.length || !layers.length) return;

  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let globalPaused = !config.motion || media.matches;

  // Mount particle engines on their fixed stage layers
  const particleEngines = {};

  const springLayer = stage.querySelector('.season-layer[data-season="spring"]');
  const springCanvas = springLayer?.querySelector('.spring-petals-canvas');
  if (springLayer && springCanvas) {
    particleEngines.spring = new SpringPetals(springLayer, springCanvas, window);
  }

  const autumnLayer = stage.querySelector('.season-layer[data-season="autumn"]');
  const autumnCanvas = autumnLayer?.querySelector('.autumn-leaves-canvas');
  if (autumnLayer && autumnCanvas) {
    particleEngines.autumn = new AutumnLeaves(autumnLayer, autumnCanvas, window);
  }

  const winterLayer = stage.querySelector('.season-layer[data-season="winter"]');
  const winterCanvas = winterLayer?.querySelector('.winter-snow-canvas');
  if (winterLayer && winterCanvas) {
    particleEngines.winter = new WinterSnow(winterLayer, winterCanvas, window);
  }

  let currentSeason = 'spring';

  function activateSeason(seasonKey) {
    if (!seasons[seasonKey]) return;
    currentSeason = seasonKey;
    const meta = seasons[seasonKey];

    layers.forEach((layer) => {
      const isMatch = layer.getAttribute('data-season') === seasonKey;
      layer.classList.toggle('is-active', isMatch);
    });

    Object.entries(particleEngines).forEach(([key, engine]) => {
      const isMatch = key === seasonKey;
      engine.setVisible(isMatch);
      engine.setPaused(globalPaused || !isMatch);
    });

    document.documentElement.setAttribute('data-season', seasonKey);
    document.documentElement.style.setProperty('--season-accent', meta.accent);
    if (scrollPill) scrollPill.setAttribute('data-season', seasonKey);
    if (scrollLabel) scrollLabel.textContent = meta.label;
  }

  // Initialize with ONLY Spring visible at top of page
  activateSeason('spring');

  // Scroll-driven season cross-dissolve based on viewport center
  const updateSeasonFromScroll = () => {
    const vh = window.innerHeight || 900;
    const center = vh * 0.48;
    let chosen = 'spring';

    for (const sec of sections) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= center && rect.bottom >= center) {
        chosen = sec.getAttribute('data-season') || 'spring';
        break;
      }
    }

    if (window.scrollY < 80) {
      chosen = 'spring';
    }

    if (chosen !== currentSeason) {
      activateSeason(chosen);
    }
  };

  let scrollRaf = 0;
  window.addEventListener(
    'scroll',
    () => {
      if (!scrollRaf) {
        scrollRaf = requestAnimationFrame(() => {
          scrollRaf = 0;
          updateSeasonFromScroll();
        });
      }
    },
    { passive: true }
  );

  media.addEventListener('change', (e) => {
    globalPaused = !config.motion || e.matches;
    Object.entries(particleEngines).forEach(([key, engine]) => {
      engine.setPaused(globalPaused || key !== currentSeason);
    });
  });

  animateTextMotion(globalPaused);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFourSeasonScrollStage);
} else {
  initFourSeasonScrollStage();
}
