/*
 * art.js: original artwork generated in the browser (FR-08, AC-21, decision D-7).
 * Album, game and project cards never show a real cover, poster or screenshot.
 * Each card declares a motif and a palette:
 *   <div class="art" data-art="smoke" data-palette="#bg,#mid,#light"></div>
 * and this file draws an abstract SVG "in the spirit" of that palette.
 * SVG is built with DOM methods and presentation attributes only (no inline
 * styles), which keeps the strict Content-Security-Policy intact.
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});
  var NS = "http://www.w3.org/2000/svg";
  var animate = !OU.reducedMotion;
  var uid = 0;

  function el(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    Object.keys(attrs || {}).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    if (parent) parent.appendChild(node);
    return node;
  }

  function seeded(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    var seed = (h >>> 0) % 2147483647 || 1;
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  function linear(defs, id, stops, x2, y2) {
    var g = el("linearGradient", { id: id, x1: "0", y1: "0", x2: x2 || "1", y2: y2 || "1" }, defs);
    stops.forEach(function (s) {
      el("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] === undefined ? 1 : s[2] }, g);
    });
    return "url(#" + id + ")";
  }

  function radial(defs, id, stops, cx, cy, r) {
    var g = el("radialGradient", { id: id, cx: cx || "50%", cy: cy || "50%", r: r || "50%" }, defs);
    stops.forEach(function (s) {
      el("stop", { offset: s[0], "stop-color": s[1], "stop-opacity": s[2] === undefined ? 1 : s[2] }, g);
    });
    return "url(#" + id + ")";
  }

  function blur(defs, id, amount) {
    var f = el("filter", { id: id, x: "-50%", y: "-50%", width: "200%", height: "200%" }, defs);
    el("feGaussianBlur", { stdDeviation: amount }, f);
    return "url(#" + id + ")";
  }

  var MOTIFS = {
    /* KIDS SEE GHOSTS spirit: drifting smoke over a dark field */
    smoke: function (svg, defs, p, r, id) {
      el("rect", { width: 100, height: 100, fill: p[0] }, svg);
      var f = el("filter", { id: id + "s", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs);
      var turb = el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.012 0.03", numOctaves: 3, seed: Math.floor(r() * 100) }, f);
      if (animate) el("animate", { attributeName: "baseFrequency", dur: "24s", values: "0.012 0.03;0.02 0.045;0.012 0.03", repeatCount: "indefinite" }, turb);
      el("feDisplacementMap", { in: "SourceGraphic", scale: 28 }, f);
      el("feGaussianBlur", { stdDeviation: 2.5 }, f);
      var g = el("g", { filter: "url(#" + id + "s)" }, svg);
      for (var i = 0; i < 7; i++) {
        el("ellipse", {
          cx: 15 + r() * 70, cy: 30 + r() * 60, rx: 18 + r() * 20, ry: 8 + r() * 12,
          fill: i % 2 ? p[1] : p[2], "fill-opacity": 0.25 + r() * 0.35
        }, g);
      }
    },
    stripes: function (svg, defs, p, r) {
      el("rect", { width: 100, height: 100, fill: p[0] }, svg);
      var g = el("g", { transform: "rotate(-24 50 50)" }, svg);
      var y = -40;
      while (y < 140) {
        var h = 3 + r() * 12;
        el("rect", { x: -40, y: y, width: 180, height: h, fill: r() > 0.5 ? p[1] : p[2], "fill-opacity": 0.5 + r() * 0.5 }, g);
        y += h + 2 + r() * 8;
      }
    },
    sea: function (svg, defs, p, r, id) {
      el("rect", { width: 100, height: 100, fill: linear(defs, id + "g", [["0", p[2]], ["1", p[1]]], "0", "1") }, svg);
      el("circle", { cx: 70, cy: 28, r: 11, fill: p[2], "fill-opacity": 0.9 }, svg);
      for (var i = 0; i < 6; i++) {
        var y = 52 + i * 8;
        var amp = 2 + r() * 3;
        var d = "M0 " + y;
        for (var x = 0; x <= 100; x += 10) d += " Q" + (x + 5) + " " + (y + (x % 20 ? amp : -amp)) + " " + (x + 10) + " " + y;
        d += " V100 H0 Z";
        el("path", { d: d, fill: p[0], "fill-opacity": 0.18 + i * 0.1 }, svg);
      }
    },
    chrome: function (svg, defs, p, r, id) {
      el("rect", { width: 100, height: 100, fill: p[0] }, svg);
      el("circle", { cx: 50, cy: 50, r: 34, fill: radial(defs, id + "m", [["0", p[2]], ["0.55", p[1]], ["1", p[0]]], "38%", "32%", "70%") }, svg);
      for (var y = 8; y < 100; y += 4) el("line", { x1: 0, y1: y, x2: 100, y2: y, stroke: p[2], "stroke-opacity": 0.05 + (y % 12 ? 0 : 0.08), "stroke-width": 0.6 }, svg);
      el("rect", { x: 26, y: 47, width: 48, height: 6, rx: 3, fill: p[0], "fill-opacity": 0.75 }, svg);
    },
    flow: function (svg, defs, p, r, id) {
      el("rect", { width: 100, height: 100, fill: p[0] }, svg);
      var stroke = linear(defs, id + "f", [["0", p[1]], ["1", p[2]]]);
      for (var i = 0; i < 14; i++) {
        var rad = 6 + i * 4.2;
        var d = "";
        for (var a = 0; a <= 360; a += 15) {
          var rr = rad + Math.sin((a * Math.PI) / 45 + i) * 1.6;
          var x = 40 + rr * Math.cos((a * Math.PI) / 180);
          var y = 60 + rr * Math.sin((a * Math.PI) / 180);
          d += (a ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
        }
        el("path", { d: d + "Z", fill: "none", stroke: stroke, "stroke-width": 1.4, "stroke-opacity": 0.35 + (i % 3) * 0.2 }, svg);
      }
    },
    grid: function (svg, defs, p, r) {
      el("rect", { width: 100, height: 100, fill: p[0] }, svg);
      for (var y = 0; y < 100; y += 10) {
        for (var x = 0; x < 100; x += 10) {
          var v = r();
          if (v < 0.55) continue;
          el("rect", { x: x + 1, y: y + 1, width: 8, height: 8, fill: v > 0.85 ? p[1] : p[2], "fill-opacity": 0.25 + r() * 0.6 }, svg);
        }
      }
    },
    disc: function (svg, defs, p, r, id) {
      el("rect", { width: 100, height: 100, fill: p[0] }, svg);
      el("circle", { cx: 50, cy: 52, r: 30, fill: p[1], filter: blur(defs, id + "b", 8), "fill-opacity": 0.7 }, svg);
      el("circle", { cx: 50, cy: 52, r: 24, fill: radial(defs, id + "d", [["0", p[2]], ["0.6", p[1]], ["1", p[0], 0.2]], "40%", "35%") }, svg);
      for (var i = 0; i < 3; i++) el("circle", { cx: 50, cy: 52, r: 32 + i * 6, fill: "none", stroke: p[2], "stroke-opacity": 0.25 - i * 0.06, "stroke-width": 0.6 }, svg);
    },
    chevrons: function (svg, defs, p, r) {
      el("rect", { width: 100, height: 100, fill: p[0] }, svg);
      for (var y = -10; y < 110; y += 14) {
        el("path", { d: "M10 " + (y + 10) + " L50 " + y + " L90 " + (y + 10), fill: "none", stroke: p[1], "stroke-width": 5, "stroke-opacity": 0.85 }, svg);
      }
      el("rect", { x: 0, y: 0, width: 100, height: 100, fill: p[2], "fill-opacity": 0.12 }, svg);
    },
    /* Ori spirit: glowing orb in a dark forest */
    glow: function (svg, defs, p, r, id) {
      el("rect", { width: 100, height: 100, fill: p[0] }, svg);
      el("circle", { cx: 58, cy: 46, r: 26, fill: p[1], "fill-opacity": 0.55, filter: blur(defs, id + "g", 10) }, svg);
      el("path", { d: "M18 100 L22 40 Q10 30 24 22 Q30 8 40 22 Q52 28 30 42 L28 100 Z", fill: "#020606" }, svg);
      el("circle", { cx: 58, cy: 46, r: 5, fill: p[2] }, svg);
      for (var i = 0; i < 14; i++) el("circle", { cx: r() * 100, cy: 20 + r() * 80, r: 0.4 + r() * 1.2, fill: p[2], "fill-opacity": 0.4 + r() * 0.6 }, svg);
    },
    arches: function (svg, defs, p, r) {
      el("rect", { width: 100, height: 100, fill: p[0] }, svg);
      el("circle", { cx: 50, cy: 30, r: 12, fill: p[2], "fill-opacity": 0.85 }, svg);
      for (var i = 0; i < 4; i++) {
        var w = 90 - i * 18;
        el("path", { d: "M" + (50 - w / 2) + " 100 V" + (55 + i * 8) + " A" + w / 2 + " " + w / 2.4 + " 0 0 1 " + (50 + w / 2) + " " + (55 + i * 8) + " V100", fill: "none", stroke: p[1], "stroke-width": 3, "stroke-opacity": 0.4 + i * 0.15 }, svg);
      }
    },
    threads: function (svg, defs, p, r) {
      el("rect", { width: 100, height: 100, fill: p[0] }, svg);
      for (var i = 0; i < 9; i++) {
        var y1 = r() * 100;
        var y2 = r() * 100;
        el("path", { d: "M-5 " + y1.toFixed(1) + " C30 " + (r() * 100).toFixed(1) + " 70 " + (r() * 100).toFixed(1) + " 105 " + y2.toFixed(1), fill: "none", stroke: i % 3 ? p[1] : p[2], "stroke-width": 0.8 + r() * 1.6, "stroke-opacity": 0.6 }, svg);
      }
      el("circle", { cx: 50, cy: 50, r: 3, fill: p[2] }, svg);
    },
    peaks: function (svg, defs, p, r, id) {
      el("rect", { width: 100, height: 100, fill: linear(defs, id + "p", [["0", p[0]], ["1", p[1]]], "0", "1") }, svg);
      for (var i = 0; i < 18; i++) el("circle", { cx: r() * 100, cy: r() * 45, r: 0.3 + r() * 0.7, fill: "#ffffff", "fill-opacity": 0.8 }, svg);
      el("path", { d: "M0 100 L22 58 L36 72 L58 30 L78 62 L90 50 L100 64 V100 Z", fill: p[2], "fill-opacity": 0.55 }, svg);
      el("path", { d: "M0 100 L18 76 L40 88 L62 64 L84 84 L100 78 V100 Z", fill: p[0], "fill-opacity": 0.85 }, svg);
    }
  };

  function render(box) {
    var motif = MOTIFS[box.getAttribute("data-art")];
    if (!motif || box.querySelector("svg")) return;
    var palette = (box.getAttribute("data-palette") || "#07090c,#1f3b2c,#b8ff5a").split(",");
    var id = "art" + uid++;
    var svg = el("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true", focusable: "false" });
    var defs = el("defs", {}, svg);
    motif(svg, defs, palette, seeded(box.getAttribute("data-art") + palette.join()), id); // same picture in every language
    box.appendChild(svg);
  }

  OU.art = {
    renderAll: function (scope) {
      (scope || document).querySelectorAll(".art[data-art]").forEach(render);
    }
  };

  OU.art.renderAll();
})();
