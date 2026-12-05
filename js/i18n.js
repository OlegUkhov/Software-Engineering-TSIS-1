/*
 * i18n.js: Prefs (localStorage wrapper) and the I18n engine (FR-03, FR-04).
 *
 * Markup contract (04-design.md §5):
 *   data-i18n="key"                      -> element.textContent
 *   data-i18n-attr="alt:key; title:key2" -> attributes
 * Dictionaries are plain text; nothing is ever inserted as HTML (decision D-6).
 * After every change a "ou:langchange" event lets other modules react.
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});
  var SUPPORTED = ["kk", "ru", "en"];
  var PREFIX = "ou.";

  OU.prefs = {
    get: function (key, fallback) {
      try {
        var value = window.localStorage.getItem(PREFIX + key);
        return value === null ? fallback : value;
      } catch (e) {
        return fallback;
      }
    },
    set: function (key, value) {
      try {
        window.localStorage.setItem(PREFIX + key, value);
      } catch (e) {
        /* storage unavailable: the choice simply is not remembered */
      }
      // pages rendered ahead with the old choice are thrown away (main.js)
      document.dispatchEvent(new CustomEvent("ou:prefchange", { detail: { key: key } }));
    }
  };

  // Resolve dictionaries relative to this script, so 404.html works at any URL.
  var scriptSrc = document.currentScript ? document.currentScript.src : window.location.href;
  var BASE = new URL("../i18n/", scriptSrc).href;
  var cache = {};
  var noticeTimer = null;

  var I18n = (OU.i18n = {
    supported: SUPPORTED,
    lang: "ru",
    dict: null
  });

  function load(code) {
    if (cache[code]) return Promise.resolve(cache[code]);
    return fetch(BASE + code + ".json", { credentials: "same-origin" })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function (dict) {
        cache[code] = dict;
        return dict;
      });
  }

  /* Translate a key; "{name}"-style placeholders are filled from vars. */
  I18n.t = function (key, vars) {
    var text = I18n.dict && Object.prototype.hasOwnProperty.call(I18n.dict, key) ? I18n.dict[key] : "";
    if (vars) {
      text = text.replace(/\{(\w+)\}/g, function (match, name) {
        return Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match;
      });
    }
    return text;
  };

  function applyAttributes(el, dict) {
    el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
      var index = pair.indexOf(":");
      if (index === -1) return;
      var attr = pair.slice(0, index).trim();
      var key = pair.slice(index + 1).trim();
      if (attr && Object.prototype.hasOwnProperty.call(dict, key)) el.setAttribute(attr, dict[key]);
    });
  }

  function apply(root) {
    var dict = I18n.dict;
    root.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (Object.prototype.hasOwnProperty.call(dict, key)) el.textContent = dict[key];
    });
    root.querySelectorAll("[data-i18n-attr]").forEach(function (el) {
      applyAttributes(el, dict);
    });
  }

  // frames.js adds the other pages' frames later (D-14): translate them too
  I18n.apply = function (scope) {
    if (I18n.dict) apply(scope);
  };

  function updateButtons() {
    document.querySelectorAll("[data-lang]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(btn.getAttribute("data-lang") === I18n.lang));
    });
  }

  function showNotice(text) {
    var box = document.querySelector(".i18n-notice");
    if (!box || !text) return;
    box.textContent = text;
    box.hidden = false;
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(function () {
      box.hidden = true;
    }, 4000);
  }

  I18n.setLang = function (code, options) {
    var initial = !!(options && options.initial);
    var root = document.documentElement;
    if (SUPPORTED.indexOf(code) === -1) code = "ru";

    return load(code)
      .then(function (dict) {
        I18n.dict = dict;
        I18n.lang = code;
        root.lang = code;
        apply(document);
        updateButtons();
        OU.prefs.set("lang", code);
        root.classList.remove("i18n-pending");
        document.dispatchEvent(new CustomEvent("ou:langchange", { detail: { lang: code, initial: initial } }));
      })
      .catch(function (error) {
        window.console.warn("[i18n] could not load '" + code + "':", error);
        root.classList.remove("i18n-pending");
        root.lang = I18n.lang; // the visible text is still in the previous language
        updateButtons();
        if (!initial) showNotice(I18n.t("i18n.error"));
      });
  };

  document.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-lang]");
    if (!btn) return;
    var code = btn.getAttribute("data-lang");
    if (code !== I18n.lang) I18n.setLang(code);
  });

  I18n.setLang(OU.initialLang || "ru", { initial: true });
})();
