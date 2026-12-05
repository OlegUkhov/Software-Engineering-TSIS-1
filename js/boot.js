/*
 * boot.js: runs synchronously in <head>, before the first paint.
 * - switches the "no-js" class to "js";
 * - decides the initial language: ?lang= -> stored choice -> browser -> ru (FR-04);
 * - if that language is not the Russian fallback, hides the page briefly
 *   (html.i18n-pending) so the visitor does not see a flash of Russian text.
 *   A 1.5 s fail-safe always reveals the page, even if the dictionary never loads.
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

  /*
   * One scroll/resize loop for the whole site: modules register a callback,
   * and all callbacks run in the same requestAnimationFrame (reads first,
   * writes after, so there is no layout thrashing between modules).
   */
  var frameFns = [];
  var queued = false;
  function runFrame() {
    queued = false;
    var y = window.scrollY;
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    for (var i = 0; i < frameFns.length; i++) frameFns[i](y, max);
  }
  function queue() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(runFrame);
  }
  window.OU.onScroll = function (fn) {
    frameFns.push(fn);
    queue();
  };
  window.OU.requestFrame = queue;
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue, { passive: true });

  if (lang !== "ru") {
    root.lang = lang;
    root.classList.add("i18n-pending");
    window.setTimeout(function () {
      root.classList.remove("i18n-pending");
    }, 1500);
  }
})();
