/* ===========================================================
   АнтиКомар — main.js  (vanilla, no dependencies)
   =========================================================== */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     НАСТРОЙКИ — отредактируйте под себя
     --------------------------------------------------------- */
  // Почта, на которую будут приходить замеры (через FormSubmit.co).
  // ВАЖНО: при первой отправке FormSubmit пришлёт на этот адрес письмо
  // активации — перейдите по ссылке в нём один раз, и заявки начнут приходить.
  // Для защиты от спама позже можно заменить адрес на персональный токен FormSubmit.
  var LEAD_EMAIL = "kin.olof1999@gmail.com";

  // Ссылка на ваш профиль/бота/канал в мессенджере MAX (если есть).
  // У MAX нет ссылок «по номеру», поэтому по умолчанию ведём на max.ru.
  // Пример: "https://max.ru/u/ваш_профиль"
  var MAX_LINK = "https://max.ru/";

  // Параметры калькулятора (можно менять)
  var PRICE_PER_M2 = 1600;   // ₽ за м² готовой сетки
  var MIN_PRICE    = 1000;   // минимальная цена за 1 сетку, ₽
  var DELIVERY_FEE = 400;    // ориентировочная доставка по городу, ₽ (0 — если бесплатно)

  /* ---------------------------------------------------------
     Хелперы
     --------------------------------------------------------- */
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  function fmt(n) { return Math.round(n).toLocaleString("ru-RU"); }

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    applyLinks();
    mobileMenu();
    stickyHeader();
    revealOnScroll();
    phoneMask($("#m-phone"));
    initCalculator();
    initMeasureForm();
    initFaq();
    backToTop();
    var y = $("#year"); if (y) y.textContent = new Date().getFullYear();
  }

  /* ---------- Подстановка ссылок MAX ---------- */
  function applyLinks() {
    ["#max-link", "#max-link-2"].forEach(function (sel) {
      var el = $(sel); if (el) el.href = MAX_LINK;
    });
    var dockMax = document.querySelector(".dock__max");
    if (dockMax) dockMax.href = MAX_LINK;
  }

  /* ---------- Мобильное меню ---------- */
  function mobileMenu() {
    var burger = $("#burger"), nav = $("#nav"), scrim = $("#nav-scrim");
    if (!burger || !nav) return;

    function open() {
      nav.classList.add("is-open");
      scrim.hidden = false;
      requestAnimationFrame(function () { scrim.classList.add("is-open"); });
      burger.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
    }
    function close() {
      nav.classList.remove("is-open");
      scrim.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      setTimeout(function () { scrim.hidden = true; }, 250);
    }
    function toggle() {
      nav.classList.contains("is-open") ? close() : open();
    }

    burger.addEventListener("click", toggle);
    scrim.addEventListener("click", close);
    $$("a", nav).forEach(function (a) { a.addEventListener("click", close); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) close();
    });
  }

  /* ---------- Тень шапки при скролле ---------- */
  function stickyHeader() {
    var header = $(".header");
    if (!header) return;
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Анимация появления ---------- */
  function revealOnScroll() {
    var items = $$(".reveal");
    if (!("IntersectionObserver" in window) || !items.length) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Маска телефона ---------- */
  function phoneMask(input) {
    if (!input) return;
    input.addEventListener("input", function () {
      var d = input.value.replace(/\D/g, "");
      if (d[0] === "8") d = "7" + d.slice(1);
      if (d[0] !== "7") d = "7" + d;
      d = d.slice(0, 11);
      var out = "+7";
      if (d.length > 1) out += " (" + d.slice(1, 4);
      if (d.length >= 4) out += ") " + d.slice(4, 7);
      if (d.length >= 7) out += "-" + d.slice(7, 9);
      if (d.length >= 9) out += "-" + d.slice(9, 11);
      input.value = out;
    });
    input.addEventListener("focus", function () {
      if (!input.value) input.value = "+7 ";
    });
  }

  /* ---------- Калькулятор ---------- */
  function initCalculator() {
    var w = $("#c-width"), h = $("#c-height"), q = $("#c-qty");
    if (!w || !h || !q) return;

    var elTotal = $("#c-total"), elPer = $("#c-per"),
        elArea = $("#c-area"), elUnit = $("#c-unit"), elCount = $("#c-count");

    function delivery() {
      var r = document.querySelector('input[name="c-delivery"]:checked');
      return r ? r.value : "pickup";
    }

    function unitPrice(area) {
      return Math.max(area * PRICE_PER_M2, MIN_PRICE);
    }

    function calc() {
      var W = parseFloat(w.value), H = parseFloat(h.value), Q = parseInt(q.value, 10);
      if (!(W > 0) || !(H > 0) || !(Q > 0)) {
        elTotal.textContent = "— ₽";
        elPer.textContent = "укажите размеры";
        elArea.textContent = elUnit.textContent = elCount.textContent = "—";
        return;
      }
      var area = (W / 100) * (H / 100);          // м² одной сетки
      var unit = unitPrice(area);
      var sum  = unit * Q;
      var deliv = delivery() === "delivery" ? DELIVERY_FEE : 0;
      var total = sum + deliv;

      elArea.textContent  = area.toFixed(2).replace(".", ",") + " м²";
      elUnit.textContent  = "от " + fmt(unit) + " ₽";
      elCount.textContent = Q + " шт";
      elTotal.textContent = "от " + fmt(total) + " ₽";
      elPer.textContent   = deliv
        ? "включая доставку ≈ " + fmt(deliv) + " ₽"
        : "самовывоз · Толмачёвская, 21А";
    }

    [w, h, q].forEach(function (el) { el.addEventListener("input", calc); });
    $$('input[name="c-delivery"]').forEach(function (r) { r.addEventListener("change", calc); });
    calc();

    // «Отправить эти размеры менеджеру» → переносим в форму
    var send = $("#c-send");
    if (send) {
      send.addEventListener("click", function () {
        var W = parseFloat(w.value), H = parseFloat(h.value), Q = parseInt(q.value, 10);
        if (W > 0 && H > 0 && Q > 0) {
          setFirstWinRow(W, H, Q);
          var d = delivery();
          var r = document.querySelector('form#measure-form input[name="Способ получения"][value="' +
                  (d === "delivery" ? "Доставка" : "Самовывоз") + '"]');
          if (r) r.checked = true;
        }
        // прокрутка к форме произойдёт по href="#measure"
      });
    }
  }

  /* ---------- Динамические строки окон в форме ---------- */
  function makeWinRow() {
    var row = document.createElement("div");
    row.className = "win-row";
    row.innerHTML =
      '<input class="input win-w" type="number" inputmode="numeric" min="20" max="300" placeholder="Ширина" aria-label="Ширина, см">' +
      '<input class="input win-h" type="number" inputmode="numeric" min="20" max="300" placeholder="Высота" aria-label="Высота, см">' +
      '<input class="input win-q" type="number" inputmode="numeric" min="1" max="50" placeholder="Кол-во" value="1" aria-label="Количество, шт">' +
      '<button type="button" class="win-row__rm" aria-label="Удалить окно">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14v2H5z"/></svg></button>';
    return row;
  }

  function getWinList() { return $("#win-list"); }

  function addWinRow(W, H, Q) {
    var list = getWinList();
    if (!list) return null;
    var row = makeWinRow();
    list.appendChild(row);
    if (W) $(".win-w", row).value = W;
    if (H) $(".win-h", row).value = H;
    if (Q) $(".win-q", row).value = Q;
    $(".win-row__rm", row).addEventListener("click", function () {
      if (getWinList().children.length > 1) row.remove();
      else clearRow(row);
    });
    return row;
  }

  function clearRow(row) {
    $(".win-w", row).value = "";
    $(".win-h", row).value = "";
    $(".win-q", row).value = "1";
  }

  function setFirstWinRow(W, H, Q) {
    var list = getWinList();
    if (!list) return;
    var row = list.children[0] || addWinRow();
    $(".win-w", row).value = W;
    $(".win-h", row).value = H;
    $(".win-q", row).value = Q;
  }

  function collectWindows() {
    return $$("#win-list .win-row").map(function (row) {
      return {
        w: parseFloat($(".win-w", row).value),
        h: parseFloat($(".win-h", row).value),
        q: parseInt($(".win-q", row).value, 10) || 1
      };
    }).filter(function (r) { return r.w > 0 && r.h > 0; });
  }

  /* ---------- Форма замеров ---------- */
  function initMeasureForm() {
    var form = $("#measure-form");
    if (!form) return;

    addWinRow(); // стартовая строка
    var addBtn = $("#win-add");
    if (addBtn) addBtn.addEventListener("click", function () {
      var r = addWinRow();
      if (r) $(".win-w", r).focus();
    });

    var msg = $("#m-msg"), submit = $("#m-submit");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearErrors(form);

      var name  = $("#m-name");
      var phone = $("#m-phone");
      var wins  = collectWindows();
      var ok = true;

      if (!name.value.trim()) { markInvalid(name); ok = false; }
      if (phone.value.replace(/\D/g, "").length < 11) { markInvalid(phone); ok = false; }
      if (!wins.length) {
        var first = $("#win-list .win-row");
        if (first) { markInvalid($(".win-w", first)); markInvalid($(".win-h", first)); }
        ok = false;
      }
      if (!ok) { showMsg(msg, "Заполните имя, телефон и хотя бы один размер окна.", false); return; }

      var deliv = (document.querySelector('input[name="Способ получения"]:checked') || {}).value || "Самовывоз";
      var maxc  = $("#m-max").value.trim();
      var comment = $("#m-comment").value.trim();
      var honey = (form.querySelector('[name="_honey"]') || {}).value || "";
      if (honey) return; // бот

      var winText = wins.map(function (r, i) {
        return "  " + (i + 1) + ") " + r.w + "×" + r.h + " см — " + r.q + " шт";
      }).join("\n");

      var payload = {
        "Имя": name.value.trim(),
        "Телефон": phone.value.trim(),
        "Контакт в MAX": maxc || "—",
        "Способ получения": deliv,
        "Размеры окон (см)": "\n" + winText,
        "Комментарий": comment || "—",
        "_subject": "Новый замер с сайта АнтиКомар — " + name.value.trim(),
        "_template": "table",
        "_captcha": "false"
      };

      setLoading(submit, true);
      sendLead(payload)
        .then(function () {
          form.reset();
          rebuildAfterReset();
          showMsg(msg, "Спасибо! Замеры отправлены — менеджер свяжется с вами в рабочее время (Пн–Пт, 8:00–17:00).", true);
        })
        .catch(function () {
          // Резервный вариант — открыть почтовый клиент с заполненным письмом
          showMsg(msg,
            "Не удалось отправить через сайт. Открываем письмо в вашей почте — просто нажмите «Отправить». " +
            "Либо позвоните: +7 913 383-90-98.", false);
          window.location.href = buildMailto(payload);
        })
        .then(function () { setLoading(submit, false); });
    });

    function rebuildAfterReset() {
      var list = getWinList();
      if (list) { list.innerHTML = ""; addWinRow(); }
    }
  }

  function sendLead(payload) {
    return fetch("https://formsubmit.co/ajax/" + encodeURIComponent(LEAD_EMAIL), {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error("bad status " + r.status);
      return r.json();
    });
  }

  function buildMailto(p) {
    var body =
      "Имя: " + p["Имя"] + "\n" +
      "Телефон: " + p["Телефон"] + "\n" +
      "Контакт в MAX: " + p["Контакт в MAX"] + "\n" +
      "Способ получения: " + p["Способ получения"] + "\n" +
      "Размеры окон (см):" + p["Размеры окон (см)"] + "\n" +
      "Комментарий: " + p["Комментарий"] + "\n";
    return "mailto:" + LEAD_EMAIL +
      "?subject=" + encodeURIComponent(p["_subject"]) +
      "&body=" + encodeURIComponent(body);
  }

  function setLoading(btn, on) {
    if (!btn) return;
    if (on) { btn.dataset.txt = btn.textContent; btn.textContent = "Отправляем…"; btn.disabled = true; }
    else { btn.textContent = btn.dataset.txt || "Отправить замеры"; btn.disabled = false; }
  }
  function showMsg(box, text, ok) {
    if (!box) return;
    box.textContent = text;
    box.className = "form__msg " + (ok ? "is-ok" : "is-err");
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function markInvalid(el) { if (el) el.classList.add("is-invalid"); }
  function clearErrors(form) { $$(".is-invalid", form).forEach(function (el) { el.classList.remove("is-invalid"); }); }

  // снять подсветку ошибки при вводе
  document.addEventListener("input", function (e) {
    if (e.target.classList && e.target.classList.contains("is-invalid")) e.target.classList.remove("is-invalid");
  });

  /* ---------- FAQ ---------- */
  function initFaq() {
    $$(".faq__item").forEach(function (item) {
      var btn = $(".faq__q", item), ans = $(".faq__a", item);
      if (!btn || !ans) return;
      btn.addEventListener("click", function () {
        var open = item.classList.toggle("is-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        ans.style.maxHeight = open ? ans.scrollHeight + "px" : null;
      });
    });
    window.addEventListener("resize", function () {
      $$(".faq__item.is-open .faq__a").forEach(function (a) { a.style.maxHeight = a.scrollHeight + "px"; });
    });
  }

  /* ---------- Наверх ---------- */
  function backToTop() {
    var btn = $("#totop");
    if (!btn) return;
    var onScroll = function () { btn.classList.toggle("is-show", window.scrollY > 600); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    btn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }

})();
