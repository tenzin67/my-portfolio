import { config, seasons } from './config.js';
import { Glass } from './Glass.js';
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

const SEASON_SCENES = {
  spring: { imageUrl: './assets/spring.jpg', surface: null, waterStart: 0.56, anchor: 0.5 },
  summer: { imageUrl: './assets/summer.jpg', surface: null, waterStart: 0.99, anchor: 0.5 },
  autumn: { imageUrl: './assets/autumn.jpg', surface: null, waterStart: 0.54, anchor: 0.5 },
  winter: { imageUrl: './assets/winter.jpg', surface: null, waterStart: 0.99, anchor: 0.5 },
};

function initFourSeasonSections() {
  const sections = Array.from(document.querySelectorAll('.season-section[data-season]'));
  if (!sections.length) return;

  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let globalPaused = !config.motion || media.matches;
  const instances = new Map();

  // Mount a WebGL 2 Glass instance per seasonal section
  sections.forEach((sec) => {
    const seasonKey = sec.getAttribute('data-season');
    const sceneCfg = SEASON_SCENES[seasonKey];
    const canvas = sec.querySelector('.glass-canvas');
    const pane = sec.querySelector('.pane');
    const resetBtn = sec.querySelector('[data-season-reset]');
    const windowToggle = sec.querySelector('[data-toggle-window]');

    if (!sceneCfg || !pane) return;

    let isVisible = seasonKey === 'spring'; // First section visible on load
    let glass = null;
    let petals = null;

    if (seasonKey === 'spring') {
      const petalsCanvas = sec.querySelector('.spring-petals-canvas');
      if (petalsCanvas) {
        petals = new SpringPetals(sec, petalsCanvas, pane);
        petals.setPaused(globalPaused || !isVisible);
      }
    } else if (seasonKey === 'autumn') {
      const leavesCanvas = sec.querySelector('.autumn-leaves-canvas');
      if (leavesCanvas) {
        petals = new AutumnLeaves(sec, leavesCanvas, pane);
        petals.setPaused(globalPaused || !isVisible);
      }
    } else if (seasonKey === 'winter') {
      const snowCanvas = sec.querySelector('.winter-snow-canvas');
      if (snowCanvas) {
        petals = new WinterSnow(sec, snowCanvas, pane);
        petals.setPaused(globalPaused || !isVisible);
      }
    }

    const syncPause = () => {
      const shouldPause = globalPaused || !isVisible;
      sec.setAttribute('data-motion', String(!shouldPause));
      glass?.setPaused(shouldPause);
      petals?.setPaused(shouldPause);
    };

    if (canvas && sceneCfg.surface) {
      try {
        glass = new Glass(
          canvas,
          pane,
          sceneCfg.surface,
          globalPaused || !isVisible,
          () => {
            sec.setAttribute('data-static', 'false');
            canvas.setAttribute('data-ready', 'true');
          },
          () => {
            sec.setAttribute('data-static', 'true');
            canvas.setAttribute('data-ready', 'false');
          },
          sceneCfg
        );
      } catch (err) {
        sec.setAttribute('data-static', 'true');
        canvas.setAttribute('data-ready', 'false');
        console.warn(`Glass renderer unavailable for ${seasonKey}`, err);
      }
    }

    instances.set(sec, {
      glass,
      syncPause,
      setVisible: (v) => {
        isVisible = v;
        petals?.setVisible(v);
        syncPause();
      },
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        glass?.reset();
      });
    }

    if (windowToggle) {
      const defaultLabel = windowToggle.querySelector('.window-toggle-label')?.textContent || 'Focus Glass';
      windowToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const isPeeking = sec.classList.toggle('window-peek');
        windowToggle.setAttribute('aria-pressed', String(isPeeking));
        const label = windowToggle.querySelector('.window-toggle-label');
        if (label) {
          label.textContent = isPeeking ? 'Show Content' : defaultLabel;
        }
      });
    }
  });

  // Pause off-screen WebGL 2 / canvas sections & cross-fade seamlessly
  const jumpButtons = Array.from(document.querySelectorAll('[data-jump-season]'));
  const scrollPill = document.getElementById('season-scroll-pill');
  const scrollLabel = document.getElementById('season-scroll-label');

  function setActiveSeason(seasonKey, sectionId) {
    const meta = seasons[seasonKey];
    if (!meta) return;
    document.documentElement.setAttribute('data-season', seasonKey);
    document.documentElement.style.setProperty('--season-accent', meta.accent);
    if (scrollPill) scrollPill.setAttribute('data-season', seasonKey);
    if (scrollLabel) scrollLabel.textContent = meta.label;
    jumpButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-jump-season') === sectionId);
    });
  }

  // Visibility observer for particle/shader playback
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const record = instances.get(entry.target);
        if (record) {
          record.setVisible(entry.isIntersecting);
        }
        entry.target.classList.toggle('is-in-view', entry.isIntersecting);
      });
    },
    { threshold: 0.08 }
  );

  // Centered scroll observer for accurate season indicator pill updates
  const activeSeasonObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const seasonKey = entry.target.getAttribute('data-season');
          const id = entry.target.getAttribute('id');
          setActiveSeason(seasonKey, id);
        }
      });
    },
    { rootMargin: '-38% 0px -38% 0px' }
  );

  sections.forEach((sec) => {
    observer.observe(sec);
    activeSeasonObserver.observe(sec);
  });

  // Subtle scroll-linked parallax depth across seasonal backdrops
  let parallaxRaf = 0;
  const updateParallax = () => {
    parallaxRaf = 0;
    if (globalPaused) return;
    const vh = window.innerHeight || 900;
    sections.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > vh) return;
      const centerProgress = (rect.top + rect.height * 0.5 - vh * 0.5) / (vh + rect.height);
      const shift = Math.max(-28, Math.min(28, centerProgress * -44));
      sec.style.setProperty('--bg-shift', `${shift.toFixed(1)}px`);
    });
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!parallaxRaf && !globalPaused) {
        parallaxRaf = requestAnimationFrame(updateParallax);
      }
    },
    { passive: true }
  );
  updateParallax();

  media.addEventListener('change', (e) => {
    globalPaused = !config.motion || e.matches;
    instances.forEach((rec) => rec.syncPause());
  });

  // Season quick-jump nav pills in the header/hero
  jumpButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-jump-season');
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  animateTextMotion(globalPaused);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFourSeasonSections);
} else {
  initFourSeasonSections();
}
