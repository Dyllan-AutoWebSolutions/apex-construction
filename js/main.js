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

  // WhatsApp enquiry form: every WhatsApp link on the site opens it.
  // Name, number, service(s), quote or info, message -> WhatsApp opens with it all pre-filled.
  // Without JS (or without <dialog>) the links still go straight to WhatsApp.
  if (typeof HTMLDialogElement === 'function') {
    var WA_NUMBER = '27753147597';
    var SERVICES = ['Demolition & Removal', 'Ground Works, Pipe Laying & Roads', 'Off-Shutter Concrete', 'Formwork & Reinforced Concrete', 'Plumbing & Irrigation', 'Marine & Harbour Works', 'Not sure yet'];
    var esc = function (t) { return t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); };
    var enq = document.createElement('dialog');
    enq.className = 'enq';
    enq.setAttribute('aria-labelledby', 'enq-title');
    enq.innerHTML =
      '<form class="enq-form" novalidate>' +
      '<div class="enq-head"><h2 id="enq-title">Chat to Anthony</h2><p>Fill this in and WhatsApp opens with your message ready to send.</p>' +
      '<button type="button" class="enq-close" aria-label="Close">&times;</button></div>' +
      '<div class="enq-body">' +
      '<div class="enq-row">' +
      '<label class="enq-field"><span>Name</span><input type="text" name="name" autocomplete="name" required></label>' +
      '<label class="enq-field"><span>Phone number</span><input type="tel" name="phone" autocomplete="tel" inputmode="tel" required></label>' +
      '</div>' +
      '<fieldset class="enq-group"><legend>Which service?</legend><div class="enq-chips">' +
      SERVICES.map(function (s) { return '<label class="enq-chip"><input type="checkbox" name="service" value="' + esc(s) + '"><span>' + esc(s) + '</span></label>'; }).join('') +
      '</div></fieldset>' +
      '<fieldset class="enq-group"><legend>What do you need?</legend><div class="enq-seg">' +
      '<label><input type="radio" name="kind" value="quote"><span>A quote</span></label>' +
      '<label><input type="radio" name="kind" value="info"><span>More information</span></label>' +
      '</div></fieldset>' +
      '<label class="enq-field"><span class="enq-msg-label">Tell Anthony about the job <em>(optional)</em></span><textarea name="msg" rows="3" placeholder="Where is the site, and what needs doing?"></textarea></label>' +
      '<p class="enq-error" role="alert" hidden></p>' +
      '<button type="submit" class="btn btn-wa enq-submit"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>Continue to WhatsApp</button>' +
      '<p class="enq-note">Nothing is stored on this website. Your details only go into your WhatsApp message.</p>' +
      '</div></form>';
    document.body.appendChild(enq);

    var enqForm = enq.querySelector('form');
    var enqErr = enq.querySelector('.enq-error');
    var msgBox = enqForm.elements.msg;
    var msgLabel = enq.querySelector('.enq-msg-label');
    var lastOpener = null;
    function kind() { var k = enqForm.querySelector('[name="kind"]:checked'); return k ? k.value : ''; }
    function setMsgLabel() {
      if (kind() === 'info') {
        msgLabel.textContent = 'What would you like to know?';
        msgBox.placeholder = 'Type your question here';
      } else {
        msgLabel.innerHTML = 'Tell Anthony about the job <em>(optional)</em>';
        msgBox.placeholder = 'Where is the site, and what needs doing?';
      }
    }
    function enqError(text, field) { enqErr.textContent = text; enqErr.hidden = false; if (field) field.focus(); }

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var a = e.target.closest('a[href^="https://wa.me/"]');
      if (!a || document.documentElement.classList.contains('rv-on')) return; // Notes mode keeps its own clicks
      e.preventDefault();
      lastOpener = a;
      enqErr.hidden = true;
      // "Get a Quote" buttons pre-select A quote
      if (/quote/i.test(a.textContent)) { enqForm.querySelector('[value="quote"]').checked = true; setMsgLabel(); }
      enq.showModal();
      document.documentElement.classList.add('enq-open');
    });
    enq.addEventListener('close', function () {
      document.documentElement.classList.remove('enq-open');
      if (lastOpener) lastOpener.focus({ preventScroll: true });
    });
    enq.querySelector('.enq-close').addEventListener('click', function () { enq.close(); });
    enq.addEventListener('click', function (e) { if (e.target === enq) enq.close(); });
    enqForm.addEventListener('input', function () { enqErr.hidden = true; });
    enqForm.addEventListener('change', function (e) {
      if (e.target.name === 'kind') setMsgLabel();
      // "Not sure yet" and the named services are either/or
      if (e.target.name === 'service' && e.target.checked) {
        var notSure = e.target.value === 'Not sure yet';
        enqForm.querySelectorAll('[name="service"]').forEach(function (c) {
          if (c !== e.target && (notSure || c.value === 'Not sure yet')) c.checked = false;
        });
      }
    });

    enqForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = enqForm.elements;
      var name = f.name.value.trim();
      var phone = f.phone.value.trim();
      var services = Array.prototype.map.call(enqForm.querySelectorAll('[name="service"]:checked'), function (c) { return c.value; });
      var k = kind();
      var msg = msgBox.value.trim();
      if (!name) return enqError('Please enter your name.', f.name);
      if (phone.replace(/\D/g, '').length < 10) return enqError('Please enter a valid phone number.', f.phone);
      if (!services.length) return enqError('Please choose a service, or "Not sure yet".', enqForm.querySelector('[name="service"]'));
      if (!k) return enqError('Please choose a quote or more information.', enqForm.querySelector('[name="kind"]'));
      if (k === 'info' && !msg) return enqError('Please type your question.', msgBox);

      var lines = ['Hi Anthony, I found Apex on your website.', ''];
      var notSure = services[0] === 'Not sure yet';
      if (k === 'quote') lines.push(notSure ? "I'd like a quote. I'm not sure yet which service I need." : "I'd like a quote for:");
      else lines.push(notSure ? "I'd like more information. I'm not sure yet which service I need." : "I'd like more information about:");
      if (!notSure) services.forEach(function (s) { lines.push('- ' + s); });
      if (msg) lines.push('', (k === 'info' ? 'My question: ' : 'About the job: ') + msg);
      lines.push('', 'Name: ' + name, 'Number: ' + phone);

      window.open('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
      enq.close();
      enqForm.reset();
      setMsgLabel();
    });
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

  // Home hero: time-lapse video. It loads after the page has loaded (the poster image is the LCP),
  // and never plays for reduce-motion or data-saver users: they keep the poster.
  var homeHero = document.querySelector('.hero-home');
  if (homeHero) {
    var vid = homeHero.querySelector('.hero-video');
    var noVideo = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      (navigator.connection && navigator.connection.saveData);
    if (vid) vid.addEventListener('playing', function () { vid.classList.add('playing'); });
    var startVideo = function () {
      if (!vid || noVideo || homeHero.classList.contains('motion-paused') || homeHero.classList.contains('offscreen')) return;
      if (!vid.getAttribute('src')) vid.src = window.innerWidth <= 720 ? vid.getAttribute('data-src-sm') : vid.getAttribute('data-src');
      var p = vid.play();
      if (p && p.catch) p.catch(function () {});
    };
    if (document.readyState === 'complete') startVideo();
    else window.addEventListener('load', startVideo);
  }

  // Pause / play button for moving hero backgrounds (Home video, Services slideshow)
  document.querySelectorAll('.motion-toggle').forEach(function (btn) {
    var hero = btn.closest('.hero');
    var video = hero.querySelector('.hero-video');
    btn.addEventListener('click', function () {
      var paused = hero.classList.toggle('motion-paused');
      btn.setAttribute('aria-pressed', String(paused));
      btn.setAttribute('aria-label', paused ? 'Play background animation' : 'Pause background animation');
      if (!video) return;
      if (paused) { video.pause(); return; }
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
      else if (!vHero.classList.contains('motion-paused')) {
        var p = heroVid.play(); if (p && p.catch) p.catch(function () {});
      }
    }, { threshold: 0 }).observe(vHero);
  }

  // Footer year
  var yr = document.getElementById('year');
  if (yr) yr.textContent = new Date().getFullYear();
})();
