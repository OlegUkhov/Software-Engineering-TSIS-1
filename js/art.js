/*
 * art.js: original pixel artwork generated in the browser (FR-08, AC-21, decision D-7).
 * Album, game, film and project cards never show a real cover, poster or screenshot.
 *
 * Every picture uses ONE scene template, so all cards read as a single series:
 *   a Bayer-dithered night sky, a glowing wisp (Ori-like light), two hard-edged
 *   horizon layers and a few stars, drawn on a tiny canvas and scaled up with
 *   image-rendering: pixelated.
 * What changes per work is only the colour accent (taken from data-palette and
 * pulled towards the site's blue range) and a seeded layout, so the same work
 * always gets the same picture in every language.
 *
 *   <div class="art" data-art="smoke" data-palette="#bg,#mid,#light"></div>
 *
 * Canvas pixels are written with putImageData: no inline styles, so the strict
 * Content-Security-Policy stays intact.
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});

  /* ---------- helpers */
  function hash(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return (h >>> 0) % 2147483647 || 1;
  }

  function rng(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  function rgb(hex) {
    var v = parseInt(String(hex).replace("#", "").slice(0, 6), 16);
    if (isNaN(v)) v = 0x8fc4ff;
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }

  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function toHex(c) {
    return "#" + c.map(function (v) {
      var s = Math.round(Math.max(0, Math.min(255, v))).toString(16);
      return s.length === 1 ? "0" + s : s;
    }).join("");
  }

  /* 4x4 ordered-dither matrix, values 0..1 */
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) {
    return (v + 0.5) / 16;
  });
  function bayer(x, y) {
    return BAYER[(y & 3) * 4 + (x & 3)];
  }

  /* Fixed part of the palette: the site's indigo night */
  var SKY_TOP = rgb("#040616");
  var SKY_MID = rgb("#0d1640");
  var FAR = rgb("#0a1236");
  var NEAR = rgb("#02030c");
  var STAR = rgb("#cfe3ff");
  var CORE = rgb("#f4f9ff");
  var BLUE = rgb("#8fc4ff");

  /* Accents for items without their own palette: blue range plus one warm note */
  var ACCENTS = ["#8fc4ff", "#a8b4ff", "#c4b0ff", "#7fe0ee", "#9ad8ff", "#d6c2ff", "#ffcf8a"];

  /* Pick the most vivid colour of a palette, then pull it towards our blue */
  function accentFrom(palette) {
    var best = null;
    var bestScore = -1;
    palette.forEach(function (hex) {
      var c = rgb(hex);
      var max = Math.max(c[0], c[1], c[2]);
      var min = Math.min(c[0], c[1], c[2]);
      var score = (max - min) * 1.4 + max * 0.6; // saturation, then brightness
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    });
    var lifted = mix(coolGreen(best || BLUE), [255, 255, 255], 0.18);
    return mix(lifted, BLUE, 0.3);
  }

  /* No green on this site: yellow-green..green hues are turned into cyan */
  function coolGreen(c) {
    var r = c[0] / 255;
    var g = c[1] / 255;
    var b = c[2] / 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var d = max - min;
    if (d < 0.08) return c; // almost grey: nothing to shift
    var h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    if (h < 70 || h > 170) return c;
    h = 188 + (h - 70) * 0.12;
    var l = (max + min) / 2;
    var sat = d / (1 - Math.abs(2 * l - 1));
    var k = function (n) {
      var a = sat * Math.min(l, 1 - l);
      var x = (n + h / 30) % 12;
      return 255 * (l - a * Math.max(-1, Math.min(x - 3, 9 - x, 1)));
    };
    return [k(0), k(8), k(4)];
  }

  /* ---------- horizon profiles: hard geometry only */
  function profile(kind, w, base, amp, r) {
    var out = new Array(w);
    var x;
    if (kind === "steps") {
      x = 0;
      while (x < w) {
        var bw = 2 + Math.floor(r() * 5);
        var bh = base - Math.floor(r() * amp);
        for (var i = 0; i < bw && x < w; i++, x++) out[x] = bh;
      }
    } else if (kind === "peaks") {
      var px = -Math.floor(r() * 6);
      var py = base - Math.floor(r() * amp);
      while (px < w) {
        var nx = px + 4 + Math.floor(r() * 8);
        var ny = base - Math.floor(r() * amp);
        for (x = Math.max(0, px); x < Math.min(w, nx); x++) {
          // ridge goes up to a sharp tip in the middle of each span
          var mid = (px + nx) / 2;
          var tip = Math.min(py, ny) - Math.floor(amp * 0.35);
          var t = x < mid ? (x - px) / (mid - px) : (nx - x) / (nx - mid);
          out[x] = Math.round((x < mid ? py : ny) + (tip - (x < mid ? py : ny)) * t);
        }
        px = nx;
        py = ny;
      }
    } else if (kind === "spires") {
      for (x = 0; x < w; x++) out[x] = base - Math.floor(r() * 2);
      var n = 2 + Math.floor(r() * 3);
      for (var s = 0; s < n; s++) {
        var sx = Math.floor(r() * w);
        var sh = Math.floor(amp * (0.8 + r() * 0.9));
        for (var k = -1; k <= 1; k++) {
          if (sx + k >= 0 && sx + k < w) out[sx + k] = Math.min(out[sx + k], base - sh + Math.abs(k) * 3);
        }
      }
    } else {
      // terraces: wide flat plateaus with one-pixel steps
      var level = base - Math.floor(r() * amp);
      for (x = 0; x < w; x++) {
        if (r() < 0.18) level = Math.max(base - amp, Math.min(base, level + (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 2))));
        out[x] = level;
      }
    }
    return out;
  }

  var KINDS = ["steps", "peaks", "spires", "terraces"];

  /*
   * paint(canvas, key, palette, w, h)
   *   key      seed text (same key = same picture)
   *   palette  array of hex colours, or null for a seeded accent
   */
  function paint(canvas, key, palette, w, h) {
    // a hand-drawn picture of a known work (js/covers.js) wins over the template
    if (OU.covers && OU.covers.has(key)) {
      var drawn = OU.covers.draw(key, canvas);
      if (drawn) return drawn;
    }
    w = w || 32;
    h = h || 32;
    var r = rng(hash(key));
    var accent = palette && palette.length ? accentFrom(palette) : accentFrom([ACCENTS[hash(key + "#") % ACCENTS.length]]);
    var skyLow = mix(SKY_MID, accent, 0.42);
    var levels = [SKY_TOP, mix(SKY_TOP, SKY_MID, 0.55), SKY_MID, mix(SKY_MID, skyLow, 0.5), skyLow];
    var far = mix(FAR, accent, 0.16);
    var halo = mix(skyLow, accent, 0.6);
    var rim = mix(accent, CORE, 0.35);

    var size = Math.min(w, h);
    var horizon = Math.round(h * (0.62 + r() * 0.08));
    var orb = {
      x: Math.round(w * (0.22 + r() * 0.56)),
      y: Math.round(h * (0.2 + r() * 0.18)),
      r: Math.max(2, Math.round(size * (0.1 + r() * 0.06)))
    };
    var farLine = profile(KINDS[Math.floor(r() * KINDS.length)], w, horizon, Math.round(h * 0.22), r);
    var nearLine = profile(KINDS[Math.floor(r() * KINDS.length)], w, Math.round(h * 0.86), Math.round(h * 0.16), r);
    var stars = [];
    var starCount = Math.round((w * h) / 70);
    for (var s = 0; s < starCount; s++) stars.push([Math.floor(r() * w), Math.floor(r() * horizon * 0.9)]);

    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d");
    if (!ctx) return accent;
    var img = ctx.createImageData(w, h);
    var data = img.data;

    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var c;
        var d = Math.sqrt((x - orb.x) * (x - orb.x) + (y - orb.y) * (y - orb.y));
        if (y >= nearLine[x]) {
          c = y === nearLine[x] && Math.abs(x - orb.x) < w * 0.45 && bayer(x, y) > 0.35 ? mix(NEAR, accent, 0.35) : NEAR;
        } else if (y >= farLine[x]) {
          // far layer fades into the night with dithering
          var depth = (y - farLine[x]) / Math.max(1, nearLine[x] - farLine[x]);
          c = depth < 0.5 && bayer(x, y) < 0.5 - depth ? mix(far, accent, 0.25) : far;
          if (y === farLine[x]) c = mix(far, rim, 0.45);
        } else if (d <= orb.r) {
          c = d > orb.r - 1 ? rim : CORE;
        } else {
          var t = y / horizon;
          var v = t * (levels.length - 1);
          var i = Math.floor(v);
          if (v - i > bayer(x, y)) i++;
          c = levels[Math.min(levels.length - 1, i)];
          var glow = 1 - (d - orb.r) / (orb.r * 2.4);
          if (glow > 0 && glow * 0.85 > bayer(x, y)) c = mix(c, halo, 0.35 + glow * 0.5);
        }
        var o = (y * w + x) * 4;
        data[o] = c[0];
        data[o + 1] = c[1];
        data[o + 2] = c[2];
        data[o + 3] = 255;
      }
    }

    stars.forEach(function (p) {
      var sx = p[0];
      var sy = p[1];
      if (sy >= farLine[sx]) return;
      var dist = Math.sqrt((sx - orb.x) * (sx - orb.x) + (sy - orb.y) * (sy - orb.y));
      if (dist < orb.r * 2.6) return;
      var o = (sy * w + sx) * 4;
      var bright = r() > 0.75 ? CORE : mix(STAR, accent, 0.3);
      data[o] = bright[0];
      data[o + 1] = bright[1];
      data[o + 2] = bright[2];
    });

    ctx.putImageData(img, 0, 0);
    return accent;
  }

  /* Render one .art box (or any element that should hold a canvas) */
  function render(box, opts) {
    if (!box || box.querySelector("canvas")) return;
    opts = opts || {};
    var palette = box.getAttribute("data-palette");
    var key = opts.key || box.getAttribute("data-work") || box.getAttribute("data-art-key") || (box.getAttribute("data-art") || "") + (palette || "");
    var canvas = document.createElement("canvas");
    canvas.className = "pixel";
    canvas.setAttribute("aria-hidden", "true");
    var accent = paint(canvas, key, palette ? palette.split(",") : null, opts.w, opts.h);
    box.appendChild(canvas);
    film(box);
    var host = box.closest(".card, .tile-item, .preview") || box;
    host.style.setProperty("--accent", toHex(accent));
    return canvas;
  }

  /* A soap-bubble film over a picture (styles: section 21d). Each one gets
     its own phase, so neighbouring pictures do not shimmer in step. */
  function film(box) {
    if (!box || OU.lite || box.querySelector(".film")) return; // light mode: no film (D-15)
    var el = document.createElement("span");
    el.className = "film";
    el.setAttribute("aria-hidden", "true");
    el.style.setProperty("--fd", (Math.random() * 18).toFixed(1));
    box.appendChild(el);
  }

  OU.art = {
    paint: paint,
    film: film,
    render: render,
    toHex: toHex,
    renderAll: function (scope) {
      (scope || document).querySelectorAll(".art[data-art]").forEach(function (box) {
        var wide = box.classList.contains("art--bg");
        render(box, wide ? { w: 48, h: 28 } : null);
      });
    }
  };

  OU.art.renderAll();
})();
