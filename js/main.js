/*
 * main.js: navigation and the contact form.
 *   Nav: mobile menu (Esc, backdrop, focus return), blurred header on scroll,
 *        a short fade + "swish" before moving to another page (FR-02).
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

  // Header gets a blurred background once the page is scrolled.
  var scrolledTicking = false;
  function onScroll() {
    if (scrolledTicking || !header) return;
    scrolledTicking = true;
    window.requestAnimationFrame(function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
      scrolledTicking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Leaving the page: short fade into darkness + "swish", then navigate.
  document.addEventListener("click", function (event) {
    var link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target || link.hasAttribute("download") || link.origin !== window.location.origin) return;
    if (link.pathname === window.location.pathname) return; // same page or an anchor on it
    play("swish");
    if (OU.reducedMotion) return;
    event.preventDefault();
    root.classList.add("is-leaving");
    window.setTimeout(function () {
      window.location.href = link.href;
    }, 170);
  });
  window.addEventListener("pageshow", function () {
    root.classList.remove("is-leaving"); // coming back through the browser cache
  });

  // Education on phones: only the first subject group starts open.
  if (window.innerWidth < 768) {
    document.querySelectorAll(".subject-group").forEach(function (group, index) {
      if (index > 0) group.open = false;
    });
  }

  /* --------------------------------------------------------- ContactForm */
  var form = document.getElementById("contact-form");
  if (!form) {
    document.addEventListener("ou:langchange", updateToggleLabel);
    return;
  }

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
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
    updateToggleLabel();
    if (currentErrors.length) render(currentErrors); // messages follow the new language
    if (status.textContent) status.textContent = t("form.ok");
  });
})();
