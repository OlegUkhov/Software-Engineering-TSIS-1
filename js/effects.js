/*
 * effects.js: the visual effect layer (FR-12, 04-design.md §7.3).
 * Parallax forest + fireflies (home), cursor light, card tilt, section and
 * word reveal, click ripple, language shimmer, growing timeline line.
 *
 * Rules: one requestAnimationFrame-driven scroll handler; nothing runs under
 * prefers-reduced-motion (all content is visible without this file);
 * effects only change transform/opacity/custom properties.
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});
  var root = document.documentElement;
  var finePointer = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  var narrow = window.innerWidth < 768;

  var Effects = (OU.effects = { reducedMotion: !!OU.reducedMotion });
  Effects.shimmer = function () {};

  if (Effects.reducedMotion) return;
  root.classList.add("fx");

  /* ---------- seeded random, so the forest looks the same on every visit */
  function rng(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  var SVG_NS = "http://www.w3.org/2000/svg";

  /* ---------- 1. Parallax forest (home hero) */
  var layers = [];
  function buildForest() {
    var host = document.querySelector(".hero__forest");
    if (!host) return;
    var rays = document.createElement("div");
    rays.className = "hero__rays";
    host.appendChild(rays);

    var specs = [
      { seed: 11, count: 26, minH: 90, maxH: 210, depth: 0.12 },
      { seed: 23, count: 18, minH: 140, maxH: 300, depth: 0.22 },
      { seed: 37, count: 12, minH: 200, maxH: 380, depth: 0.36 }
    ];
    specs.forEach(function (spec, index) {
      var random = rng(spec.seed);
      var width = 1600;
      var height = 420;
      var d = "M0 " + height;
      for (var i = 0; i < spec.count; i++) {
        var x = (i + random() * 0.8) * (width / spec.count);
        var h = spec.minH + random() * (spec.maxH - spec.minH);
        var w = 30 + random() * 50;
        var top = height - h;
        if (random() > 0.35) {
          // pine: stacked triangles
          d += " L" + (x - w / 2).toFixed(1) + " " + height;
          for (var tier = 0; tier < 3; tier++) {
            var ty = top + (h * tier) / 3.2;
            var tw = (w * (tier + 1)) / 3;
            d += " L" + (x - tw / 2).toFixed(1) + " " + (ty + h / 3).toFixed(1) + " L" + x.toFixed(1) + " " + ty.toFixed(1) + " L" + (x + tw / 2).toFixed(1) + " " + (ty + h / 3).toFixed(1);
          }
          d += " L" + (x + w / 2).toFixed(1) + " " + height;
        } else {
          // old tree: trunk + round crown (Ori-like silhouettes)
          d += " L" + (x - 5).toFixed(1) + " " + height + " L" + (x - 4).toFixed(1) + " " + (top + w * 0.6).toFixed(1);
          d += " Q" + (x - w).toFixed(1) + " " + (top + w * 0.6).toFixed(1) + " " + (x - w * 0.6).toFixed(1) + " " + (top + w * 0.1).toFixed(1);
          d += " Q" + x.toFixed(1) + " " + (top - w * 0.4).toFixed(1) + " " + (x + w * 0.6).toFixed(1) + " " + (top + w * 0.1).toFixed(1);
          d += " Q" + (x + w).toFixed(1) + " " + (top + w * 0.6).toFixed(1) + " " + (x + 4).toFixed(1) + " " + (top + w * 0.6).toFixed(1);
          d += " L" + (x + 5).toFixed(1) + " " + height;
        }
      }
      d += " L" + width + " " + height + " Z";

      var svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 " + width + " " + height);
      svg.setAttribute("preserveAspectRatio", "xMidYMax slice");
      svg.setAttribute("class", "forest-layer forest-layer--" + (index + 1));
      var path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
      host.appendChild(svg);
      layers.push({ el: svg, depth: narrow ? spec.depth * 0.5 : spec.depth });
    });
  }

  /* ---------- 2. Fireflies (canvas, paused when the hero is off screen) */
  function fireflies() {
    var canvas = document.querySelector(".hero__fireflies");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var count = narrow ? 16 : 38;
    var flies = [];
    var running = false;
    var w = 0;
    var h = 0;

    var sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    var sctx = sprite.getContext("2d");
    var grad = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, "rgba(230,255,170,1)");
    grad.addColorStop(0.25, "rgba(184,255,90,0.55)");
    grad.addColorStop(1, "rgba(184,255,90,0)");
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 32, 32);

    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    var random = rng(7);
    for (var i = 0; i < count; i++) {
      flies.push({
        x: random(),
        y: 0.3 + random() * 0.7,
        r: 4 + random() * 10,
        speed: 0.00004 + random() * 0.00008,
        phase: random() * Math.PI * 2,
        drift: random() * Math.PI * 2
      });
    }

    function frame(time) {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < flies.length; i++) {
        var f = flies[i];
        var x = (f.x + Math.sin(time * f.speed + f.drift) * 0.04) * w;
        var y = (f.y + Math.cos(time * f.speed * 1.3 + f.drift) * 0.05) * h;
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.0009 + f.phase));
        ctx.drawImage(sprite, x - f.r, y - f.r, f.r * 2, f.r * 2);
      }
      window.requestAnimationFrame(frame);
    }

    function setRunning(on) {
      if (on === running) return;
      running = on;
      if (on) window.requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        setRunning(entries[0].isIntersecting && !document.hidden);
      }).observe(canvas);
    } else {
      setRunning(true);
    }
    document.addEventListener("visibilitychange", function () {
      setRunning(!document.hidden && canvas.getBoundingClientRect().bottom > 0);
    });
  }

  /* ---------- 3. Cursor light (desktop); touch screens get a CSS drift instead */
  function cursorLight() {
    if (!finePointer) {
      root.classList.add("fx-touch");
      return;
    }
    var pending = false;
    var mx = 0;
    var my = 0;
    window.addEventListener(
      "pointermove",
      function (event) {
        mx = event.clientX;
        my = event.clientY;
        if (pending) return;
        pending = true;
        window.requestAnimationFrame(function () {
          root.style.setProperty("--mx", mx + "px");
          root.style.setProperty("--my", my + "px");
          pending = false;
        });
      },
      { passive: true }
    );
  }

  /* ---------- 4. Card tilt (max ~6 degrees) with a light spot under the cursor */
  function tilt() {
    if (!finePointer) return;
    var MAX = 6;
    document.addEventListener("pointermove", function (event) {
      var card = event.target.closest("[data-tilt]");
      if (!card) return;
      var rect = card.getBoundingClientRect();
      var px = (event.clientX - rect.left) / rect.width;
      var py = (event.clientY - rect.top) / rect.height;
      // Large blocks tilt less, so text never becomes hard to read.
      var scale = rect.width > 600 ? 0.35 : 1;
      card.classList.add("is-tilting");
      card.style.setProperty("--ry", ((px - 0.5) * 2 * MAX * scale).toFixed(2) + "deg");
      card.style.setProperty("--rx", ((0.5 - py) * 2 * MAX * scale).toFixed(2) + "deg");
      card.style.setProperty("--cx", (px * 100).toFixed(1) + "%");
      card.style.setProperty("--cy", (py * 100).toFixed(1) + "%");
    });
    document.addEventListener(
      "pointerout",
      function (event) {
        var card = event.target.closest("[data-tilt]");
        if (!card || (event.relatedTarget && card.contains(event.relatedTarget))) return;
        card.classList.remove("is-tilting");
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      },
      true
    );
  }

  /* ---------- 5. Reveal: sections come out of the dark, headings word by word */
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
    observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -5% 0px" }
    );
    var blocks = document.querySelectorAll(
      ".page > .section, .page > .previews, .page > .now-strip, .page > .next-link, .page > .duo, .page > .plans-grid"
    );
    blocks.forEach(function (el) {
      el.classList.add("reveal");
      observer.observe(el);
    });
    document.querySelectorAll('[data-reveal="words"]').forEach(function (el) {
      splitWords(el);
      observer.observe(el);
    });
  }

  /* ---------- 6. Click ripple: a glowing ring at the pointer */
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

  /* ---------- 7. Language shimmer: the palette flows once over the page */
  var shimmerEl = null;
  Effects.shimmer = function () {
    if (!shimmerEl) {
      shimmerEl = document.createElement("div");
      shimmerEl.className = "fx-shimmer";
      shimmerEl.setAttribute("aria-hidden", "true");
      document.body.appendChild(shimmerEl);
    }
    shimmerEl.classList.remove("is-active");
    void shimmerEl.offsetWidth; // restart the animation
    shimmerEl.classList.add("is-active");
  };

  document.addEventListener("ou:langchange", function (event) {
    // Text was replaced: split the word-reveal headings again and keep them visible.
    document.querySelectorAll('[data-reveal="words"]').forEach(function (el) {
      splitWords(el);
      if (event.detail.initial && observer) return;
      el.classList.add("is-visible");
    });
    if (!event.detail.initial) Effects.shimmer();
  });

  /* ---------- 8. One scroll loop: parallax + timeline growth */
  var timeline = document.querySelector(".timeline");
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var y = window.scrollY;
      for (var i = 0; i < layers.length; i++) {
        layers[i].el.style.transform = "translate3d(0," + (y * layers[i].depth).toFixed(1) + "px,0)";
      }
      if (timeline) {
        var rect = timeline.getBoundingClientRect();
        var progress = (window.innerHeight * 0.75 - rect.top) / rect.height;
        timeline.style.setProperty("--grow", Math.max(0, Math.min(1, progress)).toFixed(3));
      }
      ticking = false;
    });
  }

  buildForest();
  fireflies();
  cursorLight();
  tilt();
  reveal();
  ripple();
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
