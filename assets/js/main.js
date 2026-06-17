/* ============================================================
   АнтиКомар — москитные сетки | main.js
   ============================================================ */
(function () {
  'use strict';

  /* ============================================================
     КОНФИГУРАЦИЯ — всё, что меняется, лежит здесь, в одном месте
     ============================================================ */
  var SITE = {
    phone: '+7 913 383-90-98',
    phoneHref: 'tel:+79133839098',

    // 👇👇👇  ЗАМЕНИТЕ на реальную ссылку чата в MAX-мессенджере  👇👇👇
    maxLink: 'MAX_LINK_HERE',
    // 👆👆👆  (одно место — обновится во всех кнопках «Написать в MAX»)  👆👆👆

    // Параметры калькулятора стоимости (легко редактировать)
    calc: {
      unit: 'см',
      pricePerM2: 950,        // базовая цена за 1 м² сетки, ₽
      handlingPerPiece: 350,  // изготовление: рамка, уголки, крепления, ручки — за изделие, ₽
      minPiece: 700,          // минимальная стоимость одного изделия, ₽
      minSideCm: 20,          // меньше — предупреждаем
      maxSideCm: 250,         // больше — индивидуальный расчёт
      roundTo: 10,            // округление цены, ₽
      // скидка за количество (коэффициент на объём)
      volumeTiers: [
        { min: 5, factor: 0.92, label: '−8%' },
        { min: 3, factor: 0.96, label: '−4%' }
      ]
    }
  };

  /* ============================================================
     ФОРМУЛА РАСЧЁТА — вынесена в отдельную чистую функцию
     Вход: ширина и высота в сантиметрах, количество (шт)
     ============================================================ */
  function volumeFactor(qty, c) {
    for (var i = 0; i < c.volumeTiers.length; i++) {
      if (qty >= c.volumeTiers[i].min) return c.volumeTiers[i];
    }
    return { factor: 1, label: null };
  }

  function calcPrice(widthCm, heightCm, qty) {
    var c = SITE.calc;
    qty = Math.max(1, Math.min(50, Math.floor(qty || 0)));

    if (!widthCm || !heightCm || widthCm <= 0 || heightCm <= 0) {
      return { status: 'empty', qty: qty };
    }

    // площадь одного изделия, м²
    var areaM2 = (widthCm / 100) * (heightCm / 100);

    // стоимость одного изделия = площадь × цена/м² + изготовление, но не ниже минимума
    var piece = areaM2 * c.pricePerM2 + c.handlingPerPiece;
    piece = Math.max(piece, c.minPiece);

    // коэффициент на количество (объём)
    var vol = volumeFactor(qty, c);
    var total = piece * qty * vol.factor;

    // округление
    var round = function (v) { return Math.round(v / c.roundTo) * c.roundTo; };

    var status = 'ok';
    if (widthCm < c.minSideCm || heightCm < c.minSideCm) status = 'small';
    else if (widthCm > c.maxSideCm || heightCm > c.maxSideCm) status = 'large';

    return {
      status: status,
      areaM2: areaM2,
      piece: round(piece),
      qty: qty,
      volume: vol,
      total: round(total)
    };
  }

  /* ---------- helpers ---------- */
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var rub = function (n) { return new Intl.NumberFormat('ru-RU').format(n) + ' ₽'; };

  /* ---------- Wire phone & MAX links from config (single source) ---------- */
  $$('.js-call').forEach(function (el) {
    if (el.tagName === 'A') el.setAttribute('href', SITE.phoneHref);
  });
  var maxIsReal = /^https?:\/\//i.test(SITE.maxLink);
  $$('.js-max').forEach(function (el) {
    el.setAttribute('href', SITE.maxLink);
    if (maxIsReal) { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener'); }
  });
  if (!maxIsReal) {
    console.info('[АнтиКомар] Замените SITE.maxLink в assets/js/main.js на реальную ссылку MAX (сейчас заглушка "' + SITE.maxLink + '").');
  }

  /* ============================================================
     КАЛЬКУЛЯТОР
     ============================================================ */
  var wEl = $('#calc-width');
  var hEl = $('#calc-height');
  var qEl = $('#calc-qty');

  function renderCalc() {
    if (!wEl || !hEl || !qEl) return;
    var r = calcPrice(parseFloat(wEl.value), parseFloat(hEl.value), parseInt(qEl.value, 10));

    var totalEl = $('#calc-total');
    var warnEl = $('#calc-warn');
    var b = {
      area: $('[data-k="area"]'),
      piece: $('[data-k="piece"]'),
      qty: $('[data-k="qty"]'),
      discRow: $('[data-k="discount-row"]'),
      disc: $('[data-k="discount"]')
    };

    if (r.status === 'empty') {
      totalEl.textContent = '—';
      b.area.textContent = '—';
      b.piece.textContent = '—';
      b.qty.textContent = r.qty + ' шт';
      b.discRow.hidden = true;
      warnEl.hidden = true;
      return;
    }

    totalEl.textContent = '≈ ' + rub(r.total);
    b.area.textContent = r.areaM2.toFixed(2).replace('.', ',') + ' м²';
    b.piece.textContent = '≈ ' + rub(r.piece);
    b.qty.textContent = r.qty + ' шт';

    if (r.volume.label) {
      b.discRow.hidden = false;
      b.disc.textContent = r.volume.label;
    } else {
      b.discRow.hidden = true;
    }

    if (r.status === 'small') {
      warnEl.hidden = false;
      warnEl.textContent = 'Очень маленький размер — для таких сеток цену лучше подтвердить у менеджера.';
    } else if (r.status === 'large') {
      warnEl.hidden = false;
      warnEl.textContent = 'Размер больше стандартного — нужен индивидуальный расчёт. Оставьте заявку, посчитаем точно.';
    } else {
      warnEl.hidden = true;
    }
  }

  [wEl, hEl, qEl].forEach(function (el) {
    if (el) el.addEventListener('input', renderCalc);
  });

  // stepper (количество)
  $$('.stepper__btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var step = parseInt(btn.getAttribute('data-step'), 10);
      var v = Math.max(1, Math.min(50, (parseInt(qEl.value, 10) || 1) + step));
      qEl.value = v;
      renderCalc();
    });
  });

  // «Оставить заявку на расчёт» — переносим размеры в форму заявки
  $$('.js-lead-from-calc').forEach(function (el) {
    el.addEventListener('click', function () {
      var msg = $('#lead-msg');
      if (msg && wEl && hEl && qEl && wEl.value && hEl.value) {
        msg.value = wEl.value + '×' + hEl.value + ' см, ' + (qEl.value || 1) + ' шт';
      }
    });
  });

  renderCalc();

  /* ============================================================
     Заявка (lead form) — демо без бэкенда
     ============================================================ */
  var leadPhone = $('#lead-phone');
  if (leadPhone) {
    leadPhone.addEventListener('input', function () {
      var d = leadPhone.value.replace(/\D/g, '');
      if (d.startsWith('8')) d = '7' + d.slice(1);
      if (d && !d.startsWith('7')) d = '7' + d;
      d = d.slice(0, 11);
      var out = d ? '+7' : '';
      if (d.length > 1) out += ' (' + d.slice(1, 4);
      if (d.length >= 4) out += ') ' + d.slice(4, 7);
      if (d.length >= 7) out += '-' + d.slice(7, 9);
      if (d.length >= 9) out += '-' + d.slice(9, 11);
      leadPhone.value = out;
    });
  }

  var leadForm = $('#lead-form');
  if (leadForm) {
    leadForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#lead-name');
      var ok = true;
      [name, leadPhone].forEach(function (f) {
        var valid = f === leadPhone
          ? f.value.replace(/\D/g, '').length >= 11
          : f.value.trim().length >= 2;
        f.classList.toggle('invalid', !valid);
        if (!valid) ok = false;
      });
      if (!ok) { (name.value.trim().length < 2 ? name : leadPhone).focus(); return; }

      var success = $('#lead-success');
      var btn = $('button[type="submit"]', leadForm);
      if (btn) { btn.disabled = true; btn.textContent = 'Отправляем…'; }

      // Демо: бэкенда нет — имитируем успех. Для продакшена отправьте на CRM/почту.
      setTimeout(function () {
        if (success) success.hidden = false;
        leadForm.reset();
        if (btn) { btn.disabled = false; btn.textContent = 'Отправить заявку'; }
        setTimeout(function () { if (success) success.hidden = true; }, 7000);
      }, 600);
    });
  }

  /* ============================================================
     FAQ — аккордеон (открыт только один пункт)
     ============================================================ */
  var faqItems = $$('.faq__item');
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (item.open) {
        faqItems.forEach(function (other) { if (other !== item) other.open = false; });
      }
    });
  });

  /* ============================================================
     Sticky header + back to top
     ============================================================ */
  var header = $('.header');
  var toTop = $('#totop');
  function onScroll() {
    if (header) header.classList.toggle('is-stuck', window.scrollY > 10);
    if (toTop) toTop.classList.toggle('is-visible', window.scrollY > 700);
  }
  if (toTop) {
    toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* ============================================================
     Мобильное меню
     ============================================================ */
  var burger = $('#burger');
  var nav = $('#nav');
  var scrim = $('#nav-scrim');
  function closeMenu() {
    if (!nav) return;
    nav.classList.remove('is-open');
    burger.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    if (scrim) { scrim.classList.remove('is-open'); setTimeout(function () { scrim.hidden = true; }, 350); }
    document.body.style.overflow = '';
  }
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
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* ============================================================
     Активная ссылка навигации + reveal на скролле
     ============================================================ */
  var navLinks = $$('.nav a');
  var sections = navLinks.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var id = '#' + en.target.id;
          navLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === id); });
        }
      });
    }, { threshold: 0.25, rootMargin: '-30% 0px -55% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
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

  /* ---------- Год в подвале ---------- */
  var yEl = $('[data-year]');
  if (yEl) yEl.textContent = new Date().getFullYear();

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
