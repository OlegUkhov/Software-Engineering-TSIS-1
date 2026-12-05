/*
 * ui.js: the interface layer built on top of the existing markup (FR-02, FR-08, FR-12).
 * The HTML stays plain and readable without JavaScript; this file adds:
 *
 *   Hud      status panel in the header (page 02/05, current page, scroll meter)
 *            and the geometry of the glowing route under the main navigation.
 *   Rail     vertical "on this page" indicator (wide screens).
 *   Shelves  horizontal shelves for albums, games and the screen lists:
 *            arrows, swipe, mouse drag, keyboard, 01/08 counter, depth effect.
 *   Viewer   a card unfolds into a detail spread (<dialog>): art, text, link,
 *            close, previous/next, 02/08 counter; Esc, arrow keys, swipe;
 *            focus returns to the card.
 *
 * New visible strings come from the dictionaries (data-i18n), so they follow
 * the language switch. Under prefers-reduced-motion everything works, without
 * animation.
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});
  var root = document.documentElement;
  var reduced = !!OU.reducedMotion;
  var EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var ARROW_L = "M19 12H6M11 6l-6 6 6 6";
  var ARROW_R = "M5 12h13M13 6l6 6-6 6";
  var CROSS = "M6 6l12 12M18 6L6 18";
  var EXPAND = "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7";
  var EXTERNAL = "M14 5h5v5M19 5l-8 8M18 14v5H5V6h5";

  function t(key) {
    return OU.i18n ? OU.i18n.t(key) : "";
  }

  function play(name) {
    if (OU.sound) OU.sound.play(name);
  }

  function make(tag, cls, parent) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (parent) parent.appendChild(node);
    return node;
  }

  function icon(d) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "icon");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
    return svg;
  }

  /* Text that follows the language switch: data-i18n + the current value now */
  function i18nText(el, key, fallback) {
    el.setAttribute("data-i18n", key);
    el.textContent = t(key) || fallback || "";
    return el;
  }

  function i18nAttr(el, attr, key) {
    var spec = el.getAttribute("data-i18n-attr");
    el.setAttribute("data-i18n-attr", (spec ? spec + "; " : "") + attr + ":" + key);
    var value = t(key);
    if (value) el.setAttribute(attr, value);
  }

  /* A copy of a text element that keeps its data-i18n / lang attributes */
  function cloneText(src, tag, cls) {
    var node = make(tag, cls);
    ["data-i18n", "lang", "translate"].forEach(function (attr) {
      if (src.hasAttribute(attr)) node.setAttribute(attr, src.getAttribute(attr));
    });
    var key = src.getAttribute("data-i18n");
    // translate again: the source may be a detached label from another language
    node.textContent = (key && t(key)) || src.textContent.trim();
    return node;
  }

  function cloneDeep(src) {
    var node = src.cloneNode(true);
    node.removeAttribute("id");
    node.querySelectorAll("[id]").forEach(function (el) {
      el.removeAttribute("id");
    });
    return node;
  }

  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function button(cls, labelKey, d) {
    var btn = make("button", cls);
    btn.type = "button";
    btn.setAttribute("data-sfx", "");
    i18nAttr(btn, "aria-label", labelKey);
    btn.appendChild(icon(d));
    return btn;
  }

  /* =================================================================== Hud */
  function hud() {
    var header = document.querySelector(".site-header");
    var list = document.querySelector(".site-nav__list");
    var monogram = document.querySelector(".site-header .monogram");
    if (!header || !list || !monogram) return;

    var links = Array.prototype.slice.call(list.querySelectorAll("a"));
    var current = -1;
    links.forEach(function (link, i) {
      if (link.getAttribute("aria-current") === "page") current = i;
    });
    links.forEach(function (link, i) {
      link.parentNode.classList.toggle("is-passed", current >= 0 && i < current);
      link.parentNode.classList.toggle("is-current", i === current);
    });

    // Decorative status panel: the same information is in the nav itself.
    var status = make("div", "hud-status");
    status.setAttribute("aria-hidden", "true");
    var code = make("span", "hud-status__code", status);
    code.textContent = (current >= 0 ? pad(current + 1) : "--") + "/" + pad(links.length);
    var name = make("span", "hud-status__name", status);
    if (current >= 0) {
      var label = links[current].querySelector("[data-i18n]");
      i18nText(name, label.getAttribute("data-i18n"), label.textContent);
    } else {
      name.textContent = "404";
    }
    var meter = make("span", "hud-status__meter", status);
    var fill = make("i", "", meter);
    var pct = make("span", "hud-status__pct", status);
    monogram.insertAdjacentElement("afterend", status);

    // Route geometry: the glowing track runs from the first to the current station.
    function measure() {
      if (!links.length) return;
      var centre = function (a) {
        var li = a.parentNode; // positioned list items: measure them, relative to the list
        return li.offsetLeft + li.offsetWidth / 2;
      };
      var first = centre(links[0]);
      var last = centre(links[links.length - 1]);
      list.style.setProperty("--track-l", first.toFixed(1) + "px");
      list.style.setProperty("--track-w", Math.max(0, last - first).toFixed(1) + "px");
      list.style.setProperty("--route-w", current >= 0 ? Math.max(0, centre(links[current]) - first).toFixed(1) + "px" : "0px");
    }
    measure();
    window.addEventListener("resize", measure, { passive: true });
    document.addEventListener("ou:langchange", measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    var last = -1;
    OU.onScroll(function (y, max) {
      var p = Math.round((y / max) * 100);
      if (p === last) return;
      last = p;
      pct.textContent = (p < 10 ? "0" : "") + p + "%";
      fill.style.transform = "scaleX(" + (y / max).toFixed(3) + ")";
    });
  }

  /* ================================================================== Rail */
  function sectionRail() {
    var titles = Array.prototype.slice.call(document.querySelectorAll(".page .section-title[id]")).filter(function (h) {
      return h.querySelector(".section-num") && h.querySelector("[data-i18n]");
    });
    if (titles.length < 2) return;

    var nav = make("nav", "section-rail");
    i18nAttr(nav, "aria-label", "hud.sections");
    var ol = make("ol", "section-rail__list", nav);
    var entries = titles.map(function (h) {
      var li = make("li", "section-rail__item", ol);
      var a = make("a", "section-rail__link", li);
      a.href = "#" + h.id;
      a.setAttribute("data-sfx", "");
      var num = make("span", "section-rail__num", a);
      num.setAttribute("aria-hidden", "true");
      num.textContent = h.querySelector(".section-num").textContent;
      var src = h.querySelector("[data-i18n]");
      a.appendChild(cloneText(src, "span", "section-rail__label"));
      a.addEventListener("click", function () {
        play("notch");
      });
      return { li: li, link: a, section: h.closest(".section") || h };
    });
    var main = document.getElementById("main");
    main.parentNode.insertBefore(nav, main.nextSibling);

    // Active section: the last one whose top passed 40% of the screen.
    // Tops are cached (measured on load, resize, language change), so the
    // scroll frame itself never reads layout.
    var tops = [];
    var active = null;
    function measure() {
      var y = window.scrollY;
      tops = entries.map(function (e) {
        return e.section.getBoundingClientRect().top + y;
      });
      OU.requestFrame();
    }
    function setActive(entry) {
      if (entry === active) return;
      if (active) {
        active.li.classList.remove("is-active");
        active.link.removeAttribute("aria-current");
      }
      active = entry;
      entry.li.classList.add("is-active");
      entry.link.setAttribute("aria-current", "location");
    }
    measure();
    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("load", measure);
    document.addEventListener("ou:langchange", measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    OU.onScroll(function (y, max) {
      var line = y + window.innerHeight * 0.4;
      var index = 0;
      for (var i = 0; i < tops.length; i++) if (tops[i] <= line) index = i;
      if (y >= max - 2) index = entries.length - 1; // bottom of the page: the last section
      setActive(entries[index]);
    });
  }

  /* ================================================================ Viewer */
  var Viewer = (function () {
    var dialog;
    var sheet;
    var artBox;
    var canvas;
    var info;
    var count;
    var total;
    var labelBox;
    var title;
    var sub;
    var body;
    var linkBox;
    var ticks;
    var content;
    var state = null;
    var closing = false;
    var busy = false;

    function build() {
      dialog = make("dialog", "viewer");
      dialog.setAttribute("aria-labelledby", "viewer-title");
      var scrim = make("div", "viewer__scrim", dialog);
      sheet = make("div", "viewer__sheet", dialog);
      var artPage = make("div", "viewer__art-page", sheet);
      artBox = make("div", "viewer__art", artPage);
      canvas = make("canvas", "pixel", artBox);
      canvas.setAttribute("aria-hidden", "true");
      info = make("div", "viewer__info", sheet);

      var bar = make("div", "viewer__bar", info);
      count = make("span", "viewer__count", bar);
      count.setAttribute("aria-hidden", "true");
      var countNow = make("b", "", count);
      total = make("span", "", count);
      count.now = countNow;
      labelBox = make("span", "viewer__label", bar);
      var close = make("button", "viewer__close", bar);
      close.type = "button";
      close.setAttribute("data-sfx", "");
      close.appendChild(icon(CROSS));
      i18nText(make("span", "", close), "ui.close");

      content = make("div", "viewer__content", info);
      content.setAttribute("aria-live", "polite");
      title = make("h2", "viewer__title", content);
      title.id = "viewer-title";
      sub = make("p", "viewer__sub", content);
      body = make("div", "viewer__body", content);
      linkBox = make("p", "viewer__link", content);

      var nav = make("div", "viewer__nav", info);
      var prev = button("viewer__arrow", "ui.prev", ARROW_L);
      ticks = make("span", "viewer__ticks");
      ticks.setAttribute("aria-hidden", "true");
      var next = button("viewer__arrow", "ui.next", ARROW_R);
      nav.appendChild(prev);
      nav.appendChild(ticks);
      nav.appendChild(next);

      close.addEventListener("click", hide);
      scrim.addEventListener("click", hide);
      prev.addEventListener("click", function () {
        go(-1);
      });
      next.addEventListener("click", function () {
        go(1);
      });
      dialog.addEventListener("cancel", function (event) {
        event.preventDefault(); // Esc: animated close instead of the instant one
        hide();
      });
      dialog.addEventListener("keydown", function (event) {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          go(1);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          go(-1);
        }
      });

      // Swipe on touch screens (vertical scrolling inside the sheet still works)
      var sx = 0;
      var sy = 0;
      var tracking = false;
      sheet.addEventListener("pointerdown", function (event) {
        if (event.pointerType === "mouse") return;
        tracking = true;
        sx = event.clientX;
        sy = event.clientY;
      });
      sheet.addEventListener("pointerup", function (event) {
        if (!tracking) return;
        tracking = false;
        var dx = event.clientX - sx;
        var dy = event.clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
      });
      sheet.addEventListener("pointercancel", function () {
        tracking = false;
      });

      document.body.appendChild(dialog);
    }

    function fill() {
      var group = state.group;
      var item = group.items[state.index];
      var n = group.items.length;
      count.now.textContent = pad(state.index + 1);
      total.textContent = "/" + pad(n);

      labelBox.textContent = "";
      if (item.label) labelBox.appendChild(cloneText(item.label, "span", ""));
      // a badge that repeats the section name ("Done" under "Done") adds nothing
      var same = item.label && item.badge &&
        item.label.textContent.trim().toLowerCase() === item.badge.textContent.trim().toLowerCase();
      if (item.badge && !same) labelBox.appendChild(cloneText(item.badge, "span", "viewer__badge"));

      title.textContent = "";
      title.appendChild(cloneText(item.title, "span", ""));
      sub.textContent = "";
      sub.hidden = !item.sub;
      if (item.sub) sub.appendChild(cloneText(item.sub, "span", ""));

      body.textContent = "";
      (item.body || []).forEach(function (el) {
        body.appendChild(cloneDeep(el));
      });

      linkBox.textContent = "";
      linkBox.hidden = !item.href;
      if (item.href) {
        var a = make("a", "viewer__ext", linkBox);
        a.href = item.href;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        (item.linkText || []).forEach(function (el, i) {
          var part = cloneText(el, "span", i ? "sr-only" : "");
          a.appendChild(part);
          if (!i) a.appendChild(document.createTextNode(" "));
        });
        a.appendChild(icon(EXTERNAL));
      }

      var accent = OU.art ? OU.art.paint(canvas, item.artKey, item.palette, 32, 32) : null;
      if (accent) dialog.style.setProperty("--accent", OU.art.toHex(accent));

      ticks.textContent = "";
      for (var i = 0; i < n; i++) make("i", i === state.index ? "is-on" : "", ticks);
    }

    function wide() {
      return window.matchMedia("(min-width: 768px)").matches;
    }

    function foldFrames() {
      return wide()
        ? ["perspective(1600px) rotateY(-92deg)", "perspective(1600px) rotateY(0deg)"]
        : ["perspective(1200px) rotateX(86deg)", "perspective(1200px) rotateX(0deg)"];
    }

    function visibleRect(el) {
      if (!el) return null;
      var r = el.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return null;
      return r;
    }

    function flip(target, from, reverse, duration) {
      var to = target.getBoundingClientRect();
      if (!from || !to.width) return null;
      var start = "translate(" + (from.left - to.left).toFixed(1) + "px," + (from.top - to.top).toFixed(1) + "px) scale(" +
        (from.width / to.width).toFixed(4) + "," + (from.height / to.height).toFixed(4) + ")";
      var frames = [{ transform: start }, { transform: "none" }];
      if (reverse) frames.reverse();
      return target.animate(frames, { duration: duration, easing: EASE, fill: "both" });
    }

    function animateOpen(item) {
      var fold = foldFrames();
      var fromArt = item.art ? visibleRect(item.art) : null;
      var fromCard = fromArt ? null : visibleRect(item.card);
      dialog.querySelector(".viewer__scrim").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out" });
      if (fromArt) {
        flip(artBox, fromArt, false, 320);
        sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out", fill: "backwards" });
      } else if (fromCard) {
        flip(sheet, fromCard, false, 320);
      } else {
        sheet.animate([{ opacity: 0, transform: "scale(0.94)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: EASE });
      }
      info.animate([{ transform: fold[0], opacity: 0 }, { transform: fold[1], opacity: 1 }], {
        duration: 340, delay: 110, easing: EASE, fill: "backwards"
      });
    }

    function show(group, index) {
      if (!dialog) build();
      if (dialog.open || closing) return;
      state = { group: group, index: index };
      fill();
      // keep the page from jumping when its scrollbar disappears
      var bar = window.innerWidth - root.clientWidth;
      if (bar > 0) root.style.setProperty("padding-right", bar + "px");
      root.classList.add("viewer-open");
      dialog.showModal();
      play("unfold");
      if (!reduced) animateOpen(group.items[index]);
      dialog.querySelector(".viewer__close").focus();
    }

    function finish() {
      var item = state.group.items[state.index];
      dialog.getAnimations({ subtree: true }).forEach(function (a) {
        a.cancel();
      });
      dialog.close();
      root.classList.remove("viewer-open");
      root.style.removeProperty("padding-right");
      closing = false;
      if (item.trigger) item.trigger.focus({ preventScroll: true });
    }

    function hide() {
      if (!state || closing || !dialog.open) return;
      closing = true;
      var item = state.group.items[state.index];
      if (state.group.reveal) state.group.reveal(state.index); // bring the card back into view on its shelf
      play("pop");
      if (reduced) {
        finish();
        return;
      }
      var fold = foldFrames();
      var anims = [];
      anims.push(info.animate([{ transform: fold[1], opacity: 1 }, { transform: fold[0], opacity: 0 }], { duration: 180, easing: "ease-in", fill: "forwards" }));
      var toArt = item.art ? visibleRect(item.art) : null;
      var toCard = toArt ? null : visibleRect(item.card);
      var a = toArt ? flip(artBox, toArt, true, 260) : toCard ? flip(sheet, toCard, true, 260) : null;
      if (a) anims.push(a);
      else anims.push(sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }));
      if (toArt) anims.push(sheet.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 260, fill: "forwards" }));
      anims.push(dialog.querySelector(".viewer__scrim").animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" }));
      Promise.all(anims.map(function (x) {
        return x.finished;
      })).then(finish, finish);
    }

    function go(dir) {
      if (!state || closing) return;
      var n = state.group.items.length;
      if (n < 2) return;
      state.index = (state.index + dir + n) % n;
      play("flip");
      if (reduced || busy) {
        fill();
        return;
      }
      busy = true;
      var out = [{ transform: "none", opacity: 1 }, { transform: "translateX(" + -dir * 28 + "px)", opacity: 0 }];
      var inn = [{ transform: "translateX(" + dir * 28 + "px)", opacity: 0 }, { transform: "none", opacity: 1 }];
      var a = artBox.animate(out, { duration: 120, easing: "ease-in", fill: "forwards" });
      content.animate(out, { duration: 120, easing: "ease-in", fill: "forwards" });
      a.finished.then(function () {
        fill();
        artBox.animate(inn, { duration: 240, easing: EASE, fill: "forwards" });
        content.animate(inn, { duration: 240, delay: 30, easing: EASE, fill: "both" }).finished.then(function () {
          busy = false;
        }, function () {
          busy = false;
        });
      }, function () {
        fill();
        busy = false;
      });
    }

    return { show: show };
  })();

  /* =============================================================== Shelves */
  function shelf(list, group, mod) {
    var rail = make("div", "rail" + (mod ? " rail--" + mod : ""));
    list.parentNode.insertBefore(rail, list);
    rail.appendChild(list);
    list.classList.add("rail__track");

    var hudBox = make("div", "rail__hud", rail);
    var count = make("span", "rail__count", hudBox);
    count.setAttribute("aria-hidden", "true");
    var bar = make("span", "rail__bar", hudBox);
    bar.setAttribute("aria-hidden", "true");
    var fill = make("i", "", bar);
    var hint = make("span", "rail__hint", hudBox);
    hint.setAttribute("aria-hidden", "true");
    i18nText(hint, "shelf.hint");
    var prev = button("rail__btn", "shelf.prev", ARROW_L);
    var next = button("rail__btn", "shelf.next", ARROW_R);
    hudBox.appendChild(prev);
    hudBox.appendChild(next);

    var items = Array.prototype.slice.call(list.children);
    var centres = [];
    var widths = [];
    var viewport = 0;
    var maxScroll = 0;
    var queued = false;

    function measure() {
      viewport = list.clientWidth;
      maxScroll = Math.max(0, list.scrollWidth - viewport);
      centres = items.map(function (li) {
        return li.offsetLeft + li.offsetWidth / 2;
      });
      widths = items.map(function (li) {
        return li.offsetWidth;
      });
      rail.classList.toggle("rail--static", maxScroll < 4);
      update();
    }

    function update() {
      queued = false;
      var x = list.scrollLeft;
      var mid = x + viewport / 2;
      var first = 0;
      for (var i = 0; i < items.length; i++) {
        if (centres[i] - widths[i] / 2 >= x - 4) {
          first = i;
          break;
        }
      }
      for (var j = 0; j < items.length; j++) {
        var d = Math.max(-1, Math.min(1, (centres[j] - mid) / (viewport * 0.6 || 1)));
        items[j].style.setProperty("--d", d.toFixed(3));
        items[j].style.setProperty("--ad", Math.abs(d).toFixed(3));
      }
      var shown = x >= maxScroll - 4 ? items.length : Math.min(items.length, first + 1);
      count.textContent = pad(shown) + "/" + pad(items.length);
      fill.style.transform = "scaleX(" + (maxScroll ? x / maxScroll : 1).toFixed(3) + ")";
      prev.setAttribute("aria-disabled", String(x <= 2));
      next.setAttribute("aria-disabled", String(x >= maxScroll - 2));
    }

    function schedule() {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    }

    function bounce(dir) {
      if (reduced) return;
      list.animate([
        { transform: "translateX(0)" },
        { transform: "translateX(" + -dir * 22 + "px)" },
        { transform: "translateX(0)" }
      ], { duration: 520, easing: "cubic-bezier(0.25, 1.8, 0.45, 1)" });
    }

    function step(dir) {
      play("notch");
      var x = list.scrollLeft;
      if ((dir < 0 && x <= 2) || (dir > 0 && x >= maxScroll - 2)) {
        bounce(dir);
        return;
      }
      list.scrollBy({ left: dir * Math.max(120, viewport * 0.8), behavior: reduced ? "auto" : "smooth" });
    }

    prev.addEventListener("click", function () {
      step(-1);
    });
    next.addEventListener("click", function () {
      step(1);
    });
    list.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    document.addEventListener("ou:langchange", measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    // Keyboard: arrow keys move between cards on the shelf
    list.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      var index = items.indexOf(event.target.closest(".rail__track > li"));
      if (index === -1) return;
      var target = items[index + (event.key === "ArrowRight" ? 1 : -1)];
      if (!target) {
        bounce(event.key === "ArrowRight" ? 1 : -1);
        return;
      }
      event.preventDefault();
      var focusable = target.querySelector("a, button");
      if (focusable) focusable.focus({ preventScroll: true });
      target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reduced ? "auto" : "smooth" });
    });

    // Mouse: drag the shelf; a drag never counts as a click
    var drag = null;
    var suppress = false;
    list.addEventListener("pointerdown", function (event) {
      if (event.pointerType !== "mouse" || event.button !== 0 || maxScroll < 4) return;
      drag = { x: event.clientX, left: list.scrollLeft, id: event.pointerId, moved: false };
    });
    list.addEventListener("pointermove", function (event) {
      if (!drag) return;
      var dx = event.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6) {
        drag.moved = true;
        rail.classList.add("is-dragging");
        list.setPointerCapture(drag.id);
      }
      if (drag.moved) list.scrollLeft = drag.left - dx;
    });
    function endDrag() {
      if (!drag) return;
      if (drag.moved) {
        suppress = true;
        window.setTimeout(function () {
          suppress = false;
        }, 0);
        rail.classList.remove("is-dragging");
        // settle on the nearest card
        var x = list.scrollLeft;
        var base = items[0].offsetLeft;
        var best = 0;
        for (var i = 1; i < items.length; i++) {
          if (Math.abs(items[i].offsetLeft - base - x) < Math.abs(items[best].offsetLeft - base - x)) best = i;
        }
        list.scrollTo({ left: Math.min(maxScroll, items[best].offsetLeft - base), behavior: reduced ? "auto" : "smooth" });
      }
      drag = null;
    }
    list.addEventListener("pointerup", endDrag);
    list.addEventListener("pointercancel", endDrag);
    list.addEventListener("click", function (event) {
      if (!suppress) return;
      event.preventDefault();
      event.stopPropagation();
    }, true);

    if (group) {
      group.reveal = function (index) {
        var li = group.items[index].card;
        if (!li || !list.contains(li)) return;
        var left = li.offsetLeft - items[0].offsetLeft - (viewport - li.offsetWidth) / 2;
        list.scrollLeft = Math.max(0, Math.min(maxScroll, left));
        update();
      };
    }

    measure();
  }

  /* Turn a plain list item into a card on the shelf (button that opens the viewer) */
  /* Link label for a shelf item, by section: "About the album/game on Wikipedia" */
  var WIKI_KEYS = { "music-h": "act.music.wiki", "games-h": "act.games.wiki" };
  function wikiText(li) {
    var section = li.closest(".section");
    var key = WIKI_KEYS[section && section.getAttribute("aria-labelledby")] || "act.screen.wiki";
    var label = document.createElement("span");
    i18nText(label, key);
    var hint = document.createElement("span");
    i18nText(hint, "common.newtab");
    return [label, hint];
  }

  function tile(li) {
    var key = li.getAttribute("data-i18n");
    var work = li.getAttribute("data-work");
    var href = li.getAttribute("data-href");
    var btn = make("button", "tile");
    btn.type = "button";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("data-sfx", "");
    var art = make("span", "tile__art", btn);
    art.setAttribute("aria-hidden", "true");
    var bodyBox = make("span", "tile__body", btn);
    var titleEl;
    var subEl = null;
    if (key) {
      // the dictionary text moves into the button, the key moves with it
      titleEl = make("span", "tile__title", bodyBox);
      titleEl.setAttribute("data-i18n", key);
      titleEl.textContent = li.textContent.trim();
      li.removeAttribute("data-i18n");
      li.textContent = "";
    } else {
      Array.prototype.slice.call(li.childNodes).forEach(function (node) {
        if (node.nodeType !== 1) return;
        if (node.tagName === "CITE") {
          node.classList.add("tile__title");
          titleEl = node;
        } else {
          node.classList.add("tile__sub");
          node.classList.remove("muted");
          subEl = node;
        }
        bodyBox.appendChild(node);
      });
      li.textContent = "";
    }
    li.appendChild(btn);
    li.classList.add("tile-item");
    var artKey = work || key || (titleEl ? titleEl.textContent.trim() : "");
    if (OU.art) OU.art.render(art, { key: artKey });
    return {
      trigger: btn, card: li, art: art, title: titleEl, sub: subEl, artKey: artKey, palette: null,
      href: href, linkText: href ? wikiText(li) : []
    };
  }

  function openOnClick(trigger, group, index) {
    trigger.addEventListener("click", function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return; // new tab still works
      event.preventDefault();
      Viewer.show(group, index);
    });
  }

  function labelOf(el) {
    return el ? el.querySelector("[data-i18n]") || el : null;
  }

  function shelves() {
    // 1. Cards with artwork and a Wikipedia link (albums 10/10, featured games)
    document.querySelectorAll(".art-grid").forEach(function (list) {
      var heading = list.previousElementSibling && list.previousElementSibling.matches(".shelf-title")
        ? list.previousElementSibling
        : labelOf(list.closest(".section").querySelector(".section-title"));
      var group = { items: [] };
      Array.prototype.slice.call(list.children).forEach(function (li, i) {
        var link = li.querySelector(".art-card__link");
        var artEl = li.querySelector(".art");
        var sr = link.querySelector(".sr-only");
        var item = {
          trigger: link,
          card: li,
          art: artEl,
          title: li.querySelector(".art-card__title"),
          sub: li.querySelector(".art-card__sub"),
          badge: li.querySelector(".art-card__badge"),
          label: heading,
          href: link.href,
          linkText: sr ? Array.prototype.slice.call(sr.querySelectorAll("[data-i18n]")) : [],
          artKey: artEl.getAttribute("data-work") ||
            (artEl.getAttribute("data-art") || "") + (artEl.getAttribute("data-palette") || ""),
          palette: (artEl.getAttribute("data-palette") || "").split(",")
        };
        // The link now opens the card; the Wikipedia link moves into the spread.
        link.setAttribute("aria-haspopup", "dialog");
        link.setAttribute("data-sfx", "");
        if (sr) sr.hidden = true;
        i18nText(make("span", "sr-only", link), "ui.details");
        group.items.push(item);
        openOnClick(link, group, i);
      });
      shelf(list, group, list.classList.contains("art-grid--games") ? "games" : "covers");
    });

    // 2. Plain lists become shelves of small cards (9/10 albums, games, screen)
    document.querySelectorAll(".nine-list, .shelf__list").forEach(function (list) {
      var heading = list.classList.contains("nine-list")
        ? list.previousElementSibling
        : list.closest(".shelf").querySelector(".shelf__title");
      var group = { items: [] };
      Array.prototype.slice.call(list.children).forEach(function (li, i) {
        var item = tile(li);
        item.label = heading;
        group.items.push(item);
        openOnClick(item.trigger, group, i);
      });
      shelf(list, group, "tiles");
    });
  }

  /* ================================================================ Cards */
  function projects() {
    var cards = Array.prototype.slice.call(document.querySelectorAll(".project"));
    if (!cards.length) return;
    var group = { items: [] };
    cards.forEach(function (card, i) {
      var heading = card.querySelector(".project__title");
      var artEl = card.querySelector(".art");
      if (!artEl) {
        artEl = make("div", "art art--strip");
        artEl.setAttribute("aria-hidden", "true");
        card.insertBefore(artEl, card.firstChild);
        if (OU.art) OU.art.render(artEl, { key: heading.getAttribute("data-i18n"), w: 48, h: 12 });
      }
      heading.id = heading.id || "card-title-" + i;
      var open = make("button", "card-open");
      open.type = "button";
      open.setAttribute("aria-haspopup", "dialog");
      open.setAttribute("data-sfx", "");
      open.id = "card-open-" + i;
      open.setAttribute("aria-labelledby", open.id + " " + heading.id);
      open.appendChild(icon(EXPAND));
      i18nText(make("span", "sr-only", open), "ui.details");
      card.querySelector(".project__head").appendChild(open);

      group.items.push({
        trigger: open,
        card: card,
        art: null,
        title: heading,
        badge: card.querySelector(".badge"),
        label: labelOf(card.closest(".section").querySelector(".section-title")),
        body: [card.querySelector(".project__text"), card.querySelector(".project__meta"), card.querySelector(".project__link")].filter(Boolean),
        artKey: artEl.getAttribute("data-palette") ? (artEl.getAttribute("data-art") || "") + artEl.getAttribute("data-palette") : heading.getAttribute("data-i18n"),
        palette: artEl.getAttribute("data-palette") ? artEl.getAttribute("data-palette").split(",") : null
      });
      openOnClick(open, group, i);
      // The whole card is a click target for the mouse (keyboard uses the button)
      card.addEventListener("click", function (event) {
        if (event.target.closest("a, button") || String(window.getSelection ? window.getSelection() : "")) return;
        play("blip");
        Viewer.show(group, i);
      });
    });
  }

  /* Home previews: a small pixel emblem per section, same style as all cards */
  function previews() {
    document.querySelectorAll(".preview__link").forEach(function (link) {
      var title = link.querySelector(".preview__title");
      var art = make("span", "art preview__art");
      art.setAttribute("aria-hidden", "true");
      link.insertBefore(art, link.firstChild);
      if (OU.art) OU.art.render(art, { key: title.getAttribute("data-i18n") + "#preview" });
    });
  }

  hud();
  sectionRail();
  previews();
  projects();
  shelves();
})();
