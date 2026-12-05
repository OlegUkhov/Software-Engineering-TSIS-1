/*
 * frames.js: game-style navigation (FR-02). Every <section class="frame">
 * inside <main> becomes one full-screen "shot"; the page no longer scrolls.
 *
 *   Moving between frames: the < > buttons in the bottom HUD, the arrow keys
 *   (also PageUp/PageDown, Home/End), the glowing edge zones on wide screens
 *   (click, or press and hold to keep walking), dragging the frame with the
 *   mouse, and swiping on touch screens.
 *   The frames of all five pages form one route (01/20 ... 20/20): walking
 *   past the last frame of a page opens the next page, and walking back
 *   from the first frame opens the previous page at its last frame (#last).
 *   Once this page has settled, the other four pages are fetched and their
 *   frames join this document (merge, D-14): from then on the whole route
 *   is one deck, a step into another chapter is an ordinary frame change
 *   (no page load), and the address, the tab title, the menu, the HUD and
 *   the Back button follow the chapter (history.pushState). If a page cannot
 *   be fetched, nothing changes: chapters open as separate pages. In light
 *   mode (phones, D-15) there is no merge at all.
 *
 *   Accessibility: hidden frames are inert; a polite live region announces
 *   "Frame 3 of 20: title"; keyboard moves put focus on the new frame;
 *   arrows are ignored inside form fields and while a dialog or the menu is
 *   open. Under prefers-reduced-motion frames switch without movement.
 *   Without JavaScript the frames are ordinary sections of a scrolling page.
 *
 * Content must fit a frame. If a frame is a little too tall (a small phone,
 * a long translation), it is scaled down to at most 0.84; beyond that (large
 * text zoom) the frame gets its own vertical scroll, so nothing is ever cut off.
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});
  var root = document.documentElement;
  var main = document.getElementById("main");
  var frames = main ? Array.prototype.slice.call(main.querySelectorAll(":scope > .frame")) : [];
  if (!frames.length) return;

  var reduced = !!OU.reducedMotion;
  var EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  var DURATION = 560;
  var SVG_NS = "http://www.w3.org/2000/svg";
  var MIN_SCALE = 0.84;

  function t(key, vars) {
    return OU.i18n ? OU.i18n.t(key, vars) : "";
  }
  function play(name) {
    if (OU.sound) OU.sound.play(name);
  }
  function pad(n) {
    return (n < 10 ? "0" : "") + n;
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

  /* ---------------------------------------------------------- the route */
  // Frame counts come from the shared navigation (data-frames on each link).
  var links = Array.prototype.slice.call(document.querySelectorAll(".site-nav__list a[data-frames]"));
  var pageIndex = -1;
  var offset = 0;
  var total = 0;
  links.forEach(function (link, i) {
    if (link.getAttribute("aria-current") === "page") pageIndex = i;
  });
  links.forEach(function (link, i) {
    var n = parseInt(link.getAttribute("data-frames"), 10) || 1;
    if (i < pageIndex) offset += n;
    total += n;
  });
  if (pageIndex === -1) total = frames.length; // 404: a route of its own

  // Which chapter (page) every frame belongs to, and what each chapter puts
  // in <head> and on <main>; filled for the other pages by merge() (D-14).
  var merged = false;
  var titleEl = document.querySelector("title[data-i18n]");
  var descEl = document.querySelector('meta[name="description"][data-i18n-attr]');
  var chapterMeta = [];
  function pageClass(el) {
    var m = /(?:^|\s)(page--[\w-]+)/.exec(el.className);
    return m ? m[1] : "";
  }
  function metaOf(doc, mainEl) {
    var title = doc.querySelector("title[data-i18n]");
    var desc = doc.querySelector('meta[name="description"][data-i18n-attr]');
    return {
      title: title ? title.getAttribute("data-i18n") : "",
      desc: desc ? desc.getAttribute("data-i18n-attr") : "",
      cls: mainEl ? pageClass(mainEl) : ""
    };
  }
  if (pageIndex >= 0) chapterMeta[pageIndex] = metaOf(document, main);
  frames.forEach(function (frame) {
    frame.setAttribute("data-chapter", String(pageIndex));
  });

  function titleKey(frame) {
    var label = document.getElementById(frame.getAttribute("aria-labelledby"));
    var keyed = label && (label.hasAttribute("data-i18n") ? label : label.querySelector("[data-i18n]"));
    return keyed ? keyed.getAttribute("data-i18n") : "";
  }
  function titleOf(frame) {
    var key = titleKey(frame);
    var label = document.getElementById(frame.getAttribute("aria-labelledby"));
    return (key && t(key)) || (label ? plainText(label) : "");
  }
  // text of an element whose letters cursor.js may have split (sr-only copy + letters)
  function plainText(el) {
    var sr = el.querySelector(".sr-only");
    return (sr ? sr.textContent : el.textContent).trim();
  }

  /* ---------------------------------------------------------- the stage */
  root.classList.add("frames");
  main.classList.add("stage");
  frames.forEach(function (frame, i) {
    frame.setAttribute("data-index", String(i));
    frame.classList.add("is-hidden");
    frame.setAttribute("inert", "");
    frame.setAttribute("aria-hidden", "true");
  });

  var live = make("p", "sr-only");
  live.setAttribute("aria-live", "polite");
  live.setAttribute("aria-atomic", "true");
  document.body.appendChild(live);

  /* ------------------------------------------------------------- the HUD */
  var hud = make("nav", "frame-hud");
  hud.setAttribute("data-i18n-attr", "aria-label:frames.label");
  hud.setAttribute("aria-label", t("frames.label") || "Frames");
  var prevBtn = make("button", "frame-hud__btn frame-hud__btn--prev", hud);
  var center = make("div", "frame-hud__center", hud);
  var nextBtn = make("button", "frame-hud__btn frame-hud__btn--next", hud);
  [[prevBtn, "frames.prev", "M15 5l-7 7 7 7"], [nextBtn, "frames.next", "M9 5l7 7-7 7"]].forEach(function (spec) {
    var btn = spec[0];
    btn.type = "button";
    btn.setAttribute("data-sfx", "");
    btn.setAttribute("data-i18n-attr", "aria-label:" + spec[1]);
    btn.setAttribute("aria-label", t(spec[1]) || spec[1]);
    btn.appendChild(icon(spec[2]));
  });
  var counter = make("span", "frame-hud__count", center);
  counter.setAttribute("aria-hidden", "true");
  var countNow = make("b", "", counter);
  var countAll = make("span", "", counter);
  var dots = make("span", "frame-hud__dots", center);
  dots.setAttribute("aria-hidden", "true");
  frames.forEach(function () {
    make("i", "", dots);
  });
  var name = make("span", "frame-hud__title", center);
  name.setAttribute("aria-hidden", "true");
  var meter = make("span", "frame-hud__meter", center);
  meter.setAttribute("aria-hidden", "true");
  var meterFill = make("i", "", meter);
  main.insertAdjacentElement("afterend", hud);

  // Header status: chapter 02/05 + the global frame number
  var status = null;
  var monogram = document.querySelector(".site-header .monogram");
  if (monogram) {
    status = make("div", "hud-status");
    status.setAttribute("aria-hidden", "true");
    status.code = make("span", "hud-status__code", status);
    status.code.textContent = pageIndex >= 0 ? pad(pageIndex + 1) + "/" + pad(links.length) : "404";
    status.frame = make("span", "hud-status__frame", status);
    monogram.insertAdjacentElement("afterend", status);
  }
  // Glowing route under the desktop navigation (geometry measured, drawn in CSS)
  var routeUpdate = function () {};
  (function route() {
    var list = document.querySelector(".site-nav__list");
    if (!list || !links.length) return;
    function passed() {
      links.forEach(function (link, i) {
        link.parentNode.classList.toggle("is-passed", pageIndex >= 0 && i < pageIndex);
      });
    }
    passed();
    routeUpdate = function () {
      passed();
      measure();
    };
    function measure() {
      var centre = function (a) {
        var li = a.parentNode;
        return li.offsetLeft + li.offsetWidth / 2;
      };
      var first = centre(links[0]);
      var last = centre(links[links.length - 1]);
      list.style.setProperty("--track-l", first.toFixed(1) + "px");
      list.style.setProperty("--track-w", Math.max(0, last - first).toFixed(1) + "px");
      list.style.setProperty("--route-w", pageIndex >= 0 ? Math.max(0, centre(links[pageIndex]) - first).toFixed(1) + "px" : "0px");
    }
    measure();
    window.addEventListener("resize", measure, { passive: true });
    document.addEventListener("ou:langchange", measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  })();

  /* ----------------------------------------------------------- edge zones */
  var edges = [];
  ["prev", "next"].forEach(function (dir) {
    var edge = make("div", "frame-edge frame-edge--" + dir, main);
    edge.setAttribute("aria-hidden", "true"); // mouse-only twins of the HUD buttons
    var glow = make("span", "frame-edge__glow", edge);
    var chevron = make("span", "frame-edge__chevron", edge);
    chevron.appendChild(icon(dir === "prev" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"));
    var ring = make("span", "frame-edge__ring", edge);
    var label = make("span", "frame-edge__label", edge);
    edges.push({ el: edge, dir: dir === "prev" ? -1 : 1, label: label, glow: glow, ring: ring });
  });

  /* -------------------------------------------------------------- fitting */
  // A long word (a Kazakh compound, say) can be wider than its column in the
  // display font. Such a heading is shrunk just enough to fit; nothing else is.
  function fitWidths(frame) {
    frame.querySelectorAll(".frame-head__title, .frame-title, .preview__title, .card-title").forEach(function (h) {
      h.style.removeProperty("font-size");
      if (h.scrollWidth > h.clientWidth + 1) {
        var size = parseFloat(getComputedStyle(h).fontSize);
        h.style.fontSize = Math.floor((size * h.clientWidth) / h.scrollWidth) + "px";
      }
    });
  }

  function fit(frame) {
    var inner = frame.querySelector(".frame__inner");
    if (!inner) return;
    fitWidths(frame);
    inner.style.removeProperty("--fit");
    frame.classList.remove("is-overflowing", "is-scaled");
    var avail = frame.clientHeight - parseFloat(getComputedStyle(frame).paddingTop) - parseFloat(getComputedStyle(frame).paddingBottom);
    var need = inner.offsetHeight; // layout height: entry animations (transforms) do not count
    if (need <= avail + 1) return;
    var scale = avail / need;
    if (scale >= MIN_SCALE) {
      inner.style.setProperty("--fit", scale.toFixed(4));
      frame.classList.add("is-scaled");
    } else {
      frame.classList.add("is-overflowing"); // the frame scrolls itself; nothing is hidden
    }
  }
  // Every frame is marked, only the one on screen is measured now; the
  // others are measured just before they come in (fitNow in show and drag).
  // With all twenty frames in one document (D-14) measuring them all at
  // once took about 120 ms.
  function fitAll() {
    frames.forEach(function (frame) {
      frame.needsFit = true;
    });
    fitNow(frames[current]);
  }
  function fitNow(frame) {
    if (!frame || !frame.needsFit) return;
    frame.needsFit = false;
    var hidden = frame.classList.contains("is-hidden");
    if (hidden) frame.classList.add("is-measuring");
    fit(frame);
    if (hidden) frame.classList.remove("is-measuring");
  }
  OU.frames = {
    refit: function (frame) {
      fit(frame || frames[current]);
    },
    // the page one step away, as leave() would open it: the next page from
    // the last frame, the previous one (at its end) from the first frame.
    // main.js renders it ahead (D-13); from a middle frame there is none.
    neighbours: function () {
      var list = [];
      if (merged) return list; // every page is in this document already
      var next = chapterLink(1);
      var prev = chapterLink(-1);
      if (next && current === frames.length - 1) list.push(next.getAttribute("href"));
      if (prev && current === 0) list.push(prev.getAttribute("href") + "#last");
      return list;
    }
  };

  /* ---------------------------------------------------------------- state */
  var current = 0;
  var busy = false;
  var queuedDir = 0;

  function chapterLink(dir) {
    if (pageIndex < 0) return null;
    return links[pageIndex + dir] || null;
  }

  /* ------------------------------------------------------------ chapters */
  function chapterOf(i) {
    return parseInt(frames[i].getAttribute("data-chapter"), 10);
  }
  // first and last frame index of the chapter that frame i belongs to
  function chapterRange(i) {
    var c = chapterOf(i);
    var s = i;
    var e = i;
    while (s > 0 && chapterOf(s - 1) === c) s--;
    while (e < frames.length - 1 && chapterOf(e + 1) === c) e++;
    return [s, e];
  }
  function chapterStart(c) {
    for (var i = 0; i < frames.length; i++) if (chapterOf(i) === c) return i;
    return -1;
  }
  function chapterByPath(path) {
    if (/\/$/.test(path)) path += "index.html";
    for (var i = 0; i < links.length; i++) if (links[i].pathname === path) return i;
    return -1;
  }
  // Another chapter of the merged deck became current: the menu, the header
  // code, the route, the tab title, the description and <main> follow it.
  function setChapter(c) {
    var from = chapterMeta[pageIndex];
    pageIndex = c;
    links.forEach(function (link, i) {
      if (i === c) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (status) status.code.textContent = pad(c + 1) + "/" + pad(links.length);
    routeUpdate();
    var meta = chapterMeta[c];
    if (!meta) return;
    if (titleEl && meta.title) titleEl.setAttribute("data-i18n", meta.title);
    if (descEl && meta.desc) descEl.setAttribute("data-i18n-attr", meta.desc);
    if (OU.i18n && OU.i18n.apply) OU.i18n.apply(document.head);
    if (from && from.cls) main.classList.remove(from.cls);
    if (meta.cls) main.classList.add(meta.cls);
  }

  function setActive(index, initial) {
    frames.forEach(function (frame, i) {
      var on = i === index;
      frame.classList.toggle("is-active", on);
      frame.classList.toggle("is-hidden", !on);
      if (on) {
        frame.removeAttribute("inert");
        frame.removeAttribute("aria-hidden");
      } else {
        frame.setAttribute("inert", "");
        frame.setAttribute("aria-hidden", "true");
      }
    });
    current = index;
    if (merged && chapterOf(index) !== pageIndex) setChapter(chapterOf(index));
    updateHud(initial);
  }

  function updateHud(initial) {
    var n = offset + current + 1;
    countNow.textContent = pad(n);
    countAll.textContent = "/" + pad(total);
    // the dots are the frames of the current chapter
    var range = chapterRange(current);
    var count = range[1] - range[0] + 1;
    while (dots.children.length < count) make("i", "", dots);
    while (dots.children.length > count) dots.removeChild(dots.lastChild);
    Array.prototype.forEach.call(dots.children, function (dot, i) {
      var k = range[0] + i;
      dot.className = k === current ? "is-on" : k < current ? "is-past" : "";
    });
    var key = titleKey(frames[current]);
    if (key) name.setAttribute("data-i18n", key);
    name.textContent = titleOf(frames[current]);
    meterFill.style.transform = "scaleX(" + (n / total).toFixed(3) + ")";
    if (status) status.frame.textContent = pad(n) + "/" + pad(total);
    var atStart = current === 0 && !chapterLink(-1);
    var atEnd = current === frames.length - 1 && !chapterLink(1);
    prevBtn.disabled = atStart;
    nextBtn.disabled = atEnd;
    edges.forEach(function (edge) {
      var off = edge.dir < 0 ? atStart : atEnd;
      edge.el.classList.toggle("is-off", off);
      // past the page boundary the edge names the next chapter
      var leaving = edge.dir < 0 ? current === range[0] : current === range[1];
      var link = leaving ? chapterLink(edge.dir) : null;
      var label = link ? link.querySelector("[data-i18n]") : null;
      edge.label.textContent = label ? t(label.getAttribute("data-i18n")) || plainText(label) : "";
      edge.el.classList.toggle("is-chapter", !!label);
    });
    hud.classList.toggle("is-first", current === 0);
    if (OU.effects && OU.effects.camera) OU.effects.camera(offset + current, !!initial);
  }

  function announce() {
    live.textContent = t("frames.of", { n: offset + current + 1, total: total, title: titleOf(frames[current]) });
  }

  function focusFrame(frame) {
    var target = frame.querySelector("h1, h2") || frame;
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }

  /* Leave the page: remember the direction, so the next page enters from the
     right side. With cross-document view transitions (D-13) the browser
     slides the pages itself: go almost at once (the pause only lets the
     "swish" start); without them the page slides away into the dark first. */
  function leave(link, dir) {
    if (!link) return false;
    try {
      window.sessionStorage.setItem("ou.enter", dir > 0 ? "next" : "prev");
    } catch (e) {
      /* storage off: the next page simply fades in */
    }
    play("swish");
    var href = link.getAttribute("href") + (dir < 0 ? "#last" : "");
    if (!OU.crossFade) root.classList.add("is-leaving", dir > 0 ? "leave-next" : "leave-prev");
    window.setTimeout(function () {
      window.location.href = href;
    }, reduced ? 0 : OU.crossFade ? 90 : 260);
    return true;
  }

  /*
   * go(dir, how): how = "key" | "button" | "edge" | "drag" | "hash"
   * The outgoing frame slides away and dims, the new one comes in from the
   * other side; the forest behind pans with the camera (effects.js).
   */
  function go(dir, how, fromDrag) {
    if (busy) {
      queuedDir = dir; // one queued step keeps fast key presses responsive
      return;
    }
    var target = current + dir;
    if (target < 0 || target >= frames.length) {
      if (!leave(chapterLink(dir), dir)) bump(dir);
      return;
    }
    show(target, dir, how, fromDrag);
  }

  function show(target, dir, how, fromDrag) {
    var from = frames[current];
    var to = frames[target];
    if (from === to) return;
    play(how === "key" || how === "button" ? "flip" : "swish");
    setActive(target);
    fitNow(to);
    announce();
    // keyboard moves focus to the new frame; a HUD button that just became disabled hands it over too
    if (how === "key" || how === "nav" || (document.activeElement && document.activeElement.disabled)) focusFrame(to);
    if (reduced) {
      afterShow(to);
      return;
    }
    busy = true;
    var width = main.clientWidth;
    var dx = fromDrag ? fromDrag.dx : 0;
    from.classList.add("is-leaving-frame");
    var outFrames = [
      { transform: "translate3d(" + dx + "px,0,0)", opacity: 1, filter: "brightness(1)" },
      { transform: "translate3d(" + -dir * width * 0.42 + "px,0,0) scale(0.94)", opacity: 0, filter: "brightness(0.4)" }
    ];
    var inFrames = [
      { transform: "translate3d(" + (dir * width * (fromDrag ? 1 : 0.5) + dx) + "px,0,0) scale(" + (fromDrag ? 1 : 0.97) + ")", opacity: fromDrag ? 1 : 0, filter: "brightness(0.5)" },
      { transform: "translate3d(0,0,0) scale(1)", opacity: 1, filter: "brightness(1)" }
    ];
    var a = from.animate(outFrames, { duration: DURATION * 0.8, easing: EASE, fill: "forwards" });
    var b = to.animate(inFrames, { duration: DURATION, easing: EASE });
    // headings of the new frame rise letter by letter (cursor.js splits them)
    to.classList.remove("is-entering");
    void to.offsetWidth;
    to.classList.add("is-entering");
    Promise.all([a.finished, b.finished]).then(done, done);
    function done() {
      a.cancel();
      from.classList.remove("is-leaving-frame");
      busy = false;
      afterShow(to);
      if (queuedDir) {
        var q = queuedDir;
        queuedDir = 0;
        go(q, how);
      }
    }
  }

  // The address names the frame: the chapter's page, plus #frame after its
  // first frame. A new chapter is a new history entry (Back returns to the
  // previous chapter, as between pages); frames inside a chapter replace it.
  function afterShow(frame) {
    var hash = current === chapterRange(current)[0] ? "" : "#" + frame.id;
    var loc = window.location;
    var path = merged ? links[pageIndex].pathname : loc.pathname;
    var newPage = path !== loc.pathname;
    var url = path + (newPage ? "" : loc.search) + hash;
    if (url !== loc.pathname + loc.search + loc.hash) {
      try {
        if (newPage) window.history.pushState({ ou: 1 }, "", url);
        else window.history.replaceState(null, "", url);
      } catch (e) {
        /* file:// or strict mode: the address simply stays */
      }
    }
    document.dispatchEvent(new CustomEvent("ou:frame", { detail: { index: current, frame: frame } }));
  }

  // At the very first or last frame of the site: a short elastic refusal
  function bump(dir) {
    play("notch");
    if (reduced) return;
    frames[current].animate([
      { transform: "translateX(0)" },
      { transform: "translateX(" + -dir * 26 + "px)" },
      { transform: "translateX(0)" }
    ], { duration: 460, easing: "cubic-bezier(0.25, 1.8, 0.45, 1)" });
  }

  OU.frames.go = go;
  OU.frames.current = function () {
    return current;
  };

  /* ------------------------------------------------------------ keyboard */
  function typingTarget(el) {
    if (!el || el === document.body) return false;
    var tag = el.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  document.addEventListener("keydown", function (event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (root.classList.contains("viewer-open") || root.classList.contains("menu-open")) return;
    if (typingTarget(event.target)) return;
    var key = event.key;
    var dir = 0;
    if (key === "ArrowRight" || key === "PageDown") dir = 1;
    else if (key === "ArrowLeft" || key === "PageUp") dir = -1;
    else if (key === "Home" || key === "End") {
      event.preventDefault();
      var range = chapterRange(current);
      var target = key === "Home" ? range[0] : range[1];
      if (target !== current) show(target, target > current ? 1 : -1, "key");
      return;
    } else if (key === "Escape" && drag) {
      cancelDrag();
      return;
    }
    if (!dir) return;
    // a frame that scrolls (large text zoom) keeps PageUp/PageDown for itself
    if ((key === "PageDown" || key === "PageUp") && frames[current].classList.contains("is-overflowing")) return;
    event.preventDefault();
    go(dir, "key");
  });

  prevBtn.addEventListener("click", function () {
    go(-1, "button");
  });
  nextBtn.addEventListener("click", function () {
    go(1, "button");
  });

  /* --------------------------------------------- edge zones: click + hold */
  edges.forEach(function (edge) {
    var timer = 0;
    var holding = false;
    function stop() {
      window.clearTimeout(timer);
      holding = false;
      edge.el.classList.remove("is-holding");
    }
    function charge() {
      edge.el.classList.remove("is-holding");
      void edge.el.offsetWidth;
      edge.el.classList.add("is-holding");
      timer = window.setTimeout(function () {
        if (!holding) return;
        go(edge.dir, "edge");
        charge();
      }, 720);
    }
    edge.el.addEventListener("pointerdown", function (event) {
      if (event.button !== 0 || edge.el.classList.contains("is-off")) return;
      event.preventDefault();
      event.stopPropagation(); // not the start of a frame drag
      holding = true;
      go(edge.dir, "edge");
      charge();
    });
    edge.el.addEventListener("pointerup", stop);
    edge.el.addEventListener("pointerleave", stop);
    edge.el.addEventListener("pointercancel", stop);
  });

  // Edge glow follows the pointer: the closer the cursor, the brighter the edge
  var finePointer = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  if (finePointer) {
    var nearQueued = false;
    var px = -1;
    window.addEventListener("pointermove", function (event) {
      px = event.clientX;
      if (nearQueued) return;
      nearQueued = true;
      window.requestAnimationFrame(function () {
        nearQueued = false;
        var w = window.innerWidth;
        var left = Math.max(0, 1 - px / 260);
        var right = Math.max(0, 1 - (w - px) / 260);
        edges[0].el.style.setProperty("--near", left.toFixed(3));
        edges[1].el.style.setProperty("--near", right.toFixed(3));
      });
    }, { passive: true });
    document.addEventListener("pointerleave", function () {
      edges.forEach(function (edge) {
        edge.el.style.setProperty("--near", "0");
      });
    });
  }

  /* ------------------------------------------- drag (mouse) and swipe (touch) */
  var drag = null;
  var suppressClick = false;
  var NO_DRAG = "input, textarea, select, label, [contenteditable], .frame-edge, .is-overflowing .frame__inner";

  function neighbour(dir) {
    return frames[current + dir] || null;
  }

  function startDrag(event) {
    if (busy || root.classList.contains("viewer-open") || root.classList.contains("menu-open")) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.target.closest(NO_DRAG)) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, t: performance.now(), on: false, type: event.pointerType, peer: null, dir: 0 };
  }

  function moveDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    var dx = event.clientX - drag.x;
    var dy = event.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) {
        if (Math.abs(dy) > 14) drag = null; // a vertical gesture: leave it to the page
        return;
      }
      drag.on = true;
      root.classList.add("is-dragging");
      try {
        main.setPointerCapture(drag.id);
      } catch (e) {
        /* capture not available: dragging still works while inside the stage */
      }
      if (window.getSelection) window.getSelection().removeAllRanges();
    }
    drag.dx = dx;
    var dir = dx < 0 ? 1 : -1;
    var peer = neighbour(dir);
    if (peer !== drag.peer) {
      if (drag.peer) resetPeer(drag.peer);
      drag.peer = peer;
      drag.dir = dir;
      if (peer) {
        peer.classList.add("is-peeking");
        fitNow(peer);
      }
    }
    var width = main.clientWidth;
    // past the page boundary there is nothing to pull: resistance + chapter hint
    var resist = peer ? dx : dx * 0.28;
    frames[current].style.setProperty("transform", "translate3d(" + resist.toFixed(1) + "px,0,0)");
    if (peer) peer.style.setProperty("transform", "translate3d(" + (dir * width + dx).toFixed(1) + "px,0,0)");
    edges.forEach(function (edge) {
      edge.el.classList.toggle("is-pulled", !peer && edge.dir === dir && Math.abs(dx) > 40);
    });
    if (OU.effects && OU.effects.nudge) OU.effects.nudge(-dx / width);
  }

  function resetPeer(peer) {
    peer.classList.remove("is-peeking");
    peer.style.removeProperty("transform");
  }

  function endDrag(event) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    var d = drag;
    drag = null;
    if (!d.on) return;
    root.classList.remove("is-dragging");
    suppressClick = true;
    window.setTimeout(function () {
      suppressClick = false;
    }, 0);
    edges.forEach(function (edge) {
      edge.el.classList.remove("is-pulled");
    });
    if (OU.effects && OU.effects.nudge) OU.effects.nudge(0);
    var width = main.clientWidth;
    var speed = Math.abs(d.dx) / Math.max(1, performance.now() - d.t);
    var passed = Math.abs(d.dx) > width * 0.2 || (speed > 0.6 && Math.abs(d.dx) > 40);
    var dir = d.dx < 0 ? 1 : -1;
    var cur = frames[current];
    if (passed && d.peer) {
      if (d.peer) resetPeer(d.peer);
      cur.style.removeProperty("transform");
      show(current + dir, dir, "drag", { dx: d.dx });
      return;
    }
    if (passed && !d.peer && chapterLink(dir)) {
      cur.style.removeProperty("transform");
      leave(chapterLink(dir), dir);
      return;
    }
    // not far enough: spring back
    var peer = d.peer;
    var back = function (el, from) {
      if (reduced) return;
      el.animate([{ transform: from }, { transform: "translate3d(0,0,0)" }], { duration: 320, easing: EASE });
    };
    back(cur, cur.style.transform);
    cur.style.removeProperty("transform");
    if (peer) {
      var start = peer.style.transform;
      if (!reduced) {
        peer.animate([{ transform: start }, { transform: "translate3d(" + d.dir * width + "px,0,0)" }], { duration: 320, easing: EASE })
          .finished.then(function () {
            resetPeer(peer);
          }, function () {
            resetPeer(peer);
          });
      } else {
        resetPeer(peer);
      }
    }
  }

  function cancelDrag() {
    if (!drag) return;
    drag.dx = 0;
    endDrag({ pointerId: drag.id });
  }

  main.addEventListener("pointerdown", startDrag);
  main.addEventListener("pointermove", moveDrag);
  main.addEventListener("pointerup", endDrag);
  main.addEventListener("pointercancel", function (event) {
    if (drag && event.pointerId === drag.id) cancelDrag();
  });
  // a drag never counts as a click on whatever it started on
  main.addEventListener("click", function (event) {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  main.addEventListener("dragstart", function (event) {
    event.preventDefault(); // images and links: no native drag ghost
  });

  /* ------------------------------------------------------ hashes and links */
  function indexFromHash(hash) {
    if (!hash || hash === "#") return 0;
    if (hash === "#last") return chapterRange(current)[1];
    var id = decodeURIComponent(hash.slice(1));
    var el = document.getElementById(id);
    if (!el) return -1;
    var frame = el.closest(".frame");
    return frame ? frames.indexOf(frame) : -1;
  }

  window.addEventListener("hashchange", function () {
    if (merged) return; // popstate below knows the chapter as well
    var index = indexFromHash(window.location.hash);
    if (index >= 0 && index !== current) show(index, index > current ? 1 : -1, "hash");
  });

  // In-page anchors (#privacy, the skip link) move to the frame that holds the target
  document.addEventListener("click", function (event) {
    var link = event.target.closest('a[href*="#"]');
    if (!link || link.origin !== window.location.origin || link.pathname !== window.location.pathname) return;
    var index = indexFromHash(link.hash);
    if (link.hash === "#main") {
      event.preventDefault();
      focusFrame(frames[current]);
      return;
    }
    if (index < 0) return;
    event.preventDefault();
    if (index !== current) show(index, index > current ? 1 : -1, "key");
    else focusFrame(frames[current]);
  });

  /* ----------------------------------------------------------------- start */
  var start = indexFromHash(window.location.hash);
  if (start < 0) start = 0;
  setActive(start, true);
  if (start === frames.length - 1 && window.location.hash === "#last") {
    try {
      window.history.replaceState(null, "", frames[start].id && start ? "#" + frames[start].id : window.location.pathname);
    } catch (e) {
      /* ignore */
    }
  }
  // Entering from the previous or next page without a view transition: slide
  // in from that side (boot.js finds the side; with a view transition the
  // browser moves the whole page instead, D-13)
  function slideIn() {
    var enter = OU.enter;
    OU.enter = null;
    if (!enter || reduced) return;
    var from = enter === "next" ? 1 : -1;
    frames[current].animate([
      { transform: "translate3d(" + from * 90 + "px,0,0)", opacity: 0 },
      { transform: "none", opacity: 1 }
    ], { duration: DURATION, easing: EASE });
  }
  slideIn();
  document.addEventListener("ou:enter", slideIn);
  frames[start].classList.add("is-entering");
  // rendered ahead (main.js): the headings rise again when the page is shown
  if (document.prerendering) {
    document.addEventListener("prerenderingchange", function () {
      var frame = frames[current];
      frame.classList.remove("is-entering");
      void frame.offsetWidth;
      frame.classList.add("is-entering");
    }, { once: true });
  }

  // Fit again whenever the layout may have changed. Deferred: other scripts
  // (cursor.js splits headings into letters) react to the same events after us.
  function fitSoon(delay) {
    window.clearTimeout(fitAll.timer);
    fitAll.timer = window.setTimeout(fitAll, delay || 0);
  }
  fitAll();
  fitSoon(0);
  window.addEventListener("resize", function () {
    fitSoon(120);
  }, { passive: true });
  window.addEventListener("load", function () {
    fitSoon(0);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
    fitSoon(0);
  });
  document.addEventListener("ou:langchange", function () {
    updateHud();
    fitSoon(0);
  });
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) root.classList.remove("is-leaving", "leave-next", "leave-prev");
  });

  /* ------------------------------------------- one route, one document (D-14)
   * The other pages are fetched once this one has settled; their frames are
   * set up like this page's own (pictures, cards, letters, the form, the
   * current language) while hidden, then join the deck in route order. */
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var el = document.createElement("script");
      el.src = src;
      el.onload = resolve;
      el.onerror = function () {
        reject(new Error(src + " did not load"));
      };
      document.head.appendChild(el);
    });
  }

  function fetchPage(link) {
    return window.fetch(link.href, { credentials: "same-origin" }).then(function (response) {
      if (!response.ok) throw new Error(link.getAttribute("href") + ": HTTP " + response.status);
      return response.text();
    }).then(function (text) {
      return new window.DOMParser().parseFromString(text, "text/html");
    });
  }

  function setUp(frame) {
    if (OU.art) OU.art.renderAll(frame);
    if (OU.ui) OU.ui.init(frame);
    if (OU.i18n && OU.i18n.apply) OU.i18n.apply(frame);
    if (OU.letters) OU.letters(frame);
    if (OU.contactForm) OU.contactForm(frame);
  }

  function join(docs) {
    if (merged) return;
    var first = frames[0];
    var after = frames[frames.length - 1].nextSibling; // the edge zones follow the frames
    var parts = docs.map(function (doc, i) {
      if (!doc) return null;
      var list = doc.querySelectorAll("#main > .frame");
      var expected = parseInt(links[i].getAttribute("data-frames"), 10);
      if (list.length !== expected) throw new Error(links[i].getAttribute("href") + ": " + list.length + " frames, the menu says " + expected);
      chapterMeta[i] = metaOf(doc, doc.getElementById("main"));
      return list;
    });
    parts.forEach(function (list, i) {
      if (!list) return;
      Array.prototype.forEach.call(list, function (src) {
        var frame = document.importNode(src, true);
        frame.setAttribute("data-chapter", String(i));
        frame.classList.add("is-hidden");
        frame.setAttribute("inert", "");
        frame.setAttribute("aria-hidden", "true");
        main.insertBefore(frame, i < pageIndex ? first : after);
        setUp(frame);
      });
    });
    var here = frames[current];
    frames = Array.prototype.slice.call(main.querySelectorAll(":scope > .frame"));
    frames.forEach(function (frame, i) {
      frame.setAttribute("data-index", String(i));
    });
    current = frames.indexOf(here);
    offset = 0;
    merged = true;
    frames.forEach(function (frame) {
      if (frame.getAttribute("data-chapter") !== String(pageIndex)) frame.needsFit = true;
    });
    updateHud();
    document.dispatchEvent(new CustomEvent("ou:merged"));
  }

  function merge() {
    if (merged || pageIndex < 0 || links.length < 2) return;
    if (OU.lite) return; // light mode (D-15): chapters stay separate pages on phones
    if (!window.fetch || !window.DOMParser || !window.history || !window.history.pushState) return;
    Promise.all(links.map(function (link, i) {
      return i === pageIndex ? null : fetchPage(link);
    })).then(function (docs) {
      // the pixel covers of the hobbies page come with their own script
      var covers = !OU.covers && docs.some(function (doc) {
        return doc && doc.querySelector("#main [data-work]");
      });
      return (covers ? loadScript("js/covers.js") : Promise.resolve()).then(function () {
        return docs;
      });
    }).then(join).catch(function (error) {
      if (window.console) window.console.warn("[frames] chapters stay separate pages:", error);
    });
  }

  // A link to another chapter (menu, chapter cards): main.js asks first.
  OU.frames.open = function (link) {
    if (!merged) return false;
    var c = chapterByPath(link.pathname);
    if (c < 0) return false;
    var index = chapterStart(c);
    if (link.hash === "#last") index = chapterRange(index)[1];
    else if (link.hash) {
      var el = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      var frame = el && el.closest(".frame");
      if (frame && frames.indexOf(frame) >= 0) index = frames.indexOf(frame);
    }
    if (index === current) focusFrame(frames[current]);
    else show(index, index > current ? 1 : -1, "nav");
    return true;
  };

  // Back and Forward between chapters of the merged deck
  window.addEventListener("popstate", function () {
    if (!merged) return;
    var c = chapterByPath(window.location.pathname);
    if (c < 0) return;
    var index = chapterStart(c);
    var hash = window.location.hash;
    if (hash === "#last") index = chapterRange(index)[1];
    else if (hash && hash !== "#") {
      var el = document.getElementById(decodeURIComponent(hash.slice(1)));
      var frame = el && el.closest(".frame");
      if (frame && frames.indexOf(frame) >= 0) index = frames.indexOf(frame);
    }
    if (index !== current) show(index, index > current ? 1 : -1, "hash");
  });

  // after this page's own entrance, in a quiet moment
  function mergeLater() {
    var idle = window.requestIdleCallback || function (fn) {
      return window.setTimeout(fn, 1);
    };
    window.setTimeout(function () {
      idle(merge, { timeout: 2000 });
    }, 700);
  }
  function mergeOnLoad() {
    if (document.readyState === "complete") mergeLater();
    else window.addEventListener("load", mergeLater, { once: true });
  }
  if (document.prerendering) document.addEventListener("prerenderingchange", mergeOnLoad, { once: true });
  else mergeOnLoad();
})();
