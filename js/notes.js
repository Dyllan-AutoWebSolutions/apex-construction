/* Apex client notes layer (same structure as the Fine Lines review layer).
   A "Notes" switch sits bottom left. Off: the site looks exactly as it will at launch.
   On: every section gets a "Change this text" button. It opens a pop-up where Anthony types what he wants
   instead (or starts from the current wording and edits it). Notes save in this browser as he types,
   shared by all pages. "My notes" lists the pages to check and sends every note to Dyllan on WhatsApp
   (split into numbered parts when long, so nothing gets cut off) or by email.
   REMOVE BEFORE LAUNCH: delete this file's <script> tag on index, about and services. */
(function () {
  'use strict';

  var SEND_TO = { name: 'Dyllan', whatsapp: '27817290632', email: 'dyllan.awsolutions@gmail.com' };
  var CLIENT = 'Anthony';
  var SITE = 'Apex';
  var STORE_KEY = 'apex-notes-v1'; // new key per round, so notes already sent don't come back
  var ON_KEY = 'apex-notes-on';
  var WA_MAX = 4000;     // longest pre-filled WhatsApp text (URL-encoded) before switching to copy and paste
  var MAIL_MAX = 1800;   // the same for email, where some mail apps cut long links short
  var PART_CHARS = 2500; // WhatsApp cut a 4,096-character paste short on Fine Lines, so long notes go in parts this size

  if (typeof HTMLDialogElement !== 'function') return;

  var ICON_EDIT = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
  var ICON_DONE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  function find(list, test) {
    for (var i = 0; i < list.length; i++) if (test(list[i])) return list[i];
    return null;
  }
  function h(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function slug(str) { return String(str).toLowerCase().replace(/&amp;|&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'section'; }

  /* ---------- pages ---------- */
  var PAGES = [
    { key: 'home', title: 'Home page', href: './' },
    { key: 'about', title: 'About page', href: 'about.html' },
    { key: 'services', title: 'Services page', href: 'services.html' }
  ];
  var file = location.pathname.split('/').pop();
  var pageKey = file === 'about.html' ? 'about' : file === 'services.html' ? 'services' : (file === '' || file === 'index.html') ? 'home' : null;
  var page = find(PAGES, function (p) { return p.key === pageKey; });
  if (!page) return;

  /* ---------- sections: every section on the page, each service row on its own, plus menu & footer ---------- */
  var sections = [];
  var used = {};
  function headingText(el) {
    var hd = el.querySelector('h1, h2');
    return hd ? hd.textContent.replace(/\s+/g, ' ').trim().replace(/\.$/, '') : '';
  }
  function add(el, label, mount, before, opts) {
    if (!el || !mount) return;
    opts = opts || {};
    var key = slug(label), k = key, n = 2;
    while (used[k]) k = key + '-' + n++;
    used[k] = 1;
    var hint = opts.hint || '';
    if (el.querySelector('.tbc')) hint = (hint ? hint + ' ' : '') + 'The yellow dashed boxes are placeholders: please give me the real details for them.';
    sections.push({ key: k, label: label, el: el, mount: mount, before: before, hint: hint, scope: opts.scope || pageKey, row: !!opts.row });
  }

  document.querySelectorAll('main > section').forEach(function (sec) {
    if (sec.classList.contains('hero')) {
      var copy = sec.querySelector('.hero-copy') || sec.querySelector(':scope > .wrap');
      add(sec, 'Top of the page', copy, copy && copy.firstChild);
      return;
    }
    if (sec.classList.contains('svc-list')) {
      sec.querySelectorAll('article.svc').forEach(function (art) {
        var copy = art.querySelector('.svc-copy');
        add(art, 'Service: ' + headingText(art), copy, copy && copy.firstChild);
      });
      return;
    }
    var label = sec.getAttribute('aria-label') ? sec.getAttribute('aria-label') + ' (the 4 cards)' : headingText(sec) || 'Section';
    var wrap = sec.querySelector(':scope > .wrap');
    // The Why Apex cards overlap the hero, so their button goes underneath them.
    var before = sec.classList.contains('trust') ? null : (wrap || sec.firstChild);
    add(sec, label, sec, before, { row: true });
  });
  var footer = document.querySelector('.site-footer');
  if (footer) add(footer, 'Menu & footer', footer, footer.firstChild, {
    row: true, scope: 'site',
    hint: 'The menu at the top and the footer are the same on every page. Want any of the wording, contact details or hours changed?'
  });

  /* ---------- storage: one store in this browser, shared by every page ---------- */
  var storageOK = (function () {
    try { localStorage.setItem(STORE_KEY + '-test', '1'); localStorage.removeItem(STORE_KEY + '-test'); return true; }
    catch (e) { return false; }
  })();
  var memory = {};

  function load() {
    var st = memory;
    if (storageOK) {
      try { st = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { st = {}; }
    }
    st.notes = st.notes || {};
    st.visited = st.visited || {};
    return st;
  }
  function save(st) {
    memory = st;
    if (storageOK) { try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (e) {} }
  }
  function update(change) { var st = load(); change(st); save(st); return st; }

  function pageIndex(key) {
    for (var i = 0; i < PAGES.length; i++) if (PAGES[i].key === key) return i;
    return PAGES.length; // "every page" notes go last
  }
  function sortedNotes(st) {
    return Object.keys(st.notes).map(function (id) { return st.notes[id]; })
      .filter(function (n) { return n && n.text && n.text.trim(); })
      .sort(function (a, b) { return pageIndex(a.page) - pageIndex(b.page) || a.order - b.order; });
  }
  function hrefFor(key) {
    var p = find(PAGES, function (x) { return x.key === key; });
    return p ? p.href : page.href;
  }

  /* ---------- reading a section's current text ---------- */
  function tidy(str) {
    return str.replace(/ /g, ' ').split('\n')
      .map(function (line) { return line.replace(/\s+/g, ' ').trim(); })
      .join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function squash(str) { return String(str).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function readSection(s) {
    s.el.classList.add('rv-reading'); // hides buttons and decorations for the moment it takes to read
    var txt = s.el.innerText || s.el.textContent || '';
    s.el.classList.remove('rv-reading');
    return tidy(txt);
  }

  /* ---------- styles (Apex tokens: navy #011E52, yellow #FEB501, Apex Mk2 + Barlow) ---------- */
  var css = [
    '.rv-pin{display:none!important}',
    'html.rv-on .rv-pin{display:flex!important;position:relative;z-index:4}',
    '.rv-row{max-width:var(--wrap,1240px);margin:0 auto;padding:16px 32px 0}',
    'html.rv-on .hero-copy>.rv-pin,html.rv-on .hero>.wrap>.rv-pin{margin:0 0 12px}',
    'html.rv-on .svc-copy>.rv-pin{margin:0 0 4px}',
    '.trust>.rv-row{padding-top:20px}',
    '.site-footer>.rv-row{padding-top:0;margin-bottom:24px}',
    '.cta>.rv-row{padding-top:24px}',
    '.rv-target{scroll-margin-top:calc(var(--header-h,93px) + 12px)}',
    '.rv-btn,.rv-chip{display:inline-flex;align-items:center;gap:7px;font:600 14px/1.2 var(--body,"Barlow",system-ui,sans-serif);letter-spacing:0;text-transform:none;color:#011E52;background:#FFF1C7;border:2px dashed #FEB501;border-radius:999px;padding:8px 16px 8px 12px;white-space:nowrap;text-shadow:none}',
    '.rv-btn{cursor:pointer;min-height:40px;box-shadow:0 8px 18px -10px rgba(1,30,82,.55);transition:background-color .15s,transform .15s}',
    '.rv-btn:hover{background:#FFE69A;transform:translateY(-1px)}',
    '.rv-btn:focus-visible{outline:3px solid #011E52;outline-offset:2px}',
    '.rv-btn.has-note{background:#E2F3E8;border:2px solid #1F8A4C;color:#0F5A30}',
    '.rv-btn.has-note:hover{background:#CFEBD9}',
    '.rv-chip{padding:5px 11px 5px 9px;font-size:13px;vertical-align:middle}',
    'html.rv-on .rv-reading .rv-pin,.rv-reading .motion-toggle,.rv-reading .slide-caps,.rv-reading .illus-tag,.rv-reading .hero-media{display:none!important}',

    '.rv-dock{position:fixed;left:18px;bottom:18px;z-index:60;display:flex;align-items:center;gap:8px;transition:bottom .25s ease}',
    '.rv-toggle,.rv-fab{display:inline-flex;align-items:center;gap:10px;min-height:48px;font:600 15px/1 var(--body,"Barlow",system-ui,sans-serif);border-radius:999px;cursor:pointer;box-shadow:0 14px 30px -12px rgba(0,20,58,.6)}',
    '.rv-toggle{color:#fff;background:#011E52;border:2px solid #011E52;padding:0 16px 0 10px}',
    '.rv-toggle:hover{background:#00143A}',
    '.rv-switch{position:relative;width:40px;height:24px;border-radius:12px;background:#5A6472;transition:background-color .2s;flex-shrink:0}',
    '.rv-switch::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .2s}',
    '.rv-toggle[aria-checked="true"] .rv-switch{background:#FEB501}',
    '.rv-toggle[aria-checked="true"] .rv-switch::after{transform:translateX(16px)}',
    '.rv-fab{display:none;color:#011E52;background:#FEB501;border:2px solid #FEB501;padding:0 10px 0 16px}',
    'html.rv-on .rv-fab{display:inline-flex}',
    '.rv-fab:hover{background:#F2AA00}',
    '.rv-toggle:focus-visible,.rv-fab:focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:0 0 0 6px #011E52}',
    '.rv-count{min-width:26px;height:26px;padding:0 8px;border-radius:13px;background:#011E52;color:#fff;font-size:13px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}',
    '.site-footer .footer-bottom{padding-bottom:84px}',

    '.rv-dialog{width:min(580px,calc(100% - 24px));max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);padding:0;border:none;border-radius:8px;background:#fff;color:#011E52;box-shadow:0 40px 80px -30px rgba(0,20,58,.6);overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}',
    '.rv-dialog::backdrop{background:rgba(0,20,58,.6)}',
    '.rv-box{position:relative;display:flex;flex-direction:column;gap:14px;padding:32px 32px 28px;font-family:var(--body,"Barlow",system-ui,sans-serif);border-top:6px solid #FEB501}',
    '.rv-box p{margin:0}',
    '.rv-eyebrow{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.14em;color:#5A6472;padding-right:44px}',
    '.rv-box h2{font-family:var(--display,"Apex Mk2","Barlow",sans-serif);font-weight:400;font-size:28px;color:#011E52;line-height:1.1;margin:-4px 0 0;padding-right:40px}',
    '.rv-help,.rv-lead{font-size:15px;line-height:1.6;color:#3D4757}',
    '.rv-hint{font-size:14px;line-height:1.55;color:#4A3800;background:#FFF6DA;border:2px dashed #FEB501;border-radius:6px;padding:10px 14px}',
    '.rv-hint[hidden],.rv-link[hidden],.rv-list[hidden],.rv-empty[hidden],.rv-paste[hidden]{display:none}',
    '.rv-label{font-size:13px;font-weight:700;color:#011E52;margin-bottom:-8px}',
    '.rv-box textarea{display:block;width:100%;min-height:190px;font-family:inherit;font-size:16px;line-height:1.55;color:#011E52;padding:12px 14px;border:1px solid #D5D9DE;border-radius:6px;background:#fff;resize:vertical}',
    '.rv-box textarea:focus{outline:3px solid #FEB501;outline-offset:0;border-color:#011E52}',
    '.rv-under{display:flex;justify-content:space-between;align-items:center;gap:6px 16px;flex-wrap:wrap;margin-top:-6px}',
    '.rv-link{font-family:inherit;font-size:14px;font-weight:600;color:#011E52;background:none;border:none;padding:6px 0;cursor:pointer;text-decoration:underline;text-underline-offset:3px}',
    '.rv-link:hover{color:#0D2A63}',
    '.rv-status{font-size:13px;color:#1F8A4C;font-weight:600;margin-left:auto}',
    '.rv-actions{display:flex;align-items:center;gap:20px;flex-wrap:wrap;margin-top:4px}',
    '.rv-primary,.rv-secondary{display:inline-flex;align-items:center;justify-content:center;min-height:48px;font-family:inherit;font-size:16px;font-weight:700;line-height:1.2;padding:12px 26px;border-radius:4px;border:2px solid #011E52;cursor:pointer;text-decoration:none;text-align:center}',
    '.rv-primary{background:#011E52;color:#fff}',
    '.rv-primary:hover{background:#00143A;border-color:#00143A;color:#fff}',
    '.rv-wa,.rv-part{background:#1F8A4C;border-color:#1F8A4C}',
    '.rv-wa:hover,.rv-part:hover{background:#17703D;border-color:#17703D}',
    '.rv-secondary{background:transparent;color:#011E52}',
    '.rv-secondary:hover{background:#F2F3F5;color:#011E52}',
    '.rv-x{position:absolute;top:16px;right:14px;width:40px;height:40px;border-radius:50%;border:1px solid #D5D9DE;background:#fff;font-size:24px;line-height:1;color:#011E52;cursor:pointer;padding:0}',
    '.rv-x:hover{background:#F2F3F5}',
    '.rv-x:focus:not(:focus-visible){outline:none}',

    '.rv-h3{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.14em;color:#5A6472;margin:10px 0 -4px}',
    '.rv-h3 span+span{text-transform:none;letter-spacing:0;font-size:13px}',
    '.rv-list{list-style:none;margin:0;padding:0;border:1px solid #D5D9DE;border-radius:6px;background:#fff;overflow:hidden}',
    '.rv-list li+li{border-top:1px solid #E3E6EA}',
    '.rv-list a{display:flex;align-items:center;gap:11px;padding:12px 14px;color:#011E52;text-decoration:none}',
    '.rv-list a:hover{background:#F2F3F5;color:#011E52}',
    '.rv-tick{flex-shrink:0;width:20px;height:20px;border-radius:50%;border:2px solid #D5D9DE;background:#fff}',
    '.rv-pages a.seen .rv-tick{border-color:#1F8A4C;background:#1F8A4C url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27white%27 stroke-width=%273.4%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M20 6 9 17l-5-5%27/%3E%3C/svg%3E") center/12px no-repeat}',
    '.rv-pt{font-size:15px;font-weight:600}',
    '.rv-pt em{font-style:normal;font-size:12px;font-weight:400;color:#5A6472;margin-left:6px}',
    '.rv-pages b{margin-left:auto;flex-shrink:0;font-size:12px;font-weight:700;color:#011E52;background:#FFF1C7;border-radius:10px;padding:3px 9px}',
    '.rv-notes a{display:block}',
    '.rv-notes b{display:block;font-size:14px;font-weight:700;color:#011E52}',
    '.rv-notes span{display:block;font-size:14px;color:#5A6472;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.rv-empty{font-size:14px;line-height:1.55;color:#5A6472;padding:12px 14px;border:1px dashed #D5D9DE;border-radius:6px}',
    '.rv-send{display:flex;gap:10px;flex-wrap:wrap}',
    '.rv-send a{flex:1 1 200px}',
    '.rv-paste{font-size:13px;line-height:1.55;color:#4A3800;background:#FFF6DA;border-radius:6px;padding:10px 14px}',
    '.rv-small{font-size:13px;line-height:1.55;color:#5A6472}',
    '.rv-parts[hidden]{display:none}',
    '.rv-partlist{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:10px}',
    '.rv-part{width:100%;flex-direction:column;gap:3px;padding:12px 20px}',
    '.rv-part small{font-size:13px;font-weight:400;opacity:.85}',
    '.rv-part.sent{background:#E2F3E8;border-color:#1F8A4C;color:#0F5A30}',
    '.rv-part.sent:hover{background:#CFEBD9;color:#0F5A30}',
    '.rv-warn{font-size:14px;color:#8a2b1c;background:#fbe7e3;border-radius:6px;padding:10px 14px}',
    '.rv-steps{margin:0;padding-left:20px;font-size:15px;line-height:1.55;color:#3D4757;display:flex;flex-direction:column;gap:6px}',
    '.rv-sign{font-family:var(--display,"Apex Mk2",sans-serif);font-size:20px;color:#011E52}',
    '@media (max-width:720px){.rv-row{padding-left:16px;padding-right:16px}}',
    '@media (max-width:760px){.rv-dialog{margin:12px auto auto}.rv-box{padding:26px 20px 22px}.rv-box h2{font-size:24px}.rv-dock{left:12px;bottom:12px}.rv-toggle,.rv-fab{min-height:44px;font-size:14px}.bar-on .rv-dock{bottom:calc(80px + env(safe-area-inset-bottom))}}'
  ].join('\n');
  var style = document.createElement('style');
  style.id = 'rv-style';
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------- dialogs ---------- */
  function dialog(cls, inner, labelId) {
    var d = document.createElement('dialog');
    d.className = 'rv-dialog ' + cls;
    if (labelId) d.setAttribute('aria-labelledby', labelId);
    d.innerHTML = '<div class="rv-box"><button type="button" class="rv-x" aria-label="Close">&times;</button>' + inner + '</div>';
    d.querySelector('.rv-x').addEventListener('click', function () { d.close(); });
    // Close on a backdrop click, but not when a text selection that started inside ends outside.
    var downOnBackdrop = false;
    d.addEventListener('mousedown', function (e) { downOnBackdrop = e.target === d; });
    d.addEventListener('click', function (e) { if (e.target === d && downOnBackdrop) d.close(); });
    document.body.appendChild(d);
    return d;
  }

  /* ---------- section buttons ---------- */
  sections.forEach(function (s, i) {
    s.id = s.scope + '|' + s.key;
    s.order = i;
    s.pageTitle = s.scope === 'site' ? 'Every page' : page.title;
    var pin = document.createElement('div');
    pin.className = 'rv-pin' + (s.row ? ' rv-row' : '');
    pin.innerHTML = '<button type="button" class="rv-btn"></button>';
    s.btn = pin.firstChild;
    s.btn.addEventListener('click', function () { openNote(s); });
    s.mount.insertBefore(pin, s.before);
    s.el.classList.add('rv-target');
  });

  /* ---------- note pop-up ---------- */
  var noteDlg = dialog('rv-note',
    '<div class="rv-eyebrow"></div>' +
    '<h2 id="rv-note-title"></h2>' +
    '<p class="rv-help">Type what you\'d like changed here. Or tap <b>Start from the current text</b> and edit the wording directly.</p>' +
    '<p class="rv-hint" hidden></p>' +
    '<label class="rv-label" for="rv-text">Your note</label>' +
    '<textarea id="rv-text" rows="7" placeholder="Type here"></textarea>' +
    '<div class="rv-under"><button type="button" class="rv-link rv-start">Start from the current text</button><span class="rv-status" aria-live="polite"></span></div>' +
    '<div class="rv-actions"><button type="button" class="rv-primary rv-done">Done</button><button type="button" class="rv-link rv-remove">Remove my note</button></div>',
    'rv-note-title');
  var text = noteDlg.querySelector('textarea');
  var hintEl = noteDlg.querySelector('.rv-hint');
  var statusEl = noteDlg.querySelector('.rv-status');
  var startBtn = noteDlg.querySelector('.rv-start');
  var removeBtn = noteDlg.querySelector('.rv-remove');
  var coarse = window.matchMedia('(pointer: coarse)').matches;
  var active = null;
  var timer = null;

  function openNote(s) {
    if (panel.open) panel.close();
    active = s;
    s.current = readSection(s);
    var note = load().notes[s.id];
    noteDlg.querySelector('.rv-eyebrow').textContent = s.pageTitle;
    noteDlg.querySelector('h2').textContent = s.label;
    hintEl.textContent = s.hint;
    hintEl.hidden = !s.hint;
    text.value = note ? note.text : '';
    statusEl.textContent = '';
    syncNoteButtons();
    noteDlg.showModal();
    noteDlg.scrollTop = 0;
    if (!coarse) text.focus(); // on phones, let him read the pop-up before the keyboard covers it
  }

  function syncNoteButtons() {
    var has = text.value.trim().length > 0;
    startBtn.hidden = has;
    removeBtn.hidden = !has;
  }

  // Saves the open note. Empty text, or text identical to what's on the page, means no note.
  function commitNote() {
    clearTimeout(timer);
    if (!active) return 'empty';
    var s = active;
    var value = text.value.replace(/\s+$/, '');
    var same = !!value.trim() && squash(value) === squash(s.current);
    paint(update(function (st) {
      if (!value.trim() || same) delete st.notes[s.id];
      else st.notes[s.id] = {
        id: s.id, key: s.key, page: s.scope, pageTitle: s.pageTitle, label: s.label,
        order: s.order, text: value, updated: Date.now()
      };
    }));
    return same ? 'same' : value.trim() ? 'saved' : 'empty';
  }

  function showStatus(result) {
    statusEl.textContent = {
      saved: storageOK ? 'Saved on this device' : 'Not saved: send your notes before you leave this page',
      same: 'Same as the current text. Change it and it saves.',
      empty: ''
    }[result] || '';
  }

  text.addEventListener('input', function () {
    syncNoteButtons();
    statusEl.textContent = '';
    clearTimeout(timer);
    timer = setTimeout(function () { showStatus(commitNote()); }, 400);
  });

  startBtn.addEventListener('click', function () {
    text.value = active.current;
    syncNoteButtons();
    text.focus();
    text.setSelectionRange(0, 0);
    text.scrollTop = 0;
    showStatus('same');
  });

  removeBtn.addEventListener('click', function () {
    if (!window.confirm('Remove your note for "' + active.label + '"?')) return;
    text.value = '';
    noteDlg.close();
  });

  noteDlg.querySelector('.rv-done').addEventListener('click', function () { noteDlg.close(); });
  noteDlg.addEventListener('close', function () { commitNote(); active = null; });
  window.addEventListener('pagehide', function () { if (active) commitNote(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && active) commitNote(); });

  /* ---------- Notes switch + "My notes" button (bottom left; WhatsApp sits bottom right) ---------- */
  var dock = document.createElement('div');
  dock.className = 'rv-dock';
  dock.innerHTML = '<button type="button" class="rv-toggle" role="switch" aria-checked="false"><span class="rv-switch" aria-hidden="true"></span><span>Notes</span></button>' +
    '<button type="button" class="rv-fab" aria-haspopup="dialog"></button>';
  document.body.appendChild(dock);
  var toggle = dock.querySelector('.rv-toggle');
  var fab = dock.querySelector('.rv-fab');

  function isOn() { try { return localStorage.getItem(ON_KEY) === '1'; } catch (e) { return false; } }
  function setOn(on) {
    document.documentElement.classList.toggle('rv-on', on);
    toggle.setAttribute('aria-checked', String(on));
    toggle.setAttribute('aria-label', on ? 'Notes on: tap to see the site as it will look' : 'Notes off: tap to add notes');
    try { localStorage.setItem(ON_KEY, on ? '1' : '0'); } catch (e) {}
  }
  toggle.addEventListener('click', function () {
    var on = !document.documentElement.classList.contains('rv-on');
    setOn(on);
    if (on && !load().introSeen) intro();
  });

  var panel = dialog('rv-panel',
    '<div class="rv-eyebrow">' + SITE + ' &middot; website preview</div>' +
    '<h2 id="rv-panel-title">Your Notes</h2>' +
    '<p class="rv-help">Every section has a <span class="rv-chip">' + ICON_EDIT + 'Change this text</span> button. Only add a note where you want something changed.</p>' +
    (storageOK ? '' : '<p class="rv-warn">This browser isn\'t saving your notes. Send them before you close this page.</p>') +
    '<h3 class="rv-h3"><span>Pages to check</span><span class="rv-opened"></span></h3>' +
    '<ul class="rv-list rv-pages"></ul>' +
    '<h3 class="rv-h3"><span>Your notes</span><span class="rv-total"></span></h3>' +
    '<ul class="rv-list rv-notes"></ul>' +
    '<p class="rv-empty">No notes yet.</p>' +
    '<h3 class="rv-h3"><span>Send to ' + h(SEND_TO.name) + '</span></h3>' +
    '<div class="rv-parts" hidden><p class="rv-paste">Your notes are too long for one WhatsApp message, so they are split into <b class="rv-nparts"></b> parts. Tap Part 1, press send in WhatsApp, then come back here for the next one. Each part ticks off once you have sent it.</p><ol class="rv-partlist"></ol></div>' +
    '<div class="rv-send"><a class="rv-primary rv-wa" target="_blank" rel="noopener">Send on WhatsApp</a><a class="rv-secondary rv-mail">Send by email</a></div>' +
    '<p class="rv-paste rv-mailhint" hidden>Long notes are copied for you instead of typed in. If the message is empty when WhatsApp or your email opens, tap and hold in the message box and choose Paste.</p>' +
    '<div class="rv-under"><button type="button" class="rv-link rv-copy">Copy my notes</button><button type="button" class="rv-link rv-reset">Delete all my notes</button></div>' +
    '<p class="rv-small">Your notes are saved on this phone or computer until you send them. Notes made on another device won\'t show here.</p>',
    'rv-panel-title');
  var waLink = panel.querySelector('.rv-wa');
  var mailLink = panel.querySelector('.rv-mail');
  var outgoing = { text: '', waCopy: false, mailCopy: false };

  function message(st, notes) {
    var unopened = PAGES.filter(function (p) { return !st.visited[p.key]; });
    var out = [];
    if (!notes.length) {
      out.push('Hi ' + SEND_TO.name + ', I have no changes for the ' + SITE + ' website.');
    } else {
      out.push('Hi ' + SEND_TO.name + ', here are my notes on the ' + SITE + ' website.');
      var last = '';
      notes.forEach(function (n) {
        if (n.page !== last) { out.push('', '*' + n.pageTitle.toUpperCase() + '*'); last = n.page; }
        out.push('', '*' + n.label + '*', n.text.trim());
      });
      out.push('', 'Sections with notes: ' + notes.length);
    }
    out.push('', 'Pages opened: ' + (PAGES.length - unopened.length) + ' of ' + PAGES.length +
      (unopened.length ? ' (not opened yet: ' + unopened.map(function (p) { return p.title; }).join(', ') + ')' : ''));
    return out.join('\n');
  }

  /* Long notes: split into WhatsApp-sized parts, cutting between notes (or inside a very long note, between lines). */
  function fits(str) { return str.length <= PART_CHARS && encodeURIComponent(str).length <= WA_MAX - 300; }
  function chunks(txt) {
    if (fits(txt)) return [txt];
    var out = [], cur = '';
    txt.split('\n').forEach(function (line) {
      while (!fits(line)) { var cut = line.lastIndexOf(' ', 1500); cut = cut > 0 ? cut : 1500; out.push(cur ? cur + '\n' + line.slice(0, cut) : line.slice(0, cut)); cur = ''; line = line.slice(cut).trim(); }
      var next = cur ? cur + '\n' + line : line;
      if (fits(next)) cur = next; else { out.push(cur); cur = line; }
    });
    if (cur) out.push(cur);
    return out;
  }
  function parts(st, notes) {
    var full = message(st, notes);
    if (fits(full)) return null;
    var blocks = [];
    notes.forEach(function (n) {
      chunks(n.text.trim()).forEach(function (piece, i, all) {
        blocks.push({ page: n.page, pageTitle: n.pageTitle, text: '*' + n.label + (all.length > 1 ? ' (' + (i + 1) + ' of ' + all.length + ')' : '') + '*\n' + piece });
      });
    });
    var groups = [], cur = null;
    blocks.forEach(function (b) {
      var head = '*' + b.pageTitle.toUpperCase() + '*';
      if (cur) {
        var more = (cur.last === b.page ? '' : '\n\n' + head) + '\n\n' + b.text;
        if (fits(cur.body + more + '\n\n' + 'Hi ' + SEND_TO.name + ', my notes on the ' + SITE + ' website, part 10 of 10.')) {
          cur.body += more; cur.last = b.page; if (cur.pages.indexOf(b.pageTitle) < 0) cur.pages.push(b.pageTitle); return;
        }
      }
      cur = { body: head + (cur && cur.last === b.page ? ' (continued)' : '') + '\n\n' + b.text, last: b.page, pages: [b.pageTitle] };
      groups.push(cur);
    });
    var tail = full.slice(full.lastIndexOf('\n\nPages opened:'));
    return groups.map(function (g, i) {
      var last = i === groups.length - 1;
      return {
        pages: g.pages,
        text: 'Hi ' + SEND_TO.name + ', my notes on the ' + SITE + ' website, part ' + (i + 1) + ' of ' + groups.length + '.\n\n' + g.body +
          (last ? '\n\nSections with notes: ' + notes.length + tail : '\n\n(More in part ' + (i + 2) + ')')
      };
    });
  }

  function renderPanel(st) {
    var notes = sortedNotes(st);
    var opened = PAGES.filter(function (p) { return st.visited[p.key]; }).length;
    panel.querySelector('.rv-opened').textContent = opened + ' of ' + PAGES.length + ' opened';
    panel.querySelector('.rv-pages').innerHTML = PAGES.map(function (p) {
      var n = notes.filter(function (x) { return x.page === p.key; }).length;
      var here = p.key === pageKey;
      return '<li><a href="' + h(p.href) + '"' + (st.visited[p.key] ? ' class="seen"' : '') + (here ? ' aria-current="page"' : '') + '>' +
        '<i class="rv-tick" aria-hidden="true"></i><span class="rv-pt">' + h(p.title) + (here ? '<em>you\'re here</em>' : '') + '</span>' +
        (n ? '<b>' + n + (n === 1 ? ' note' : ' notes') + '</b>' : '') + '</a></li>';
    }).join('');

    var list = panel.querySelector('.rv-notes');
    panel.querySelector('.rv-total').textContent = notes.length ? String(notes.length) : '';
    list.hidden = !notes.length;
    panel.querySelector('.rv-empty').hidden = !!notes.length;
    panel.querySelector('.rv-reset').hidden = !notes.length;
    list.innerHTML = notes.map(function (n) {
      var where = n.page === 'site' ? page.href : hrefFor(n.page);
      return '<li><a href="' + h(where + '#note-' + n.key) + '" data-id="' + h(n.id) + '">' +
        '<b>' + h(n.pageTitle + ' · ' + n.label) + '</b><span>' + h(n.text.replace(/\s+/g, ' ')) + '</span></a></li>';
    }).join('');

    var msg = message(st, notes);
    var enc = encodeURIComponent(msg);
    outgoing = { text: msg, waCopy: enc.length > WA_MAX, mailCopy: enc.length > MAIL_MAX };
    waLink.href = 'https://wa.me/' + SEND_TO.whatsapp + (outgoing.waCopy ? '' : '?text=' + enc);
    mailLink.href = 'mailto:' + SEND_TO.email + '?subject=' + encodeURIComponent(SITE + ' website: my notes') +
      '&body=' + (outgoing.mailCopy ? encodeURIComponent('(Paste your notes here)') : enc);
    panel.querySelector('.rv-mailhint').hidden = !outgoing.mailCopy;

    var split = parts(st, notes);
    var sent = st.sentParts || {};
    panel.querySelector('.rv-parts').hidden = !split;
    waLink.hidden = !!split;
    waLink.style.display = split ? 'none' : '';
    if (split) {
      panel.querySelector('.rv-nparts').textContent = split.length;
      panel.querySelector('.rv-partlist').innerHTML = split.map(function (p, i) {
        var done = !!sent[p.text];
        return '<li><a class="rv-primary rv-part' + (done ? ' sent' : '') + '" target="_blank" rel="noopener" data-i="' + i + '" href="https://wa.me/' + SEND_TO.whatsapp + '?text=' + encodeURIComponent(p.text) + '">' +
          (done ? ICON_DONE + ' Part ' + (i + 1) + ' of ' + split.length + ' sent' : 'Send part ' + (i + 1) + ' of ' + split.length) +
          '<small>' + h(p.pages.join(', ')) + '</small></a></li>';
      }).join('');
    }
    outgoing.parts = split;
  }

  function legacyCopy(str) {
    var ta = document.createElement('textarea');
    ta.value = str;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    (panel.open ? panel : document.body).appendChild(ta); // outside an open modal, the page is inert
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return ok;
  }
  function copyText(str) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(str).then(function () { return true; }, function () { return legacyCopy(str); });
    }
    return Promise.resolve(legacyCopy(str));
  }

  panel.querySelector('.rv-partlist').addEventListener('click', function (e) {
    var a = e.target.closest('.rv-part');
    if (!a || !outgoing.parts) return;
    var part = outgoing.parts[+a.getAttribute('data-i')];
    // tick it off after WhatsApp has had a moment to open
    setTimeout(function () { renderPanel(update(function (st) { st.sentParts = st.sentParts || {}; st.sentParts[part.text] = 1; st.sentAt = Date.now(); })); }, 400);
  });
  waLink.addEventListener('click', function () {
    if (outgoing.waCopy) copyText(outgoing.text);
    update(function (st) { st.sentAt = Date.now(); });
  });
  mailLink.addEventListener('click', function () {
    if (outgoing.mailCopy) copyText(outgoing.text);
    update(function (st) { st.sentAt = Date.now(); });
  });
  panel.querySelector('.rv-copy').addEventListener('click', function (e) {
    var b = e.currentTarget;
    copyText(outgoing.text).then(function (ok) {
      b.textContent = ok ? 'Copied' : 'Couldn\'t copy on this device';
      setTimeout(function () { b.textContent = 'Copy my notes'; }, 2200);
    });
  });
  panel.querySelector('.rv-reset').addEventListener('click', function () {
    if (!window.confirm('Delete all your notes? This can\'t be undone.')) return;
    paint(update(function (st) { st.notes = {}; }));
  });
  panel.querySelector('.rv-notes').addEventListener('click', function (e) {
    var a = e.target.closest('a[data-id]');
    if (!a) return;
    var s = find(sections, function (x) { return x.id === a.getAttribute('data-id'); });
    if (!s) return; // the note is on another page: follow the link there
    e.preventDefault();
    panel.close();
    goTo(s);
  });

  fab.addEventListener('click', function () {
    renderPanel(load());
    panel.showModal();
    panel.scrollTop = 0;
  });

  function goTo(s) {
    s.el.scrollIntoView({ block: 'start' });
    openNote(s);
  }

  /* ---------- painting ---------- */
  function paint(st) {
    sections.forEach(function (s) {
      var has = !!(st.notes[s.id] && st.notes[s.id].text);
      var label = has ? 'Note saved · edit' : 'Change this text';
      s.btn.classList.toggle('has-note', has);
      s.btn.innerHTML = (has ? ICON_DONE : ICON_EDIT) + '<span>' + label + '</span>';
      s.btn.setAttribute('aria-label', label + ': ' + s.label);
    });
    var n = sortedNotes(st).length;
    fab.innerHTML = ICON_EDIT + '<span>My notes</span><b class="rv-count">' + n + '</b>';
    fab.setAttribute('aria-label', 'My notes (' + n + ')');
    if (panel.open) renderPanel(st);
  }
  window.addEventListener('storage', function (e) { if (e.key === STORE_KEY) paint(load()); });

  /* ---------- first time notes are switched on ---------- */
  function intro() {
    var hour = new Date().getHours();
    var greet = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
    var d = dialog('rv-intro',
      '<div class="rv-eyebrow">' + SITE + ' &middot; website preview</div>' +
      '<h2 id="rv-intro-title">' + greet + ' ' + h(CLIENT) + '</h2>' +
      '<p class="rv-lead">Notes are on. Every section of the site now has this button:</p>' +
      '<p><span class="rv-chip">' + ICON_EDIT + 'Change this text</span></p>' +
      '<ol class="rv-steps">' +
        '<li>Go through each page. The list is under <b>My notes</b>, bottom left.</li>' +
        '<li>Want something changed? Tap the button and type what it should say. Or tap <b>Start from the current text</b> and edit it.</li>' +
        '<li>Happy with a section? Leave it.</li>' +
        '<li>When you\'re done, open <b>My notes</b> and send them to me on WhatsApp.</li>' +
      '</ol>' +
      '<p class="rv-small">Your notes save on this device as you type, so you can stop and carry on later. Switch Notes off any time to see the site as it will look.</p>' +
      '<div class="rv-actions"><button type="button" class="rv-primary rv-go">Start</button></div>' +
      '<p class="rv-sign">' + h(SEND_TO.name) + '</p>',
      'rv-intro-title');
    d.querySelector('.rv-go').addEventListener('click', function () { d.close(); });
    d.addEventListener('close', function () { update(function (st) { st.introSeen = Date.now(); }); });
    d.showModal();
  }

  /* ---------- start ---------- */
  var state = update(function (st) { st.visited[pageKey] = Date.now(); });
  paint(state);

  var deepLink = /^#note-(.+)$/.exec(location.hash);
  setOn(isOn() || !!deepLink);
  if (deepLink) {
    var target = find(sections, function (x) { return x.key === decodeURIComponent(deepLink[1]); });
    history.replaceState(null, '', location.pathname + location.search);
    if (target) setTimeout(function () { goTo(target); }, 250);
  }
})();
