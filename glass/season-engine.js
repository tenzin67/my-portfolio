import { config, seasons } from './config.js';
import { Glass } from './Glass.js';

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

function initFourSeasons() {
  const app = document.getElementById('season-hero');
  const canvas = document.getElementById('season-canvas');
  const pane = document.getElementById('season-pane');
  const hintEl = document.getElementById('season-hint');
  const resetBtn = document.getElementById('season-reset-btn');
  const seasonButtons = Array.from(document.querySelectorAll('.materials button[data-season]'));

  if (!app || !canvas || !pane) return;

  let currentSeason = config.initial;
  let fallback = false;
  let glass = null;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = !config.motion || media.matches;

  function syncUI(seasonKey) {
    const meta = seasons[seasonKey];
    if (!meta) return;
    currentSeason = seasonKey;

    app.setAttribute('data-season', seasonKey);
    app.setAttribute('data-state', meta.surface);
    app.setAttribute('data-motion', String(!paused));
    document.documentElement.setAttribute('data-season', seasonKey);
    document.documentElement.style.setProperty('--season-accent', meta.accent);

    if (hintEl) hintEl.textContent = meta.hint;

    seasonButtons.forEach((btn) => {
      const isMatch = btn.getAttribute('data-season') === seasonKey;
      btn.setAttribute('aria-pressed', String(isMatch));
    });

    if (resetBtn) {
      resetBtn.hidden = !(seasonKey === 'autumn' && !fallback);
    }
  }

  function createRenderer() {
    try {
      glass = new Glass(
        canvas,
        pane,
        seasons[currentSeason].surface,
        paused,
        () => {
          fallback = false;
          app.setAttribute('data-static', 'false');
          canvas.setAttribute('data-ready', 'true');
          syncUI(currentSeason);
        },
        () => {
          fallback = true;
          app.setAttribute('data-static', 'true');
          canvas.setAttribute('data-ready', 'false');
          syncUI(currentSeason);
        }
      );
    } catch (err) {
      fallback = true;
      app.setAttribute('data-static', 'true');
      canvas.setAttribute('data-ready', 'false');
      syncUI(currentSeason);
      console.warn('Glass renderer unavailable', err);
    }
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    glass?.dispose();
    glass = null;
    fallback = true;
    app.setAttribute('data-static', 'true');
    canvas.setAttribute('data-ready', 'false');
    syncUI(currentSeason);
  });

  canvas.addEventListener('webglcontextrestored', createRenderer);

  media.addEventListener('change', (e) => {
    paused = !config.motion || e.matches;
    app.setAttribute('data-motion', String(!paused));
    glass?.setPaused(paused);
  });

  seasonButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextSeason = btn.getAttribute('data-season');
      if (!nextSeason || !seasons[nextSeason]) return;
      if (nextSeason !== currentSeason) {
        glass?.setState(seasons[nextSeason].surface);
        syncUI(nextSeason);
      } else if (nextSeason === 'autumn') {
        glass?.reset();
      }
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      glass?.reset();
    });
  }

  syncUI(currentSeason);
  createRenderer();
  animateTextMotion(paused);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initFourSeasons);
} else {
  initFourSeasons();
}
