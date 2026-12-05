/*
 * effects.js: the visual effect layer (FR-12, 04-design.md §7.3).
 *
 *   1. Living background on every page: aurora, light rays, drifting mist,
 *      two parallax forest ridges and a particle canvas (pixel dust + sparks).
 *   2. Home hero: three-layer parallax forest and large wisps.
 *   3. Cursor light (desktop, transform only); touch screens get a CSS drift.
 *   4. Card tilt, section and word reveal, click ripple, language shimmer,
 *      timeline growth.
 *
 * Rules: everything moves with transform/opacity; one shared scroll loop
 * (OU.onScroll from boot.js); canvases pause when hidden; under
 * prefers-reduced-motion the background is built but stays still and
 * nothing else runs (all content is visible without this file).
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});
  var root = document.documentElement;
  var reduced = !!OU.reducedMotion;
  var finePointer = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  var narrow = window.innerWidth < 768;
  var isHome = !!document.querySelector(".hero");
  var SVG_NS = "http://www.w3.org/2000/svg";

  var Effects = (OU.effects = { reducedMotion: reduced });
  Effects.shimmer = function () {};

  /* seeded random, so the forest looks the same on every visit */
  function rng(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  function make(tag, cls, parent) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (parent) parent.appendChild(node);
    return node;
  }

  /* ---------- forest silhouettes (Ori-like pines and round old trees) */
  function forestPath(spec, width, height) {
    var random = rng(spec.seed);
    var d = "M0 " + height;
    for (var i = 0; i < spec.count; i++) {
      var x = (i + random() * 0.8) * (width / spec.count);
      var h = spec.minH + random() * (spec.maxH - spec.minH);
      var w = 30 + random() * 50;
      var top = height - h;
      if (random() > 0.35) {
        d += " L" + (x - w / 2).toFixed(1) + " " + height;
        for (var tier = 0; tier < 3; tier++) {
          var ty = top + (h * tier) / 3.2;
          var tw = (w * (tier + 1)) / 3;
          d += " L" + (x - tw / 2).toFixed(1) + " " + (ty + h / 3).toFixed(1) + " L" + x.toFixed(1) + " " + ty.toFixed(1) + " L" + (x + tw / 2).toFixed(1) + " " + (ty + h / 3).toFixed(1);
        }
        d += " L" + (x + w / 2).toFixed(1) + " " + height;
      } else {
        d += " L" + (x - 5).toFixed(1) + " " + height + " L" + (x - 4).toFixed(1) + " " + (top + w * 0.6).toFixed(1);
        d += " Q" + (x - w).toFixed(1) + " " + (top + w * 0.6).toFixed(1) + " " + (x - w * 0.6).toFixed(1) + " " + (top + w * 0.1).toFixed(1);
        d += " Q" + x.toFixed(1) + " " + (top - w * 0.4).toFixed(1) + " " + (x + w * 0.6).toFixed(1) + " " + (top + w * 0.1).toFixed(1);
        d += " Q" + (x + w).toFixed(1) + " " + (top + w * 0.6).toFixed(1) + " " + (x + 4).toFixed(1) + " " + (top + w * 0.6).toFixed(1);
        d += " L" + (x + 5).toFixed(1) + " " + height;
      }
    }
    return d + " L" + width + " " + height + " Z";
  }

  function forestSvg(spec, cls) {
    var width = 1600;
    var height = 420;
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.setAttribute("preserveAspectRatio", "xMidYMax slice");
    svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", forestPath(spec, width, height));
    svg.appendChild(path);
    return svg;
  }

  /* ---------- 1. Background layer, built on every page */
  var ridges = [];
  var bgCanvas = null;
  function buildBackground() {
    var bg = make("div", "bg");
    bg.setAttribute("aria-hidden", "true");
    make("div", "bg__aurora", bg);
    make("div", "bg__rays", bg);
    make("div", "bg__mist", bg);
    if (!isHome) {
      // The home page has its own, taller forest in the hero.
      var seed = 101 + (document.title.length % 17);
      [
        { seed: seed, count: 30, minH: 70, maxH: 170, depth: 26, cls: "bg__ridge bg__ridge--far" },
        { seed: seed + 9, count: 20, minH: 90, maxH: 230, depth: 60, cls: "bg__ridge bg__ridge--near" }
      ].forEach(function (spec) {
        var svg = forestSvg(spec, spec.cls);
        bg.appendChild(svg);
        ridges.push({ el: svg, depth: narrow ? spec.depth * 0.5 : spec.depth });
      });
    }
    bgCanvas = make("canvas", "bg__particles", bg);
    make("div", "bg__vignette", bg);
    document.body.insertBefore(bg, document.body.firstChild);
  }

  /* ---------- 2. Hero forest (home) */
  var heroLayers = [];
  function buildHeroForest() {
    var host = document.querySelector(".hero__forest");
    if (!host) return;
    make("div", "hero__rays", host);
    [
      { seed: 11, count: 26, minH: 90, maxH: 210, depth: 0.12 },
      { seed: 23, count: 18, minH: 140, maxH: 300, depth: 0.22 },
      { seed: 37, count: 12, minH: 200, maxH: 380, depth: 0.36 }
    ].forEach(function (spec, index) {
      var svg = forestSvg(spec, "forest-layer forest-layer--" + (index + 1));
      host.appendChild(svg);
      heroLayers.push({ el: svg, depth: narrow ? spec.depth * 0.5 : spec.depth });
    });
  }

  /* ---------- 3. Particles: one loop for the background and hero canvases */
  var fields = [];
  var loopRunning = false;
  var scrollY = window.scrollY;

  function sprite(size, inner, outer) {
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var g = c.getContext("2d");
    var grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.28, outer);
    grad.addColorStop(1, "rgba(120,170,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function Field(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.opts = opts;
    this.visible = true;
    this.items = [];
    var random = rng(opts.seed);
    for (var i = 0; i < opts.dust; i++) {
      this.items.push({
        kind: 0, x: random(), y: random(), s: random() < 0.25 ? 2 : 1,
        vy: 0.004 + random() * 0.01, sway: random() * 6.28, depth: 0.05 + random() * 0.25,
        a: 0.25 + random() * 0.5, tw: 0.0006 + random() * 0.0016
      });
    }
    for (var j = 0; j < opts.sparks; j++) {
      this.items.push({
        kind: 1, x: random(), y: random(), s: opts.minR + random() * (opts.maxR - opts.minR),
        vy: 0.003 + random() * 0.006, sway: random() * 6.28, depth: 0.15 + random() * 0.4,
        a: 0.5 + random() * 0.5, tw: 0.0005 + random() * 0.0012
      });
    }
    this.resize();
  }

  Field.prototype.resize = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, narrow ? 1 : 1.5);
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.canvas.width = Math.max(1, Math.round(this.w * dpr));
    this.canvas.height = Math.max(1, Math.round(this.h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  Field.prototype.draw = function (time) {
    var ctx = this.ctx;
    var w = this.w;
    var h = this.h;
    var sec = time / 1000;
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < this.items.length; i++) {
      var p = this.items[i];
      // rise slowly; scrolling shifts near particles more than far ones (depth)
      var y = (p.y - sec * p.vy - (this.opts.scroll ? (scrollY * p.depth) / h : 0)) % 1;
      if (y < 0) y += 1;
      var x = p.x + Math.sin(sec * 0.4 + p.sway) * 0.012;
      var alpha = p.a * (0.45 + 0.55 * Math.abs(Math.sin(time * p.tw + p.sway)));
      ctx.globalAlpha = alpha;
      if (p.kind === 0) {
        ctx.fillStyle = p.s > 1 ? "#d8ecff" : "#9cc6ff";
        ctx.fillRect(Math.round(x * w), Math.round(y * h), p.s, p.s); // square "pixel" dust
      } else {
        ctx.drawImage(this.opts.sprite, x * w - p.s, y * h - p.s, p.s * 2, p.s * 2);
      }
    }
    ctx.globalAlpha = 1;
  };

  function loop(time) {
    if (!loopRunning) return;
    var any = false;
    var paused = root.classList.contains("viewer-open"); // the open card is the only heavy layer then
    for (var i = 0; i < fields.length; i++) {
      if (fields[i].visible) {
        if (!paused) fields[i].draw(time);
        any = true;
      }
    }
    if (any) window.requestAnimationFrame(loop);
    else loopRunning = false;
  }

  function startLoop() {
    if (reduced || loopRunning || document.hidden) return;
    loopRunning = true;
    window.requestAnimationFrame(loop);
  }

  function particles() {
    var spark = sprite(32, "rgba(244,249,255,1)", "rgba(160,205,255,0.5)");
    if (bgCanvas && bgCanvas.getContext) {
      fields.push(new Field(bgCanvas, {
        seed: 7, dust: narrow ? 26 : 70, sparks: narrow ? 6 : 16, minR: 3, maxR: 8, sprite: spark, scroll: true
      }));
    }
    var hero = document.querySelector(".hero__fireflies");
    if (hero && hero.getContext) {
      var wisp = sprite(64, "rgba(255,255,255,1)", "rgba(150,200,255,0.55)");
      var field = new Field(hero, { seed: 3, dust: 0, sparks: narrow ? 6 : 12, minR: 8, maxR: 18, sprite: wisp, scroll: false });
      fields.push(field);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
          field.visible = entries[0].isIntersecting;
          if (field.visible) startLoop();
        }).observe(hero);
      }
    }
    window.addEventListener("resize", function () {
      narrow = window.innerWidth < 768;
      fields.forEach(function (f) {
        f.resize();
        if (reduced) f.draw(0);
      });
    }, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) startLoop();
    });
    if (reduced) {
      fields.forEach(function (f) {
        f.draw(0); // one still frame: the dust is there, it just does not move
      });
    } else {
      startLoop();
    }
  }

  /* ---------- 4. Cursor light: a soft glow that trails the pointer (transform only) */
  function cursorLight() {
    var light = document.querySelector(".fx-light");
    if (!light) return;
    if (!finePointer) {
      root.classList.add("fx-touch");
      return;
    }
    var tx = window.innerWidth / 2;
    var ty = window.innerHeight / 3;
    var x = tx;
    var y = ty;
    var moving = false;
    function step() {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      light.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.5) window.requestAnimationFrame(step);
      else moving = false;
    }
    window.addEventListener("pointermove", function (event) {
      tx = event.clientX;
      ty = event.clientY;
      // pointer parallax for the ridges: -0.5 .. 0.5
      pointerX = event.clientX / window.innerWidth - 0.5;
      OU.requestFrame();
      if (!moving) {
        moving = true;
        window.requestAnimationFrame(step);
      }
    }, { passive: true });
    step();
  }
  var pointerX = 0;

  /* ---------- 5. Card tilt (max ~6 degrees) with a light spot under the cursor */
  function tilt() {
    if (!finePointer) return;
    var MAX = 6;
    document.addEventListener("pointermove", function (event) {
      var card = event.target.closest("[data-tilt]");
      if (!card) return;
      var rect = card.getBoundingClientRect();
      var px = (event.clientX - rect.left) / rect.width;
      var py = (event.clientY - rect.top) / rect.height;
      var scale = rect.width > 600 ? 0.35 : 1; // large blocks tilt less, text stays readable
      card.classList.add("is-tilting");
      card.style.setProperty("--ry", ((px - 0.5) * 2 * MAX * scale).toFixed(2) + "deg");
      card.style.setProperty("--rx", ((0.5 - py) * 2 * MAX * scale).toFixed(2) + "deg");
      card.style.setProperty("--cx", (px * 100).toFixed(1) + "%");
      card.style.setProperty("--cy", (py * 100).toFixed(1) + "%");
    });
    document.addEventListener("pointerout", function (event) {
      var card = event.target.closest("[data-tilt]");
      if (!card || (event.relatedTarget && card.contains(event.relatedTarget))) return;
      card.classList.remove("is-tilting");
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    }, true);
  }

  /* ---------- 6. Reveal: sections rise out of the dark, headings word by word */
  var observer = null;
  function splitWords(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach(function (word, i) {
      var span = document.createElement("span");
      span.className = "w";
      span.textContent = word;
      span.style.setProperty("--i", i);
      el.appendChild(span);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
  }

  function reveal() {
    if (!("IntersectionObserver" in window)) return;
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -5% 0px" });
    document.querySelectorAll(
      ".page > .section, .page > .previews, .page > .now-strip, .page > .next-link, .page > .duo, .page > .plans-grid"
    ).forEach(function (el) {
      el.classList.add("reveal");
      observer.observe(el);
    });
    document.querySelectorAll('[data-reveal="words"]').forEach(function (el) {
      splitWords(el);
      observer.observe(el);
    });
  }

  /* ---------- 7. Click ripple: a glowing ring at the pointer */
  function ripple() {
    document.addEventListener("pointerdown", function (event) {
      if (!event.target.closest("a[href], button, summary, .card, input, textarea")) return;
      var ring = document.createElement("span");
      ring.className = "fx-ripple";
      ring.style.setProperty("left", event.clientX + "px");
      ring.style.setProperty("top", event.clientY + "px");
      ring.addEventListener("animationend", function () {
        ring.remove();
      });
      document.body.appendChild(ring);
    });
  }

  /* ---------- 8. Language shimmer: a pale-blue wave runs over the page once */
  var shimmerEl = null;
  function shimmer() {
    if (!shimmerEl) {
      shimmerEl = make("div", "fx-shimmer");
      shimmerEl.setAttribute("aria-hidden", "true");
      document.body.appendChild(shimmerEl);
    }
    shimmerEl.classList.remove("is-active");
    void shimmerEl.offsetWidth; // restart the animation
    shimmerEl.classList.add("is-active");
  }

  /* ---------- 9. Scroll: parallax + timeline growth, in the shared frame */
  var timeline = document.querySelector(".timeline");
  function onFrame(y, max) {
    scrollY = y;
    var timelineRect = timeline ? timeline.getBoundingClientRect() : null; // read before writes
    var progress = y / max;
    var i;
    for (i = 0; i < heroLayers.length; i++) {
      heroLayers[i].el.style.transform = "translate3d(0," + (y * heroLayers[i].depth).toFixed(1) + "px,0)";
    }
    for (i = 0; i < ridges.length; i++) {
      var r = ridges[i];
      r.el.style.transform = "translate3d(" + (-pointerX * r.depth * 0.5).toFixed(1) + "px," + (progress * r.depth).toFixed(1) + "px,0)";
    }
    if (timelineRect) {
      var vertical = window.innerWidth < 768;
      var grow = vertical
        ? (window.innerHeight * 0.75 - timelineRect.top) / timelineRect.height
        : (window.innerHeight * 0.85 - timelineRect.top) / (window.innerHeight * 0.4);
      timeline.style.setProperty("--grow", Math.max(0, Math.min(1, grow)).toFixed(3));
    }
  }

  /* ---------- start */
  buildBackground();
  buildHeroForest();
  particles();

  if (reduced) {
    if (timeline) timeline.style.setProperty("--grow", "1");
    return;
  }

  root.classList.add("fx");
  Effects.shimmer = shimmer;
  cursorLight();
  tilt();
  reveal();
  ripple();
  OU.onScroll(onFrame);

  document.addEventListener("ou:langchange", function (event) {
    // Text was replaced: split the word-reveal headings again and keep them visible.
    document.querySelectorAll('[data-reveal="words"]').forEach(function (el) {
      splitWords(el);
      if (event.detail.initial && observer) return;
      el.classList.add("is-visible");
    });
    if (!event.detail.initial) shimmer();
  });
})();
