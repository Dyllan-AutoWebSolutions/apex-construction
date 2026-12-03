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
    if (bar) bar.classList.toggle('show', y > limit);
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

  // Footer year
  var yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();
})();
