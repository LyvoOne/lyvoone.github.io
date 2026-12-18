/* Lyvo One – Homepage */
(function () {
  'use strict';

  var header = document.querySelector('.header');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lenis = window.lyvoLenis || null;
  var clamp01 = function (v) { return Math.min(1, Math.max(0, v)); };

  // Touch-Geräte: Beim Scrollen fährt die Browserleiste ein und aus, das Fenster ändert dabei
  // ständig seine Höhe. Das Titelbild merkt sich deshalb die Höhe vom Laden (--hero-h) und
  // passt sie nur an, wenn sich die Breite ändert (Drehen des Geräts).
  var coarse = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (coarse) {
    var lockedW = 0;
    var lockHeight = function () {
      if (window.innerWidth === lockedW) return;
      lockedW = window.innerWidth;
      document.documentElement.style.setProperty('--hero-h', window.innerHeight + 'px');
    };
    lockHeight();
    window.addEventListener('resize', lockHeight);
  }

  // Ruft fn einmal sofort und danach höchstens einmal pro Bild auf, wenn gescrollt oder die
  // Fenstergröße geändert wird. Alle Scroll-Effekte dieser Seite hängen daran.
  var onScrollFrame = function (fn) {
    var queued = false;
    var run = function () { queued = false; fn(); };
    var request = function () {
      if (!queued) { queued = true; requestAnimationFrame(run); }
    };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    if (lenis) lenis.on('scroll', request);
    fn();
  };

  // Header: oben transparent, sobald gescrollt wird hell (inverted=no, transparent=no).
  // Der Soft Scroll läuft am Ende langsam aus – würde man auf scrollY === 0 warten, käme
  // der Wechsel zurück spürbar zu spät. Deshalb zählt das Scroll-Ziel: Zeigt es auf den
  // Seitenanfang und ist das Titelbild schon fast oben, fadet der Header sofort zurück.
  var NEAR_TOP = 160;
  var hero = document.querySelector('.hhero');
  onScrollFrame(function () {
    if (!header) return;
    var y = window.scrollY;
    var target = lenis ? lenis.targetScroll : y;
    header.classList.toggle('is-light', target > 0 || y > NEAR_TOP);
    // Titelbild: Sobald gescrollt wird, fadet der Claim aus (schnell) und das Bild ins Weiß.
    if (hero) {
      var h = hero.offsetHeight || 1;
      hero.style.setProperty('--hero-text-fade', clamp01(y / (h * 0.25)).toFixed(3));
      // Parallax: Das Bild scrollt mit halber Geschwindigkeit hinaus, der Inhalt holt es ein.
      // Auf Touch-Geräten bleibt das Bild stehen: Dort scrollt der Browser selbst und das
      // nachgeführte Verschieben käme ein Bild zu spät an – das ruckelt.
      if (!coarse) hero.style.setProperty('--hero-shift', (-Math.min(y, h) * 0.5).toFixed(1) + 'px');
      hero.style.setProperty('--hero-fade', clamp01(y / (h * 0.575)).toFixed(3));
    }
  });

  /* ── Texte mit Einfärbung: starten in primary-20 und färben sich beim Scrollen Zeichen
        für Zeichen auf primary. Der Fortschritt hängt direkt an der Scrollposition. ── */
  var setupReveal = function (el) {
    var full = el.textContent;
    var chars = [];
    el.textContent = '';
    // Für Screenreader bleibt der Text ein zusammenhängender Satz.
    var sr = document.createElement('span');
    sr.className = 'reveal__sr';
    sr.textContent = full;
    el.appendChild(sr);
    full.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
      var word = document.createElement('span');
      word.className = 'reveal__word';
      word.setAttribute('aria-hidden', 'true');
      part.split('').forEach(function (c) {
        var ch = document.createElement('span');
        ch.className = 'reveal__char';
        ch.textContent = c;
        word.appendChild(ch);
        chars.push(ch);
      });
      el.appendChild(word);
    });
    el.classList.add('is-reveal');
    var lit = 0;
    onScrollFrame(function () {
      var r = el.getBoundingClientRect();
      var vh = window.innerHeight;
      // Start: Textanfang bei 65 % der Fensterhöhe; fertig: Textende bei 55 %.
      var p = (vh * 0.65 - r.top) / (r.height + vh * 0.1);
      var n = Math.round(clamp01(p) * chars.length);
      if (n === lit) return;
      var from = Math.min(n, lit), to = Math.max(n, lit);
      for (var i = from; i < to; i++) chars[i].classList.toggle('is-on', i < n);
      lit = n;
    });
  };
  Array.prototype.forEach.call(document.querySelectorAll('.hintro__text, .hstatement__text'), setupReveal);

  /* ── Team-Fläche: Die beiden Verläufe wandern langsam an zufällige Positionen.
        Start ist die Figma-Position (oben rechts / unten links). ── */
  var glows = document.querySelectorAll('[data-glow] .hteam__glow');
  if (glows.length && !reduced) {
    Array.prototype.forEach.call(glows, function (g, i) {
      var drift = function () {
        var dur = 5 + Math.random() * 4; // 5–9 s je Strecke
        // Jeder Verlauf bleibt grob in seiner Hälfte, damit sie sich nicht dauerhaft überlagern.
        var x = i === 0 ? 0.45 + Math.random() * 0.6 : -0.05 + Math.random() * 0.6;
        var y = -0.1 + Math.random() * 1.2;
        g.style.transition = 'transform ' + dur.toFixed(1) + 's ease-in-out, opacity ' + dur.toFixed(1) + 's ease-in-out';
        // Deckkraft atmet mit: höchstens der Figma-Wert (1), nie ganz weg.
        g.style.opacity = (0.35 + Math.random() * 0.65).toFixed(2);
        g.style.setProperty('--gx', x.toFixed(3));
        g.style.setProperty('--gy', y.toFixed(3));
        setTimeout(drift, dur * 1000);
      };
      setTimeout(drift, 100 + i * 400);
    });
  }

  /* ── Team-Fläche: Der Hintergrund blendet sich beim Hereinscrollen ein. 0 %, wenn die
        Fläche unten ins Fenster kommt; 100 %, sobald der Text am unteren Rand erscheint. ── */
  var teamCard = document.querySelector('.hteam__card');
  var teamIn = teamCard && teamCard.querySelector('.hteam__in');
  if (teamCard && teamIn) {
    onScrollFrame(function () {
      var c = teamCard.getBoundingClientRect();
      var dist = Math.max(1, teamIn.getBoundingClientRect().top - c.top);
      var p = (window.innerHeight - c.top) / dist;
      teamCard.style.setProperty('--team-bg', clamp01(p).toFixed(3));
    });
  }

  /* ── Kacheln (Gesundheit, Leben, Reisen): Ein Glow folgt dem Mauszeiger. ── */
  var cards = document.querySelector('.hcards');
  if (cards && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var cardEls = cards.querySelectorAll('.hcard');
    var glowEls = Array.prototype.map.call(cardEls, function (c) {
      var g = document.createElement('div');
      g.className = 'hcard__glow';
      c.appendChild(g);
      return g;
    });
    // Der Glow zieht dem Zeiger weich nach: Pro Bild schließt er einen Teil des Abstands.
    var tx = 0, ty = 0, gx = 0, gy = 0, running = false, inside = false;
    var EASE = 0.0225;
    var placeGlow = function () {
      gx += (tx - gx) * EASE;
      gy += (ty - gy) * EASE;
      // Erst alle Kacheln messen, dann schreiben: Sonst rechnet der Browser je Kachel neu.
      var rects = Array.prototype.map.call(cardEls, function (c) { return c.getBoundingClientRect(); });
      glowEls.forEach(function (g, i) {
        g.style.transform = 'translate(' + (gx - rects[i].left).toFixed(1) + 'px, ' + (gy - rects[i].top).toFixed(1) + 'px)';
      });
      // Weiterlaufen, solange der Glow noch nachzieht; die nächste Bewegung startet ihn wieder.
      if (Math.abs(tx - gx) > 0.5 || Math.abs(ty - gy) > 0.5) requestAnimationFrame(placeGlow);
      else running = false;
    };
    var start = function () {
      if (!running) { running = true; requestAnimationFrame(placeGlow); }
    };
    cards.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!inside) {
        inside = true;
        if (reduced || !cards.classList.contains('is-glow')) { gx = tx; gy = ty; } // beim Eintritt nicht quer hereinfliegen
        cards.classList.add('is-glow');
      }
      if (reduced) { gx = tx; gy = ty; }
      start();
    });
    onScrollFrame(function () { if (inside) start(); }); // Maus steht, die Kacheln bewegen sich
    cards.addEventListener('pointerleave', function () { inside = false; cards.classList.remove('is-glow'); });
  }

  /* ── Teaser-Reihe (mobil wischbar): Horizontale Rad-/Trackpad-Geste gehört der Reihe; alles
        Vertikale bleibt beim Seiten-Scroll (Soft Scroll), damit man einfach darüber hinwegscrollen kann. ── */
  var track = document.querySelector('[data-hscroll] .hscroll__track');
  if (track) {
    track.addEventListener('wheel', function (e) {
      if (track.scrollWidth <= track.clientWidth) return;
      var dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      if (Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
      e.preventDefault();
      e.stopPropagation();
      track.scrollLeft += dx;
    }, { passive: false });
  }

  /* ── Newsletter (Figma 12796:330): ungültige Adresse zeigt den Fehler, eine gültige wird an
        CleverReach gesendet (Double-Opt-in, weiter auf nl/email_confirmation_pending.html). ── */
  var nlForm = document.getElementById('newsletter-form');
  if (nlForm) {
    nlForm.noValidate = true; // ohne JavaScript prüft der Browser selbst (required, type=email)
    var nlField = nlForm.querySelector('.hnews__field');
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
