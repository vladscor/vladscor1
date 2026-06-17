/* ============================================================
   СВОИ — студия красоты | main.js
   ============================================================ */
(function () {
  'use strict';

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Sticky header shadow ---------- */
  var header = $('.header');
  var onScroll = function () {
    if (header) header.classList.toggle('is-stuck', window.scrollY > 10);
    toggleToTop();
  };

  /* ---------- Mobile menu ---------- */
  var burger = $('#burger');
  var nav = $('#nav');
  var scrim = $('#nav-scrim');
  var closeMenu = function () {
    if (!nav) return;
    nav.classList.remove('is-open');
    burger.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    if (scrim) { scrim.classList.remove('is-open'); setTimeout(function () { scrim.hidden = true; }, 350); }
    document.body.style.overflow = '';
  };
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
      if (scrim) {
        if (open) { scrim.hidden = false; requestAnimationFrame(function () { scrim.classList.add('is-open'); }); }
        else { scrim.classList.remove('is-open'); setTimeout(function () { scrim.hidden = true; }, 350); }
      }
    });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });
    if (scrim) scrim.addEventListener('click', closeMenu);
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeMenu(); closeLightbox(); }
  });

  /* ---------- Reveal on scroll ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          // small stagger for grouped items
          var sibs = $$('.reveal', en.target.parentNode);
          var idx = sibs.indexOf(en.target);
          en.target.style.transitionDelay = Math.min(idx, 6) * 70 + 'ms';
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- Price tabs ---------- */
  var tabs = $$('.tab');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var key = tab.getAttribute('data-tab');
      tabs.forEach(function (t) { t.classList.remove('is-active'); });
      tab.classList.add('is-active');
      $$('.panel').forEach(function (p) {
        p.classList.toggle('is-active', p.getAttribute('data-panel') === key);
      });
    });
  });

  /* ---------- Active nav link on scroll ---------- */
  var navLinks = $$('.nav a');
  var sections = navLinks
    .map(function (a) { return $(a.getAttribute('href')); })
    .filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var id = '#' + en.target.id;
          navLinks.forEach(function (a) {
            a.classList.toggle('is-active', a.getAttribute('href') === id);
          });
        }
      });
    }, { threshold: 0.45, rootMargin: '-30% 0px -55% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- Phone mask (RU) ---------- */
  var phone = $('#phone');
  if (phone) {
    phone.addEventListener('input', function () {
      var d = phone.value.replace(/\D/g, '');
      if (d.startsWith('8')) d = '7' + d.slice(1);
      if (!d.startsWith('7')) d = '7' + d;
      d = d.slice(0, 11);
      var out = '+7';
      if (d.length > 1) out += ' (' + d.slice(1, 4);
      if (d.length >= 4) out += ') ' + d.slice(4, 7);
      if (d.length >= 7) out += '-' + d.slice(7, 9);
      if (d.length >= 9) out += '-' + d.slice(9, 11);
      phone.value = out;
    });
  }

  /* ---------- Booking form ---------- */
  var form = $('#booking-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#name');
      var ok = true;
      [name, phone].forEach(function (f) {
        var valid = f === phone
          ? f.value.replace(/\D/g, '').length >= 11
          : f.value.trim().length >= 2;
        f.classList.toggle('invalid', !valid);
        if (!valid) ok = false;
      });
      if (!ok) return;

      var success = $('#form-success');
      var btn = $('button[type="submit"]', form);
      if (btn) { btn.disabled = true; btn.textContent = 'Отправляем…'; }

      // Demo: no backend — simulate success
      setTimeout(function () {
        if (success) success.hidden = false;
        form.reset();
        if (btn) { btn.disabled = false; btn.textContent = 'Получить скидку 15%'; }
        setTimeout(function () { if (success) success.hidden = true; }, 6000);
      }, 700);
    });
  }

  /* ---------- Gallery lightbox ---------- */
  var items = $$('#gallery-grid .masonry__item');
  var lb = $('#lightbox');
  var lbImg = $('#lb-img');
  var current = 0;
  var srcs = items.map(function (a) { return a.getAttribute('href'); });
  var alts = items.map(function (a) { var im = $('img', a); return im ? im.alt : ''; });

  function openLightbox(i) {
    current = i;
    lbImg.src = srcs[i];
    lbImg.alt = alts[i] || '';
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    if (!lb || !lb.classList.contains('is-open')) return;
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  function step(dir) {
    current = (current + dir + srcs.length) % srcs.length;
    lbImg.src = srcs[current];
    lbImg.alt = alts[current] || '';
  }
  items.forEach(function (a, i) {
    a.addEventListener('click', function (e) { e.preventDefault(); openLightbox(i); });
  });
  if (lb) {
    $('#lb-close').addEventListener('click', closeLightbox);
    $('#lb-prev').addEventListener('click', function (e) { e.stopPropagation(); step(-1); });
    $('#lb-next').addEventListener('click', function (e) { e.stopPropagation(); step(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLightbox(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
  }

  /* ---------- Back to top ---------- */
  var toTop = $('#totop');
  function toggleToTop() {
    if (toTop) toTop.classList.toggle('is-visible', window.scrollY > 600);
  }
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Year in footer (kept dynamic) ---------- */
  var yEl = document.querySelector('[data-year]');
  if (yEl) yEl.textContent = new Date().getFullYear();

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
