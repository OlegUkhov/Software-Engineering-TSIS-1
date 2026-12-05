/*
 * cursor.js: the firefly cursor and letters that react to it (FR-12).
 *
 *   Firefly  replaces the system pointer on mouse/trackpad screens. A small
 *            bright core sits exactly at the pointer (so aiming stays
 *            precise); a soft glow follows it with inertia. Over links,
 *            buttons and cards the glow opens into a ring; over the edge
 *            zones it becomes an arrow; it squashes on press. While a card
 *            is open (a modal <dialog> sits in the browser's top layer) the
 *            firefly moves into the dialog, otherwise it would be hidden
 *            under it. Its position is shared with effects.js (OU.cursor),
 *            which lights up the particles near it. A short rainbow trails
 *            the light while it moves, and the light it casts on the forest
 *            behind (.fx-light) is a rainbow halo that turns towards the
 *            movement. Text fields keep the normal text cursor.
 *            Off on touch screens and under prefers-reduced-motion.
 *
 *   Letters  headings and navigation labels marked with data-letters are
 *            split into letters (the text itself stays in one sr-only copy
 *            for screen readers). Moving the cursor along a heading lifts
 *            and lights the letters nearest to it, one by one; a link
 *            ripples its letters from the side the cursor came in.
 *            New frames raise their heading letter by letter (CSS).
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});
  var root = document.documentElement;
  var reduced = !!OU.reducedMotion;
  var finePointer = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);

  OU.cursor = { x: -999, y: -999, active: false };

  function make(tag, cls, parent) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (parent) parent.appendChild(node);
    return node;
  }

  /* ================================================================ Letters */
  var HOSTS = "[data-letters], .site-nav__list a > [data-i18n]";

  function split(el) {
    if (el.querySelector(".letters")) return; // already split and not replaced since
    var text = el.textContent.replace(/\s+/g, " ").trim();
    if (!text) return;
    el.textContent = "";
    var sr = make("span", "sr-only", el);
    sr.textContent = text;
    var vis = make("span", "letters", el);
    vis.setAttribute("aria-hidden", "true");
    var words = text.split(" ");
    var index = 0;
    var total = text.replace(/ /g, "").length;
    words.forEach(function (word, w) {
      var wordEl = make("span", "letters__word", vis);
      Array.from(word).forEach(function (ch) {
        var c = make("span", "ch", wordEl);
        c.textContent = ch;
        c.style.setProperty("--i", String(index));
        c.style.setProperty("--p", (index / Math.max(1, total - 1)).toFixed(3));
        index++;
      });
      if (w < words.length - 1) vis.appendChild(document.createTextNode(" "));
    });
    el.classList.add("is-split");
    el.letters = null; // letter boxes are measured lazily on hover
  }

  function splitAll() {
    document.querySelectorAll(HOSTS).forEach(split);
  }

  // Letters near the cursor rise and glow; the further away, the less.
  function proximity(host, x) {
    var letters = host.letters;
    if (!letters) {
      letters = host.letters = Array.prototype.map.call(host.querySelectorAll(".ch"), function (c) {
        var r = c.getBoundingClientRect();
        return { el: c, cx: r.left + r.width / 2, v: 0 };
      });
      host.lettersAt = performance.now();
    }
    var reach = Math.max(46, host.getBoundingClientRect().height * 1.1);
    for (var i = 0; i < letters.length; i++) {
      var l = letters[i];
      var v = Math.max(0, 1 - Math.abs(l.cx - x) / reach);
      v = Math.round(v * 20) / 20;
      if (v !== l.v) {
        l.v = v;
        l.el.style.setProperty("--lift", String(v));
      }
    }
  }

  function calm(host) {
    if (!host.letters) return;
    host.letters.forEach(function (l) {
      if (l.v) {
        l.v = 0;
        l.el.style.setProperty("--lift", "0");
      }
    });
    host.letters = null; // positions may change (frame transitions, resize)
  }

  function ripple(host, fromRight) {
    host.classList.remove("is-rippling");
    host.classList.toggle("ripple-rtl", fromRight);
    void host.offsetWidth; // restart the CSS animation
    host.classList.add("is-rippling");
  }

  function letters() {
    if (reduced) return; // plain text, nothing moves
    splitAll();
    document.addEventListener("ou:langchange", function () {
      splitAll(); // the dictionary replaced the text: split the new words
    });
    // frames.js changes the HUD title text: it is not split (it changes too often)
    if (!finePointer) return;
    var active = null;
    document.addEventListener("pointermove", function (event) {
      var host = event.target.closest && event.target.closest(".is-split");
      if (host !== active) {
        if (active) calm(active);
        active = host;
        if (host && host.closest("a, button")) {
          var r = host.getBoundingClientRect();
          ripple(host, event.clientX > r.left + r.width / 2);
        }
      }
      if (host && !host.closest("a, button")) proximity(host, event.clientX);
    }, { passive: true });
    document.addEventListener("ou:frame", function () {
      if (active) calm(active);
      active = null;
    });
  }

  /* ================================================================ Firefly */
  function firefly() {
    var light = document.querySelector(".fx-light");
    if (!finePointer || reduced) {
      root.classList.add("fx-touch"); // the background light drifts on its own
      return;
    }
    var fly = make("div", "firefly", document.body);
    fly.setAttribute("aria-hidden", "true");
    var glow = make("span", "firefly__glow", fly);
    var ring = make("span", "firefly__ring", fly);
    var core = make("span", "firefly__core", document.body);
    core.setAttribute("aria-hidden", "true");
    // the rainbow: soft drops in the colours of the bubble film that trail
    // the light like a comet tail (each one follows the one before it)
    var bow = make("div", "rainbow", document.body);
    bow.setAttribute("aria-hidden", "true");
    var drops = [];
    var BOW = ["#9fe8ff", "#6fc8ff", "#7f9cff", "#a596ff", "#cf9cf4", "#ff9fd6", "#ffb8b4", "#e6e6b0", "#9ff2dc", "#7fe4f4"];
    BOW.forEach(function (colour, d) {
      var el = make("span", "rainbow__drop", bow);
      el.style.setProperty("--d", String(d));
      el.style.setProperty("--c", colour);
      drops.push({ el: el, x: -100, y: -100 });
    });
    var trail = 0; // how visible the rainbow is: it shows while the light moves
    var turn = 0; // the angle of the light's colours, it follows the movement
    root.classList.add("has-firefly");

    var x = -100;
    var y = -100;
    var gx = x;
    var gy = y;
    var vx = 0;
    var vy = 0;
    var lx = x;
    var ly = y;
    var running = false;
    var mode = "";
    var shown = false;

    var INTERACTIVE = "a[href], button:not(:disabled), [role='button'], summary, label, .card[data-tilt], .tile, .flip__card";

    function setMode(next) {
      if (next === mode) return;
      if (mode) fly.classList.remove("is-" + mode);
      mode = next;
      if (mode) fly.classList.add("is-" + mode);
    }

    function classify(target) {
      if (!target || !target.closest) return "";
      if (target.closest("input, textarea, select, [contenteditable]")) return "text";
      var edge = target.closest(".frame-edge");
      if (edge && !edge.classList.contains("is-off")) return edge.classList.contains("frame-edge--prev") ? "prev" : "next";
      if (target.closest(INTERACTIVE)) return "link";
      return "";
    }

    function step() {
      // spring: the glow lags behind the core and settles without wobbling much
      vx = (vx + (x - gx) * 0.16) * 0.72;
      vy = (vy + (y - gy) * 0.16) * 0.72;
      gx += vx;
      gy += vy;
      var speed = Math.min(1, Math.sqrt(vx * vx + vy * vy) / 40);
      var angle = Math.atan2(vy, vx);
      fly.style.transform = "translate3d(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px,0)";
      glow.style.transform = "rotate(" + angle.toFixed(3) + "rad) scale(" + (1 + speed * 0.5).toFixed(3) + "," + (1 - speed * 0.25).toFixed(3) + ")";
      // the light's rainbow turns towards where the light is going
      if (speed > 0.02) {
        var diff = Math.atan2(Math.sin(angle - turn), Math.cos(angle - turn));
        turn += diff * 0.08 * Math.min(1, speed * 4);
      }
      if (light) light.style.transform = "translate3d(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px,0) rotate(" + turn.toFixed(3) + "rad)";
      var px = gx;
      var py = gy;
      var spread = 0;
      drops.forEach(function (drop) {
        drop.x += (px - drop.x) * 0.45;
        drop.y += (py - drop.y) * 0.45;
        spread += Math.abs(px - drop.x) + Math.abs(py - drop.y);
        drop.el.style.transform = "translate3d(" + drop.x.toFixed(1) + "px," + drop.y.toFixed(1) + "px,0)";
        px = drop.x;
        py = drop.y;
      });
      trail += (Math.min(1, spread / 50) - trail) * 0.2;
      bow.style.opacity = trail.toFixed(3);
      OU.cursor.x = gx;
      OU.cursor.y = gy;
      if (Math.abs(x - gx) + Math.abs(y - gy) + Math.abs(vx) + Math.abs(vy) + spread > 0.2 || trail > 0.01) {
        window.requestAnimationFrame(step);
      } else {
        running = false;
      }
    }

    function kick() {
      if (running) return;
      running = true;
      window.requestAnimationFrame(step);
    }

    window.addEventListener("pointermove", function (event) {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      x = event.clientX;
      y = event.clientY;
      if (!shown) {
        shown = true;
        gx = x;
        gy = y;
        drops.forEach(function (drop) {
          drop.x = x;
          drop.y = y;
        });
        root.classList.add("firefly-on");
      }
      core.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      OU.cursor.active = true;
      setMode(classify(event.target));
      if (Math.abs(x - lx) + Math.abs(y - ly) > 0) kick();
      lx = x;
      ly = y;
    }, { passive: true });

    document.addEventListener("pointerdown", function (event) {
      if (event.pointerType !== "mouse") return;
      fly.classList.add("is-pressed");
    });
    document.addEventListener("pointerup", function () {
      fly.classList.remove("is-pressed");
    });
    document.documentElement.addEventListener("pointerleave", function () {
      OU.cursor.active = false;
      root.classList.remove("firefly-on");
      shown = false;
    });
    // touch input on a laptop with a touch screen: hide the firefly until the mouse moves again
    window.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "touch") {
        root.classList.remove("firefly-on");
        shown = false;
        OU.cursor.active = false;
      }
    }, { passive: true });
    document.addEventListener("ou:frame", function () {
      setMode("");
    });

    // A modal dialog is drawn in the top layer, above everything in <body>:
    // the firefly follows it there and comes back when it closes.
    new MutationObserver(function () {
      var host = document.querySelector("dialog[open]") || document.body;
      if (fly.parentNode !== host) {
        host.appendChild(bow);
        host.appendChild(fly);
        host.appendChild(core);
      }
    }).observe(root, { attributes: true, attributeFilter: ["class"] });
  }

  letters();
  firefly();
})();
