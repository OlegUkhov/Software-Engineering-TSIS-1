/*
 * boot.js: runs synchronously in <head>, before the first paint.
 * - switches the "no-js" class to "js";
 * - decides the initial language: ?lang= -> stored choice -> browser -> ru (FR-04);
 * - if that language is not the Russian fallback, hides the page briefly
 *   (html.i18n-pending) so the visitor does not see a flash of Russian text.
 *   A 1.5 s fail-safe always reveals the page, even if the dictionary never loads.
 * - works out from which side the visitor arrives (the previous or the next
 *   page of the site) for the page transition (D-13). Browsers with
 *   cross-document view transitions get a type on the transition
 *   ("page-next" / "page-prev", styles: "page transition"); the others get OU.enter, and
 *   frames.js slides the first frame in itself. This has to run here, in
 *   <head>: "pagereveal" may fire before the deferred scripts.
 */
(function () {
  "use strict";

  var SUPPORTED = ["kk", "ru", "en"];
  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  function valid(code) {
    return code && SUPPORTED.indexOf(code) !== -1 ? code : null;
  }

  function fromUrl() {
    try {
      return valid(new URLSearchParams(window.location.search).get("lang"));
    } catch (e) {
      return null;
    }
  }

  function fromStorage() {
    try {
      return valid(window.localStorage.getItem("ou.lang"));
    } catch (e) {
      return null; // storage disabled (private mode, strict settings)
    }
  }

  function fromBrowser() {
    var list = navigator.languages || [navigator.language || ""];
    for (var i = 0; i < list.length; i++) {
      var code = valid(String(list[i]).slice(0, 2).toLowerCase());
      if (code) return code;
    }
    return null;
  }

  var lang = fromUrl() || fromStorage() || fromBrowser() || "ru";
  var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  window.OU = window.OU || {};
  window.OU.initialLang = lang;
  window.OU.reducedMotion = !!(motionQuery && motionQuery.matches);

  // Light mode (D-15): phones and other touch-first or narrow screens get the
  // forest, the frames and the sounds, but no bubble film, no living text, no
  // turning rims, no particles, no pages rendered ahead and no merged deck;
  // the clouds stand still. Decided once per page load.
  var liteQuery = window.matchMedia ? window.matchMedia("(pointer: coarse), (max-width: 767.98px)") : null;
  window.OU.lite = !!(liteQuery && liteQuery.matches);
  if (window.OU.lite) root.classList.add("lite");

  /* ---- arriving from another page: from which side? */
  // the page that sent us writes "next" or "prev" (frames.js leave)
  function takeEnter() {
    try {
      var stored = window.sessionStorage.getItem("ou.enter");
      window.sessionStorage.removeItem("ou.enter");
      return stored;
    } catch (e) {
      return null;
    }
  }
  // or the order of the pages in the menu tells it (also for Back/Forward)
  function enterFromHistory() {
    var nav = window.navigation;
    var from = nav && nav.activation && nav.activation.from;
    if (!from || !from.url) return null;
    var order = Array.prototype.map.call(document.querySelectorAll(".site-nav__list a[data-frames]"), function (a) {
      return a.pathname;
    });
    var a = order.indexOf(new URL(from.url).pathname);
    var b = order.indexOf(window.location.pathname);
    if (a < 0 || b < 0 || a === b) return null;
    return b > a ? "next" : "prev";
  }
  var reveal = "onpagereveal" in window;
  // the browser slides the pages itself (styles: "page transition"; off with reduced motion)
  window.OU.crossFade = reveal && !window.OU.reducedMotion;
  window.OU.enter = reveal ? null : takeEnter();
  if (reveal) {
    window.addEventListener("pagereveal", function (event) {
      var stored = takeEnter();
      var enter = enterFromHistory() || stored;
      if (!enter) return;
      if (event.viewTransition) {
        event.viewTransition.types.add("page-" + enter);
      } else {
        window.OU.enter = enter;
        document.dispatchEvent(new CustomEvent("ou:enter"));
      }
    });
  }

  if (lang !== "ru") {
    root.lang = lang;
    root.classList.add("i18n-pending");
    window.setTimeout(function () {
      root.classList.remove("i18n-pending");
    }, 1500);
  }
})();
