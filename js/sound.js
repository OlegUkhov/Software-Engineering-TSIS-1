/*
 * sound.js: interface sounds synthesized with the Web Audio API (FR-11).
 * No audio files. Nothing plays before the first user gesture.
 * Mute is remembered in localStorage ("ou.sound"); prefers-reduced-data
 * or a browser without Web Audio turns sound off silently.
 *
 *   tick   hover over a link, button or card    sine, 40 ms
 *   blip   click / button                        triangle glide, 80 ms
 *   whoosh language change                       band-passed noise sweep, 300 ms
 *   swish  moving to another page (main.js)     high-passed noise, 150 ms
 *   pop    menu / card viewer closes             sine drop, 60 ms
 *   unfold card opens into the viewer (ui.js)     filtered noise swell + soft sine, 220 ms
 *   flip   previous / next card (ui.js)           short high noise click, 60 ms
 *   notch  shelf arrows (ui.js)                   quiet square tick, 30 ms
 * Elements with data-sfx play their own sound, so the generic blip skips them.
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});
  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  var reducedData = !!(window.matchMedia && window.matchMedia("(prefers-reduced-data: reduce)").matches);
  var INTERACTIVE = "a[href], button, summary, .card[data-tilt]";

  var Sound = (OU.sound = {
    available: !!AudioCtx && !reducedData,
    enabled: false,
    volume: 0.3
  });
  Sound.enabled = Sound.available && OU.prefs.get("sound", "on") !== "off";

  var ctx = null;
  var master = null;
  var noiseBuffer = null;
  var unlocked = false;
  var lastTick = 0;

  function ensureContext() {
    if (!Sound.enabled || !unlocked) return null;
    if (!ctx) {
      try {
        ctx = new AudioCtx();
        master = ctx.createGain();
        master.gain.value = Sound.volume;
        master.connect(ctx.destination);
      } catch (e) {
        Sound.available = false;
        Sound.enabled = false;
        updateButtons();
        return null;
      }
    }
    // "suspended" before the first gesture, "interrupted" on iOS after a call
    // or a trip to another app: ask again (the promise may be refused outside
    // a gesture, that is fine, the next gesture asks again)
    if (ctx.state !== "running" && ctx.resume) {
      var asked = ctx.resume();
      if (asked && asked.catch) asked.catch(function () {});
    }
    return ctx;
  }

  function envelope(gainNode, t0, peak, duration) {
    gainNode.gain.setValueAtTime(0.0001, t0);
    gainNode.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  }

  function tone(type, from, to, duration, peak) {
    var c = ensureContext();
    if (!c) return;
    var t0 = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + duration);
    envelope(gain, t0, peak, duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  function noise(filterType, from, to, duration, peak, q) {
    var c = ensureContext();
    if (!c) return;
    if (!noiseBuffer) {
      noiseBuffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    var t0 = c.currentTime;
    var source = c.createBufferSource();
    var filter = c.createBiquadFilter();
    var gain = c.createGain();
    source.buffer = noiseBuffer;
    filter.type = filterType;
    filter.Q.value = q || 1;
    filter.frequency.setValueAtTime(from, t0);
    if (to) filter.frequency.exponentialRampToValueAtTime(to, t0 + duration);
    envelope(gain, t0, peak, duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
    source.stop(t0 + duration + 0.03);
  }

  var RECIPES = {
    tick: function () { tone("sine", 1800, 0, 0.04, 0.05); },
    blip: function () { tone("triangle", 660, 990, 0.08, 0.16); },
    whoosh: function () { noise("bandpass", 400, 2400, 0.3, 0.3, 1.2); },
    swish: function () { noise("highpass", 1200, 3200, 0.15, 0.16, 0.8); },
    pop: function () { tone("sine", 220, 110, 0.06, 0.25); },
    unfold: function () {
      noise("bandpass", 300, 1600, 0.22, 0.2, 1.4);
      tone("sine", 520, 780, 0.16, 0.07);
    },
    flip: function () { noise("highpass", 2600, 5200, 0.06, 0.14, 0.7); },
    notch: function () { tone("square", 1400, 1100, 0.03, 0.025); }
  };

  Sound.play = function (name) {
    if (!Sound.enabled || !unlocked || !RECIPES[name]) return;
    if (name === "tick") {
      var now = performance.now();
      if (now - lastTick < 70) return; // never a machine-gun of ticks
      lastTick = now;
    }
    try {
      RECIPES[name]();
    } catch (e) {
      /* a failed sound must never break the page */
    }
  };

  function updateButtons() {
    var t = OU.i18n ? OU.i18n.t : function () { return ""; };
    document.querySelectorAll(".sound-toggle").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(Sound.enabled));
      var label = Sound.enabled ? t("sound.mute") : t("sound.unmute");
      if (label) btn.setAttribute("title", label);
      btn.disabled = !Sound.available;
    });
  }

  Sound.toggle = function () {
    if (!Sound.available) return;
    Sound.enabled = !Sound.enabled;
    OU.prefs.set("sound", Sound.enabled ? "on" : "off");
    updateButtons();
    if (Sound.enabled) Sound.play("blip");
  };

  // A gesture unlocks audio (browser autoplay rules: we follow them). iOS
  // Safari accepts only some gestures (touchend, click, keydown, not
  // touchstart) and older iOS needs a sound started inside the gesture, so
  // every gesture tries until the context runs, with a silent one-sample
  // buffer the first time.
  var primed = false;
  function unlock() {
    unlocked = true;
    if (ctx && ctx.state === "running") return;
    var c = ensureContext();
    if (!c || primed) return;
    primed = true;
    try {
      var src = c.createBufferSource();
      src.buffer = c.createBuffer(1, 1, 22050);
      src.connect(c.destination);
      src.start(0);
    } catch (e) {
      /* nothing to prime: the next real sound unlocks it */
    }
  }
  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(function (type) {
    window.addEventListener(type, unlock, { passive: true, capture: true });
  });

  function isInternalPageLink(el) {
    return el.tagName === "A" && !el.target && el.origin === window.location.origin && el.hash === "";
  }

  document.addEventListener("pointerover", function (event) {
    if (event.pointerType !== "mouse") return;
    var el = event.target.closest(INTERACTIVE);
    if (!el || (event.relatedTarget && el.contains(event.relatedTarget))) return;
    Sound.play("tick");
  });

  document.addEventListener("click", function (event) {
    var toggle = event.target.closest(".sound-toggle");
    if (toggle) {
      Sound.toggle();
      return;
    }
    var el = event.target.closest(INTERACTIVE);
    // Language buttons get "whoosh", page links "swish", the menu button its own sounds.
    if (!el || el.hasAttribute("data-lang") || el.hasAttribute("data-sfx") || el.classList.contains("menu-toggle") || isInternalPageLink(el)) return;
    Sound.play("blip");
  });

  document.addEventListener("ou:langchange", function (event) {
    updateButtons();
    if (!event.detail.initial) Sound.play("whoosh");
  });

  updateButtons();
})();
