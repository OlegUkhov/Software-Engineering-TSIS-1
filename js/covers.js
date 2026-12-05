/*
 * covers.js: hand-made 32x32 pixel pictures for albums, games, series and films.
 *
 * Each picture is drawn from scratch with simple shapes (rectangles, discs,
 * polygons, lines, dithered light) so that a fan recognises the work by its
 * colours and main motif. Nothing here is a copy: no cover, poster or
 * screenshot is downscaled, traced or stored in the repository. Every work
 * links to its Wikipedia article (data-href in activities.html), where the
 * real cover can be seen. Asset record: docs/03-ethics.md.
 *
 *   OU.covers.has("ram")            -> true
 *   OU.covers.draw("ram", canvas)   -> accent colour [r, g, b]
 *
 * Coordinates in the recipes are in a 32 x 32 grid, (0, 0) is the top left.
 * Pixels are written with putImageData, so the strict CSP stays intact.
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});
  var SIZE = 32;

  /* ---------- colour and dither helpers */
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) {
    return (v + 0.5) / 16;
  });
  function bayer(x, y) {
    return BAYER[(y & 3) * 4 + (x & 3)];
  }

  var parsed = {};
  function col(hex) {
    if (!parsed[hex]) {
      var v = parseInt(hex.slice(1), 16);
      parsed[hex] = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
    }
    return parsed[hex];
  }

  /* 3x5 pixel font: rows top to bottom, 3 bits each */
  var FONT = {
    A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110",
    E: "111100110100111", F: "111100110100100", G: "011100101101011", H: "101101111101101",
    I: "111010010010111", J: "001001001101010", K: "101101110101101", L: "100100100100111",
    M: "101111111101101", N: "110101101101101", O: "010101101101010", P: "110101110100100",
    Q: "010101101110011", R: "110101110101101", S: "011100010001110", T: "111010010010010",
    U: "101101101101111", V: "101101101101010", W: "101101111111101", X: "101101010101101",
    Y: "101101010010010", Z: "111001010100111", 0: "111101101101111", 1: "010110010010111",
    2: "110001010100111", 3: "110001010001110", 4: "101101111001001"
  };

  /* ---------- the painter: every shape takes an optional dither amount 0..1 */
  function Painter(data) {
    this.data = data;
  }

  Painter.prototype = {
    set: function (x, y, c) {
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
      var rgb = col(c);
      var o = (y * SIZE + x) * 4;
      this.data[o] = rgb[0];
      this.data[o + 1] = rgb[1];
      this.data[o + 2] = rgb[2];
      this.data[o + 3] = 255;
    },

    /* fn(u, v, x, y): u, v = pixel centre; returns a colour or null */
    each: function (fn) {
      for (var y = 0; y < SIZE; y++) {
        for (var x = 0; x < SIZE; x++) {
          var c = fn(x + 0.5, y + 0.5, x, y);
          if (c) this.set(x, y, c);
        }
      }
    },

    shape: function (inside, c, amt) {
      this.each(function (u, v, x, y) {
        if (!inside(u, v)) return null;
        return amt === undefined || bayer(x, y) < amt ? c : null;
      });
    },

    fill: function (c) {
      this.each(function () {
        return c;
      });
    },

    /* vertical gradient: neighbouring stops are mixed with ordered dithering */
    grad: function (stops, y0, y1, x0, x1) {
      y0 = y0 || 0;
      y1 = y1 === undefined ? SIZE : y1;
      x0 = x0 || 0;
      x1 = x1 === undefined ? SIZE : x1;
      this.each(function (u, v, x, y) {
        if (v < y0 || v >= y1 || u < x0 || u >= x1) return null;
        var t = ((v - y0) / (y1 - y0)) * (stops.length - 1);
        var i = Math.floor(t);
        if (t - i > bayer(x, y)) i++;
        return stops[Math.min(i, stops.length - 1)];
      });
    },

    rect: function (x, y, w, h, c, amt) {
      this.shape(function (u, v) {
        return u >= x && u < x + w && v >= y && v < y + h;
      }, c, amt);
    },

    disc: function (cx, cy, r, c, amt) {
      this.shape(function (u, v) {
        return (u - cx) * (u - cx) + (v - cy) * (v - cy) <= r * r;
      }, c, amt);
    },

    ell: function (cx, cy, rx, ry, c, amt) {
      this.shape(function (u, v) {
        var dx = (u - cx) / rx;
        var dy = (v - cy) / ry;
        return dx * dx + dy * dy <= 1;
      }, c, amt);
    },

    ring: function (cx, cy, r, t, c, amt) {
      this.shape(function (u, v) {
        var d = Math.sqrt((u - cx) * (u - cx) + (v - cy) * (v - cy));
        return d <= r && d > r - t;
      }, c, amt);
    },

    poly: function (pts, c, amt) {
      this.shape(function (u, v) {
        var inside = false;
        for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          var xi = pts[i][0];
          var yi = pts[i][1];
          var xj = pts[j][0];
          var yj = pts[j][1];
          if (yi > v !== yj > v && u < ((xj - xi) * (v - yi)) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
      }, c, amt);
    },

    line: function (x0, y0, x1, y1, c, w) {
      var half = (w || 1) / 2;
      var dx = x1 - x0;
      var dy = y1 - y0;
      var len2 = dx * dx + dy * dy || 1;
      this.shape(function (u, v) {
        var t = Math.max(0, Math.min(1, ((u - x0) * dx + (v - y0) * dy) / len2));
        var px = x0 + t * dx - u;
        var py = y0 + t * dy - v;
        return px * px + py * py <= half * half;
      }, c);
    },

    /* soft light: denser towards the centre */
    glow: function (cx, cy, r, c, amt) {
      this.each(function (u, v, x, y) {
        var d = Math.sqrt((u - cx) * (u - cx) + (v - cy) * (v - cy));
        return d < r && (1 - d / r) * amt > bayer(x, y) ? c : null;
      });
    },

    px: function (list, c) {
      var self = this;
      list.forEach(function (p) {
        self.set(p[0], p[1], c);
      });
    },

    text: function (x, y, str, c, shadow, scale) {
      var self = this;
      var k = scale || 1;
      String(str).toUpperCase().split("").forEach(function (ch, n) {
        var glyph = FONT[ch];
        if (!glyph) return;
        for (var i = 0; i < 15; i++) {
          if (glyph[i] !== "1") continue;
          var gx = x + n * 4 * k + (i % 3) * k;
          var gy = y + Math.floor(i / 3) * k;
          for (var a = 0; a < k; a++) {
            for (var b = 0; b < k; b++) {
              if (shadow) self.set(gx + a + 1, gy + b + 1, shadow);
            }
          }
          for (a = 0; a < k; a++) {
            for (b = 0; b < k; b++) self.set(gx + a, gy + b, c);
          }
        }
      });
    }
  };

  /* ================================================================ recipes */
  var R = {};

  /* ---------- albums, 10 out of 10 */
  R.fioe = function (p) {
    p.fill("#050505");
    var cols = ["#f4f4f4", "#8e8e8e", "#ffffff", "#d8262c", "#c8c8c8", "#6e6e6e", "#ffffff", "#a8a8a8", "#e6e6e6"];
    cols.forEach(function (c, i) {
      var t = i / (cols.length - 1);
      p.line(14.5 + t * 3, -1, 11 + t * 9, 33, c, 1);
    });
    p.rect(2, 2, 5, 1, "#9a9a9a");
    p.rect(23, 2, 7, 1, "#9a9a9a");
    p.rect(2, 29, 7, 1, "#9a9a9a");
    p.rect(25, 29, 5, 1, "#9a9a9a");
  };

  R.ksg = function (p) {
    p.grad(["#f7b0b8", "#f9c4a6", "#f4d8c2", "#bcdcec", "#94c4e4"]);
    p.rect(0, 24, 32, 8, "#7aaad8", 0.35);
    p.poly([[14, 32], [18, 32], [17, 22], [19, 14], [17, 8], [16, 14], [15, 22]], "#e04a3a");
    p.line(17, 14, 23, 6, "#e04a3a", 1.2);
    p.line(16, 17, 10, 9, "#e8663a", 1.2);
    p.line(18, 9, 20, 2, "#e04a3a", 1);
    p.line(15, 21, 8, 17, "#f07a4a", 1);
    p.ell(19, 18, 6, 2.6, "#ffffff");
    p.disc(15, 17, 2.2, "#ffffff");
    p.disc(23, 17, 2, "#ffffff");
    p.px([[17, 18], [19, 18], [21, 18]], "#e2507a");
    p.px([[18, 19], [20, 19]], "#3a8ad0");
    p.ell(18.5, 12.5, 1.6, 2.4, "#ffffff");
    p.px([[18, 12]], "#e2507a");
    p.ell(8, 20, 1.5, 2, "#ffffff");
    p.px([[8, 20]], "#d8343a");
  };

  R.aeroplane = function (p) {
    p.grad(["#ebdfbc", "#d9c79c"], 0, 13);
    p.grad(["#a9b59a", "#8aa08a", "#6f8a7c"], 13, 32);
    p.rect(0, 13, 32, 19, "#c7cdb3", 0.14);
    p.line(16, 14, 6, 4, "#d9b48a", 1.5);
    p.poly([[15, 15], [24, 14], [28, 32], [12, 32]], "#a3352a");
    p.poly([[15, 15], [24, 14], [28, 32], [12, 32]], "#6d1f1a", 0.3);
    p.rect(18, 12, 4, 3, "#d9b48a");
    p.disc(20, 7, 5, "#efe0bb");
    p.ring(20, 7, 5, 1, "#6b4a2a");
    p.disc(7, 22, 2.4, "#d9b48a");
    p.rect(4, 24, 6, 8, "#e8e2cf");
    [26, 28, 30].forEach(function (y) {
      p.rect(4, y, 6, 1, "#5b7a6a");
    });
  };

  R.ram = function (p) {
    p.fill("#060606");
    p.each(function (u, v) {
      var dx = (u - 16) / 10.5;
      var dy = (v - 19) / 12;
      if (dx * dx + dy * dy > 1) return null;
      var left = u < 16;
      var lit = (u - (left ? 11 : 20)) * (u - (left ? 11 : 20)) + (v - 11) * (v - 11) < 10;
      var dark = Math.abs(dx) > 0.82;
      if (left) return lit ? "#eef1f6" : dark ? "#7c818c" : "#b9bec8";
      return lit ? "#f3d37a" : dark ? "#8a6a22" : "#c49a3c";
    });
    p.each(function (u, v) {
      var dx = (u - 16) / 10.5;
      var dy = (v - 19) / 12;
      if (dx * dx + dy * dy > 1 || v < 14 || v > 21) return null;
      return v < 15 ? "#3a3d44" : "#0b0b0d";
    });
    p.rect(15.5, 7, 1, 24, "#1c1c1c");
    p.rect(13, 27, 6, 1, "#2a2a2a");
    p.px([[2, 3], [3, 2], [4, 3], [6, 3], [7, 2], [9, 3], [3, 5], [5, 5], [6, 6], [8, 5], [3, 7], [4, 8], [6, 7], [8, 8]], "#e8e8e8");
  };

  R.currents = function (p) {
    p.each(function (u, v) {
      var w = u * 0.9 + v * 0.5 + 2.6 * Math.sin(v * 0.35 + u * 0.12);
      if (Math.floor(w / 1.6) % 2) return "#120a1e";
      var h = (u + v) / 64;
      return h < 0.35 ? "#6b47c9" : h < 0.6 ? "#b45bcf" : h < 0.8 ? "#e66b9c" : "#f39a4a";
    });
    p.line(0, 1, 19, 19, "#e0402c", 1.2);
    p.line(19, 25, 28, 27, "#f2903a", 1);
    p.disc(20.5, 20.5, 4, "#8e94a2");
    p.disc(19.5, 19.5, 2.2, "#dfe3ea");
    p.px([[19, 18]], "#ffffff");
  };

  R.blurryface = function (p) {
    p.fill("#0c0c0c");
    p.rect(9, 3, 14, 1, "#d8d8d8");
    p.rect(12, 5, 8, 1, "#d8d8d8");
    var patterns = [
      function (x, y) { return (x + y) % 3 ? "#e9e9e9" : "#555555"; },
      function (x, y) { return bayer(x, y) < 0.6 ? "#f0f0f0" : "#777777"; },
      function (x, y) { return (x - y) % 4 ? "#d42e2e" : "#8a1616"; },
      function () { return "#ededed"; },
      function (x, y) { return y % 2 ? "#e9e9e9" : "#6a6a6a"; },
      function (x) { return x % 2 ? "#2a2a2a" : "#9a9a9a"; },
      function (x, y) { return (x - y + 40) % 3 ? "#e9e9e9" : "#555555"; },
      function (x, y) { return (x % 3 === 0 && y % 3 === 0) ? "#ffb0a8" : "#d42e2e"; },
      function (x, y) { return x % 2 === 0 && y % 2 === 0 ? "#f4f4f4" : "#1a1a1a"; }
    ];
    var xs = [8, 16, 24];
    var ys = [11, 19, 27];
    p.each(function (u, v, x, y) {
      for (var i = 0; i < 9; i++) {
        var cx = xs[i % 3];
        var cy = ys[Math.floor(i / 3)];
        if ((u - cx) * (u - cx) + (v - cy) * (v - cy) <= 11.5) return patterns[i](x, y);
      }
      return null;
    });
  };

  R.imaginal = function (p) {
    p.grad(["#2d63ad", "#4f8fd0", "#8cc0ea", "#cfe6f7"]);
    p.ell(26, 25, 8, 3, "#f2f8ff");
    p.ell(4, 28, 7, 3, "#e8f2fc");
    p.rect(0, 20, 32, 12, "#ffffff", 0.18);
    p.poly([[8, 8], [16, 4], [21, 9], [20, 20], [24, 32], [5, 32], [2, 24], [7, 18]], "#17141c");
    p.poly([[11, 19], [18, 19], [21, 32], [9, 32]], "#ecd6cc");
    p.ell(14.5, 14, 3.6, 5, "#ecd6cc");
    p.px([[13, 13], [16, 13]], "#2a2230");
    p.px([[14, 17], [15, 17]], "#c98a8a");
    p.poly([[18, 10], [21, 9], [23, 22], [26, 32], [21, 32], [19, 20]], "#17141c");
    p.poly([[20, 0], [32, 0], [32, 6], [28, 7], [24, 6]], "#1c2a5c");
    p.line(24, 6, 22, 10, "#1c2a5c", 1);
    p.line(26, 7, 25, 11, "#1c2a5c", 1);
    p.line(28, 7, 28, 11, "#1c2a5c", 1);
  };

  R.trench = function (p) {
    p.fill("#e6da3c");
    p.rect(0, 0, 32, 32, "#c9bd2a", 0.22);
    p.poly([[0, 0], [32, 0], [32, 9], [16, 13], [0, 16]], "#16140f");
    p.text(2, 3, "TRENCH", "#e6da3c");
    p.rect(2, 10, 10, 1, "#8a8424");
    p.rect(2, 12, 7, 1, "#8a8424");
    var wing = [[13, 13], [32, 9], [32, 32], [22, 32], [18, 25], [12, 23]];
    p.poly(wing, "#1a1814");
    p.poly(wing, "#3b3830", 0.2);
    p.ell(15, 20, 3.4, 2.8, "#d8d2c0");
    p.disc(16, 19.5, 0.9, "#e0a020");
    p.poly([[10, 20], [13, 19], [13, 22]], "#3a352a");
  };

  /* ---------- albums, 9 out of 10 */
  R.abnormal = function (p) {
    p.fill("#e8e2cc");
    [[0, 0, 10, 8, "#2f6fb5"], [10, 0, 8, 5, "#e6c23a"], [18, 0, 14, 9, "#3a9a8c"], [0, 8, 7, 10, "#d9392c"],
      [7, 11, 12, 8, "#2f6fb5"], [22, 15, 10, 9, "#e6c23a"], [0, 18, 12, 14, "#3a9a8c"], [22, 24, 10, 8, "#2f6fb5"]
    ].forEach(function (r) {
      p.rect(r[0], r[1], r[2], r[3], r[4]);
    });
    p.rect(0, 0, 32, 32, "#f4f0e4", 0.12);
    p.rect(12, 4, 7, 6, "#141414");
    p.px([[12, 3], [15, 2], [18, 3]], "#141414");
    p.px([[14, 6], [17, 6]], "#f4f0e4");
    p.line(2, 25, 10, 21, "#141414", 0.9);
    p.line(24, 12, 30, 16, "#141414", 0.9);
    p.line(14, 26, 20, 29, "#d9392c", 0.9);
    p.line(4, 12, 6, 16, "#141414", 0.9);
  };

  R.igor = function (p) {
    p.fill("#f2a9c2");
    p.poly([[6, 26], [26, 26], [30, 32], [2, 32]], "#1b1b1b");
    p.rect(14, 22, 4, 5, "#232323");
    p.ell(16, 16, 6, 8, "#262626");
    p.rect(10, 6, 12, 4, "#e9dba8");
    p.rect(10, 9, 12, 1, "#c8b880");
    p.rect(12, 14, 3, 1, "#e8e8e8");
    p.rect(17, 14, 3, 1, "#e8e8e8");
    p.px([[13, 14], [18, 14]], "#111111");
    p.rect(14, 20, 4, 1, "#3e3e3e");
    p.ell(16, 16, 6, 8, "#4a4a4a", 0.12);
  };

  R.crux = function (p) {
    p.grad(["#7db7e6", "#a8d0ef"], 0, 14);
    p.rect(0, 8, 7, 17, "#a9a29a");
    p.rect(1, 11, 2, 2, "#4a4440");
    p.rect(4, 11, 2, 2, "#4a4440");
    p.rect(1, 16, 2, 2, "#4a4440");
    p.rect(4, 16, 2, 2, "#4a4440");
    p.rect(7, 3, 18, 22, "#c7a179");
    p.rect(7, 3, 18, 2, "#8a6a4a");
    for (var r = 0; r < 5; r++) {
      for (var c = 0; c < 5; c++) p.rect(9 + c * 3.4, 7 + r * 3.6, 2, 2, "#3a2a22");
    }
    p.rect(17, 6, 1, 18, "#2a2a2a");
    p.rect(6, 4, 1, 6, "#d8342c");
    p.rect(25, 6, 7, 19, "#b9b0a2");
    p.rect(0, 25, 32, 7, "#8f8f8f");
    p.rect(0, 25, 32, 1, "#c9c9c9");
    p.poly([[2, 27], [11, 27], [13, 30], [1, 30]], "#d63a2c");
    p.disc(4, 30.5, 1, "#111111");
    p.disc(10, 30.5, 1, "#111111");
    p.px([[16, 27], [16, 28], [20, 26], [20, 27], [24, 27], [24, 28]], "#2a2a2a");
    p.px([[16, 26], [20, 25], [24, 26]], "#d9b48a");
  };

  R.totbl = function (p) {
    p.fill("#050505");
    p.glow(16, 16, 15, "#3a0608", 0.9);
    p.grad(["#e0262c", "#a80f16", "#6a070c"], 11, 21, 5, 27);
    p.rect(5, 11, 22, 1, "#ff6a5a");
    for (var i = 0; i < 10; i++) p.px([[Math.round(6 + i * 2.2), 9]], "#ff3a3a");
    p.rect(4, 3, 7, 1, "#bdbdbd");
    p.rect(4, 5, 14, 1, "#5a5a5a");
  };

  R.atrocity = function (p) {
    p.fill("#0a0a0a");
    p.each(function (u, v, x, y) {
      if (!(u < 4 || u >= 28 || v < 4 || v >= 28)) return null;
      return (x * 7 + y * 3) % 5 < 3 ? "#f2f2f2" : "#0a0a0a";
    });
    p.rect(5, 5, 22, 22, "#140b26");
    p.grad(["#2a1650", "#5a2a9a", "#9a3ac0"], 8, 26, 9, 23);
    p.rect(10, 18, 12, 8, "#3a1a6a");
    p.ell(16, 13, 3.2, 4, "#e0c0ff");
    p.rect(13, 12, 6, 1, "#1a0a2a");
    p.rect(6, 9, 8, 1, "#ff3ad0");
    p.rect(18, 15, 9, 1, "#3ae0ff");
    p.rect(7, 22, 10, 1, "#ffe03a");
    p.rect(20, 24, 6, 1, "#ff3ad0");
  };

  R.bonito = function (p) {
    p.fill("#f3d81e");
    p.poly([[8, 22], [24, 22], [30, 32], [2, 32]], "#8fd6ea");
    p.poly([[8, 22], [24, 22], [30, 32], [2, 32]], "#bfeaf4", 0.2);
    p.ell(16, 15, 7, 8, "#141218");
    p.ell(16, 15.5, 4.2, 5, "#f0cdb2");
    p.rect(11, 10, 10, 3, "#141218");
    p.px([[14, 15], [18, 15]], "#1a1a1a");
    p.rect(15, 18, 2, 1, "#d84a6a");
    p.poly([[6, 8], [16, 4], [26, 8], [16, 11]], "#3ab8c8");
    p.rect(14, 9, 4, 2, "#2a9aa8");
    p.line(25, 8, 26, 13, "#e05a8a", 0.8);
    p.rect(3, 25, 8, 2, "#f8f4ea");
  };

  R.mountain = function (p) {
    p.grad(["#9a6a3a", "#d49a52", "#f0cd8a", "#cfc2a2", "#9aa6a8"]);
    p.rect(0, 0, 32, 16, "#f6dca0", 0.2);
    var hill = [[0, 32], [4, 26], [9, 22], [13, 18], [16, 20], [20, 24], [26, 28], [32, 30], [32, 32]];
    p.poly(hill, "#4a3322");
    p.poly(hill, "#6b4a30", 0.25);
    p.px([[13, 17]], "#c8342a");
    p.px([[14, 17]], "#2a4aa8");
    p.px([[12, 18]], "#e8e0d0");
    p.px([[13, 16], [14, 16]], "#e0b080");
    p.rect(9, 3, 14, 1, "#ff7a2a");
    [10, 13, 16, 19, 22].forEach(function (x, i) {
      p.rect(x, 4, 1, i === 2 ? 2 : 3, "#ff7a2a");
    });
    p.px([[11, 5], [14, 6], [20, 5]], "#ff7a2a");
  };

  R.twinfantasy = function (p) {
    p.fill("#f6f6f2");
    var k = "#1a1a1a";
    p.line(12, 10, 9, 3, k, 0.9);
    p.line(9, 3, 14, 9, k, 0.9);
    p.line(20, 9, 23, 3, k, 0.9);
    p.line(23, 3, 21, 10, k, 0.9);
    p.each(function (u, v) {
      var d = Math.sqrt((u - 17) * (u - 17) + (v - 18) * (v - 18));
      var angle = Math.atan2(v - 18, u - 17);
      return d <= 8.5 && d > 7.6 && !(angle > 1.9 && angle < 2.8) ? k : null;
    });
    p.line(12, 20, 20, 22, k, 0.9);
    p.line(20, 22, 24, 18, k, 0.9);
    p.line(10, 24, 13, 30, k, 0.9);
    p.line(24, 23, 23, 30, k, 0.9);
  };

  R.clancy = function (p) {
    p.fill("#c81e16");
    p.glow(24, 8, 15, "#f5c518", 0.9);
    p.glow(5, 4, 9, "#f08a18", 0.7);
    p.rect(0, 0, 32, 32, "#8a1410", 0.1);
    var k = "#141414";
    p.ell(11, 12, 1.8, 2.2, k);
    p.poly([[8, 15], [14, 15], [15, 32], [7, 32]], k);
    p.ell(19, 9, 2, 2.4, k);
    p.poly([[16, 12], [23, 12], [24, 32], [15, 32]], k);
    p.rect(3, 3, 2, 8, "#f5c518");
    p.rect(3, 4, 1, 6, k);
  };

  R.holv = function (p) {
    p.grad(["#3a1430", "#5a1a3a", "#8a2238", "#b8302a"]);
    p.ring(30, 30, 18, 1.2, "#f2a07a");
    p.ring(30, 30, 15, 1, "#ffd6a8");
    p.ring(34, 26, 20, 1, "#e8485a");
    p.ring(28, 34, 12, 1, "#ff7a4a");
    p.rect(5, 4, 22, 1, "#9ad07a");
    p.px([[6, 3], [10, 3], [14, 3], [19, 3], [24, 3], [8, 5], [17, 5]], "#9ad07a");
  };

  /* ---------- games */
  R.oriwisps = function (p) {
    p.grad(["#140c3a", "#2a1a6a", "#5a36a8", "#8a5ad0"]);
    p.glow(16, 14, 13, "#b8a0ff", 0.8);
    p.glow(16, 16, 7, "#e8f0ff", 0.8);
    p.poly([[14, 32], [18, 32], [17, 20], [19, 12], [16, 15], [13, 12], [15, 20]], "#1a1030");
    p.poly([[0, 32], [0, 6], [3, 4], [6, 10], [5, 32]], "#0e0824");
    p.poly([[32, 32], [32, 8], [29, 5], [26, 12], [27, 32]], "#0e0824");
    p.rect(0, 28, 32, 4, "#0e0824");
    p.glow(15, 25, 4, "#bfe8ff", 0.9);
    p.disc(15, 25, 1.3, "#ffffff");
    p.px([[14, 23], [16, 23]], "#ffffff");
    p.text(10, 3, "ORI", "#ffffff");
  };

  R.hk = function (p) {
    p.grad(["#0f2a5c", "#2558a8", "#5a92d8", "#9ac8f0"]);
    p.rect(0, 0, 32, 32, "#c8e4ff", 0.06);
    p.poly([[10, 17], [22, 17], [25, 27], [16, 29], [7, 27]], "#121a30");
    p.line(22, 22, 29, 14, "#cfd6e2", 0.8);
    p.poly([[11, 10], [9, 2], [10.6, 2], [13, 9]], "#f4f6fa");
    p.poly([[21, 10], [23, 2], [21.4, 2], [19, 9]], "#f4f6fa");
    p.ell(16, 12.5, 5.2, 5.4, "#f4f6fa");
    p.ell(13.8, 13.5, 1.4, 2, "#0a0e1a");
    p.ell(18.2, 13.5, 1.4, 2, "#0a0e1a");
    p.rect(4, 29, 24, 1, "#f4f6fa");
    p.rect(10, 31, 12, 1, "#c8d4e8");
  };

  R.silksong = function (p) {
    p.grad(["#f2a24a", "#e0602a", "#b8301e", "#6a1410"]);
    p.glow(14, 10, 12, "#ffe0a0", 0.6);
    p.line(2, 24, 29, 3, "#f8f0e0", 0.8);
    var cloak = [[11, 16], [21, 16], [26, 26], [14, 25], [6, 26]];
    p.poly(cloak, "#a8162a");
    p.poly(cloak, "#6a0e1a", 0.3);
    p.poly([[11, 9], [6, 1], [8, 1], [13, 8]], "#f6f4f0");
    p.poly([[20, 8], [25, 1], [27, 1], [21, 10]], "#f6f4f0");
    p.ell(16, 11.5, 4.6, 5, "#f6f4f0");
    p.ell(14, 12.5, 1.2, 1.8, "#140808");
    p.ell(18, 12.5, 1.2, 1.8, "#140808");
    p.text(1, 27, "SILKSONG", "#ffffff", "#4a0a0a");
  };

  R.celeste = function (p) {
    p.grad(["#0f0f2e", "#25205a", "#4a3a8a", "#7a5ab0"], 0, 26);
    p.px([[3, 3], [9, 6], [14, 2], [26, 4], [29, 9], [6, 11], [22, 2]], "#f4f0ff");
    p.poly([[0, 32], [0, 22], [8, 14], [13, 18], [19, 8], [26, 16], [32, 12], [32, 32]], "#2a2458");
    p.poly([[17, 10.5], [19, 8], [21, 10.5], [19, 10]], "#e8e8ff");
    p.poly([[6.5, 15.5], [8, 14], [9.5, 15.5]], "#e8e8ff");
    p.poly([[0, 32], [0, 27], [10, 23], [20, 26], [32, 22], [32, 32]], "#16133a");
    p.glow(19, 10, 9, "#ff8fb1", 0.35);
    p.rect(17, 12, 4, 4, "#3a5ad8");
    p.rect(17, 16, 1, 2, "#2a1a4a");
    p.rect(20, 16, 1, 2, "#2a1a4a");
    p.rect(16, 7, 5, 3, "#e84a5f");
    p.rect(15, 9, 2, 4, "#e84a5f");
    p.rect(17, 9, 4, 3, "#f0c8a8");
    p.px([[18, 10], [20, 10]], "#2a1a3a");
    p.disc(7, 26, 1.6, "#e8344a");
    p.px([[7, 24], [6, 24], [8, 24]], "#4aa83a");
  };

  R.deadcells = function (p) {
    p.grad(["#3a2a5a", "#8a4a6a", "#d86a4a", "#f0a060"]);
    p.rect(23, 4, 4, 20, "#2a2040");
    p.rect(21, 8, 8, 2, "#2a2040");
    p.px([[25, 3]], "#2a2040");
    p.rect(26, 14, 6, 18, "#241a38");
    p.line(17, 16, 23, 24, "#d8e0e8", 0.8);
    p.poly([[9, 14], [17, 14], [19, 28], [7, 28]], "#16202e");
    p.poly([[11, 8], [13, 2], [15, 8]], "#ff8a3a");
    p.disc(13, 10, 3, "#ff6a2a");
    p.disc(13, 9, 1.8, "#ffd04a");
    p.disc(8, 20, 3, "#3ad0c8");
    p.ring(8, 20, 3, 0.8, "#1a7a80");
    p.text(8, 27, "DEAD", "#ffffff", "#2a1a2a");
  };

  R.neva = function (p) {
    p.grad(["#f2e6f2", "#efdcea", "#f4e8e2", "#e8efe0"]);
    var ground = [[0, 32], [0, 27], [10, 25], [22, 26], [32, 24], [32, 32]];
    p.poly(ground, "#6aa66a");
    p.poly(ground, "#4a8a5a", 0.3);
    p.poly([[11, 26], [12, 16], [15, 11], [20, 12], [22, 18], [23, 26]], "#fbfbff");
    p.poly([[15, 11], [13, 7], [16, 9], [19, 7], [20, 12]], "#fbfbff");
    p.poly([[18, 14], [22, 18], [23, 26], [19, 26]], "#d8d8e8");
    var k = "#7a6a7a";
    p.line(14, 8, 11, 3, k, 0.7);
    p.line(12, 5, 9, 4, k, 0.7);
    p.line(19, 8, 22, 3, k, 0.7);
    p.line(21, 5, 24, 4, k, 0.7);
    p.line(11, 3, 12, 1, k, 0.6);
    p.line(22, 3, 21, 1, k, 0.6);
    p.poly([[16, 22], [19, 22], [20, 27], [15, 27]], "#c8485a");
    p.disc(17.5, 21, 1.2, "#f0d0b8");
  };

  R.terraria = function (p) {
    p.grad(["#5aa8e0", "#8ac8f0", "#bfe4f4"], 0, 22);
    p.rect(0, 22, 32, 10, "#6a4a2a");
    p.rect(0, 22, 32, 10, "#4a321c", 0.25);
    p.rect(0, 22, 32, 2, "#4aa83a");
    p.rect(10, 4, 1, 8, "#7a5a3a");
    p.glow(10.5, 3, 5, "#ffe080", 0.6);
    p.disc(10.5, 3, 1.5, "#ffb030");
    p.rect(13, 10, 7, 10, "#b8c0cc");
    p.rect(13, 6, 7, 5, "#d0d6de");
    p.rect(14, 8, 5, 1, "#2a2a34");
    p.rect(13, 20, 3, 3, "#9aa2ae");
    p.rect(17, 20, 3, 3, "#9aa2ae");
    p.line(21, 14, 26, 4, "#e0e8f0", 0.9);
    p.text(1, 26, "TERRARIA", "#8ad84a", "#2a3a12");
  };

  R.rainworld = function (p) {
    p.grad(["#1a2626", "#2a3a38", "#3a4a44"]);
    p.rect(2, 4, 6, 28, "#141c1c");
    p.rect(22, 0, 7, 32, "#121a1a");
    p.rect(8, 18, 14, 2, "#101616");
    p.rect(0, 12, 32, 1, "#2a3432");
    p.each(function (u, v, x, y) {
      return (x * 3 + y) % 9 === 0 ? "#6a7a78" : null;
    });
    p.line(18, 26, 23, 28, "#f2f2ee", 1);
    p.ell(15, 25, 3, 3.4, "#f2f2ee");
    p.ell(15, 21, 2.6, 2.2, "#f2f2ee");
    p.px([[14, 21], [16, 21]], "#141414");
    p.poly([[24, 29], [31, 27], [32, 29], [25, 31]], "#e8508a");
  };

  R.balatro = function (p) {
    p.grad(["#1c2a5a", "#28407a"]);
    p.each(function (u, v) {
      var a = v - 10 - 4 * Math.sin(u * 0.3 + 1);
      if (a > -2 && a < 2) return "#3a6ab8";
      var w = v - 19 - 4 * Math.sin(u * 0.35);
      return w > -3.5 && w < 3.5 ? (w > 0 ? "#a81c2a" : "#d8323a") : null;
    });
    p.rect(20, 3, 7, 10, "#f4f4ec");
    p.rect(24, 5, 7, 10, "#f8f8f2");
    p.px([[22, 5], [22, 6]], "#d8323a");
    p.rect(26, 9, 3, 3, "#e8a020");
    p.px([[27, 8]], "#3a6ab8");
    p.text(2, 16, "BALATRO", "#f4f4ec", "#14182a");
  };

  R.nier = function (p) {
    p.fill("#ecebe6");
    p.rect(0, 0, 32, 32, "#c8c6c0", 0.22);
    p.disc(7, 24, 6, "#3a3a3a", 0.5);
    p.disc(25, 26, 7, "#2a2a2a", 0.4);
    p.disc(26, 7, 5, "#9a9894", 0.5);
    p.line(22, 4, 27, 24, "#5a5a5a", 1.1);
    p.poly([[12, 14], [20, 14], [23, 27], [9, 27]], "#141414");
    p.rect(13, 27, 2, 4, "#1a1a1a");
    p.rect(17, 27, 2, 4, "#1a1a1a");
    p.disc(16, 9, 3.4, "#f2f0ea");
    p.rect(13, 8, 7, 1, "#141414");
    p.rect(14, 10, 4, 2, "#e8d8c8");
    p.rect(4, 30, 24, 1, "#141414");
  };

  R.witcher3 = function (p) {
    p.grad(["#1a1c22", "#3a3c42", "#6a6a6a", "#3a3022"]);
    p.rect(0, 0, 32, 16, "#8a8a90", 0.14);
    p.line(19, 6, 26, 1, "#c8ccd4", 0.9);
    p.line(21, 9, 28, 4, "#a8acb4", 0.9);
    p.poly([[10, 14], [22, 14], [25, 32], [7, 32]], "#141416");
    p.ell(16, 10, 3.4, 4, "#d8b89a");
    p.poly([[12, 8], [16, 5], [20, 8], [20, 14], [19, 10], [13, 10], [12, 14]], "#e8e8e8");
    p.disc(16, 19, 1.6, "#b8bcc4");
    p.px([[16, 19]], "#141416");
    p.rect(4, 27, 1, 4, "#c8282a");
    p.rect(6, 27, 1, 4, "#c8282a");
    p.rect(8, 27, 1, 4, "#c8282a");
  };

  R.drg = function (p) {
    p.grad(["#121820", "#1e2a36", "#2a3644"]);
    p.poly([[2, 4], [26, 2], [30, 6], [6, 9]], "#3a4652");
    ["#d8a020", "#3a6ab8", "#c8502a", "#6a8a3a"].forEach(function (c, i) {
      var x = 4 + i * 6.5;
      p.glow(x + 2.5, 11, 4, "#fff6a0", 0.4);
      p.rect(x, 14, 5, 7, c);
      p.rect(x + 0.5, 11, 4, 3, "#5a5a5a");
      p.rect(x + 1, 14, 3, 2, "#8a5a2a");
      p.px([[Math.floor(x + 2), 11]], "#fff6a0");
    });
    p.text(8, 22, "DEEP", "#f08a1a", "#3a1a08");
    p.text(8, 27, "ROCK", "#f08a1a", "#3a1a08");
  };

  R.sifu = function (p) {
    p.grad(["#2a0808", "#8a1414", "#c82020", "#e03a2a"]);
    p.glow(18, 18, 12, "#ff6a3a", 0.5);
    p.line(4, 28, 29, 6, "#d8c8a0", 0.9);
    p.poly([[13, 12], [19, 12], [22, 30], [10, 30]], "#141010");
    p.ell(16, 9, 2.6, 3, "#d8a888");
    p.ell(16, 7, 2.8, 2, "#141010");
    p.line(18, 7, 21, 12, "#141010", 1);
    p.text(9, 1, "SIFU", "#ffffff", "#3a0808");
  };

  R.dst = function (p) {
    p.grad(["#3a3640", "#5a5460", "#7a7480"]);
    p.disc(16, 13, 8, "#dcd6cc");
    p.disc(16, 13, 8, "#c8c0b4", 0.3);
    p.line(4, 32, 6, 10, "#1a1618", 1.2);
    p.line(6, 14, 2, 8, "#1a1618", 0.9);
    p.line(6, 12, 10, 6, "#1a1618", 0.9);
    p.rect(0, 28, 32, 4, "#2a262a");
    p.poly([[13, 19], [19, 19], [20, 28], [12, 28]], "#2a2a30");
    p.rect(14, 20, 4, 5, "#8a2a2a");
    p.disc(16, 16, 2.4, "#f0e8dc");
    p.poly([[12, 15], [13, 10], [15, 13], [16, 8], [17, 13], [19, 10], [20, 15], [16, 14]], "#141414");
    p.line(21, 26, 23, 19, "#6a4a2a", 0.9);
    p.glow(23, 18, 4, "#ffe080", 0.6);
    p.disc(23, 18, 1.4, "#ffb030");
    p.line(3, 3, 10, 5, "#f4f4f4", 0.8);
    p.line(5, 6, 12, 8, "#f4f4f4", 0.8);
  };

  R.seaofstars = function (p) {
    p.grad(["#0e3a5a", "#1a6a8a", "#2a8aa0"], 0, 24);
    p.glow(16, 12, 14, "#7ad0e8", 0.4);
    p.disc(16, 12, 9, "#bfeef8");
    p.disc(16, 12, 9, "#9adcec", 0.3);
    p.grad(["#1a5a78", "#0e3a52"], 24, 32);
    p.line(8, 14, 10, 28, "#e8e0c0", 0.7);
    p.poly([[10, 18], [14, 18], [15, 28], [9, 28]], "#1a2a4a");
    p.disc(12, 16, 1.8, "#3a6ad0");
    p.poly([[17, 17], [21, 17], [22, 28], [16, 28]], "#2a1a3a");
    p.disc(19, 15, 1.8, "#e8603a");
    p.rect(6, 29, 20, 1, "#ffffff");
  };

  R.noita = function (p) {
    p.fill("#1e1612");
    p.rect(0, 0, 32, 32, "#2e221a", 0.4);
    p.text(6, 7, "NOITA", "#e88a3a", "#5a2a12");
    p.each(function (u, v, x, y) {
      return y === 14 && x > 4 && x < 27 && x % 2 ? "#c8a060" : null;
    });
    p.poly([[13, 20], [15.5, 15], [18, 20]], "#6a3aa8");
    p.rect(14, 20, 3, 5, "#6a3aa8");
    p.px([[15, 20]], "#f0d0b0");
    p.px([[6, 24], [8, 26], [24, 22], [26, 25], [20, 27], [10, 21]], "#ff7a2a");
  };

  R.oriblind = function (p) {
    p.grad(["#061636", "#0e2e6a", "#1a5aa0", "#2a7ac0"]);
    p.glow(16, 10, 14, "#7ad8ff", 0.7);
    p.poly([[13, 32], [19, 32], [18, 18], [22, 12], [18, 14], [16, 8], [14, 14], [10, 12], [14, 18]], "#0a1a3a");
    p.glow(16, 8, 6, "#e8faff", 0.8);
    p.line(16, 8, 9, 3, "#bfefff", 0.7);
    p.line(16, 8, 24, 2, "#bfefff", 0.7);
    p.line(16, 8, 16, 1, "#e8faff", 0.7);
    p.glow(23, 24, 4, "#bfe8ff", 0.9);
    p.disc(23, 24, 1.2, "#ffffff");
    p.text(10, 27, "ORI", "#ffffff", "#061636");
  };

  R.portal2 = function (p) {
    p.grad(["#f4f8fa", "#c8d4dc"]);
    p.each(function (u, v, x, y) {
      return x % 8 === 0 || y % 8 === 0 ? "#b8c4cc" : null;
    });
    p.ell(25, 18, 3.4, 7, "#2a7ae0");
    p.ell(25, 18, 2.2, 5.6, "#bfe4ff");
    p.ell(6, 24, 3, 6, "#f08a20");
    p.ell(6, 24, 1.8, 4.6, "#ffe0b0");
    p.line(12, 16, 9, 22, "#e88a2a", 1);
    p.line(13, 16, 12, 22, "#e88a2a", 1);
    p.line(12, 16, 20, 10, "#f2f2f2", 1.5);
    p.line(18, 11, 22, 14, "#d8b08a", 0.8);
    p.disc(21, 9, 1.3, "#3a2a22");
    p.text(2, 2, "PORTAL", "#2a2e34");
    p.text(27, 2, "2", "#2a7ae0");
  };

  R.l4d2 = function (p) {
    p.grad(["#1a140a", "#3a2e12", "#6a5420", "#8a6a24"]);
    p.glow(16, 20, 14, "#c8a040", 0.5);
    var s = "#efe4b8";
    p.rect(10, 18, 12, 9, s);
    p.rect(12, 27, 8, 5, s);
    p.rect(10, 10, 2, 9, s);
    p.rect(13, 8, 2, 11, s);
    p.rect(16, 8, 2, 11, s);
    p.rect(19, 10, 2, 9, s);
    p.rect(10, 18, 12, 14, "#b8a878", 0.2);
    p.text(9, 1, "L4D2", "#f4f4f4", "#1a140a");
  };

  R.kingdom = function (p) {
    p.grad(["#e86a3a", "#f08a4a", "#f4b06a", "#b86a5a", "#4a2a3a"]);
    p.disc(16, 10, 4.5, "#ffd6a0");
    p.each(function (u, v) {
      return v > 20 + 3 * Math.abs(Math.sin(u * 0.9)) ? "#2a1a2a" : null;
    });
    function crown(x, y, k, c) {
      var pts = [[0, 6], [0, 0], [2.5, 3], [5, -1], [7.5, 3], [10, 0], [10, 6]].map(function (q) {
        return [x + q[0] * k, y + q[1] * k];
      });
      p.poly(pts.map(function (q) { return [q[0] + 1, q[1] + 1]; }), "#5a2a1a");
      p.poly(pts, c);
      p.rect(x, y + 4.4 * k, 10 * k, 1, "#c8402a");
    }
    crown(5, 15, 1, "#ffd84a");
    crown(18, 18, 0.8, "#f2c23a");
  };

  R.dyinglight = function (p) {
    p.fill("#e2ded6");
    p.rect(0, 0, 32, 32, "#c8c4bc", 0.3);
    var heights = [8, 12, 6, 14, 9, 15, 6, 11];
    p.each(function (u, v) {
      return v > 32 - heights[Math.floor(u / 4)] ? "#1a1a1a" : null;
    });
    p.ell(9, 9, 6, 7, "#141414");
    p.disc(7, 8, 1, "#e8e4dc");
    p.disc(11, 8, 1, "#e8e4dc");
    p.line(5, 15, 5, 22, "#141414", 0.9);
    p.line(12, 15, 13, 19, "#141414", 0.9);
    p.text(5, 20, "DYING", "#f4f4f4", "#141414");
    p.text(12, 26, "LIGHT", "#f4f4f4", "#141414");
  };

  R.beholder = function (p) {
    p.fill("#1e140c");
    p.glow(16, 14, 16, "#e8a030", 0.3);
    var glows = ["#e8b830", "#d88a2a", "#c8c040"];
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 4; c++) {
        var x = 2 + c * 7.5;
        var y = 7 + r * 7;
        p.rect(x, y, 6, 5, "#3a2a18");
        p.rect(x + 1, y + 1, 4, 3, glows[(r + c) % 3]);
      }
    }
    p.ell(16, 27, 6, 6, "#050505");
    p.ell(16, 20, 3.6, 3.4, "#050505");
    p.px([[15, 20], [17, 20]], "#ffffff");
    p.text(1, 1, "BEHOLDER", "#e8d8a8");
  };

  R.peak = function (p) {
    p.grad(["#8ec8f0", "#c8e4f4", "#f4dcc0"], 0, 24);
    p.poly([[0, 32], [0, 24], [9, 13], [13, 16], [19, 4], [26, 14], [32, 10], [32, 32]], "#5a6478");
    p.poly([[16, 8.5], [19, 4], [22, 9.5], [20, 8], [18, 10]], "#f4f8ff");
    p.poly([[7, 15.5], [9, 13], [11, 15]], "#f4f8ff");
    p.poly([[0, 32], [0, 27], [12, 22], [22, 25], [32, 20], [32, 32]], "#3a4256");
    p.line(19, 6, 15, 18, "#e8c84a", 0.6);
    p.line(15, 18, 10, 24, "#e8c84a", 0.6);
    p.rect(14, 16, 2, 3, "#f0702a");
    p.rect(14, 15, 2, 1, "#f0c8a8");
    p.rect(10, 22, 2, 3, "#3a8ad8");
    p.rect(10, 21, 2, 1, "#f0c8a8");
    p.text(9, 27, "PEAK", "#ffffff", "#2a3040");
  };

  R.ballxpit = function (p) {
    p.grad(["#140a1e", "#24123a", "#3a1a4a"]);
    p.rect(0, 0, 3, 32, "#4a3a2a");
    p.rect(29, 0, 3, 32, "#4a3a2a");
    p.rect(0, 0, 3, 32, "#6a5038", 0.3);
    p.rect(29, 0, 3, 32, "#6a5038", 0.3);
    p.glow(9, 8, 5, "#ff5a8a", 0.5);
    p.disc(9, 8, 1.6, "#ff8aaa");
    p.glow(21, 12, 5, "#5ae0ff", 0.5);
    p.disc(21, 12, 1.6, "#a8f4ff");
    p.glow(14, 16, 4, "#ffd84a", 0.5);
    p.disc(14, 16, 1.4, "#ffe88a");
    p.line(9, 8, 14, 16, "#ffffff", 0.3);
    p.line(14, 16, 21, 12, "#ffffff", 0.3);
    p.rect(13, 21, 6, 3, "#c8d0e0");
    p.rect(15, 19, 2, 2, "#f0c8a8");
    p.text(0, 26, "BALLXPIT", "#ffd84a", "#3a1a2a");
  };

  R.theforest = function (p) {
    p.grad(["#0a120e", "#14221a", "#1e3024"]);
    [2, 7, 13, 24, 29].forEach(function (x, i) {
      p.rect(x, 0, i % 2 ? 2 : 3, 26, "#060a08");
    });
    p.poly([[16, 26], [20, 15], [23, 15], [21, 26]], "#c8ccd0");
    p.poly([[20, 15], [25, 11], [25, 14], [22, 16]], "#a8acb0");
    p.rect(17, 21, 3, 1, "#c83a2a");
    p.rect(0, 26, 32, 6, "#101a12");
    p.glow(9, 25, 7, "#ff8a2a", 0.65);
    p.poly([[8, 26], [9, 22], [10, 26]], "#ffd04a");
    p.rect(6, 26, 6, 1, "#4a2a14");
    p.text(1, 28, "FOREST", "#e8e0c8", "#0a120e");
  };

  /* ---------- anime and manga */
  R.onepiece = function (p) {
    p.fill("#2e7fd4");
    p.rect(0, 0, 32, 32, "#4a9ae8", 0.2);
    var w = "#f4f4f4";
    p.line(6, 24, 26, 12, w, 1.8);
    p.line(6, 12, 26, 24, w, 1.8);
    [[6, 24], [26, 12], [6, 12], [26, 24]].forEach(function (b) {
      p.disc(b[0], b[1], 1.5, w);
    });
    p.ell(16, 18, 6, 5.5, "#f8f8f8");
    p.rect(13, 22, 6, 3, "#f8f8f8");
    p.ell(13.6, 18, 1.4, 1.6, "#141414");
    p.ell(18.4, 18, 1.4, 1.6, "#141414");
    p.px([[16, 20]], "#141414");
    p.rect(13, 23, 6, 1, "#141414");
    p.ell(16, 13, 9, 2, "#f2c94c");
    p.ell(16, 11, 5.2, 3.6, "#f2c94c");
    p.rect(11, 11, 10, 2, "#d22a2a");
    p.text(1, 27, "ONEPIECE", "#ffffff", "#0a2a5a");
  };

  R.vinland = function (p) {
    p.grad(["#3a4a5a", "#7a7a7a", "#d89a5a", "#e8b07a"], 0, 20);
    p.grad(["#2a3a4a", "#1a2634"], 20, 32);
    p.rect(0, 20, 32, 12, "#4a5a6a", 0.25);
    p.rect(15, 6, 1, 16, "#2a1a10");
    p.rect(10, 7, 12, 10, "#e8e0d0");
    for (var i = 0; i < 3; i++) p.rect(10 + i * 4, 7, 2, 10, "#b8302a");
    p.poly([[5, 22], [27, 22], [24, 25], [8, 25]], "#2a1a10");
    p.line(5, 22, 3, 17, "#2a1a10", 1.1);
    p.line(27, 22, 29, 17, "#2a1a10", 1.1);
    p.px([[9, 22], [12, 22], [15, 22], [18, 22], [21, 22], [24, 22]], "#d8b040");
  };

  R.aot = function (p) {
    p.grad(["#6a2a1a", "#b85a2a", "#e8a05a"], 0, 18);
    p.rect(0, 0, 32, 18, "#e8d0b0", 0.18);
    p.ell(16, 14, 7, 7, "#c8504a");
    p.line(12, 9, 13, 17, "#8a2a2a", 0.7);
    p.line(20, 9, 19, 17, "#8a2a2a", 0.7);
    p.rect(12, 12, 3, 1, "#2a0a0a");
    p.rect(17, 12, 3, 1, "#2a0a0a");
    p.each(function (u, v, x, y) {
      if (x < 12 || x > 19 || y < 16 || y > 17) return null;
      return x % 2 ? "#8a2a2a" : "#f0e8d8";
    });
    p.rect(8, 4, 16, 6, "#f0e0d0", 0.3);
    p.rect(0, 18, 32, 14, "#8a8478");
    p.each(function (u, v, x, y) {
      if (y < 18) return null;
      return y % 3 === 0 || (x + (Math.floor(y / 3) % 2) * 3) % 6 === 0 ? "#5a564e" : null;
    });
  };

  R.fma = function (p) {
    p.fill("#a8181e");
    p.rect(0, 0, 32, 32, "#7a1014", 0.2);
    var k = "#141010";
    p.rect(15, 6, 2, 22, k);
    p.rect(10, 12, 12, 2, k);
    p.each(function (u, v) {
      if (v < 9 || v > 27) return null;
      var sx = 16 + 3.4 * Math.sin((v - 9) * 0.55);
      return Math.abs(u - sx) < 0.85 ? k : null;
    });
    p.poly([[12, 6], [13, 3], [14.5, 5], [16, 2], [17.5, 5], [19, 3], [20, 6]], k);
    p.poly([[16, 9], [22, 6], [25, 8], [19, 11]], k);
    p.poly([[16, 9], [10, 6], [7, 8], [13, 11]], k);
  };

  R.monster = function (p) {
    p.fill("#f6f4ef");
    var b = "#2a3f9a";
    p.poly([[6, 3], [10, 3], [11, 29], [8, 32], [5, 29]], b);
    p.text(13, 8, "MON", b);
    p.text(13, 15, "STER", b);
    p.rect(24, 1, 6, 3, "#5aa0d8");
    p.ell(27, 6, 2.6, 2.6, "#e8d0b8");
    p.rect(13, 22, 8, 1, "#d8282a");
    p.rect(13, 25, 14, 1, "#8a8a8a");
    p.rect(13, 27, 10, 1, "#8a8a8a");
  };

  R.eri = function (p) {
    p.fill("#dfe2e6");
    p.rect(0, 0, 32, 9, "#e2552a");
    for (var i = 0; i < 5; i++) p.rect(3 + i * 5, 2, 4, 4, "#ffffff", 0.6);
    p.ell(16, 20, 7, 8, "#2a2228");
    p.ell(16, 21, 4.4, 5, "#f0dcd0");
    p.poly([[8, 27], [24, 27], [28, 32], [4, 32]], "#2a2a34");
    p.rect(10, 18, 12, 5, "#3a3a44");
    p.rect(11, 19, 10, 3, "#8ab0d8");
  };

  R.climber = function (p) {
    p.fill("#f4f8fc");
    p.rect(0, 0, 32, 32, "#dfeaf4", 0.35);
    p.ell(18, 18, 8, 10, "#d8e6f4");
    p.poly([[10, 14], [14, 6], [22, 5], [27, 12], [26, 16], [22, 10], [14, 12]], "#a8c4e0");
    p.rect(13, 17, 4, 1, "#3a6ab0");
    p.rect(20, 17, 4, 1, "#3a6ab0");
    p.px([[14, 17], [21, 17]], "#0e2a5a");
    p.px([[18, 21], [17, 24], [18, 24]], "#a8bcd4");
    p.rect(2, 3, 4, 14, "#2a5ab0", 0.7);
  };

  R.bluelock = function (p) {
    p.fill("#c6dd36");
    p.poly([[10, 19], [24, 19], [27, 23], [7, 23]], "#1a2a6a");
    p.ell(17, 11, 7, 6, "#1a2244");
    p.poly([[10, 9], [12, 3], [15, 7], [18, 2], [20, 7], [24, 4], [24, 11]], "#1a2244");
    p.ell(17, 14, 4.2, 4.4, "#f0d8c4");
    p.poly([[12, 10], [22, 10], [20, 13], [17, 11], [14, 13]], "#1a2244");
    p.rect(14, 14, 2, 1, "#2a6ae0");
    p.rect(19, 14, 2, 1, "#2a6ae0");
    p.disc(6, 15, 3.4, "#f4f4f4");
    p.disc(6, 15, 1.2, "#141414");
    p.px([[4, 13], [8, 17], [8, 13]], "#141414");
    p.text(1, 23, "BLUE", "#2a4ad8", null, 2);
  };

  R.drstone = function (p) {
    p.fill("#f2f0ea");
    p.rect(1, 2, 5, 28, "#2a2a2a", 0.55);
    var hair = [[10, 14], [9, 6], [13, 9], [14, 2], [17, 8], [20, 1], [22, 8], [26, 4], [25, 12], [28, 12], [24, 16], [11, 16]];
    p.poly([[11, 25], [25, 25], [28, 32], [8, 32]], "#e8e0cc");
    p.ell(18, 19, 5, 6, "#ecd2b8");
    p.poly(hair, "#d4e4b0");
    p.poly(hair, "#a8c090", 0.25);
    p.line(14, 17, 16, 21, "#7a6a5a", 0.6);
    p.line(21, 16, 20, 19, "#7a6a5a", 0.6);
    p.line(20, 19, 22, 22, "#7a6a5a", 0.6);
    p.px([[16, 18], [20, 18]], "#b02a2a");
  };

  /* ---------- series and films */
  R.got = function (p) {
    p.grad(["#0a0a0c", "#1a1a20", "#2a2a30"]);
    p.glow(16, 14, 14, "#5a5a66", 0.4);
    for (var i = 0; i < 9; i++) {
      var x = 8 + i * 2;
      var tip = 3 + ((i * 5) % 4) * 2 + Math.abs(i - 4);
      p.poly([[x, 21], [x + 1.6, 21], [x + 0.8, tip]], i % 2 ? "#8a8e96" : "#6a6e76");
    }
    p.rect(9, 20, 14, 3, "#4a4e56");
    p.rect(7, 23, 18, 3, "#4a4e56");
    p.rect(5, 26, 22, 3, "#3a3e46");
    p.line(5, 17, 10, 20, "#8a8e96", 0.7);
    p.line(27, 17, 22, 20, "#8a8e96", 0.7);
  };

  R.bb = function (p) {
    p.grad(["#1a2410", "#2e3e16", "#4a5a1e"]);
    p.rect(0, 0, 32, 32, "#5a6a2a", 0.18);
    p.rect(4, 6, 11, 11, "#1f6a2a");
    p.rect(4, 6, 11, 1, "#6ac05a");
    p.text(6, 9, "BR", "#ffffff");
    p.rect(17, 16, 11, 11, "#1f6a2a");
    p.rect(17, 16, 11, 1, "#6ac05a");
    p.text(19, 19, "BA", "#ffffff");
    p.px([[13, 8], [26, 18]], "#d8f0c8");
  };

  R.crowded = function (p) {
    p.grad(["#061a20", "#0e2e36", "#1a444c"]);
    p.poly([[5, 32], [5, 16], [10, 10], [15, 16], [15, 12], [21, 5], [27, 12], [27, 32]], "#071014");
    p.glow(19, 16, 5, "#e8b04a", 0.4);
    p.rect(8, 19, 2, 3, "#e8b04a");
    p.rect(18, 15, 2, 3, "#e8b04a");
    p.rect(22, 20, 2, 3, "#5a4a2a");
    p.rect(12, 24, 2, 3, "#e8b04a");
    p.rect(9, 29, 14, 1, "#d8e8ec");
  };

  R.daredevil = function (p) {
    p.fill("#0a0406");
    p.glow(16, 16, 16, "#5a0a12", 0.6);
    p.glow(5, 4, 12, "#c83a5a", 0.6);
    var r = "#d8202a";
    function letterD(x) {
      p.rect(x, 10, 2, 12, r);
      p.each(function (u, v) {
        var d = Math.sqrt((u - x - 2) * (u - x - 2) + (v - 16) * (v - 16));
        return u >= x + 2 && d <= 6 && d > 4.2 ? r : null;
      });
    }
    letterD(7);
    letterD(14);
  };

  R.whale = function (p) {
    p.grad(["#2a2a2a", "#3a3632", "#4a443c"]);
    p.glow(26, 9, 10, "#a8b4c0", 0.3);
    p.rect(22, 3, 8, 12, "#8a9aa8");
    p.rect(25, 3, 1, 12, "#2a2a2a");
    p.rect(22, 8, 8, 1, "#2a2a2a");
    p.ell(14, 25, 11, 9, "#4a5a6a");
    p.ell(14, 12, 5, 5.5, "#c8a088");
    p.ell(14, 8, 5, 2.4, "#3a2a20");
    p.px([[12, 12], [16, 12]], "#2a1a10");
    p.rect(4, 30, 12, 1, "#e8e0d0");
  };

  R.songsea = function (p) {
    p.grad(["#bfe4f0", "#8ac8e0"], 0, 14);
    p.each(function (u, v) {
      if (v < 14) return null;
      return Math.sin(u * 0.7 + v * 0.9) + Math.sin(v * 1.3 - u * 0.3) > 0.9 ? "#f4fbff" : v < 22 ? "#2a8ac8" : "#1a6aa8";
    });
    p.ell(16, 19, 11, 2.5, "#6a5a4a");
    p.ell(16, 18, 10, 2.4, "#4a7a3a");
    p.glow(16, 5, 4, "#fff2a0", 0.7);
    p.rect(14, 6, 3, 12, "#f4f4f4");
    p.rect(14, 9, 3, 1, "#d8302a");
    p.rect(14, 13, 3, 1, "#d8302a");
    p.rect(14, 4, 3, 2, "#2a2a2a");
    p.text(9, 25, "SONG", "#ffe9a0", "#0a2a48");
  };

  R.fightclub = function (p) {
    p.fill("#121014");
    p.each(function (u, v) {
      if (u < 4 || u > 28 || v < 3 || v > 13) return null;
      var cx = Math.max(7, Math.min(25, u));
      var cy = Math.max(6, Math.min(10, v));
      return (u - cx) * (u - cx) + (v - cy) * (v - cy) <= 9 ? "#f0a6b8" : null;
    });
    p.rect(6, 4, 20, 1, "#f8c8d4");
    p.text(7, 6, "FIGHT", "#c87890");
    p.poly([[4, 26], [14, 26], [15, 32], [3, 32]], "#3a2a2a");
    p.ell(9, 22, 3, 3.6, "#d8b090");
    p.ell(9, 19, 3, 1.6, "#c8a050");
    p.poly([[18, 26], [28, 26], [29, 32], [17, 32]], "#2a2a32");
    p.ell(23, 22, 3, 3.6, "#d8b090");
    p.ell(23, 19, 3, 1.6, "#2a1a12");
  };

  R.drive = function (p) {
    p.grad(["#2a1e0e", "#141008", "#080604"]);
    p.glow(4, 4, 14, "#e8b05a", 0.6);
    p.poly([[11, 17], [25, 17], [27, 30], [9, 30]], "#c8c4b0");
    p.poly([[11, 17], [25, 17], [27, 30], [9, 30]], "#5a564a", 0.5);
    p.ell(18, 12, 4, 5, "#2a2016");
    p.ell(16, 12, 2, 3.4, "#a8845a", 0.5);
    p.ring(16, 31, 10, 1.4, "#0a0806");
    p.text(8, 23, "DRIVE", "#ff4fae", "#40102a");
  };

  /* ---------- public API */
  function accentOf(data) {
    var best = [143, 196, 255];
    var bestScore = -1;
    for (var o = 0; o < data.length; o += 4) {
      var r = data[o];
      var g = data[o + 1];
      var b = data[o + 2];
      var max = Math.max(r, g, b);
      var score = (max - Math.min(r, g, b)) * 1.4 + max * 0.6;
      if (score > bestScore) {
        bestScore = score;
        best = [r, g, b];
      }
    }
    // a little lighter, so the card glow reads on the dark page
    return best.map(function (v) {
      return v + (255 - v) * 0.2;
    });
  }

  OU.covers = {
    has: function (id) {
      return !!id && Object.prototype.hasOwnProperty.call(R, id);
    },
    draw: function (id, canvas) {
      canvas.width = SIZE;
      canvas.height = SIZE;
      var ctx = canvas.getContext("2d");
      if (!ctx) return null;
      var img = ctx.createImageData(SIZE, SIZE);
      R[id](new Painter(img.data));
      ctx.putImageData(img, 0, 0);
      return accentOf(img.data);
    }
  };
})();
