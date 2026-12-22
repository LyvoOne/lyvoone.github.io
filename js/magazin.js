/* Lyvo One – Magazin-Prototyp */
(function () {
  'use strict';

  /* ── Soft Scroll: weiches, nachlaufendes Scrollen (Lenis). Ohne Bibliothek oder bei
        „Bewegung reduzieren“ bleibt es beim normalen Scrollen. ── */
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 4); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new window.Lenis({ duration: 1.1, easing: easeOut, smoothWheel: true });
    var raf = function (time) { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    window.lyvoLenis = lenis; // für seiten-spezifische Skripte (home.js)
  }
  var header = document.querySelector('.header');
  var headerHeight = function () { return header ? header.offsetHeight : 0; };
  var softScrollTo = function (el) {
    // Der Header ist sticky – Sprungziele landen knapp darunter.
    if (lenis) lenis.scrollTo(el, { offset: -(headerHeight() + 32), duration: 1.4, easing: easeOut });
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  /* ── Mobile-Navigation (Figma 11137:10427): vollflächiges Menü in Highlight. Öffnet sich als
        Kreis aus dem Menü-Button heraus, die Einträge rücken gestaffelt nach. ── */
  var menuBtn = document.querySelector('.header__menu');
  if (menuBtn && header) {
    var mnav = document.createElement('div');
    mnav.className = 'mnav';
    mnav.id = 'mnav';
    mnav.setAttribute('role', 'dialog');
    mnav.setAttribute('aria-modal', 'true');
    mnav.setAttribute('aria-label', 'Menü');
    mnav.inert = true;
    var items = Array.prototype.map.call(header.querySelectorAll('.header__nav .header-item'), function (a, i) {
      var cur = a.getAttribute('aria-current') ? ' aria-current="page"' : '';
      return '<a class="mnav__link" style="--i:' + i + '" href="' + a.getAttribute('href') + '"' + cur + '>' + a.textContent.trim() + '</a>';
    }).join('');
    mnav.innerHTML =
      '<div class="mnav__bar"><button class="iconbtn iconbtn--inv mnav__close" type="button" aria-label="Menü schließen">' +
      '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18"/><path d="M6 6L18 18"/></svg></button></div>' +
      '<nav class="mnav__links" aria-label="Hauptnavigation">' + items + '</nav>' +
      '<nav class="mnav__legal" aria-label="Fußzeile" style="--i:' + header.querySelectorAll('.header__nav .header-item').length + '">' +
      Array.prototype.map.call(document.querySelectorAll('.footer__links a'), function (a) {
        var cur = a.getAttribute('aria-current') ? ' aria-current="page"' : '';
        return '<a class="linkbtn caps caps--m" href="' + a.getAttribute('href') + '"' + cur + '>' + a.textContent.trim() + '</a>';
      }).join('') + '</nav>';
    document.body.appendChild(mnav);
    menuBtn.setAttribute('aria-controls', 'mnav');
    menuBtn.setAttribute('aria-expanded', 'false');
    var mClose = mnav.querySelector('.mnav__close');
    var others = function () { return Array.prototype.filter.call(document.body.children, function (el) { return el !== mnav && el.tagName !== 'SCRIPT'; }); };
    var setMenu = function (open) {
      if (open === mnav.classList.contains('is-open')) return;
      if (open) {
        // Kreis beginnt in der Mitte des Menü-Buttons und reicht bis in die entfernteste Ecke
        var b = menuBtn.getBoundingClientRect();
        var cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        mnav.style.setProperty('--mx', cx + 'px');
        mnav.style.setProperty('--my', cy + 'px');
        mnav.style.setProperty('--mr', Math.ceil(Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy))) + 'px');
      }
      mnav.classList.toggle('is-open', open);
      mnav.inert = !open;
      others().forEach(function (el) { el.inert = open; });
      menuBtn.setAttribute('aria-expanded', String(open));
      document.documentElement.classList.toggle('is-menu-open', open);
      if (lenis) { if (open) lenis.stop(); else lenis.start(); }
      (open ? mClose : menuBtn).focus({ preventScroll: true });
    };
    menuBtn.addEventListener('click', function () { setMenu(true); });
    mClose.addEventListener('click', function () { setMenu(false); });
    // Ein Link schließt das Menü – auch Sprungmarken auf derselben Seite (z. B. Datenschutzerklärung im Impressum)
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    // Auf breiten Fenstern gibt es das Menü nicht – beim Vergrößern schließen
    window.matchMedia('(min-width: 768px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* ── Login (Prototyp): Es gibt noch keine Konten – jede Anmeldung schlägt fehl.
        Nichts wird gesendet oder gespeichert. ── */
  var login = document.getElementById('login-form');
  if (login) {
    var passField = login.querySelector('#login-pass').closest('.field');
    var passInput = login.querySelector('#login-pass');
    var setLoginError = function (on) {
      passField.classList.toggle('is-error', on);
      if (on) passInput.setAttribute('aria-describedby', 'login-error');
      else passInput.removeAttribute('aria-describedby');
    };
    login.addEventListener('input', function () { setLoginError(false); });
    login.addEventListener('submit', function (e) {
      e.preventDefault();
      passInput.value = '';
      setLoginError(true);
      passInput.focus();
    });
  }

  /* ── Artikel: Inhaltsverzeichnis (Desktop sticky rechts, Mobile sticky unten) ── */
  var body = document.querySelector('.abody');
  var chapters = Array.prototype.slice.call(document.querySelectorAll('[data-toc]'));
  if (body && chapters.length) {
    var tocList = document.querySelector('.toc__list');
    var mindex = document.querySelector('.mindex');
    var mBar = mindex.querySelector('.mindex__bar');
    var mLabel = mindex.querySelector('.mindex__label');
    var mList = mindex.querySelector('.mindex__list');
    var DEFAULT_LABEL = 'Inhalt';
    var links = [];

    // Die Links stehen im HTML (funktionieren ohne JavaScript); das Skript ergänzt die Leiste für
    // Mobile, markiert das aktuelle Kapitel und scrollt weich. Fehlt ein Link, wird er ergänzt.
    chapters.forEach(function (el, i) {
      var title = el.dataset.toc || el.textContent.trim();
      if (!el.id) el.id = 'kapitel-' + (i + 1);
      [[tocList, 'toc__link'], [mList, 'mindex__link']].forEach(function (pair) {
        var a = pair[0].querySelector('a[href="#' + el.id + '"]');
        if (!a) {
          var li = document.createElement('li');
          a = document.createElement('a');
          a.className = pair[1];
          a.href = '#' + el.id;
          a.textContent = title;
          li.appendChild(a);
          pair[0].appendChild(li);
        }
        a.dataset.index = i;
        a.addEventListener('click', function (e) {
          e.preventDefault();
          history.replaceState(null, '', '#' + el.id);
          softScrollTo(el);
        });
        links.push(a);
      });
    });

    var setOpen = function (open) {
      mindex.classList.toggle('is-open', open);
      mBar.setAttribute('aria-expanded', String(open));
      updateLabel();
    };

    var current = -1;
    var updateLabel = function () {
      var open = mindex.classList.contains('is-open');
      mLabel.textContent = open || current < 0
        ? DEFAULT_LABEL
        : (chapters[current].dataset.toc || chapters[current].textContent.trim());
    };

    var setCurrent = function (i) {
      if (i === current) return;
      current = i;
      links.forEach(function (a) {
        if (Number(a.dataset.index) === i) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
      updateLabel();
    };

    // Lesefortschritt: startet, sobald die Zusammenfassung unter dem Header verschwunden ist,
    // und steht auf 100 %, wenn „Anmerkungen?“ am unteren Fensterrand ankommt.
    var progress = document.querySelector('.progress');
    var summary = document.querySelector('.box--summary');
    var ending = document.querySelector('.remark');
    var updateProgress = function (vh) {
      if (!progress) return;
      var y = window.scrollY;
      var start = summary ? summary.getBoundingClientRect().bottom + y - headerHeight() : 0;
      var end = ending
        ? ending.getBoundingClientRect().top + y - vh
        : document.documentElement.scrollHeight - vh;
      var p = end > start ? Math.min(1, Math.max(0, (y - start) / (end - start))) : (y >= end ? 1 : 0);
      progress.style.setProperty('--progress', p.toFixed(4));
      progress.setAttribute('aria-valuenow', Math.round(p * 100));
    };

    var hero = document.querySelector('.hero');
    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight;
      updateProgress(vh);
      // Header wechselt in die helle Variante, sobald das Titelbild unter ihm ankommt.
      if (hero) header.classList.toggle('is-light', hero.getBoundingClientRect().top <= headerHeight());
      // Aktiv ist das letzte Kapitel, dessen Überschrift die Leselinie passiert hat.
      var line = headerHeight() + Math.min(200, vh * 0.3);
      var idx = -1;
      for (var i = 0; i < chapters.length; i++) {
        if (chapters[i].getBoundingClientRect().top <= line) idx = i;
        else break;
      }
      setCurrent(idx);

      // Mobile-Leiste nur zeigen, solange der Artikeltext im Viewport ist.
      var r = body.getBoundingClientRect();
      var visible = r.top < vh * 0.6 && r.bottom > vh * 0.5;
      mindex.classList.toggle('is-visible', visible);
      if (!visible && mindex.classList.contains('is-open')) setOpen(false);
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    mBar.addEventListener('click', function () {
      setOpen(!mindex.classList.contains('is-open'));
    });
    mList.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('click', function (e) {
      if (mindex.classList.contains('is-open') && !mindex.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mindex.classList.contains('is-open')) { setOpen(false); mBar.focus(); }
    });
  }

  /* ── Zurück zur vorigen Seite (data-back), z. B. nach der Anmeldung zum Newsletter: CleverReach leitet ohne
        eigenen Eintrag im Verlauf hierher. Ohne vorige Seite im Tab bleibt es beim Link (href). ── */
  Array.prototype.slice.call(document.querySelectorAll('[data-back]')).forEach(function (link) {
    link.addEventListener('click', function (e) {
      if (history.length < 2) return;
      e.preventDefault();
      history.back();
    });
  });

  /* ── Teilen ── */
  Array.prototype.slice.call(document.querySelectorAll('[data-share]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var data = { title: document.title, url: location.href };
      if (navigator.share) navigator.share(data).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(data.url).catch(function () {});
    });
  });

  /* ── Artikel teilen: Link kopieren, Check + Tooltip für 3 s ── */
  Array.prototype.slice.call(document.querySelectorAll('[data-copy-link]')).forEach(function (btn) {
    var wrap = btn.closest('.share');
    var tip = wrap.querySelector('.share__tip');
    var timer = null;
    btn.addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).catch(function () {});
      tip.textContent = 'Link kopiert';
      wrap.classList.add('is-copied');
      clearTimeout(timer);
      timer = setTimeout(function () { wrap.classList.remove('is-copied'); }, 3000);
    });
  });

  /* ── Formular „Anmerkungen?“ (ohne Server: Hinweis per E-Mail an hello@lyvo.one) ── */
  var form = document.getElementById('remark-form');
  if (form) {
    form.noValidate = true; // ohne JavaScript prüft der Browser selbst (required)
    var field = form.querySelector('.field--required');
    var text = field.querySelector('textarea');
    text.addEventListener('input', function () { field.classList.remove('is-error'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!text.value.trim()) {
        field.classList.add('is-error');
        text.focus();
        return;
      }
      // Figma 9149:3652: „E-Mail senden“ öffnet das Mailprogramm mit vorbereiteter Nachricht
      var title = (document.querySelector('h1') || {}).textContent || document.title;
      var body = text.value.trim() + '\n\n—\nArtikel: ' + title.trim() + '\n' + location.href.split('#')[0];
      location.href = 'mailto:hello@lyvo.one?subject=' + encodeURIComponent('Anmerkung zum Artikel: ' + title.trim()) + '&body=' + encodeURIComponent(body);
    });
  }

  /* ── Newsletter im Artikel: klebt ab 1200 × 800 px unten im Fenster (is-sticky, magazin.css). Das Inhaltsverzeichnis
        wird so viel kürzer, und die Spalte des Newsletters beginnt so tief, dass immer --anews-gap Abstand bleibt. ── */
  var anews = document.querySelector('.anews');
  var toc = document.querySelector('.toc');
  if (anews && toc && window.ResizeObserver) {
    var rail = anews.parentElement;
    var sticks = window.matchMedia('(min-width: 1200px) and (min-height: 800px)');
    var makeRoom = function () {
      rail.classList.toggle('is-sticky', sticks.matches);
      if (sticks.matches) {
        var gap = parseFloat(getComputedStyle(rail).getPropertyValue('--anews-gap'));
        toc.style.setProperty('--anews-space', (anews.offsetHeight + parseFloat(getComputedStyle(anews).bottom) + gap) + 'px');
        // .toc-rail steht über .abody, das oben an .aflow (die Spalte) anschließt
        rail.style.setProperty('--anews-top', (toc.parentElement.offsetTop + toc.offsetHeight + gap) + 'px');
      } else {
        toc.style.removeProperty('--anews-space');
        rail.style.removeProperty('--anews-top');
      }
    };
    var observer = new ResizeObserver(makeRoom);
    observer.observe(anews);
    observer.observe(toc);
    sticks.addEventListener('change', makeRoom);
  }

  /* ── Newsletter (Figma 12796:330): ungültige Adresse zeigt den Fehler, eine gültige wird an
        CleverReach gesendet (Double-Opt-in, weiter auf newsletter/email_confirmation_pending.html). ── */
  var nlForm = document.getElementById('newsletter-form');
  if (nlForm) {
    nlForm.noValidate = true; // ohne JavaScript prüft der Browser selbst (required, type=email)
    var nlField = nlForm.querySelector('.nlfield');
    var nlInput = nlForm.querySelector('#nl-email');
    var setError = function (on) {
      nlField.classList.toggle('is-error', on);
      if (on) { nlInput.setAttribute('aria-invalid', 'true'); nlInput.setAttribute('aria-describedby', 'nl-error'); }
      else { nlInput.removeAttribute('aria-invalid'); nlInput.removeAttribute('aria-describedby'); }
    };
    nlInput.addEventListener('input', function () { setError(false); });
    nlForm.addEventListener('submit', function (e) {
      var v = nlInput.value.trim();
      if (!v || !nlInput.checkValidity() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
        e.preventDefault();
        setError(true);
        nlInput.focus();
      }
    });
  }
})();
