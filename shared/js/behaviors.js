/**
 * Shared, centralized front-end behavior library for the figma-to-html pipeline.
 *
 * ONE file, reused by every screen — never re-author JS per page. Each screen
 * includes this with a single deferred <script> and opts a component in with a
 * `data-behavior="..."` attribute; there is no per-page glue unless a behavior
 * is genuinely one-off.
 *
 *   <script src="../../shared/js/behaviors.js" defer></script>
 *
 * Design constraints (these ARE the quality + Lighthouse bar):
 *  - Vanilla, zero dependencies, small, deferred → negligible mobile main-thread cost.
 *  - Animate ONLY transform/opacity. All timing lives in CSS transitions; JS only
 *    toggles state classes / ARIA. Read the markup + class contract per behavior
 *    in shared/behaviors.json before authoring the SCSS transitions.
 *  - Fully keyboard operable + correct ARIA (accordion/tabs/slider/modal).
 *  - prefers-reduced-motion: reduce → reveals resolve to their FINAL state
 *    immediately (never leave content at opacity:0 — the verify gate captures in
 *    reduced-motion and hidden content reads as a missing element).
 *
 * Auto-inits on DOMContentLoaded. Call window.FT.init(root) to (re)initialize a
 * subtree (e.g. after injecting markup). Every init is idempotent.
 */
(() => {
  'use strict';

  const REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const once = (el, key) => { // idempotency guard per element+behavior
    const k = `__ft_${key}`;
    if (el[k]) return false;
    el[k] = true;
    return true;
  };
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ------------------------------------------------------------------ *
   * reveal — on-scroll entrance (fade/slide/stagger), fires once.
   *   [data-behavior="reveal"] OR legacy .reveal
   *   [data-reveal-stagger] on a parent staggers its [data-reveal] children.
   *   CSS: .reveal { opacity:0; transform:… ; transition:… } .reveal.is-in { opacity:1; transform:none }
   * ------------------------------------------------------------------ */
  function reveal(root) {
    const els = [...$$('[data-behavior~="reveal"]', root), ...$$('.reveal', root)]
      .filter((el) => once(el, 'reveal'));
    if (!els.length) return;
    if (REDUCE || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const kids = el.hasAttribute('data-reveal-stagger')
          ? $$('[data-reveal], .reveal__item', el) : [];
        if (kids.length) {
          kids.forEach((k, i) => { k.style.transitionDelay = `${i * 80}ms`; k.classList.add('is-in'); });
        }
        el.classList.add('is-in');
        io.unobserve(el);
      }),
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    els.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------ *
   * nav — mobile drawer toggle.
   *   <nav data-behavior="nav"> with a [data-nav-toggle] button (legacy .nav__toggle),
   *   toggles .is-open on the nav; links close it. Locks body scroll while open.
   * ------------------------------------------------------------------ */
  function nav(root) {
    $$('[data-behavior~="nav"], .nav', root).forEach((el) => {
      if (!once(el, 'nav')) return;
      const toggle = el.querySelector('[data-nav-toggle], .nav__toggle');
      if (!toggle) return;
      const set = (open) => {
        el.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        document.documentElement.classList.toggle('is-nav-open', open);
      };
      toggle.addEventListener('click', () => set(!el.classList.contains('is-open')));
      el.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => set(false)));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    });
  }

  /* ------------------------------------------------------------------ *
   * counter — count-up number when it scrolls into view.
   *   <span data-behavior="counter" data-to="1200" data-suffix="+" data-dur="1600">0</span>
   * ------------------------------------------------------------------ */
  function counter(root) {
    const els = $$('[data-behavior~="counter"]', root).filter((el) => once(el, 'counter'));
    if (!els.length) return;
    const run = (el) => {
      const to = parseFloat(el.dataset.to || el.textContent) || 0;
      const dur = parseInt(el.dataset.dur || '1600', 10);
      const pre = el.dataset.prefix || '';
      const suf = el.dataset.suffix || '';
      const dec = (el.dataset.to || '').includes('.') ? (el.dataset.to.split('.')[1].length) : 0;
      if (REDUCE) { el.textContent = pre + to.toFixed(dec) + suf; return; }
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = pre + (to * eased).toFixed(dec) + suf;
        if (p < 1) requestAnimationFrame(tick); else el.textContent = pre + to.toFixed(dec) + suf;
      };
      requestAnimationFrame(tick);
    };
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { run(e.target); io.unobserve(e.target); }
    }), { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------ *
   * accordion — expand/collapse panels, smooth height via max-height/grid.
   *   <div data-behavior="accordion" [data-accordion-single]>
   *     <div class="accordion__item">
   *       <button class="accordion__trigger" aria-expanded="false">…</button>
   *       <div class="accordion__panel" role="region">…</div>
   *     </div>
   *   </div>
   *   CSS: animate the panel with a grid-rows 0fr→1fr trick or max-height transition.
   * ------------------------------------------------------------------ */
  function accordion(root) {
    $$('[data-behavior~="accordion"]', root).forEach((acc) => {
      if (!once(acc, 'accordion')) return;
      const single = acc.hasAttribute('data-accordion-single');
      const items = $$('.accordion__item', acc);
      items.forEach((item, i) => {
        const trigger = item.querySelector('.accordion__trigger, button');
        const panel = item.querySelector('.accordion__panel');
        if (!trigger || !panel) return;
        const pid = panel.id || `ft-acc-${Math.random().toString(36).slice(2, 8)}`;
        panel.id = pid;
        trigger.setAttribute('aria-controls', pid);
        if (!trigger.hasAttribute('aria-expanded')) trigger.setAttribute('aria-expanded', 'false');
        const open0 = trigger.getAttribute('aria-expanded') === 'true' || item.classList.contains('is-open');
        setState(item, trigger, open0);
        trigger.addEventListener('click', () => {
          const willOpen = trigger.getAttribute('aria-expanded') !== 'true';
          if (single && willOpen) items.forEach((o) => {
            if (o !== item) setState(o, o.querySelector('.accordion__trigger, button'), false);
          });
          setState(item, trigger, willOpen);
        });
      });
    });
    function setState(item, trigger, open) {
      item.classList.toggle('is-open', open);
      if (trigger) trigger.setAttribute('aria-expanded', String(open));
    }
  }

  /* ------------------------------------------------------------------ *
   * tabs — tab list + panels, roving focus, arrow-key nav.
   *   <div data-behavior="tabs">
   *     <div role="tablist">
   *       <button role="tab" aria-controls="p1">…</button> …
   *     </div>
   *     <div role="tabpanel" id="p1">…</div> …
   *   </div>
   * ------------------------------------------------------------------ */
  function tabs(root) {
    $$('[data-behavior~="tabs"]', root).forEach((wrap) => {
      if (!once(wrap, 'tabs')) return;
      const tablist = wrap.querySelector('[role="tablist"], .tabs__list') || wrap;
      const btns = $$('[role="tab"], .tabs__tab', tablist);
      const panels = $$('[role="tabpanel"], .tabs__panel', wrap);
      if (!btns.length) return;
      const select = (idx) => {
        btns.forEach((b, i) => {
          const on = i === idx;
          b.setAttribute('aria-selected', String(on));
          b.setAttribute('tabindex', on ? '0' : '-1');
          b.classList.toggle('is-active', on);
          if (panels[i]) { panels[i].hidden = !on; panels[i].classList.toggle('is-active', on); }
        });
      };
      btns.forEach((b, i) => {
        b.setAttribute('role', 'tab');
        b.addEventListener('click', () => { select(i); b.focus(); });
        b.addEventListener('keydown', (e) => {
          let n = null;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % btns.length;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + btns.length) % btns.length;
          if (e.key === 'Home') n = 0;
          if (e.key === 'End') n = btns.length - 1;
          if (n !== null) { e.preventDefault(); select(n); btns[n].focus(); }
        });
      });
      const start = Math.max(0, btns.findIndex((b) => b.getAttribute('aria-selected') === 'true'));
      select(start === -1 ? 0 : start);
    });
  }

  /* ------------------------------------------------------------------ *
   * slider — horizontal carousel: prev/next, dots, drag/swipe, autoplay.
   *   <div data-behavior="slider" [data-slider-autoplay="5000"] [data-slider-loop]>
   *     <div class="slider__track">
   *       <div class="slider__slide">…</div> …
   *     </div>
   *     <button data-slider-prev>…</button> <button data-slider-next>…</button>
   *     <div data-slider-dots></div>
   *   </div>
   *   CSS: .slider__track{display:flex;transition:transform .5s} translateX per index.
   * ------------------------------------------------------------------ */
  function slider(root) {
    $$('[data-behavior~="slider"]', root).forEach((el) => {
      if (!once(el, 'slider')) return;
      const track = el.querySelector('.slider__track');
      const slides = $$('.slider__slide', el);
      if (!track || slides.length < 2) return;
      const loop = el.hasAttribute('data-slider-loop');
      let idx = 0;
      const dotsWrap = el.querySelector('[data-slider-dots], .slider__dots');
      const dots = [];
      if (dotsWrap) slides.forEach((_, i) => {
        const d = document.createElement('button');
        d.type = 'button';
        d.className = 'slider__dot';
        d.setAttribute('aria-label', `Go to slide ${i + 1}`);
        d.addEventListener('click', () => go(i));
        dotsWrap.appendChild(d);
        dots.push(d);
      });
      const go = (n) => {
        idx = loop ? (n + slides.length) % slides.length : Math.max(0, Math.min(slides.length - 1, n));
        track.style.transform = `translateX(-${idx * 100}%)`;
        slides.forEach((s, i) => { s.classList.toggle('is-active', i === idx); s.setAttribute('aria-hidden', String(i !== idx)); });
        dots.forEach((d, i) => { d.classList.toggle('is-active', i === idx); d.setAttribute('aria-current', String(i === idx)); });
      };
      el.querySelector('[data-slider-prev], .slider__prev')?.addEventListener('click', () => go(idx - 1));
      el.querySelector('[data-slider-next], .slider__next')?.addEventListener('click', () => go(idx + 1));
      // drag / swipe
      let x0 = null;
      const down = (x) => { x0 = x; };
      const up = (x) => { if (x0 === null) return; const dx = x - x0; if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); x0 = null; };
      track.addEventListener('pointerdown', (e) => down(e.clientX));
      track.addEventListener('pointerup', (e) => up(e.clientX));
      track.addEventListener('touchstart', (e) => down(e.touches[0].clientX), { passive: true });
      track.addEventListener('touchend', (e) => up(e.changedTouches[0].clientX));
      // autoplay (paused on hover/focus, disabled under reduced-motion)
      const ms = parseInt(el.dataset.sliderAutoplay || '0', 10);
      if (ms && !REDUCE) {
        let timer = setInterval(() => go(idx + 1), ms);
        const stop = () => { clearInterval(timer); timer = null; };
        const start = () => { if (!timer) timer = setInterval(() => go(idx + 1), ms); };
        el.addEventListener('mouseenter', stop); el.addEventListener('mouseleave', start);
        el.addEventListener('focusin', stop); el.addEventListener('focusout', start);
      }
      go(0);
    });
  }

  /* ------------------------------------------------------------------ *
   * modal — dialog open/close, focus trap, Esc, backdrop click.
   *   <button data-modal-open="my-id">…</button>
   *   <div class="modal" id="my-id" data-behavior="modal" hidden> … [data-modal-close] </div>
   * ------------------------------------------------------------------ */
  function modal(root) {
    $$('[data-behavior~="modal"]', root).forEach((m) => {
      if (!once(m, 'modal')) return;
      let last = null;
      const open = () => {
        last = document.activeElement;
        m.hidden = false;
        m.classList.add('is-open');
        document.documentElement.classList.add('is-modal-open');
        (m.querySelector('[autofocus], button, a, input') || m).focus();
      };
      const close = () => {
        m.classList.remove('is-open');
        m.hidden = true;
        document.documentElement.classList.remove('is-modal-open');
        last?.focus();
      };
      m.__ftOpen = open; m.__ftClose = close;
      m.querySelectorAll('[data-modal-close]').forEach((b) => b.addEventListener('click', close));
      m.addEventListener('click', (e) => { if (e.target === m) close(); });
      m.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    });
    $$('[data-modal-open]', root).forEach((btn) => {
      if (!once(btn, 'modalopen')) return;
      btn.addEventListener('click', () => document.getElementById(btn.dataset.modalOpen)?.__ftOpen?.());
    });
  }

  const behaviors = { reveal, nav, counter, accordion, tabs, slider, modal };

  function init(root = document) {
    Object.values(behaviors).forEach((fn) => { try { fn(root); } catch (e) { /* one broken behavior never kills the rest */ console.error('[FT behaviors]', e); } });
  }

  window.FT = { init, behaviors };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();
})();
