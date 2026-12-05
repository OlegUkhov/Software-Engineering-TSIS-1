/*
 * effects.js: the living background and the small effects (FR-12, 04-design.md §7.3).
 *
 *   Sky      gradient, aurora, light rays (CSS).
 *   Clouds   one tileable noise texture, drawn once on a canvas and used as a
 *            repeating background. Each band is two tiles wide and slides by
 *            exactly one tile, so the loop has no seam and no "chunks"; the
 *            top and bottom of a band fade out through a mask.
 *   Forest   three silhouette layers of generated trees (far pines, middle
 *            canopies, a near giant with roots and low bushes) with a pale
 *            rim light; the near layer is slightly out of focus. Each layer is a seamless tile repeated side by side.
 *            The "camera" pans with the frame number (frames.js): near layers
 *            move more than far ones, so walking between frames feels like
 *            walking through the forest.
 *   Particles dust and wisps on one canvas; they brighten and swirl around the
 *            firefly cursor (cursor.js).
 *   Small    card tilt, click ripple, language shimmer, the bubble film that
 *            follows the pointer.
 *   Text     the clock of the living text: the phase --t on the frame on
 *            screen, ten times a second (styles.css §21c).
 *
 * Rules: only transform and opacity move; one requestAnimationFrame loop;
 * the loop sleeps when the tab is hidden; under prefers-reduced-motion the
 * background is drawn once and stays still.
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});
  var root = document.documentElement;
  var reduced = !!OU.reducedMotion;
  var finePointer = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  var narrow = window.innerWidth < 768;

  var Effects = (OU.effects = { reducedMotion: reduced });
  Effects.shimmer = function () {};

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

  function f1(n) {
    return Math.round(n * 10) / 10;
  }

  /* =============================================================== clouds */
  // Periodic value noise: the lattice wraps in x, so the texture tiles seamlessly.
  function cloudTexture(w, h, seed) {
    var random = rng(seed);
    var lattice = [];
    for (var i = 0; i < 4096; i++) lattice.push(random());
    function value(ix, iy, period) {
      ix = ((ix % period) + period) % period;
      return lattice[(ix * 73 + iy * 151) & 4095];
    }
    function smooth(t) {
      return t * t * (3 - 2 * t);
    }
    function noise(x, y, period) {
      var ix = Math.floor(x);
      var iy = Math.floor(y);
      var fx = smooth(x - ix);
      var fy = smooth(y - iy);
      var a = value(ix, iy, period);
      var b = value(ix + 1, iy, period);
      var c = value(ix, iy + 1, period);
      var d = value(ix + 1, iy + 1, period);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    }
    var canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d");
    if (!ctx) return null;
    var img = ctx.createImageData(w, h);
    var data = img.data;
    var BASE = 6; // lattice cells across the tile at the first octave
    for (var y = 0; y < h; y++) {
      var vy = y / h;
      // clouds live in the middle of the band
      var band = Math.sin(Math.PI * vy);
      for (var x = 0; x < w; x++) {
        var n = 0;
        var amp = 0.55;
        var cells = BASE;
        for (var o = 0; o < 5; o++) {
          n += amp * noise((x / w) * cells, vy * cells * 0.45 + o * 17.3, cells);
          cells *= 2;
          amp *= 0.5;
        }
        var v = Math.max(0, Math.min(1, (n * band - 0.32) / 0.38));
        v = v * v * (3 - 2 * v);
        var k = (y * w + x) * 4;
        data[k] = 176 + 64 * v; // pale sky blue, lighter in the thick parts
        data[k + 1] = 214 + 36 * v;
        data[k + 2] = 255;
        data[k + 3] = Math.round(v * 235);
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL("image/png");
  }

  /* =============================================================== forest */
  // A tapered, curved limb as a list of left/right points along its spine.
  function limb(x, y, angle, length, w0, w1, bend, steps) {
    var left = [];
    var right = [];
    var a = angle;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var w = (w0 + (w1 - w0) * t) / 2;
      left.push([x - Math.cos(a) * w, y - Math.sin(a) * w]);
      right.push([x + Math.cos(a) * w, y + Math.sin(a) * w]);
      if (i < steps) {
        x += (Math.sin(a) * length) / steps;
        y -= (Math.cos(a) * length) / steps;
        a += bend / steps;
      }
    }
    return { left: left, right: right, tip: [x, y], angle: a };
  }

  // Smooth closed outline through the points (quadratic curves via midpoints)
  function outline(points) {
    var n = points.length;
    var d = "M" + f1(points[0][0]) + " " + f1(points[0][1]);
    for (var i = 1; i < n - 1; i++) {
      var mx = (points[i][0] + points[i + 1][0]) / 2;
      var my = (points[i][1] + points[i + 1][1]) / 2;
      d += "Q" + f1(points[i][0]) + " " + f1(points[i][1]) + " " + f1(mx) + " " + f1(my);
    }
    d += "L" + f1(points[n - 1][0]) + " " + f1(points[n - 1][1]) + "Z";
    return d;
  }

  function limbPath(l) {
    return outline(l.left.concat(l.right.slice().reverse()));
  }

  function blob(cx, cy, r) {
    return "M" + f1(cx - r) + " " + f1(cy) + "a" + f1(r) + " " + f1(r) + " 0 1 0 " + f1(2 * r) + " 0a" + f1(r) + " " + f1(r) + " 0 1 0 " + f1(-2 * r) + " 0Z";
  }

  // Every primitive is its own subpath; all subpaths are drawn clockwise or
  // as circles, and the layer uses separate <path> elements per tree part,
  // so overlapping shapes never cut holes into each other.
  function Forest(seed) {
    this.r = rng(seed);
    this.parts = [];
  }

  Forest.prototype.add = function (d) {
    this.parts.push(d);
  };

  Forest.prototype.canopy = function (x, y, size, count) {
    var r = this.r;
    for (var i = 0; i < count; i++) {
      var a = r() * Math.PI * 2;
      var dist = size * (0.25 + r() * 0.55);
      this.add(blob(x + Math.cos(a) * dist * 1.25, y + Math.sin(a) * dist * 0.6, size * (0.35 + r() * 0.35)));
    }
    this.add(blob(x, y, size * 0.55));
  };

  Forest.prototype.branchOut = function (x, y, angle, length, width, depth, leafy) {
    var r = this.r;
    var l = limb(x, y, angle, length, width, Math.max(1.2, width * 0.28), (r() - 0.5) * 0.9, 7);
    this.add(limbPath(l));
    if (depth > 0) {
      var kids = 1 + Math.floor(r() * 2);
      for (var k = 0; k < kids; k++) {
        var at = 0.45 + r() * 0.45;
        var idx = Math.round(at * 7);
        var px = (l.left[idx][0] + l.right[idx][0]) / 2;
        var py = (l.left[idx][1] + l.right[idx][1]) / 2;
        var side = k % 2 === 0 ? 1 : -1;
        this.branchOut(px, py, angle + side * (0.35 + r() * 0.5), length * (0.45 + r() * 0.25), width * 0.5, depth - 1, leafy);
      }
    }
    if (leafy) this.canopy(l.tip[0], l.tip[1], length * (0.35 + r() * 0.2), 5 + Math.floor(r() * 4));
    return l;
  };

  // Ori-like tree: root flare, a gently bent trunk that splits into limbs, round canopies
  Forest.prototype.tree = function (x, ground, height, width, leafy) {
    var r = this.r;
    var lean = (r() - 0.5) * 0.25;
    var split = 0.5 + r() * 0.2;
    var trunk = limb(x, ground + 4, lean, height * split, width, width * 0.62, (r() - 0.5) * 0.35, 10);
    this.add(limbPath(trunk));
    // roots
    for (var s = -1; s <= 1; s += 2) {
      this.add(limbPath(limb(x + s * width * 0.2, ground - height * 0.04, s * (1.65 + r() * 0.3), width * (1.4 + r()), width * 0.42, 1.5, -s * 0.45, 6)));
    }
    var tx = trunk.tip[0];
    var ty = trunk.tip[1];
    var limbs = 2 + Math.floor(r() * 2);
    for (var i = 0; i < limbs; i++) {
      var spread = limbs === 1 ? 0 : -0.75 + (1.5 * i) / (limbs - 1);
      this.branchOut(tx, ty + 4, trunk.angle + spread * (0.6 + r() * 0.3), height * (1 - split) * (0.85 + r() * 0.4), width * 0.55, 2, leafy);
    }
    // side branches lower on the trunk
    var side = 1 + Math.floor(r() * 3);
    for (var j = 0; j < side; j++) {
      var idx = 4 + Math.floor(r() * 5);
      var bx = (trunk.left[idx][0] + trunk.right[idx][0]) / 2;
      var by = (trunk.left[idx][1] + trunk.right[idx][1]) / 2;
      var dir = r() > 0.5 ? 1 : -1;
      this.branchOut(bx, by, dir * (0.9 + r() * 0.5), height * (0.18 + r() * 0.16), width * 0.3, 1, leafy && r() > 0.3);
    }
  };

  // Tall pine for the far layer: tiers of drooping branches
  Forest.prototype.pine = function (x, ground, height, width) {
    var r = this.r;
    this.add(limbPath(limb(x, ground + 2, (r() - 0.5) * 0.05, height, width * 0.09, 1, 0, 4)));
    var tiers = 7 + Math.floor(r() * 4);
    var pts = [[x, ground - height - 6]];
    var right = [];
    for (var i = 1; i <= tiers; i++) {
      var t = i / tiers;
      var ty = ground - height + height * 0.92 * t;
      var tw = width * (0.12 + t * 0.5) * (0.85 + r() * 0.3);
      right.push([x + tw, ty + height * 0.03]);
      right.push([x + tw * 0.35, ty - height * 0.015]);
    }
    var left = right.map(function (p) {
      return [2 * x - p[0] + (r() - 0.5) * 3, p[1] + (r() - 0.5) * 4];
    });
    pts = pts.concat(right, [[x, ground]], left.reverse());
    var d = "M" + pts.map(function (p) {
      return f1(p[0]) + " " + f1(p[1]);
    }).join("L") + "Z";
    this.add(d);
  };

  // ext: points past both tile edges (the blurred near layer needs the hill
  // to go on behind the seam, or the blur would fade its ends)
  Forest.prototype.hill = function (width, ground, amp, bumps, ext) {
    var r = this.r;
    var pts = [];
    var n = bumps * 4;
    var more = ext ? 2 : 0;
    var phase = [];
    for (var b = 0; b < 3; b++) phase.push(r() * Math.PI * 2);
    for (var i = -more; i <= n + more; i++) {
      var x = (width * i) / n;
      var u = (Math.PI * 2 * i) / n; // periodic, so the hill tiles too
      var y = ground - amp * (0.5 + 0.3 * Math.sin(u * bumps * 0.5 + phase[0]) + 0.2 * Math.sin(u * bumps + phase[1]));
      pts.push([x, y]);
    }
    var d = "M" + f1(pts[0][0]) + " 1000L" + pts.map(function (p) {
      return f1(p[0]) + " " + f1(p[1]);
    }).join("L") + "L" + f1(pts[pts.length - 1][0]) + " 1000Z";
    this.add(d);
  };

  /*
   * Build a tile. Trees near the tile edges are drawn twice (x and x ± width),
   * so the tile repeats without a cut tree at the seam.
   */
  function forestTile(kind, width) {
    var f = new Forest({ far: 17, mid: 29, near: 43 }[kind]);
    var r = f.r;
    var ground = 1000;
    var plants = [];
    if (kind === "far") {
      f.hill(width, 940, 80, 3);
      for (var i = 0; i < 26; i++) plants.push({ x: (i + r() * 0.8) * (width / 26), type: r() > 0.3 ? "pine" : "tree", h: 260 + r() * 260, w: 70 + r() * 50 });
    } else if (kind === "mid") {
      f.hill(width, 975, 60, 2);
      for (var j = 0; j < 9; j++) plants.push({ x: (j + 0.2 + r() * 0.6) * (width / 9), type: r() > 0.25 ? "tree" : "pine", h: 420 + r() * 380, w: 22 + r() * 18 });
    } else {
      f.hill(width, 1010, 70, 2, true);
      // one giant per tile: its crown is above the frame, the trunk and roots frame the scene
      plants.push({ x: width * 0.1, type: "giant", h: 1300, w: 120 });
      // low bushes along the ground, so the foreground is dark at the bottom only
      for (var v = 0; v < 6; v++) plants.push({ x: (v + 0.3 + r() * 0.4) * (width / 6), type: "bush", h: 70 + r() * 60, w: 0 });
    }
    plants.forEach(function (p) {
      var copies = [p.x];
      // + 40: room for the blur of the near layer at the seam
      var reach = (p.type === "giant" ? 520 : p.h * 0.55) + 40;
      if (p.x < reach) copies.push(p.x + width);
      if (p.x > width - reach) copies.push(p.x - width);
      copies.forEach(function (x) {
        // the same tree on both sides of the seam: replay the same random stream
        var saved = f.r;
        f.r = rng(Math.floor(p.x * 1000 + p.h));
        // a spruce is about a third as wide as it is tall (p.w is a trunk width,
        // which made the pines needle-thin)
        if (p.type === "pine") f.pine(x, ground - 20, p.h, p.h * 0.3);
        else if (p.type === "giant") {
          f.tree(x, ground + 30, p.h, p.w, true);
        } else if (p.type === "bush") {
          f.canopy(x, ground - p.h * 0.35, p.h, 5);
        } else f.tree(x, ground - 10, p.h, p.w, kind !== "near" || f.r() > 0.4);
        f.r = saved;
      });
    });
    return f.parts;
  }

  /* ============================================================ background */
  var layers = [];
  var bgCanvas = null;
  var bg = null;

  var LAYERS = [
    // depth: screen pixels the layer moves per frame of the route
    { kind: "far", tile: 1500, depth: 14, cls: "bg__forest bg__forest--far", body: "#1f3f9c", rim: "rgba(150,210,255,0.35)" },
    { kind: "mid", tile: 1700, depth: 46, cls: "bg__forest bg__forest--mid", body: "#0d2470", rim: "rgba(170,225,255,0.45)", halo: "rgba(110,190,255,0.5)", glow: 7 },
    { kind: "near", tile: 2100, depth: 120, cls: "bg__forest bg__forest--near", body: "#030a2a", rim: "rgba(200,238,255,0.7)", halo: "rgba(110,200,255,0.55)", glow: 9, blur: 4 }
  ];

  /*
   * Each forest layer is drawn ONCE into an SVG picture (body, a pale rim copy
   * shifted up-left and a blurred glow behind the rim) and used as a repeating
   * background image. The browser rasterises it once per size; moving the
   * layer is then a plain transform of a bitmap. Live SVG with filters had to
   * be re-rasterised whenever the camera revealed a new part of it.
   */
  function forestPicture(spec) {
    var paths = forestTile(spec.kind, spec.tile).map(function (d) {
      return '<path d="' + d + '"/>';
    }).join("");
    var w = spec.tile;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' 1000" width="' + w + '" height="1000" preserveAspectRatio="none">' +
      '<defs><g id="t">' + paths + '</g>' +
      (spec.glow ? '<filter id="b" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="' + spec.glow + '"/></filter>' : "") +
      (spec.blur ? '<filter id="d" x="-3%" y="-3%" width="106%" height="106%"><feGaussianBlur stdDeviation="' + spec.blur + '"/></filter>' : "") +
      "</defs>" +
      // the nearest layer is out of focus: the blur is baked into the picture,
      // so it costs nothing per frame (a CSS filter on the moving layer would)
      (spec.blur ? '<g filter="url(#d)">' : "") +
      (spec.glow ? '<use href="#t" x="-3" y="-3" fill="' + spec.halo + '" filter="url(#b)"/>' : "") +
      '<use href="#t" x="-2.5" y="-2" fill="' + spec.rim + '"/>' +
      '<use href="#t" fill="' + spec.body + '"/>' +
      (spec.blur ? "</g>" : "") + "</svg>";
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  }

  function buildForestLayer(spec, parent) {
    var wrap = make("div", spec.cls, parent);
    wrap.style.setProperty("background-image", forestPicture(spec));
    var layer = { spec: spec, wrap: wrap, scale: 1, pos: 0, from: 0, to: 0, t0: 0, x: null };
    layers.push(layer);
    return layer;
  }

  // Size each layer to the window: height = window height, width = window + one tile
  function sizeLayers() {
    var h = window.innerHeight;
    var w = window.innerWidth;
    layers.forEach(function (layer) {
      var s = Math.max(0.42, h / 1000);
      var tilePx = Math.round(layer.spec.tile * s);
      layer.scale = s;
      layer.tilePx = tilePx;
      layer.wrap.style.setProperty("width", w + tilePx + 2 + "px");
      layer.wrap.style.setProperty("height", Math.ceil(1000 * s) + "px");
      layer.wrap.style.setProperty("background-size", tilePx + "px 100%");
      layer.x = null;
    });
  }

  function buildBackground() {
    bg = make("div", "bg");
    bg.setAttribute("aria-hidden", "true");
    make("div", "bg__aurora", bg);
    make("div", "bg__rays", bg);
    var cloudsFar = make("div", "bg__clouds bg__clouds--far", bg);
    buildForestLayer(LAYERS[0], bg);
    var cloudsNear = make("div", "bg__clouds bg__clouds--near", bg);
    buildForestLayer(LAYERS[1], bg);
    make("div", "bg__fog", bg);
    make("div", "fx-light", bg); // the firefly's light falls on the far and middle layers
    bgCanvas = make("canvas", "bg__particles", bg);
    buildForestLayer(LAYERS[2], bg);
    document.body.insertBefore(bg, document.body.firstChild);
    sizeLayers();

    // The cloud texture is made after the first paint, then all bands share it
    // The texture takes a few hundred ms to compute, so it is kept for the
    // whole visit (sessionStorage): the next pages only read it.
    var paintClouds = function () {
      var w = narrow ? 256 : 512;
      var h = narrow ? 112 : 200;
      var key = "ou.clouds.2." + w;
      var url = null;
      try {
        url = window.sessionStorage.getItem(key);
      } catch (e) {
        url = null; // storage blocked: just compute it
      }
      if (!url) {
        url = cloudTexture(w, h, 9);
        if (!url) return;
        try {
          window.sessionStorage.setItem(key, url);
        } catch (e) {
          /* full or blocked: fine, it is only a cache */
        }
      }
      var value = 'url("' + url + '")';
      [cloudsFar, cloudsNear, bg.querySelector(".bg__fog")].forEach(function (band) {
        band.style.setProperty("background-image", value);
      });
      bg.classList.add("has-clouds");
    };
    if (window.requestIdleCallback) window.requestIdleCallback(paintClouds, { timeout: 600 });
    else window.setTimeout(paintClouds, 60);
  }

  /* ================================================================ camera */
  var cam = { index: 0, nudge: 0, px: 0 };
  var CAMERA_MS = 1100;

  function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function placeLayers(now) {
    var moving = false;
    for (var i = 0; i < layers.length; i++) {
      var layer = layers[i];
      var depth = layer.spec.depth * (narrow ? 0.55 : 1);
      if (layer.t0) {
        var t = Math.min(1, (now - layer.t0) / CAMERA_MS);
        layer.pos = layer.from + (layer.to - layer.from) * easeOut(t);
        if (t >= 1) layer.t0 = 0;
        else moving = true;
      }
      var shift = layer.pos + cam.nudge * depth * 2.2 - cam.px * depth * 0.5;
      var wrapW = layer.tilePx || 1;
      var x = Math.round(-(((shift % wrapW) + wrapW) % wrapW) * 2) / 2;
      if (x !== layer.x) {
        layer.x = x; // only touch the style when the layer really moves
        layer.wrap.style.transform = "translate3d(" + x + "px,0,0)";
      }
    }
    return moving;
  }

  Effects.camera = function (index, instant) {
    cam.index = index;
    var now = performance.now();
    layers.forEach(function (layer) {
      var depth = layer.spec.depth * (narrow ? 0.55 : 1);
      var target = index * depth;
      if (instant || reduced) {
        layer.pos = target;
        layer.t0 = 0;
      } else {
        layer.from = layer.pos;
        layer.to = target;
        layer.t0 = now;
      }
    });
    placeLayers(now);
    wake();
  };

  // frames.js: while a frame is dragged the forest follows the hand a little
  Effects.nudge = function (fraction) {
    if (reduced) return;
    cam.nudge = Math.max(-0.6, Math.min(0.6, fraction));
    wake();
  };

  /* ============================================================= particles */
  var field = null;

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

  function Field(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.items = [];
    this.spark = sprite(32, "rgba(244,249,255,1)", "rgba(160,205,255,0.5)");
    this.wisp = sprite(64, "rgba(255,255,255,1)", "rgba(150,200,255,0.55)");
    var random = rng(7);
    var dust = narrow ? 34 : 90;
    var sparks = narrow ? 8 : 20;
    var wisps = narrow ? 4 : 9;
    for (var i = 0; i < dust + sparks + wisps; i++) {
      var kind = i < dust ? 0 : i < dust + sparks ? 1 : 2;
      this.items.push({
        kind: kind,
        x: random(), y: random(),
        s: kind === 0 ? (random() < 0.25 ? 2 : 1) : kind === 1 ? 3 + random() * 5 : 9 + random() * 10,
        vy: kind === 2 ? 0.002 + random() * 0.004 : 0.004 + random() * 0.01,
        sway: random() * 6.28,
        depth: kind === 0 ? 4 + random() * 10 : kind === 1 ? 14 + random() * 26 : 30 + random() * 50,
        a: kind === 0 ? 0.25 + random() * 0.5 : 0.5 + random() * 0.5,
        tw: 0.0006 + random() * 0.0016,
        ox: 0, oy: 0, glow: 0
      });
    }
    this.resize();
  }

  Field.prototype.resize = function () {
    var dpr = 1; // soft dots: full resolution would only cost fill rate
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
    var cursor = OU.cursor && OU.cursor.active ? OU.cursor : null;
    var R = 170;
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < this.items.length; i++) {
      var p = this.items[i];
      var y = (p.y - sec * p.vy) % 1;
      if (y < 0) y += 1;
      // the camera pans particles by depth, like the forest layers
      var camShift = (layers[0] ? layers[0].pos / layers[0].spec.depth : 0) * p.depth;
      var x = ((p.x * w - camShift + Math.sin(sec * 0.4 + p.sway) * 0.012 * w) % w + w) % w;
      var px = x + p.ox;
      var py = y * h + p.oy;
      var near = 0;
      if (cursor) {
        var dx = px - cursor.x;
        var dy = py - cursor.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < R) {
          near = 1 - dist / R;
          // a slow swirl around the firefly, never a hard push
          var k = near * near * (p.kind === 0 ? 1.4 : 0.8);
          p.ox += (-dy / (dist + 1)) * k + (dx / (dist + 1)) * k * 0.35;
          p.oy += (dx / (dist + 1)) * k + (dy / (dist + 1)) * k * 0.35;
        }
      }
      p.ox *= 0.965;
      p.oy *= 0.965;
      p.glow += (near - p.glow) * 0.12;
      var alpha = p.a * (0.45 + 0.55 * Math.abs(Math.sin(time * p.tw + p.sway)));
      alpha = Math.min(1, alpha + p.glow * 0.9);
      ctx.globalAlpha = alpha;
      if (p.kind === 0) {
        var s = p.s + (p.glow > 0.4 ? 1 : 0);
        ctx.fillStyle = p.glow > 0.2 ? "#f2f8ff" : p.s > 1 ? "#d8ecff" : "#9cc6ff";
        ctx.fillRect(Math.round(px), Math.round(py), s, s);
      } else {
        var size = p.s * (1 + p.glow * 0.8);
        ctx.drawImage(p.kind === 1 ? this.spark : this.wisp, px - size, py - size, size * 2, size * 2);
      }
    }
    ctx.globalAlpha = 1;
  };

  /* ================================================================== loop */
  var running = false;
  var stillUntil = 0;

  var lastDraw = 0;
  function loop(now) {
    if (!running) return;
    var moving = placeLayers(now);
    // the dust is slow: 30 redraws a second are enough; nothing behind an open card
    if (field && now - lastDraw > 30 && !root.classList.contains("viewer-open")) {
      lastDraw = now;
      field.draw(now);
    }
    if (document.hidden || (reduced && !moving && now > stillUntil)) {
      running = false;
      return;
    }
    window.requestAnimationFrame(loop);
  }

  function wake() {
    stillUntil = performance.now() + 200;
    if (running || document.hidden) return;
    running = true;
    window.requestAnimationFrame(loop);
  }
  Effects.wake = wake;

  /* ========================================================== pointer parallax */
  function pointerParallax() {
    if (!finePointer || reduced) return;
    window.addEventListener("pointermove", function (event) {
      cam.px = event.clientX / window.innerWidth - 0.5;
    }, { passive: true });
  }

  /* ======================================================= card tilt (max 6°) */
  function tilt() {
    if (!finePointer) return;
    var MAX = 6;
    document.addEventListener("pointermove", function (event) {
      var card = event.target.closest("[data-tilt]");
      if (!card || root.classList.contains("is-dragging")) return;
      var rect = card.getBoundingClientRect();
      var px = (event.clientX - rect.left) / rect.width;
      var py = (event.clientY - rect.top) / rect.height;
      // large blocks tilt less, text stays readable; data-tilt="0.6" sets it by hand
      var scale = parseFloat(card.getAttribute("data-tilt")) || (rect.width > 600 ? 0.35 : 1);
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

  /* ================================================= bubble film follows the pointer
   * Every picture's film (.film, styles 21d) gets the pointer position: --fx/--fy
   * from -1 to 1 slide its colours, --hx/--hy (in % of the picture) place the
   * glint. On the hovered card they follow its tilt (the pointer inside the
   * card, edge to edge); the others answer quietly to where the pointer is on
   * screen (in half-screens). Only
   * the films on screen: the active frame, or the opened card. Written on the
   * films themselves (not on a parent), so only they restyle: the picture
   * under the pointer every frame, the others 15 times a second (their colours
   * move slowly, the steps do not show); unchanged values are not written.
   * Boxes are measured again after 400 ms.
   * The picture under the pointer flows like a liquid (flow()): its colour
   * layer catches up with the pointer on a spring and sways a little after it
   * stops, the pink and cyan pools (--gx/--gy) trail behind, swirl around the
   * motion and spread with speed (--fv), the glint follows fastest. Three
   * speeds over one picture read as a liquid film; once everything has
   * settled the film goes back to the quiet path above. */
  function filmLight() {
    if (!finePointer) return;
    var films = [];
    var boxes = [];
    var last = [];
    var measured = 0;
    var allAt = 0;
    var px = 0;
    var py = 0;
    var hovered = null;
    var hoveredHost = null;
    var queued = false;
    function clamp(v, lo, hi) {
      return v < lo ? lo : v > hi ? hi : v;
    }
    function measure() {
      var scope = root.classList.contains("viewer-open") ? document.querySelector(".viewer") : document.querySelector(".frame.is-active");
      films = scope ? Array.prototype.slice.call(scope.querySelectorAll(".film")) : [];
      boxes = films.map(function (film) {
        return film.getBoundingClientRect();
      });
      last = films.map(function () {
        return "";
      });
      measured = performance.now();
    }
    function write(i, halfW, halfH) {
      var b = boxes[i];
      if (!b.width || films[i].__flow) return;
      var fx;
      var fy;
      if (films[i] === hovered) {
        // the hovered card tilts with the pointer: its film follows the tilt,
        // full swing from one edge of the picture to the other
        fx = clamp(((px - b.left) / b.width) * 2 - 1, -1, 1).toFixed(2);
        fy = clamp(((py - b.top) / b.height) * 2 - 1, -1, 1).toFixed(2);
      } else {
        // the others answer more quietly, to where the pointer is on screen
        fx = (clamp((px - b.left - b.width / 2) / halfW, -1, 1) * 0.85).toFixed(2);
        fy = (clamp((py - b.top - b.height / 2) / halfH, -1, 1) * 0.85).toFixed(2);
      }
      var hx = clamp(((px - b.left) / b.width) * 100, -60, 160).toFixed(0);
      var hy = clamp(((py - b.top) / b.height) * 100, -60, 160).toFixed(0);
      var key = fx + fy + hx + hy;
      if (key === last[i]) return;
      last[i] = key;
      var st = films[i].style;
      st.setProperty("--fx", fx);
      st.setProperty("--fy", fy);
      st.setProperty("--hx", hx + "%");
      st.setProperty("--hy", hy + "%");
    }
    function apply(now) {
      queued = false;
      if (now - measured > 400) measure();
      var halfW = window.innerWidth / 2;
      var halfH = window.innerHeight / 2;
      var all = now - allAt > 66;
      if (all) allAt = now;
      for (var i = 0; i < films.length; i++) {
        if (all || films[i] === hovered) write(i, halfW, halfH);
      }
    }
    /* ---- the liquid: springs per film, stepped in frame units (16.7 ms) */
    var flowing = [];
    var flowQueued = false;
    var flowAt = 0;
    function flowStart(film) {
      if (!film || film.__flow) return;
      var i = films.indexOf(film);
      var b = i < 0 ? null : boxes[i];
      // start from where the quiet path left the film, so nothing jumps
      var fx = parseFloat(film.style.getPropertyValue("--fx")) || 0;
      var fy = parseFloat(film.style.getPropertyValue("--fy")) || 0;
      var hx = b && b.width ? ((px - b.left) / b.width) * 100 : 50;
      var hy = b && b.height ? ((py - b.top) / b.height) * 100 : 50;
      film.__flow = { x: fx, y: fy, vx: 0, vy: 0, gx: fx, gy: fy, gvx: 0, gvy: 0, hx: hx, hy: hy, key: "", left: performance.now() };
      flowing.push(film);
      flowKick();
    }
    function flowKick() {
      if (flowQueued) return;
      flowQueued = true;
      window.requestAnimationFrame(flowTick);
    }
    function flowTick(now) {
      flowQueued = false;
      var dt = flowAt ? clamp((now - flowAt) / 16.7, 0.25, 3) : 1;
      flowAt = now;
      var halfW = window.innerWidth / 2;
      var halfH = window.innerHeight / 2;
      for (var k = flowing.length - 1; k >= 0; k--) {
        var film = flowing[k];
        var f = film.__flow;
        var i = films.indexOf(film);
        var b = i < 0 ? null : boxes[i];
        if (!b || !b.width) {
          flowEnd(film, k);
          continue;
        }
        var tx;
        var ty;
        if (film === hovered) {
          f.left = now;
          tx = clamp(((px - b.left) / b.width) * 2 - 1, -1, 1);
          ty = clamp(((py - b.top) / b.height) * 2 - 1, -1, 1);
        } else {
          // let go: flow back to the quiet place the other films are at
          tx = clamp((px - b.left - b.width / 2) / halfW, -1, 1) * 0.85;
          ty = clamp((py - b.top - b.height / 2) / halfH, -1, 1) * 0.85;
        }
        var thx = clamp(((px - b.left) / b.width) * 100, -60, 160);
        var thy = clamp(((py - b.top) / b.height) * 100, -60, 160);
        // colour layer: a soft spring with a little overshoot
        var keep = Math.pow(0.8, dt);
        f.vx = (f.vx + (tx - f.x) * 0.07 * dt) * keep;
        f.vy = (f.vy + (ty - f.y) * 0.07 * dt) * keep;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        // pools: slower, and pushed sideways by the motion, so they swirl
        var gkeep = Math.pow(0.86, dt);
        f.gvx = (f.gvx + ((tx - f.gx) * 0.03 - f.vy * 0.06) * dt) * gkeep;
        f.gvy = (f.gvy + ((ty - f.gy) * 0.03 + f.vx * 0.06) * dt) * gkeep;
        f.gx += f.gvx * dt;
        f.gy += f.gvy * dt;
        // glint: fast, no spring
        var ease = 1 - Math.pow(0.65, dt);
        f.hx += (thx - f.hx) * ease;
        f.hy += (thy - f.hy) * ease;
        var speed = clamp(Math.sqrt(f.vx * f.vx + f.vy * f.vy + f.gvx * f.gvx + f.gvy * f.gvy) * 9, 0, 1);
        // 0.01 moves a colour by half a pixel on a card: finer steps would
        // only restyle the film for nothing
        var key = f.x.toFixed(2) + f.y.toFixed(2) + f.gx.toFixed(2) + f.gy.toFixed(2) + f.hx.toFixed(0) + f.hy.toFixed(0) + speed.toFixed(1);
        if (key !== f.key) {
          f.key = key;
          var st = film.style;
          st.setProperty("--fx", f.x.toFixed(2));
          st.setProperty("--fy", f.y.toFixed(2));
          st.setProperty("--gx", f.gx.toFixed(2));
          st.setProperty("--gy", f.gy.toFixed(2));
          st.setProperty("--hx", f.hx.toFixed(0) + "%");
          st.setProperty("--hy", f.hy.toFixed(0) + "%");
          st.setProperty("--fv", speed.toFixed(1));
        }
        // a film the pointer has left hands over as soon as it is close: the
        // last step (under a pixel) is not seen, and several films flowing at
        // once would each restyle every frame
        var still =
          Math.abs(tx - f.x) + Math.abs(ty - f.y) + Math.abs(tx - f.gx) + Math.abs(ty - f.gy) < 0.06 &&
          Math.abs(f.vx) + Math.abs(f.vy) + Math.abs(f.gvx) + Math.abs(f.gvy) < 0.01;
        if (still && film !== hovered) flowEnd(film, k);
        else if (film !== hovered && now - f.left > 700) flowEnd(film, k);
      }
      if (flowing.length) flowKick();
      else flowAt = 0;
    }
    function flowEnd(film, k) {
      flowing.splice(k, 1);
      film.__flow = null;
      ["--gx", "--gy", "--fv"].forEach(function (name) {
        film.style.removeProperty(name);
      });
      var i = films.indexOf(film);
      if (i >= 0) last[i] = ""; // the quiet path writes it again
    }

    window.addEventListener("pointermove", function (event) {
      px = event.clientX;
      py = event.clientY;
      var host = event.target.closest && event.target.closest(".card, .tile, .preview, .portrait, .viewer__art-page");
      if (host !== hoveredHost) {
        hoveredHost = host;
        hovered = host ? host.querySelector(".film") : null;
      }
      if (hovered) {
        if (performance.now() - measured > 400) measure();
        flowStart(hovered);
        flowKick();
      }
      if (!queued) {
        queued = true;
        window.requestAnimationFrame(apply);
      }
    }, { passive: true });
    ["ou:frame", "resize"].forEach(function (type) {
      (type === "resize" ? window : document).addEventListener(type, function () {
        measured = 0;
      });
    });
  }

  /* ========================================================= click ripple */
  function ripple() {
    document.addEventListener("pointerdown", function (event) {
      if (!event.target.closest("a[href], button, [role='button'], .card, input, textarea, .frame-edge")) return;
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

  /* ===================================================== language shimmer */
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

  /* ============================================================ text light */
  // One clock for the colour wave in the headings and the shine in the text.
  // CSS derives both from --t, so only the active frame restyles, and only
  // ten times a second. Paused while the tab is hidden or the viewer is open.
  function textLight() {
    var period = 8000;
    var frame = document.querySelector(".frame.is-active");
    document.addEventListener("ou:frame", function (event) {
      frame = event.detail.frame;
    });
    window.setInterval(function () {
      frame = frame || document.querySelector(".frame.is-active");
      if (!frame || document.hidden || root.classList.contains("viewer-open")) return;
      frame.style.setProperty("--t", ((performance.now() % period) / period).toFixed(3));
    }, 100);
  }

  /* ================================================================ start */
  buildBackground();
  if (bgCanvas && bgCanvas.getContext) field = new Field(bgCanvas);

  window.addEventListener("resize", function () {
    narrow = window.innerWidth < 768;
    sizeLayers();
    if (field) field.resize();
    Effects.camera(cam.index, true);
    if (reduced && field) field.draw(0);
  }, { passive: true });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) wake();
  });

  if (reduced) {
    if (field) field.draw(0); // one still frame: the dust is there, it just does not move
    placeLayers(performance.now());
    return;
  }

  root.classList.add("fx");
  Effects.shimmer = shimmer;
  pointerParallax();
  tilt();
  filmLight();
  ripple();
  textLight();
  wake();

  document.addEventListener("ou:langchange", function (event) {
    if (!event.detail.initial) shimmer();
  });
})();
