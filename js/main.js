/*
 * main.js: navigation and the contact form.
 *   Nav: mobile menu (Esc, backdrop, focus return). A link to another page
 *        opens its frames in this document once frames.js has brought them
 *        in (D-14); before that, a "swish" and an ordinary page load (FR-02).
 *   ContactForm: client-side validation with messages in the current
 *        language, then a mailto: draft; nothing is stored or sent (FR-10).
 */
(function () {
  "use strict";

  var OU = (window.OU = window.OU || {});
  var t = function (key, vars) {
    return OU.i18n ? OU.i18n.t(key, vars) : "";
  };
  var play = function (name) {
    if (OU.sound) OU.sound.play(name);
  };
  var root = document.documentElement;

  /* ------------------------------------------------------------------ Nav */
  var Nav = (OU.nav = {});
  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".menu-toggle");
  var panel = document.getElementById("site-nav");
  var backdrop = document.createElement("div");
  backdrop.className = "nav-backdrop";
  backdrop.setAttribute("aria-hidden", "true");
  if (header) header.insertAdjacentElement("afterend", backdrop);

  function isOpen() {
    return !!header && header.classList.contains("is-open");
  }

  function updateToggleLabel() {
    if (!toggle) return;
    var label = isOpen() ? t("menu.close") : t("menu.open");
    if (label) toggle.setAttribute("aria-label", label);
  }

  Nav.open = function () {
    if (!header || isOpen()) return;
    header.classList.add("is-open");
    root.classList.add("menu-open");
    toggle.setAttribute("aria-expanded", "true");
    updateToggleLabel();
    play("blip");
    var first = panel.querySelector("a, button");
    if (first) first.focus();
  };

  Nav.close = function (returnFocus) {
    if (!isOpen()) return;
    header.classList.remove("is-open");
    root.classList.remove("menu-open");
    toggle.setAttribute("aria-expanded", "false");
    updateToggleLabel();
    play("pop");
    if (returnFocus) toggle.focus();
  };

  if (toggle && panel) {
    toggle.addEventListener("click", function () {
      if (isOpen()) Nav.close(true);
      else Nav.open();
    });
    backdrop.addEventListener("click", function () {
      Nav.close(true);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen()) Nav.close(true);
      // Keep Tab inside the open menu (panel + toggle button).
      if (event.key === "Tab" && isOpen()) {
        var items = Array.prototype.slice.call(panel.querySelectorAll("a, button")).concat(toggle);
        var first = items[0];
        var last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
    panel.addEventListener("click", function (event) {
      if (event.target.closest(".site-nav__list a")) Nav.close(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1200) Nav.close(false);
    });
  }

  // Another page of the site. Its frames are already here (frames.js, D-14):
  // walk there inside this document, no page load. Otherwise "swish", then
  // navigate: with cross-document view transitions the browser slides the
  // pages (D-13); without them a short fade into darkness first.
  document.addEventListener("click", function (event) {
    var link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target || link.hasAttribute("download") || link.origin !== window.location.origin) return;
    if (link.pathname === window.location.pathname) return; // same page or an anchor on it
    if (root.classList.contains("is-dragging")) return;
    if (OU.frames && OU.frames.open && OU.frames.open(link)) {
      event.preventDefault();
      Nav.close(false);
      return;
    }
    play("swish");
    if (OU.reducedMotion) return;
    event.preventDefault();
    if (!OU.crossFade) root.classList.add("is-leaving");
    window.setTimeout(function () {
      window.location.href = link.href;
    }, OU.crossFade ? 90 : 170);
  });

  /* ----------------------------------------------- Pages rendered ahead (D-13)
   * The page one step away is rendered in the background (Speculation Rules,
   * Chromium): on the last frame the next page, on the first frame the
   * previous one, so the step opens at once, already built. Only then: a page
   * rendering in the background shares the processor with this one, and its
   * own entrance would compete with our animations. Menu links are rendered
   * when the pointer rests on them. Browsers without speculation rules only
   * download the page (rel=prefetch). A changed language or sound setting
   * throws the rendered pages away and renders them again, so a page never
   * opens with an old choice. Not on "save data" connections, not in light
   * mode (D-15). */
  (function ahead() {
    if (!OU.frames || !OU.frames.neighbours) return;
    if (OU.lite) return; // light mode (D-15): a phone does not render pages in the background
    var conn = navigator.connection;
    if (conn && conn.saveData) return;
    var rules = null;
    var timer = 0;
    var started = false;
    var key = null;
    var fetched = {};
    var canSpeculate = !!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules"));
    function urls() {
      return OU.frames.neighbours().map(function (href) {
        return new URL(href, window.location.href).href;
      });
    }
    function insert() {
      var list = urls();
      if (list.join(" ") === key) return; // the same pages: keep what is rendered
      key = list.join(" ");
      if (canSpeculate) {
        if (rules) rules.remove();
        var prerender = [{ source: "document", where: { selector_matches: ".site-nav__list a[data-frames], .preview__link" }, eagerness: "moderate" }];
        if (list.length) prerender.unshift({ source: "list", urls: list, eagerness: "immediate" });
        rules = document.createElement("script");
        rules.type = "speculationrules";
        rules.textContent = JSON.stringify({ prerender: prerender });
        document.head.appendChild(rules);
        return;
      }
      list.forEach(function (href) {
        href = href.split("#")[0];
        if (fetched[href]) return;
        fetched[href] = true;
        var link = document.createElement("link");
        link.rel = "prefetch";
        link.href = href;
        document.head.appendChild(link);
      });
    }
    function later(delay) {
      window.clearTimeout(timer);
      timer = window.setTimeout(insert, delay);
    }
    function begin() {
      started = true;
      // after this page's own entrance, so the two do not compete
      if (document.readyState === "complete") later(1200);
      else window.addEventListener("load", function () { later(1200); }, { once: true });
    }
    // a new frame may be the first or the last one: render its neighbour
    // once the frame has come in (the frame change takes about half a second)
    document.addEventListener("ou:frame", function () {
      if (started) later(700);
    });
    if (document.prerendering) document.addEventListener("prerenderingchange", begin, { once: true });
    else begin();
    // all pages are in this document now (frames.js, D-14): nothing to render ahead
    document.addEventListener("ou:merged", function () {
      started = false;
      window.clearTimeout(timer);
      if (rules) rules.remove();
      rules = null;
    });
    document.addEventListener("ou:prefchange", function () {
      if (!rules || !started) return;
      rules.remove(); // the browser drops the old renders first...
      rules = null;
      key = null;
      later(400); // ...then renders them again with the new choice
    });
  })();
  window.addEventListener("pageshow", function () {
    root.classList.remove("is-leaving", "leave-next", "leave-prev"); // coming back through the browser cache
  });

  /* --------------------------------------------------------- ContactForm */
  document.addEventListener("ou:langchange", updateToggleLabel);

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Set up once per form: the page's own, or the one frames.js adds later
  // with the other pages' frames (D-14).
  function contactForm(form) {
    if (form.hasAttribute("data-ui")) return;
    form.setAttribute("data-ui", "");
    var fields = {
      name: form.elements.name,
      email: form.elements.email,
      message: form.elements.message
    };
    var summary = document.getElementById("form-summary");
    var status = form.querySelector(".form-status");
    var currentErrors = [];
    var submittedOnce = false;
    form.noValidate = true; // our own messages replace the browser's (still used without JS)

    function validate() {
      var errors = [];
      var name = fields.name.value.trim();
      var email = fields.email.value.trim();
      var message = fields.message.value.trim();
      if (!name) errors.push({ field: "name", key: "form.err.required" });
      else if (name.length > 80) errors.push({ field: "name", key: "form.err.namelen" });
      if (!email) errors.push({ field: "email", key: "form.err.required" });
      else if (!EMAIL_RE.test(email)) errors.push({ field: "email", key: "form.err.email" });
      if (!message) errors.push({ field: "message", key: "form.err.required" });
      else if (message.length < 10 || message.length > 2000) errors.push({ field: "message", key: "form.err.msglen" });
      return errors;
    }

    function errorBox(name) {
      return document.getElementById("f-" + name + "-err");
    }

    function render(errors) {
      Object.keys(fields).forEach(function (name) {
        var error = errors.filter(function (e) {
          return e.field === name;
        })[0];
        var box = errorBox(name);
        if (error) {
          // Fallback to the browser's own message if the dictionary is unavailable.
          box.textContent = t(error.key) || fields[name].validationMessage || "!";
          box.hidden = false;
          fields[name].setAttribute("aria-invalid", "true");
        } else {
          box.textContent = "";
          box.hidden = true;
          fields[name].removeAttribute("aria-invalid");
        }
      });
      if (errors.length) {
        summary.textContent = t("form.err.summary");
        summary.hidden = !summary.textContent;
      } else {
        summary.textContent = "";
        summary.hidden = true;
      }
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      submittedOnce = true;
      status.textContent = "";
      currentErrors = validate();
      render(currentErrors);
      if (currentErrors.length) {
        fields[currentErrors[0].field].focus();
        return;
      }
      var name = fields.name.value.trim();
      var email = fields.email.value.trim();
      var subject = t("form.subject", { name: name }) || "Message from " + name;
      var body = fields.message.value.trim() + "\n\n" + name + " <" + email + ">";
      var to = form.getAttribute("data-to");
      window.location.href =
        "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      status.textContent = t("form.ok");
    });

    // After the first attempt, errors update live as the visitor fixes them.
    form.addEventListener("input", function () {
      if (!submittedOnce) return;
      currentErrors = validate();
      render(currentErrors);
    });

    document.addEventListener("ou:langchange", function () {
      if (currentErrors.length) render(currentErrors); // messages follow the new language
      if (status.textContent) status.textContent = t("form.ok");
    });
  }

  OU.contactForm = function (scope) {
    var form = scope.querySelector("#contact-form");
    if (form) contactForm(form);
  };
  OU.contactForm(document);
})();
