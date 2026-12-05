/*
 * ui.js: interactive components built on top of plain markup (FR-08, FR-12).
 * The HTML stays readable without JavaScript; this file adds:
 *
 *   Viewer   a card unfolds into a detail spread (<dialog>): art, text, link,
 *            close, previous/next, 02/08 counter; Esc, arrow keys, swipe;
 *            focus returns to the card.
 *   Tiles    small lists (9/10 albums, games, screen favourites) become
 *            cards with pixel art and a status badge that open the viewer.
 *   Flips    subject cards turn over (3D) to show what the subject covers:
 *            hover on a mouse, tap or Enter/Space anywhere; Esc turns them back.
 *   Books    the projects stand on a shelf as spines; choosing one pulls it
 *            out and turns its cover towards the visitor (an accordion:
 *            one open book, buttons with aria-expanded).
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
  var finePointer = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  var EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  var SVG_NS = "http://www.w3.org/2000/svg";
  var ARROW_L = "M19 12H6M11 6l-6 6 6 6";
  var ARROW_R = "M5 12h13M13 6l6 6-6 6";
  var CROSS = "M6 6l12 12M18 6L6 18";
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

  /* Plain text of an element whose letters may have been split (cursor.js) */
  function plain(src) {
    var sr = src.querySelector(":scope > .sr-only");
    return (sr ? sr.textContent : src.textContent).trim();
  }

  /* A copy of a text element that keeps its data-i18n / lang attributes */
  function cloneText(src, tag, cls) {
    var node = make(tag, cls);
    ["data-i18n", "lang", "translate"].forEach(function (attr) {
      if (src.hasAttribute(attr)) node.setAttribute(attr, src.getAttribute(attr));
    });
    var key = src.getAttribute("data-i18n");
    // translate again: the source may be a detached label from another language
    node.textContent = (key && t(key)) || plain(src);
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

  /* ================================================================ Viewer */
  var Viewer = (function () {
    var dialog;
    var sheet;
    var artBox;
    var artPage;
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
      artPage = make("div", "viewer__art-page", sheet);
      artPage.setAttribute("data-tilt", "1.5"); // the picture leans to the pointer, more than a card (effects.js)
      artBox = make("div", "viewer__art", artPage);
      canvas = make("canvas", "pixel", artBox);
      canvas.setAttribute("aria-hidden", "true");
      if (OU.art && OU.art.film) OU.art.film(artBox); // an older cached art.js has none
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
      (item.badges || []).forEach(function (badge) {
        labelBox.appendChild(cloneText(badge, "span", "viewer__badge"));
      });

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
      // the fold-back starts from a flat picture
      artPage.classList.remove("is-tilting");
      artPage.style.setProperty("--rx", "0deg");
      artPage.style.setProperty("--ry", "0deg");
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

  /* ================================================================= Tiles */
  /* Link label for a tile, by frame: "About the album/game on Wikipedia" */
  var WIKI_KEYS = { albums: "act.music.wiki", games: "act.games.wiki", "games-2": "act.games.wiki" };
  function wikiText(li) {
    var frame = li.closest(".frame");
    var key = WIKI_KEYS[frame && frame.id] || "act.screen.wiki";
    var label = document.createElement("span");
    i18nText(label, key);
    var hint = document.createElement("span");
    i18nText(hint, "common.newtab");
    return [label, hint];
  }

  /* Turn a plain list item into a small card (a button that opens the viewer) */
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
    var badges = [];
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
          bodyBox.appendChild(node);
        } else if (node.classList.contains("badge")) {
          badges.push(node);
          btn.appendChild(node);
        } else {
          node.classList.add("tile__sub");
          node.classList.remove("muted");
          subEl = node;
          bodyBox.appendChild(node);
        }
      });
      li.textContent = "";
    }
    li.appendChild(btn);
    li.classList.add("tile-item");
    var artKey = work || key || (titleEl ? titleEl.textContent.trim() : "");
    if (OU.art) OU.art.render(art, { key: artKey });
    return {
      trigger: btn, card: li, art: art, title: titleEl, sub: subEl, badges: badges, artKey: artKey, palette: null,
      href: href, linkText: href ? wikiText(li) : []
    };
  }

  function openOnClick(trigger, group, index) {
    trigger.addEventListener("click", function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return; // new tab still works
      try {
        Viewer.show(group, index);
      } catch (err) {
        // the viewer failed: say so in the console and let the plain link work
        if (window.console) console.error(err);
        return;
      }
      event.preventDefault();
    });
  }

  function headingBefore(list) {
    var prev = list.previousElementSibling;
    if (prev && prev.matches(".shelf-title, .shelf__title")) return prev;
    var shelf = list.closest(".shelf");
    return shelf ? shelf.querySelector(".shelf__title") : null;
  }

  /* Every setup below takes a scope (the document, or frames that frames.js
     adds later, D-14) and skips what it has already set up. */
  function collections(scope) {
    // 1. Cards with artwork and a Wikipedia link (albums 10/10, games at 100%)
    scope.querySelectorAll(".art-grid:not([data-ui])").forEach(function (list) {
      list.setAttribute("data-ui", "");
      var heading = headingBefore(list);
      var group = { items: [] };
      Array.prototype.slice.call(list.children).forEach(function (li, i) {
        var link = li.querySelector(".art-card__link");
        var artEl = li.querySelector(".art");
        var sr = link.querySelector(".sr-only");
        group.items.push({
          trigger: link,
          card: li,
          art: artEl,
          title: li.querySelector(".art-card__title"),
          sub: li.querySelector(".art-card__sub"),
          badges: Array.prototype.slice.call(li.querySelectorAll(".badge")),
          label: heading,
          href: link.href,
          linkText: sr ? Array.prototype.slice.call(sr.querySelectorAll("[data-i18n]")) : [],
          artKey: artEl.getAttribute("data-work") ||
            (artEl.getAttribute("data-art") || "") + (artEl.getAttribute("data-palette") || ""),
          palette: (artEl.getAttribute("data-palette") || "").split(",")
        });
        // The link now opens the card; the Wikipedia link moves into the spread.
        link.setAttribute("aria-haspopup", "dialog");
        link.setAttribute("data-sfx", "");
        if (sr) sr.hidden = true;
        i18nText(make("span", "sr-only", link), "ui.details");
        openOnClick(link, group, i);
      });
    });

    // 2. Plain lists become small cards (9/10 albums, games, screen favourites)
    scope.querySelectorAll(".nine-list:not(.is-tiled), .shelf__list:not(.is-tiled)").forEach(function (list) {
      var heading = headingBefore(list);
      var group = { items: [] };
      Array.prototype.slice.call(list.children).forEach(function (li, i) {
        var item = tile(li);
        item.label = heading;
        group.items.push(item);
        openOnClick(item.trigger, group, i);
      });
      list.classList.add("is-tiled");
    });
  }

  /* ================================================================= Flips */
  function flips(scope) {
    var cards = Array.prototype.slice.call(scope.querySelectorAll(".flip__card:not([role])"));
    if (!cards.length) return;
    function set(card, on, silent) {
      if ((card.getAttribute("aria-pressed") === "true") === on) return;
      card.setAttribute("aria-pressed", String(on));
      card.classList.toggle("is-flipped", on);
      if (!silent) play(on ? "flip" : "notch");
    }
    cards.forEach(function (card) {
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.setAttribute("aria-pressed", "false");
      card.setAttribute("data-sfx", "");
      card.addEventListener("click", function () {
        set(card, card.getAttribute("aria-pressed") !== "true");
      });
      card.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          set(card, card.getAttribute("aria-pressed") !== "true");
        } else if (event.key === "Escape" && card.getAttribute("aria-pressed") === "true") {
          event.preventDefault();
          set(card, false);
        }
      });
      if (finePointer) {
        // hover previews the back; a click pins it
        card.addEventListener("pointerenter", function (event) {
          if (event.pointerType === "mouse" && !root.classList.contains("is-dragging")) card.classList.add("is-peek");
        });
        card.addEventListener("pointerleave", function () {
          card.classList.remove("is-peek");
        });
      }
    });
    // Esc anywhere (no dialog, no menu): turn all cards back
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (root.classList.contains("viewer-open") || root.classList.contains("menu-open")) return;
      cards.forEach(function (card) {
        set(card, false, true);
      });
    });
  }

  /* ================================================================= Books */
  function books(scope) {
    var shelf = scope.querySelector(".books:not([data-ui])");
    if (!shelf) return;
    shelf.setAttribute("data-ui", "");
    var items = Array.prototype.slice.call(shelf.querySelectorAll(".book"));
    var open = null;
    var list = items.map(function (book, i) {
      var spine = book.querySelector(".book__spine");
      var cover = book.querySelector(".book__cover");
      // the spine becomes a real button (accordion pattern: button inside the heading)
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = spine.className;
      btn.id = spine.id;
      btn.setAttribute("aria-controls", cover.id);
      btn.setAttribute("data-sfx", "");
      while (spine.firstChild) btn.appendChild(spine.firstChild);
      spine.parentNode.replaceChild(btn, spine);
      cover.setAttribute("role", "region");
      cover.setAttribute("aria-labelledby", btn.id);
      var entry = { book: book, btn: btn, cover: cover, index: i };
      btn.addEventListener("click", function () {
        if (open !== entry) choose(entry, true);
      });
      btn.addEventListener("keydown", function (event) {
        var d = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
        if (!d) return;
        event.preventDefault();
        var next = list[(entry.index + d + list.length) % list.length];
        next.btn.focus();
      });
      return entry;
    });

    function choose(entry, animate) {
      var prev = open;
      open = entry;
      list.forEach(function (e) {
        var on = e === entry;
        e.btn.setAttribute("aria-expanded", String(on));
        e.book.classList.toggle("is-open", on);
        e.cover.hidden = !on;
      });
      shelf.style.setProperty("--open", String(entry.index));
      if (!animate) return;
      play("unfold");
      if (reduced) return;
      var vertical = !window.matchMedia("(min-width: 900px)").matches;
      // the cover turns towards the visitor, the old one has already gone back to the shelf
      entry.cover.animate([
        { transform: vertical ? "perspective(900px) rotateX(-70deg)" : "perspective(1100px) rotateY(-78deg)", opacity: 0 },
        { transform: "none", opacity: 1 }
      ], { duration: 620, easing: EASE });
      entry.btn.animate([
        { transform: vertical ? "translateY(-4px)" : "translateY(-18px) rotate(-2deg)" },
        { transform: "none" }
      ], { duration: 520, easing: "cubic-bezier(0.25, 1.6, 0.45, 1)" });
      if (prev && prev !== entry) {
        prev.btn.animate([{ filter: "brightness(1.6)" }, { filter: "none" }], { duration: 380 });
      }
      if (OU.frames) window.setTimeout(function () {
        OU.frames.refit();
      }, 30);
    }

    choose(list[0], false);
  }

  /* Home chapter cards: a small pixel emblem per chapter, same style as all cards */
  function previews(scope) {
    scope.querySelectorAll(".preview__link").forEach(function (link) {
      if (link.querySelector(".preview__art")) return;
      var title = link.querySelector(".preview__title");
      var art = make("span", "art preview__art");
      art.setAttribute("aria-hidden", "true");
      link.insertBefore(art, link.firstChild);
      if (OU.art) OU.art.render(art, { key: title.getAttribute("data-i18n") + "#preview" });
    });
  }

  OU.ui = {
    init: function (scope) {
      previews(scope);
      collections(scope);
      flips(scope);
      books(scope);
    }
  };
  OU.ui.init(document);
})();
