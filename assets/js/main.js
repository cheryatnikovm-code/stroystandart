/* ==========================================================================
   СтройСтандарт — interactions
   Vanilla JS, no dependencies
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- header state ---------- */
  var header = $("#header");
  var lastScroll = 0;

  function onScroll() {
    var y = window.pageYOffset;
    if (header) header.classList.toggle("is-scrolled", y > 12);
    lastScroll = y;
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  var burger = $("#burger");
  var nav = $("#nav");

  function closeMenu() {
    if (!nav || !burger) return;
    nav.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Открыть меню");
    document.body.classList.remove("no-scroll");
  }

  function openMenu() {
    if (!nav || !burger) return;
    nav.classList.add("is-open");
    burger.setAttribute("aria-expanded", "true");
    burger.setAttribute("aria-label", "Закрыть меню");
    document.body.classList.add("no-scroll");
  }

  if (burger && nav) {
    burger.addEventListener("click", function () {
      if (nav.classList.contains("is-open")) closeMenu();
      else openMenu();
    });

    $$(".nav__link, .nav__phone", nav).forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1024) closeMenu();
    });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = $$(".reveal");

  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var delay = parseFloat(el.dataset.delay || "0");
          if (delay) el.style.transitionDelay = delay + "ms";
          el.classList.add("is-visible");
          revealObserver.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  // stagger cards inside grids
  [".cards", ".projects", ".steps", ".reviews"].forEach(function (gridSel) {
    $$(gridSel).forEach(function (grid) {
      $$(".reveal", grid).forEach(function (el, i) {
        el.dataset.delay = String(Math.min(i * 70, 350));
      });
    });
  });

  /* ---------- counters ---------- */
  function animateCount(el) {
    var target = parseInt(el.dataset.count, 10);
    if (isNaN(target)) return;

    if (reduceMotion || target === 0) {
      el.textContent = String(target);
      return;
    }

    var duration = 1100;
    var start = null;

    function tick(ts) {
      if (start === null) start = ts;
      var progress = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = String(target);
    }

    requestAnimationFrame(tick);
  }

  var counters = $$("[data-count]");

  if ("IntersectionObserver" in window) {
    var countObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCount(entry.target);
          countObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach(function (el) { countObserver.observe(el); });
  } else {
    counters.forEach(animateCount);
  }

  /* ---------- active nav link ---------- */
  var sections = $$("main section[id]");
  var navLinks = $$(".nav__link");

  if ("IntersectionObserver" in window && sections.length) {
    var navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = entry.target.id;
          navLinks.forEach(function (link) {
            link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach(function (s) { navObserver.observe(s); });
  }

  /* ---------- calculator ---------- */
  var calcForm = $("#calc-form");

  if (calcForm) {
    var BASE = { roof: 7500, facade: 4500, repair: 32000, reconstruction: 45000 };
    var FINISH = { basic: 1, insulation: 1.15, turnkey: 1.35 };
    var EXTRA = { design: 0.05, drainage: 0.03, snow: 0.02 };
    var TERM = {
      roof: function (a) { return a / 250 + 2; },
      facade: function (a) { return a / 200 + 2; },
      repair: function (a) { return a / 900 + 3; },
      reconstruction: function (a) { return a / 700 + 4; }
    };

    var priceEl = $("#calc-price");
    var perM2El = $("#calc-per-m2");
    var termEl = $("#calc-term");
    var areaEl = $("#area");
    var areaOut = $("#area-output");

    function group(n) {
      return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    }

    function money(v) {
      if (v >= 1e6) {
        return (v / 1e6).toFixed(1).replace(".", ",") + " млн ₽";
      }
      if (v >= 1e3) {
        return group(v / 1e3) + " тыс. ₽";
      }
      return group(v) + " ₽";
    }

    /* единица измерения указывается один раз: «89,8 – 105,5 млн ₽» */
    function moneyRange(low, high) {
      if (high >= 1e6) {
        return (
          (low / 1e6).toFixed(1).replace(".", ",") +
          " – " +
          (high / 1e6).toFixed(1).replace(".", ",") +
          " млн ₽"
        );
      }
      if (high >= 1e3) {
        return group(low / 1e3) + " – " + group(high / 1e3) + " тыс. ₽";
      }
      return group(low) + " – " + group(high) + " ₽";
    }

    function checkedValue(name) {
      var input = calcForm.querySelector('input[name="' + name + '"]:checked');
      return input ? input.value : null;
    }

    function plural(n, one, few, many) {
      var mod10 = n % 10;
      var mod100 = n % 100;
      if (mod10 === 1 && mod100 !== 11) return one;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
      return many;
    }

    function updateRangeFill() {
      if (!areaEl) return;
      var min = parseFloat(areaEl.min);
      var max = parseFloat(areaEl.max);
      var val = parseFloat(areaEl.value);
      var pct = ((val - min) / (max - min)) * 100;
      areaEl.style.setProperty("--fill", pct + "%");
    }

    function calculate() {
      var type = checkedValue("type") || "build";
      var finish = checkedValue("finish") || "basic";
      var area = parseFloat(areaEl ? areaEl.value : 1500) || 1500;

      var extras = 0;
      $$('input[name="extra"]:checked', calcForm).forEach(function (input) {
        extras += EXTRA[input.value] || 0;
      });

      var perM2 = BASE[type] * FINISH[finish] * (1 + extras);
      var total = perM2 * area;
      var low = total * 0.92;
      var high = total * 1.08;

      var months = Math.max(2, Math.round(TERM[type](area)));

      if (priceEl) priceEl.textContent = moneyRange(low, high);
      if (perM2El) perM2El.textContent = group(perM2) + " ₽";
      if (termEl) termEl.textContent = months + " " + plural(months, "мес.", "мес.", "мес.");
      if (areaOut) areaOut.textContent = group(area) + " м²";

      updateRangeFill();

      calcForm.dataset.type = type;
      calcForm.dataset.area = String(area);
      calcForm.dataset.months = String(months);
      calcForm.dataset.price = moneyRange(low, high);
    }

    calcForm.addEventListener("input", calculate);
    calcForm.addEventListener("change", calculate);
    calculate();

    /* prefill contact form from calculator */
    var calcCta = $("#calc-cta");
    if (calcCta) {
      calcCta.addEventListener("click", function () {
        var type = calcForm.dataset.type || "build";
        var objectSelect = $("#object");
        if (objectSelect) {
          var map = { roof: "roof", facade: "facade", repair: "repair", reconstruction: "reconstruction" };
          objectSelect.value = map[type] || "roof";
        }
        var message = $("#message");
        if (message && !message.value.trim()) {
          var typeNames = {
            roof: "кровля",
            facade: "фасад",
            repair: "капремонт здания",
            reconstruction: "реконструкция"
          };
          message.value =
            "Предварительный расчёт: " + typeNames[type] +
            ", площадь " + calcForm.dataset.area + " м², срок " +
            calcForm.dataset.months + " мес., ориентир " + calcForm.dataset.price + ".";
        }
      });
    }
  }

  /* ---------- accordion ---------- */
  var accordion = $("#accordion");

  if (accordion) {
    var triggers = $$(".accordion__trigger", accordion);

    function closeItem(btn) {
      var panel = document.getElementById(btn.getAttribute("aria-controls"));
      btn.setAttribute("aria-expanded", "false");
      if (panel) panel.style.maxHeight = "0px";
    }

    function openItem(btn) {
      var panel = document.getElementById(btn.getAttribute("aria-controls"));
      btn.setAttribute("aria-expanded", "true");
      if (panel) panel.style.maxHeight = panel.scrollHeight + "px";
    }

    triggers.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var isOpen = btn.getAttribute("aria-expanded") === "true";
        triggers.forEach(closeItem);
        if (!isOpen) openItem(btn);
      });
    });

    window.addEventListener("resize", function () {
      triggers.forEach(function (btn) {
        if (btn.getAttribute("aria-expanded") !== "true") return;
        var panel = document.getElementById(btn.getAttribute("aria-controls"));
        if (panel) panel.style.maxHeight = panel.scrollHeight + "px";
      });
    });
  }

  /* ---------- phone mask + form ---------- */
  var form = $("#lead-form");
  var phoneInput = $("#phone");

  function formatPhone(value) {
    var digits = value.replace(/\D/g, "");
    if (digits.startsWith("8")) digits = "7" + digits.slice(1);
    if (!digits.startsWith("7")) digits = "7" + digits;
    digits = digits.slice(0, 11);

    var out = "+7";
    if (digits.length > 1) out += " (" + digits.slice(1, 4);
    if (digits.length >= 4) out += ")";
    if (digits.length > 4) out += " " + digits.slice(4, 7);
    if (digits.length > 7) out += "-" + digits.slice(7, 9);
    if (digits.length > 9) out += "-" + digits.slice(9, 11);
    return out;
  }

  if (phoneInput) {
    phoneInput.addEventListener("focus", function () {
      if (!phoneInput.value) phoneInput.value = "+7 (";
    });

    phoneInput.addEventListener("input", function () {
      var atEnd = phoneInput.selectionStart === phoneInput.value.length;
      phoneInput.value = formatPhone(phoneInput.value);
      if (atEnd) phoneInput.setSelectionRange(phoneInput.value.length, phoneInput.value.length);
    });

    phoneInput.addEventListener("blur", function () {
      if (phoneInput.value.replace(/\D/g, "").length <= 1) phoneInput.value = "";
    });
  }

  function setError(name, message) {
    var errorEl = document.querySelector('[data-error-for="' + name + '"]');
    var field = document.getElementById(name) ? document.getElementById(name).closest(".field") : null;
    if (errorEl) errorEl.textContent = message || "";
    if (field) field.classList.toggle("is-invalid", Boolean(message));
  }

  function validate() {
    var ok = true;
    var name = $("#name");
    var consent = $("#consent");

    if (name && name.value.trim().length < 2) {
      setError("name", "Укажите имя — как к вам обращаться");
      ok = false;
    } else {
      setError("name", "");
    }

    if (phoneInput) {
      var digits = phoneInput.value.replace(/\D/g, "");
      if (digits.length !== 11) {
        setError("phone", "Введите телефон полностью: +7 (___) ___-__-__");
        ok = false;
      } else {
        setError("phone", "");
      }
    }

    if (consent && !consent.checked) {
      setError("consent", "Без согласия на обработку данных отправить нельзя");
      ok = false;
    } else {
      setError("consent", "");
    }

    return ok;
  }

  if (form) {
    ["name", "phone", "consent"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", function () { setError(id, ""); });
      el.addEventListener("change", function () { setError(id, ""); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate()) {
        var firstInvalid = form.querySelector(".is-invalid .field__input, .is-invalid input");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      form.classList.add("is-submitting");
      var submitBtn = $("#submit-btn");
      if (submitBtn) submitBtn.disabled = true;

      // Демо-обработчик: сохраняем заявку локально.
      // Для продакшена — отправка на сервер / CRM / Telegram-бот.
      var payload = {
        name: ($("#name") || {}).value || "",
        phone: (phoneInput || {}).value || "",
        object: ($("#object") || {}).value || "",
        message: ($("#message") || {}).value || "",
        page: location.href,
        date: new Date().toISOString()
      };

      try {
        var stored = JSON.parse(localStorage.getItem("osnova_leads") || "[]");
        stored.push(payload);
        localStorage.setItem("osnova_leads", JSON.stringify(stored));
      } catch (err) {
        /* localStorage may be unavailable — ignore */
      }

      window.setTimeout(function () {
        var success = $("#form-success");
        if (success) success.hidden = false;
        form.reset();
        form.classList.remove("is-submitting");
        if (submitBtn) submitBtn.disabled = false;
      }, 600);
    });
  }

  /* ---------- footer year ---------- */
  var yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- anchor offset for fixed header ---------- */
  document.documentElement.style.setProperty(
    "--header-offset",
    (header ? header.offsetHeight : 76) + "px"
  );
})();
