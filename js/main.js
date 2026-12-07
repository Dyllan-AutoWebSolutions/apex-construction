// Apex site: mobile menu, sticky header shadow, scroll reveals, phone action bar.
(function () {
  var root = document.documentElement;
  root.classList.add('js');

  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('mobile-nav');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (btn && nav) {
    btn.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1080) setMenu(false); });
  }

  // Header shadow + phone action bar once the hero is passed
  var header = document.querySelector('.site-header');
  var bar = document.querySelector('.action-bar');
  var hero = document.querySelector('.hero');
  // Hero height is read once per frame at most (avoids forced layout on load/scroll)
  var limit = 400, ticking = false;
  function measure() { limit = hero ? hero.offsetHeight * 0.8 : 400; }
  function update() {
    ticking = false;
    var y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 8);
    if (bar) {
      bar.classList.toggle('show', y > limit);
      root.classList.toggle('bar-on', y > limit); // phones: floating WhatsApp button steps aside
      if (y > limit && window.innerWidth <= 720) closeWa();
    }
  }

  // Floating WhatsApp button: opens a 3-topic panel (each topic pre-fills a different message)
  var waFab = document.querySelector('.wa-fab');
  var waPanel = document.getElementById('wa-panel');
  function closeWa(refocus) {
    if (!waPanel || waPanel.hidden) return;
    waPanel.hidden = true;
    waFab.setAttribute('aria-expanded', 'false');
    if (refocus) waFab.focus();
  }
  if (waFab && waPanel) {
    waFab.addEventListener('click', function (e) {
      e.preventDefault();
      if (waPanel.hidden) {
        waPanel.hidden = false;
        waFab.setAttribute('aria-expanded', 'true');
        var first = waPanel.querySelector('.wa-opt');
        if (first) first.focus({ preventScroll: true });
      } else closeWa();
    });
    waPanel.querySelector('.wa-close').addEventListener('click', function () { closeWa(true); });
    waPanel.addEventListener('click', function (e) { if (e.target.closest('.wa-opt')) closeWa(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeWa(true); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.wa-float')) closeWa(); });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { requestAnimationFrame(measure); }, { passive: true });
  requestAnimationFrame(function () { measure(); update(); });

  // Reveal on scroll
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el, i) {
      // Small stagger for items that sit side by side in a grid
      var d = el.getAttribute('data-delay');
      if (d) el.style.transitionDelay = d + 'ms';
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // Home hero: time-lapse video by default, 5-stage slideshow as the alternative.
  // The video loads after the page has loaded (the poster image is the LCP), and never
  // plays for reduce-motion or data-saver users: they keep the poster.
  var homeHero = document.querySelector('.hero-home');
  if (homeHero) {
    var vid = homeHero.querySelector('.hero-video');
    var noVideo = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      (navigator.connection && navigator.connection.saveData);
    if (vid) vid.addEventListener('playing', function () { vid.classList.add('playing'); });
    var startVideo = function (fromStart) {
      if (!vid || noVideo || homeHero.classList.contains('motion-paused') || homeHero.classList.contains('offscreen')) return;
      if (!vid.getAttribute('src')) vid.src = window.innerWidth <= 720 ? vid.getAttribute('data-src-sm') : vid.getAttribute('data-src');
      if (fromStart) vid.currentTime = 0;
      var p = vid.play();
      if (p && p.catch) p.catch(function () {});
    };
    var loadSlides = function () {
      homeHero.querySelectorAll('.slide[data-src]').forEach(function (img) {
        img.srcset = img.getAttribute('data-srcset');
        img.src = img.getAttribute('data-src');
        img.removeAttribute('data-src');
        img.removeAttribute('data-srcset');
      });
    };
    var setHero = function (mode, fromStart) {
      homeHero.setAttribute('data-hero', mode);
      if (mode === 'slides') { loadSlides(); if (vid) vid.pause(); }
      else startVideo(fromStart);
      // DEMO ONLY (remove with the .hero-demo block before launch)
      homeHero.querySelectorAll('.hero-demo button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === mode));
      });
    };
    // DEMO ONLY: switch buttons + ?hero=slides link
    homeHero.querySelectorAll('.hero-demo button').forEach(function (b) {
      b.addEventListener('click', function () {
        var mode = b.getAttribute('data-mode');
        setHero(mode, true);
        var url = new URL(window.location.href);
        if (mode === 'slides') url.searchParams.set('hero', 'slides'); else url.searchParams.delete('hero');
        history.replaceState(null, '', url);
      });
    });
    var initial = new URLSearchParams(window.location.search).get('hero') === 'slides' ? 'slides' : 'video';
    if (document.readyState === 'complete') setHero(initial);
    else window.addEventListener('load', function () { setHero(initial); });
  }

  // Pause / play button for moving hero backgrounds (Home video + slideshow, Services slideshow)
  document.querySelectorAll('.motion-toggle').forEach(function (btn) {
    var hero = btn.closest('.hero');
    var video = hero.querySelector('.hero-video');
    btn.addEventListener('click', function () {
      var paused = hero.classList.toggle('motion-paused');
      btn.setAttribute('aria-pressed', String(paused));
      btn.setAttribute('aria-label', paused ? 'Play background animation' : 'Pause background animation');
      if (!video) return;
      if (paused) { video.pause(); return; }
      if (hero.getAttribute('data-hero') === 'slides') return;
      if (!video.getAttribute('src')) video.src = window.innerWidth <= 720 ? video.getAttribute('data-src-sm') : video.getAttribute('data-src');
      var p = video.play(); if (p && p.catch) p.catch(function () {});
    });
  });

  // Save battery/data: pause the hero video while it is scrolled out of view
  var heroVid = document.querySelector('.hero-video');
  if (heroVid && 'IntersectionObserver' in window) {
    var vHero = heroVid.closest('.hero');
    new IntersectionObserver(function (entries) {
      var visible = entries[0].isIntersecting;
      vHero.classList.toggle('offscreen', !visible);
      if (!heroVid.getAttribute('src')) return;
      if (!visible) heroVid.pause();
      else if (!vHero.classList.contains('motion-paused') && vHero.getAttribute('data-hero') !== 'slides') {
        var p = heroVid.play(); if (p && p.catch) p.catch(function () {});
      }
    }, { threshold: 0 }).observe(vHero);
  }

  // Footer year
  var yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();
})();
