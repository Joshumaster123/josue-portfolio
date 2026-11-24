(function () {
  var html = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- language ---------- */
  var langBtns = document.querySelectorAll('.lang button');
  function setLang(l) {
    html.lang = l;
    langBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.set === l)); });
    store.set('lang', l);
  }
  var q = new URLSearchParams(location.search).get('lang');
  var initialLang = (q === 'es' || q === 'en') ? q :
    (store.get('lang') || ((navigator.language || 'en').toLowerCase().indexOf('es') === 0 ? 'es' : 'en'));
  setLang(initialLang);
  langBtns.forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.set); }); });

  /* ---------- theme ---------- */
  var themeBtn = document.querySelector('.theme');
  function setTheme(t) {
    html.setAttribute('data-theme', t);
    if (themeBtn) themeBtn.textContent = t === 'dark' ? '☀' : '◐';
    store.set('theme', t);
  }
  var qt = new URLSearchParams(location.search).get('theme');
  var savedTheme = (qt === 'dark' || qt === 'light') ? qt : store.get('theme');
  setTheme(savedTheme || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  if (themeBtn) themeBtn.addEventListener('click', function () {
    setTheme(html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  /* ---------- clock (Lima) ---------- */
  var clocks = document.querySelectorAll('.clock');
  function tick() {
    try {
      var t = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Lima' }).format(new Date());
      clocks.forEach(function (c) { c.textContent = t + ' PET'; });
    } catch (e) {}
  }
  tick(); setInterval(tick, 30000);

  /* ---------- scroll progress ---------- */
  var bar = document.querySelector('.progress');
  function onScroll() {
    if (!bar) return;
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(scrollY / h, 1) : 0) + ')';
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- reveal on scroll ---------- */
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }
  // Failsafe: never leave content hidden (background tabs pause observers; printing needs everything visible).
  function revealAll() { rv.forEach(function (el) { el.classList.add('in'); }); }
  setTimeout(function () { if (document.hidden) revealAll(); }, 1200);
  document.addEventListener('visibilitychange', function () { if (document.hidden) revealAll(); });
  addEventListener('beforeprint', revealAll);

  /* ---------- nav highlight ---------- */
  var links = document.querySelectorAll('.nav a');
  var secs = [].map.call(links, function (a) { return document.querySelector(a.getAttribute('href')); });
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
        }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    secs.forEach(function (s) { if (s) so.observe(s); });
  }

  /* ---------- live-preview facades ---------- */
  function fit(vp, frame, w) {
    frame.style.transform = 'scale(' + (vp.clientWidth / w) + ')';
  }
  document.querySelectorAll('.viewport[data-live]').forEach(function (vp) {
    var btn = vp.querySelector('.try');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var w = parseInt(vp.dataset.w || '1280', 10), h = parseInt(vp.dataset.h || '800', 10);
      var f = document.createElement('iframe');
      f.src = vp.dataset.live + (vp.dataset.live.indexOf('?') > -1 ? '&' : '?') + 'lang=' + html.lang; // demos that support ?lang= follow the portfolio's language
      f.title = vp.dataset.title || 'Live preview';
      f.width = w; f.height = h;
      f.loading = 'lazy';
      f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups');
      var img = vp.querySelector('img'); if (img) img.remove();
      btn.remove();
      vp.appendChild(f);
      fit(vp, f, w);
      if ('ResizeObserver' in window) new ResizeObserver(function () { fit(vp, f, w); }).observe(vp);
      else addEventListener('resize', function () { fit(vp, f, w); });
    });
  });

  /* ---------- automation lab tabs (WAI-ARIA tabs; without JS every panel stays visible) ---------- */
  document.querySelectorAll('.lab').forEach(function (lab) {
    var tabs = [].slice.call(lab.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (panels[j]) panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, to = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') to = (i + 1) % n;
        else if (k === 'ArrowUp' || k === 'ArrowLeft') to = (i - 1 + n) % n;
        else if (k === 'Home') to = 0;
        else if (k === 'End') to = n - 1;
        if (to !== null) { e.preventDefault(); select(to, true); }
      });
    });
    select(0, false);
  });
  // Printing shows every workflow.
  addEventListener('beforeprint', function () { document.querySelectorAll('.wf').forEach(function (p) { p.hidden = false; }); });

  /* ---------- screenshot galleries ---------- */
  document.querySelectorAll('[data-gal]').forEach(function (gal) {
    var main = gal.querySelector('[data-gal-main]');
    var btns = [].slice.call(gal.querySelectorAll('.thumbs button'));
    if (!main) return;
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('aria-pressed') === 'true') return;
        btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); x.classList.toggle('on', x === b); });
        main.classList.add('swap');
        var next = new Image();
        next.onload = next.onerror = function () {
          main.src = b.dataset.src;
          main.alt = b.dataset.alt || '';
          main.classList.remove('swap');
        };
        next.src = b.dataset.src;
      });
    });
  });

  /* ---------- personal photos (portrait + gallery), only if photos.json has entries ---------- */
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (html) n.innerHTML = html;
    return n;
  }
  function esc(t) { return String(t || '').replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  fetch('./photos.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d) return;
    if (d.portrait && d.portrait.src) {
      var hero = document.querySelector('.hero');
      var fig = el('figure', { class: 'portrait' },
        '<img src="' + esc(d.portrait.src) + '" width="' + (d.portrait.w || 800) + '" height="' + (d.portrait.h || 1000) + '" alt="' + esc(d.portrait.alt_en || 'Josué Carrillo') + '" decoding="async" />');
      if (hero) hero.insertBefore(fig, hero.firstChild);
    }
    if (d.gallery && d.gallery.length) {
      var items = d.gallery.map(function (g) {
        var cap = (g.cap_en || g.cap_es)
          ? '<figcaption><span data-en>' + esc(g.cap_en || g.cap_es) + '</span><span data-es>' + esc(g.cap_es || g.cap_en) + '</span></figcaption>' : '';
        return '<figure class="shot-p"><img src="' + esc(g.src) + '" width="' + (g.w || 1200) + '" height="' + (g.h || 800) + '" alt="' + esc(g.alt_en || g.cap_en || '') + '" loading="lazy" decoding="async" />' + cap + '</figure>';
      }).join('');
      var sec = el('section', { class: 'sec', id: 'beyond' },
        '<div class="sec-head"><b><span data-en>Beyond the code</span><span data-es>Más allá del código</span></b><span>—</span></div>' +
        '<p class="lead"><span data-en>Training, camps and trips: where the discipline comes from.</span><span data-es>Entrenamiento, campamentos y viajes: de dónde viene la disciplina.</span></p>' +
        '<div class="gallery">' + items + '</div>');
      var about = document.getElementById('about');
      if (about && about.parentNode) about.parentNode.insertBefore(sec, about);
    }
  }).catch(function () { /* no photos yet: nothing to show */ });
})();
