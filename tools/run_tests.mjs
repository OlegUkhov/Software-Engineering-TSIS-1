// Automated browser tests for docs/07-test-report.md (phase 4).
// No dependencies: Node.js 22+ (global fetch and WebSocket) and a Chromium
// browser driven through the Chrome DevTools Protocol.
//
//   python -m http.server 8000            (in the repository root)
//   node tools/run_tests.mjs              (defaults below)
//
// Environment: BASE (default http://localhost:8000), CHROME (browser path),
// PORT (debugging port, default 9333), ONLY (comma list of test ids),
// EXTERNAL=1 to also request every external link (T-07).
// Results: printed, and written to .tmp/test-results.json.

import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE || "http://localhost:8000";
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = +(process.env.PORT || 9333);
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;
const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const PROFILE = join(ROOT, ".tmp", "test-profile");
const PAGES = ["index.html", "education.html", "projects.html", "activities.html", "plans-contact.html"];
const LANGS = ["kk", "ru", "en"];
const dict = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(readFileSync(join(ROOT, "i18n", l + ".json"), "utf8"))]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------------------------------------ CDP plumbing */
let ws;
let msgId = 0;
const waiting = new Map();
const listeners = [];
const consoleLog = [];
const failedRequests = [];

async function startBrowser() {
  rmSync(PROFILE, { recursive: true, force: true });
  mkdirSync(PROFILE, { recursive: true });
  const proc = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=" + PORT, "--user-data-dir=" + PROFILE, "about:blank"], { stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((r) => (ws.onopen = r));
        ws.onmessage = (m) => {
          const msg = JSON.parse(m.data);
          if (msg.id && waiting.has(msg.id)) {
            waiting.get(msg.id)(msg);
            waiting.delete(msg.id);
          } else if (msg.method) listeners.forEach((fn) => fn(msg));
        };
        return proc;
      }
    } catch (e) {
      /* not up yet */
    }
    await sleep(200);
  }
  throw new Error("browser did not start: " + CHROME);
}

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    // no browser call may hang the run (a hung call fails its test instead)
    const timer = setTimeout(() => {
      waiting.delete(id);
      reject(new Error(method + ": no answer in 30 s"));
    }, 30000);
    waiting.set(id, (msg) => {
      clearTimeout(timer);
      msg.error ? reject(new Error(method + ": " + msg.error.message)) : resolve(msg.result);
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function js(expression) {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error("page script: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
}

let currentUrl = "";
async function open(path, { merge = false, wait = 900 } = {}) {
  currentUrl = BASE + "/" + path;
  const loaded = new Promise((r) => {
    const fn = (m) => {
      if (m.method === "Page.loadEventFired") {
        listeners.splice(listeners.indexOf(fn), 1);
        r();
      }
    };
    listeners.push(fn);
  });
  await send("Page.navigate", { url: currentUrl });
  const ok = await Promise.race([loaded.then(() => true), sleep(20000).then(() => false)]);
  if (!ok) throw new Error("no load event in 20 s: " + currentUrl);
  await sleep(wait);
  if (merge) await waitFor("document.querySelectorAll('#main > .frame').length === 20", 8000);
}

async function waitFor(expression, timeout = 4000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await js(expression)) return true;
    await sleep(100);
  }
  return false;
}

async function viewport(width, height, { mobile = false, reduced = true } = {}) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: mobile });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }] });
}

async function key(k, code, keyCode, shift = false) {
  const base = { key: k, code, windowsVirtualKeyCode: keyCode, modifiers: shift ? 8 : 0 };
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...base });
  await send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
}
// a trusted mouse click in the middle of an element (user activation)
async function realClick(selector) {
  const box = await js(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
    await send("Input.dispatchMouseEvent", { type, x: box.x, y: box.y, button: "left", clickCount: 1 });
  }
}
const TAB = () => key("Tab", "Tab", 9);
const RIGHT = () => key("ArrowRight", "ArrowRight", 39);
const ESC = () => key("Escape", "Escape", 27);

async function clearStorage() {
  await js("try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} true");
}

/* ------------------------------------------------------------- reporting */
const results = [];
let current;
function check(ok, what, detail = "") {
  current.checks.push({ ok: !!ok, what, detail: typeof detail === "string" ? detail : JSON.stringify(detail) });
}
async function test(id, title, fn) {
  if (ONLY && !ONLY.includes(id)) return;
  current = { id, title, checks: [], error: null };
  const errorsBefore = consoleLog.length;
  try {
    await fn();
  } catch (e) {
    current.error = String(e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : e);
  }
  current.consoleErrors = consoleLog.slice(errorsBefore);
  current.pass = !current.error && current.checks.every((c) => c.ok);
  results.push(current);
  const failed = current.checks.filter((c) => !c.ok);
  console.log(`${current.pass ? "PASS" : "FAIL"} ${id} ${title} (${current.checks.length} checks${failed.length ? ", " + failed.length + " failed" : ""})`);
  failed.slice(0, 8).forEach((c) => console.log("     x " + c.what + (c.detail ? " :: " + c.detail : "")));
  if (current.error) console.log("     ! " + current.error);
}

/* ================================================================= tests */
async function main() {
  const proc = await startBrowser();
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Log.enable");
  listeners.push((m) => {
    if (m.method === "Runtime.exceptionThrown") consoleLog.push({ type: "exception", text: m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text, url: currentUrl });
    if (m.method === "Runtime.consoleAPICalled" && (m.params.type === "error" || m.params.type === "warning"))
      consoleLog.push({ type: m.params.type, text: m.params.args.map((a) => a.value ?? a.description).join(" "), url: currentUrl });
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") consoleLog.push({ type: "log", text: m.params.entry.text, url: currentUrl });
    if (m.method === "Network.responseReceived" && m.params.response.status >= 400 && !/favicon\.ico$/.test(m.params.response.url))
      failedRequests.push({ url: m.params.response.url, status: m.params.response.status, page: currentUrl });
  });

  await viewport(1440, 900);

  /* T-01 Navigation */
  await test("T-01", "Navigation between the five pages", async () => {
    await open("index.html");
    await clearStorage();
    for (const page of PAGES) {
      await open(page);
      const r = await js(`(() => {
        const links = [...document.querySelectorAll('.site-nav__list a')];
        return { hrefs: links.map(a => a.getAttribute('href')), current: links.filter(a => a.getAttribute('aria-current') === 'page').map(a => a.getAttribute('href')), h1: [...document.querySelectorAll('h1')].filter(h => !h.closest('[aria-hidden="true"]')).length, title: document.title };
      })()`);
      check(r.hrefs.join() === PAGES.join(), page + ": menu has the five pages in order", r.hrefs);
      check(r.current.length === 1 && r.current[0] === page, page + ": current page marked with aria-current", r.current);
      check(r.h1 === 1, page + ": one exposed h1", r.h1);
    }
    // inside the merged deck: menu links change the chapter, address and title
    await open("index.html", { merge: true });
    for (const page of PAGES.slice(1).concat(["index.html"])) {
      await js(`document.querySelector('.site-nav__list a[href="${page}"]').click(); true`);
      await sleep(300);
      const r = await js(`({ path: location.pathname, current: document.querySelector('.site-nav__list a[aria-current="page"]').getAttribute('href'), title: document.title, active: document.querySelector('#main > .frame.is-active').getAttribute('data-chapter') })`);
      check(r.path === "/" + page && r.current === page && +r.active === PAGES.indexOf(page), "merged deck: menu link to " + page, r);
    }
    // Home preview cards reach the other four sections in one click
    const previews = await js(`[...document.querySelectorAll('.preview__link')].map(a => a.getAttribute('href'))`);
    check(PAGES.slice(1).every((p) => previews.some((h) => h.startsWith(p))), "Home preview cards link to the four other sections", previews);
    // Back button returns to the previous chapter
    await js(`document.querySelector('.site-nav__list a[href="projects.html"]').click(); true`);
    await sleep(300);
    await js(`history.back(); true`);
    await sleep(500);
    const back = await js(`({ path: location.pathname, chapter: document.querySelector('#main > .frame.is-active').getAttribute('data-chapter') })`);
    check(back.path === "/index.html" && back.chapter === "0", "Back after a chapter change returns to the previous chapter", back);
    // the whole route can be walked with the arrow key: 20 frames
    await open("index.html");
    const seen = [];
    for (let i = 0; i < 22; i++) {
      seen.push(await js(`location.pathname + location.hash`));
      await RIGHT();
      await sleep(i === 1 ? 2200 : 250); // the last Home frame may leave the page before the merge
    }
    const unique = [...new Set(seen)];
    check(unique.length === 20, "arrow key walks the whole route (20 distinct frames)", unique.length + ": " + unique.join(" "));
    // without JavaScript the menu is made of ordinary links
    const plain = PAGES.every((p) => readFileSync(join(ROOT, p), "utf8").includes(`<a href="${PAGES[0]}"`));
    check(plain, "menu works without JS (plain href links in the HTML)");
  });

  /* T-02 Language switch on every page, remembered */
  await test("T-02", "Language switch on every page, choice remembered", async () => {
    await open("index.html");
    await clearStorage();
    for (const page of PAGES) {
      await open(page);
      for (const lang of ["kk", "ru", "en"]) {
        await js(`document.querySelector('[data-lang="${lang}"]').click(); true`);
        await waitFor(`document.documentElement.lang === '${lang}'`);
        const r = await js(`({ lang: document.documentElement.lang, h1: (document.querySelector('h1 .sr-only') || document.querySelector('h1')).textContent.trim(), key: document.querySelector('h1 [data-i18n], h1[data-i18n]').getAttribute('data-i18n'), pressed: document.querySelector('[data-lang="${lang}"]').getAttribute('aria-pressed'), stored: localStorage.getItem('ou.lang'), y: scrollY })`);
        check(r.lang === lang && r.h1 === dict[lang][r.key] && r.pressed === "true" && r.stored === lang, `${page}: switch to ${lang}`, r);
      }
      await js(`document.querySelector('[data-lang="kk"]').click(); true`);
      await waitFor(`document.documentElement.lang === 'kk'`);
    }
    // reload and a new page keep Kazakh
    await open("education.html");
    check((await js("document.documentElement.lang")) === "kk", "reload of another page opens in kk");
    await send("Page.reload");
    await sleep(1200);
    check((await js("document.documentElement.lang")) === "kk", "page reload keeps kk");
    // the current frame is kept when the language changes (no scroll position on frames)
    await open("activities.html");
    await RIGHT();
    await RIGHT();
    await sleep(300);
    const before = await js(`location.hash`);
    await js(`document.querySelector('[data-lang="en"]').click(); true`);
    await waitFor(`document.documentElement.lang === 'en'`);
    const after = await js(`location.hash`);
    check(before && before === after, "language change keeps the current frame", { before, after });
    await clearStorage();
  });

  /* T-03 Language completeness */
  await test("T-03", "Language completeness: no empty or raw keys", async () => {
    for (const lang of LANGS) {
      await open(`index.html?lang=${lang}`, { merge: true });
      const r = await js(`(() => {
        const D = ${JSON.stringify(dict[lang])};
        const empty = [], raw = [], missing = [];
        document.querySelectorAll('[data-i18n]').forEach(el => {
          const k = el.getAttribute('data-i18n');
          const txt = el.textContent.trim();
          if (!txt) empty.push(k);
          if (txt === k) raw.push(k);
        });
        document.querySelectorAll('[data-i18n-attr]').forEach(el => {
          el.getAttribute('data-i18n-attr').split(';').forEach(p => {
            const [a, k] = p.split(':').map(s => s.trim());
            if (a && el.getAttribute(a) !== D[k]) missing.push(a + ':' + k);
          });
        });
        const imgs = [...document.querySelectorAll('img')].filter(i => !i.alt && i.getAttribute('alt') !== '' ).map(i => i.src);
        return { count: document.querySelectorAll('[data-i18n]').length, empty, raw, missing, imgs, lang: document.documentElement.lang };
      })()`);
      check(r.lang === lang, `${lang}: page language`, r.lang);
      check(r.count > 200 && !r.empty.length && !r.raw.length, `${lang}: ${r.count} translated elements, none empty or raw`, { empty: r.empty, raw: r.raw });
      check(!r.missing.length, `${lang}: every translated attribute (alt, aria-label, title, content) equals the ${lang} dictionary`, r.missing);
      // the visible text of the other languages must not leak in: compare with the ru dictionary
      if (lang !== "ru") {
        const ruLeak = await js(`(() => {
          const ru = ${JSON.stringify(Object.fromEntries(Object.entries(dict.ru).filter(([k, v]) => v !== dict[lang][k] && v.length > 12)))};
          return [...document.querySelectorAll('[data-i18n]')].filter(el => ru[el.getAttribute('data-i18n')] === el.textContent.trim()).map(el => el.getAttribute('data-i18n'));
        })()`);
        check(!ruLeak.length, `${lang}: no Russian fallback left after the switch`, ruLeak);
      }
    }
  });

  /* T-04 / T-05 / T-06 Responsive */
  const sizes = [
    ["T-04", 360, 740, true],
    ["T-05", 768, 1024, true],
    ["T-06", 1440, 900, false]
  ];
  for (const [id, w, h, mobile] of sizes) {
    await test(id, `Responsive ${w}x${h}: every frame fits, no horizontal scroll`, async () => {
      await viewport(w, h, { mobile });
      for (const lang of LANGS) {
        // page by page: phones (light mode, D-15) have no merged deck
        const rows = [];
        for (const [p, page] of PAGES.entries()) {
          await open(`${page}?lang=${lang}`);
          const count = await js(`document.querySelectorAll('#main > .frame[data-chapter="${p}"]').length`);
          for (let i = 0; i < count; i++) {
          rows.push(await js(`(() => {
            const f = document.querySelector('#main > .frame.is-active');
            const inner = f.querySelector('.frame__inner');
            const vw = document.documentElement.clientWidth;
            const wide = [...f.querySelectorAll('h1,h2,h3,p,li,a,button,label,input,textarea')].filter(e => {
              if (e.closest('[aria-hidden="true"], .sr-only, [hidden]')) return false;
              const r = e.getBoundingClientRect();
              return r.width && (r.right > vw + 1 || r.left < -1);
            }).map(e => e.tagName + '.' + e.className.toString().split(' ')[0] + ' ' + Math.round(e.getBoundingClientRect().right));
            return { id: f.id, overflow: f.classList.contains('is-overflowing'), fit: parseFloat(inner.style.getPropertyValue('--fit') || '1'), docW: document.documentElement.scrollWidth, vw, wide };
          })()`));
          if (i < count - 1) await js(`window.OU.frames.go(1, 'key'); true`);
          await sleep(150);
          }
        }
        const bad = rows.filter((r) => r.overflow || r.fit < 0.84 || r.docW > r.vw || r.wide.length);
        const minFit = Math.min(...rows.map((r) => r.fit));
        check(rows.length === 20 && !bad.length, `${lang}: 20 frames fit (smallest scale ${minFit.toFixed(3)}), page width = viewport`, bad);
      }
      if (w < 1200) {
        // menu button, Esc, close on selection
        await open("education.html?lang=ru");
        const toggle = await js(`getComputedStyle(document.querySelector('.menu-toggle')).display !== 'none'`);
        check(toggle, "menu button is shown below 1200 px");
        await js(`document.querySelector('.menu-toggle').click(); true`);
        await sleep(200);
        const opened = await js(`({ open: document.querySelector('.site-header').classList.contains('is-open'), expanded: document.querySelector('.menu-toggle').getAttribute('aria-expanded'), links: [...document.querySelectorAll('.site-nav__list a')].filter(a => a.getBoundingClientRect().height > 0).length, langs: [...document.querySelectorAll('.site-nav [data-lang]')].filter(b => b.getBoundingClientRect().height > 0).length, focus: document.activeElement.tagName })`);
        check(opened.open && opened.expanded === "true" && opened.links === 5 && opened.langs === 3, "menu opens with five links and the language selector", opened);
        await ESC();
        await sleep(200);
        const closed = await js(`({ open: document.querySelector('.site-header').classList.contains('is-open'), focus: document.activeElement.className })`);
        check(!closed.open && /menu-toggle/.test(closed.focus), "Esc closes the menu and returns focus to the button", closed);
        await js(`document.querySelector('.menu-toggle').click(); true`);
        await sleep(200);
        await js(`document.querySelector('.site-nav__list a[href="projects.html"]').click(); true`);
        await sleep(1500);
        check(!(await js(`document.querySelector('.site-header').classList.contains('is-open')`)), "menu closes after a link is chosen");
        const targets = await js(`[...document.querySelectorAll('.menu-toggle, .frame-hud__btn, .lang-switch__btn, .sound-toggle')].map(b => { const r = b.getBoundingClientRect(); return [b.className.split(' ')[0], Math.round(r.width), Math.round(r.height)]; }).filter(r => r[1] && (r[1] < 44 || r[2] < 44))`);
        check(!targets.length, "touch targets of visible controls at least 44x44 px", targets);
      } else {
        await open("education.html?lang=ru");
        const r = await js(`(() => { const p = [...document.querySelectorAll('#main > .frame.is-active p')].find(p => p.getBoundingClientRect().width); return { width: Math.round(p.getBoundingClientRect().width), ch: parseFloat(getComputedStyle(p).fontSize) }; })()`);
        check(r.width / (r.ch * 0.5) <= 160, "text column is limited on a wide screen", r);
      }
    });
  }
  await viewport(1440, 900);

  /* T-07 Links */
  await test("T-07", "Internal and external links", async () => {
    const files = new Set(readdirSync(ROOT));
    const html = PAGES.concat(["404.html"]).map((p) => [p, readFileSync(join(ROOT, p), "utf8")]);
    const external = new Set();
    for (const [page, src] of html) {
      for (const m of src.matchAll(/<a\b[^>]*>/g)) {
        const tag = m[0];
        const href = (tag.match(/href="([^"]*)"/) || [])[1];
        if (!href) continue;
        if (/^https?:/.test(href)) {
          external.add(href);
          check(/target="_blank"/.test(tag) && /rel="noopener noreferrer"/.test(tag), `${page}: external ${href} opens in a new tab with rel=noopener noreferrer`);
        } else if (!/^(mailto:|#)/.test(href)) {
          const file = href.replace(/^\//, "").split("#")[0];
          check(files.has(file), `${page}: internal ${href} exists`);
          const hash = href.split("#")[1];
          if (hash && hash !== "last") check(html.some(([p, s]) => p === file && s.includes(`id="${hash}"`)), `${page}: anchor ${href} exists`);
        }
      }
    }
    // links built by the card viewer (works on the hobbies page)
    await open("activities.html");
    const viewerLinks = await js(`[...document.querySelectorAll('[data-href], [data-link]')].map(e => e.getAttribute('data-href') || e.getAttribute('data-link'))`);
    const fromJs = await js(`(() => { const s = new Set(); document.querySelectorAll('a[href^="http"]').forEach(a => s.add(a.href)); return [...s]; })()`);
    viewerLinks.concat(fromJs).forEach((u) => u && /^https?:/.test(u) && external.add(u));
    // open one card in the viewer and check its link
    const opened = await js(`(() => { const c = document.querySelector('#main .frame.is-active [data-work], #main [data-work]'); return !!c; })()`);
    check(opened, "work cards present on the hobbies page");
    const allUrls = [...external];
    current.external = allUrls;
    if (process.env.EXTERNAL === "1") {
      const bad = [];
      for (const u of allUrls) {
        let status = 0;
        try {
          const r = await fetch(u, { method: "GET", redirect: "follow", headers: { "User-Agent": "Mozilla/5.0 (link checker)" } });
          status = r.status;
        } catch (e) {
          status = String(e.message);
        }
        if (!(status >= 200 && status < 400)) bad.push([u, status]);
      }
      check(!bad.length, `${allUrls.length} external URLs answer 2xx/3xx`, bad);
    }
  });

  /* T-08 Contact form */
  await test("T-08", "Contact form validation in three languages", async () => {
    let mailto = null;
    const onNav = (m) => {
      if (m.method === "Page.frameRequestedNavigation" && /^mailto:/.test(m.params.url)) mailto = m.params.url;
    };
    listeners.push(onNav);
    for (const lang of LANGS) {
      mailto = null;
      await open(`plans-contact.html?lang=${lang}#write`);
      await sleep(300);
      await js(`document.querySelector('#contact-form button[type=submit]').click(); true`);
      await sleep(200);
      const empty = await js(`({ errors: ['name','email','message'].map(n => document.getElementById('f-' + n + '-err').textContent), invalid: ['f-name','f-email','f-message'].map(id => document.getElementById(id).getAttribute('aria-invalid')), focus: document.activeElement.id, summary: document.getElementById('form-summary').textContent })`);
      const req = dict[lang]["form.err.required"];
      check(empty.errors.every((e) => e === req) && empty.invalid.every((v) => v === "true") && empty.focus === "f-name" && empty.summary === dict[lang]["form.err.summary"], `${lang}: empty form shows three "required" errors, focus on the first field`, empty);
      check(mailto === null, `${lang}: nothing opened for an invalid form`);
      await js(`(() => { const f = document.getElementById('contact-form'); f.name.value = 'Test'; f.email.value = 'abc@'; f.message.value = 'Hello, this is a test.'; f.querySelector('button[type=submit]').click(); return true; })()`);
      await sleep(200);
      const email = await js(`({ err: document.getElementById('f-email-err').textContent, focus: document.activeElement.id, nameErr: document.getElementById('f-name-err').hidden })`);
      check(email.err === dict[lang]["form.err.email"] && email.focus === "f-email" && email.nameErr, `${lang}: "abc@" gives the invalid-email message`, email);
      await js(`(() => { const f = document.getElementById('contact-form'); f.message.value = 'short'; f.email.value = 'a@b.co'; f.querySelector('button[type=submit]').click(); return true; })()`);
      await sleep(150);
      check((await js(`document.getElementById('f-message-err').textContent`)) === dict[lang]["form.err.msglen"], `${lang}: a 5-character message gives the length message`);
      // messages follow a language change
      const other = lang === "en" ? "kk" : "en";
      await js(`document.querySelector('[data-lang="${other}"]').click(); true`);
      await waitFor(`document.documentElement.lang === '${other}'`);
      check((await js(`document.getElementById('f-message-err').textContent`)) === dict[other]["form.err.msglen"], `${lang}: shown error switches to ${other} with the page`);
      await js(`document.querySelector('[data-lang="${lang}"]').click(); true`);
      await waitFor(`document.documentElement.lang === '${lang}'`);
      // valid form: a mailto draft, and no request to any server
      const requestsBefore = [];
      const onReq = (m) => {
        if (m.method === "Network.requestWillBeSent") requestsBefore.push({ url: m.params.request.url, method: m.params.request.method, data: !!m.params.request.hasPostData });
      };
      listeners.push(onReq);
      mailto = null;
      await js(`(() => { const f = document.getElementById('contact-form'); f.name.value = 'Тест <b>x</b>'; f.email.value = 'visitor@example.com'; f.message.value = 'Сәлем! Hello & test: <script>1</script>'; return true; })()`);
      await realClick('#contact-form button[type=submit]'); // a real gesture: browsers open mailto: only from one
      await sleep(500);
      listeners.splice(listeners.indexOf(onReq), 1);
      const ok = await js(`({ status: document.querySelector('.form-status').textContent, bTags: document.querySelectorAll('#contact-form b, #contact-form script').length })`);
      check(mailto && mailto.startsWith("mailto:oleguh123@gmail.com?subject=") && decodeURIComponent(mailto).includes("Сәлем! Hello & test: <script>1</script>"), `${lang}: valid form opens a mailto draft with the message`, mailto || "no navigation");
      check(ok.status === dict[lang]["form.ok"], `${lang}: confirmation shown in ${lang}`, ok.status);
      check(ok.bTags === 0, `${lang}: input with HTML is not rendered as HTML`);
      const leaks = requestsBefore.filter((r) => !r.url.startsWith("mailto:") && (r.method !== "GET" || r.data || /visitor|example\.com|%D0%A2%D0%B5%D1%81%D1%82/i.test(r.url)));
      check(!leaks.length, `${lang}: the form data is not sent anywhere (only the mailto: draft)`, { leaks, all: requestsBefore.map((r) => r.method + " " + r.url.slice(0, 60)) });
    }
    listeners.splice(listeners.indexOf(onNav), 1);
  });

  /* T-09 Accessibility */
  await test("T-09", "Accessibility basics", async () => {
    for (const page of PAGES.concat(["404.html"])) {
      await open(page);
      const r = await js(`(() => {
        const imgs = [...document.querySelectorAll('img')].map(i => [i.getAttribute('src'), i.getAttribute('alt')]);
        const heads = [...document.querySelectorAll('#main > .frame.is-active h1, #main > .frame.is-active h2, #main > .frame.is-active h3, main h1')].map(h => +h.tagName[1]);
        const svgs = [...document.querySelectorAll('svg')].filter(s => s.getAttribute('aria-hidden') !== 'true' && !s.closest('[aria-hidden="true"]') && !s.getAttribute('role') && !s.getAttribute('aria-label')).length;
        const landmarks = ['header','nav','main','footer'].every(t => document.querySelector(t));
        const buttons = [...document.querySelectorAll('button')].filter(b => !b.closest('[aria-hidden="true"]') && !(b.getAttribute('aria-label') || b.textContent.trim() || b.title)).length;
        return { lang: document.documentElement.lang, imgs, heads, svgs, landmarks, buttons, skip: document.querySelector('a.skip-link')?.getAttribute('href') };
      })()`);
      check(r.imgs.every(([, alt]) => alt !== null), `${page}: every img has alt`, r.imgs);
      check(r.landmarks && r.lang && r.skip === "#main", `${page}: landmarks, lang and skip link`, r);
      check(!r.svgs, `${page}: inline SVGs are hidden from assistive technology or labelled`, r.svgs);
      check(!r.buttons, `${page}: every button has an accessible name`, r.buttons);
      // first Tab goes to the skip link, and focus is visible
      await js(`document.activeElement && document.activeElement.blur(); window.focus(); true`);
      await TAB();
      const f = await js(`(() => { const e = document.activeElement; const s = getComputedStyle(e); return { cls: e.className, outline: s.outlineStyle + ' ' + s.outlineWidth, shadow: s.boxShadow, visible: e.getBoundingClientRect().top >= 0 }; })()`);
      check(/skip-link/.test(f.cls) && f.visible && (f.outline !== "none 0px" || f.shadow !== "none"), `${page}: first Tab reaches the visible skip link`, f);
    }
    // keyboard path through the header: every control gets a visible focus style
    await open("index.html");
    const stops = [];
    for (let i = 0; i < 16; i++) {
      await TAB();
      stops.push(await js(`(() => { const e = document.activeElement; const s = getComputedStyle(e); return [e.tagName + '.' + (e.className.baseVal ?? e.className).split(' ')[0], s.outlineStyle !== 'none' || s.boxShadow !== 'none']; })()`));
    }
    check(stops.every(([, v]) => v), "16 Tab stops on Home all show a focus indicator", stops.filter(([, v]) => !v));
    // heading order inside every frame (no jumps of more than one level)
    await open("index.html", { merge: true });
    const jumps = await js(`[...document.querySelectorAll('#main > .frame')].map(f => { const l = [...f.querySelectorAll('h1,h2,h3,h4')].map(h => +h.tagName[1]); return [f.id, l]; }).filter(([, l]) => l.some((v, i) => i && v - l[i - 1] > 1))`);
    check(!jumps.length, "no skipped heading levels inside any of the 20 frames", jumps);
    check((await js(`[...document.querySelectorAll('h1')].filter(h => !h.closest('[aria-hidden="true"]')).length`)) === 1, "one exposed h1 after the merge");
    // reduced motion: no firefly, no letter splitting, frames switch without animation
    await viewport(1440, 900, { reduced: true });
    await open("education.html");
    const rm = await js(`({ fly: !!document.querySelector('.firefly'), letters: document.querySelectorAll('.letters').length, cls: document.documentElement.className })`);
    check(!rm.fly && rm.letters === 0, "reduced motion: no firefly cursor, no split letters", rm);
    await viewport(1440, 900, { reduced: false });
    await open("education.html");
    const full = await js(`({ fly: !!document.querySelector('.firefly'), letters: document.querySelectorAll('.letters').length })`);
    check(full.fly && full.letters > 0, "without reduced motion the effects are on (control)", full);
    await viewport(1440, 900);
  });

  /* T-11 Error handling */
  await test("T-11", "Error handling: 404 page, missing dictionary, rough input", async () => {
    await open("404.html");
    const nf = await js(`({ header: !!document.querySelector('.site-header'), langs: document.querySelectorAll('[data-lang]').length, home: !!document.querySelector('main a[href="/index.html"]'), h1: document.querySelector('h1').textContent.trim() })`);
    check(nf.header && nf.langs === 3 && nf.home, "404 page has the header, the language selector and a link home", nf);
    await js(`document.querySelector('[data-lang="kk"]').click(); true`);
    await waitFor(`document.documentElement.lang === 'kk'`);
    check((await js(`document.title`)) === dict.kk["meta.404.title"] || (await js(`document.documentElement.lang`)) === "kk", "404 page switches language");
    await clearStorage();
    // the dictionary cannot be loaded: Russian fallback stays readable, a notice appears
    await send("Network.setBlockedURLs", { urls: ["*/i18n/en.json"] });
    await open("projects.html");
    await js(`document.querySelector('[data-lang="en"]').click(); true`);
    await sleep(800);
    const blocked = await js(`({ lang: document.documentElement.lang, notice: document.querySelector('.i18n-notice').textContent, hidden: document.querySelector('.i18n-notice').hidden, pending: document.documentElement.classList.contains('i18n-pending'), h1: document.querySelector('h1').textContent.trim().length })`);
    check(blocked.lang === "ru" && !blocked.hidden && blocked.notice === dict.ru["i18n.error"] && !blocked.pending && blocked.h1 > 0, "blocked en.json: page stays in Russian, notice shown", blocked);
    await open("projects.html?lang=en");
    await sleep(1800);
    const initial = await js(`({ lang: document.documentElement.lang, pending: document.documentElement.classList.contains('i18n-pending'), visible: getComputedStyle(document.body).visibility })`);
    check(initial.lang === "ru" && !initial.pending && initial.visible === "visible", "blocked dictionary on first load: page is revealed in Russian", initial);
    await send("Network.setBlockedURLs", { urls: [] });
    // JavaScript off: content readable, frames are plain sections
    await send("Emulation.setScriptExecutionDisabled", { value: true });
    await open("education.html", { wait: 400 });
    const nojs = await js(`({ cls: document.documentElement.className, text: document.querySelector('main').innerText.length, hidden: [...document.querySelectorAll('#main > .frame')].filter(f => f.getBoundingClientRect().height === 0).length })`).catch(() => null);
    await send("Emulation.setScriptExecutionDisabled", { value: false });
    check(nojs && /no-js/.test(nojs.cls) && nojs.text > 500 && nojs.hidden === 0, "JavaScript off: all frames visible as a normal page", nojs);
    // unknown ?lang= value and a bad hash are ignored
    await open("education.html?lang=xx#nothing-here");
    const odd = await js(`({ lang: document.documentElement.lang, frame: document.querySelector('#main > .frame.is-active').id })`);
    check(LANGS.includes(odd.lang) && odd.frame, "unknown ?lang= and #hash are ignored", odd);
    await clearStorage();
  });

  /* T-14 Metadata */
  await test("T-14", "Title and description in each language", async () => {
    for (const page of PAGES.concat(["404.html"])) {
      for (const lang of LANGS) {
        await open(`${page}?lang=${lang}`);
        const r = await js(`({ title: document.title, desc: document.querySelector('meta[name="description"]')?.content, tkey: document.querySelector('title').getAttribute('data-i18n'), dkey: (document.querySelector('meta[name="description"]')?.getAttribute('data-i18n-attr') || '').split(':')[1] })`);
        check(r.title === dict[lang][r.tkey] && r.title.length > 5 && (!r.dkey || r.desc === dict[lang][r.dkey.trim()]), `${page} ${lang}: title and description`, r);
      }
    }
    const titles = LANGS.map((l) => PAGES.map((p) => dict[l]["meta." + ({ "index.html": "home", "education.html": "edu", "projects.html": "proj", "activities.html": "act", "plans-contact.html": "plans" })[p] + ".title"]));
    check(titles.every((list) => new Set(list).size === 5), "every page has its own title in every language", titles);
  });

  /* T-15 Performance budget */
  await test("T-15", "Page weight, failed requests, console errors", async () => {
    await send("Network.setCacheDisabled", { cacheDisabled: true });
    for (const page of PAGES) {
      let bytes = 0;
      const sizes = {};
      const fn = (m) => {
        if (m.method === "Network.loadingFinished") bytes += m.params.encodedDataLength;
      };
      listeners.push(fn);
      const failedBefore = failedRequests.length;
      await open(page, { merge: false, wait: 1500 });
      listeners.splice(listeners.indexOf(fn), 1);
      check(bytes < 1.5 * 1024 * 1024, `${page}: first load ${(bytes / 1024).toFixed(0)} KB (budget 1536 KB)`, bytes);
      check(failedRequests.length === failedBefore, `${page}: no failed requests`, failedRequests.slice(failedBefore));
    }
    await send("Network.setCacheDisabled", { cacheDisabled: false });
    const portrait = readdirSync(join(ROOT, "assets", "img")).filter((f) => /avatar/.test(f));
    portrait.forEach((f) => {
      const size = readFileSync(join(ROOT, "assets", "img", f)).length;
      check(size <= 250 * 1024, `portrait ${f}: ${(size / 1024).toFixed(0)} KB (target 250 KB)`);
    });
    // frame rate while walking frames with effects on (relative number, headless)
    await viewport(1440, 900, { reduced: false });
    await open("index.html", { merge: true, wait: 1500 });
    // recorded only: this runner starts the browser without the GPU, so it
    // cannot judge NFR-06; tools/perf_measure.mjs does that on the real GPU.
    // Headless Edge does not answer this evaluate at all (no animation frames
    // with --disable-gpu): then the number is simply missing.
    let fps = null;
    try {
      fps = await js(`new Promise(res => { let n = 0; const t0 = performance.now(); const step = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(step); else res(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(step); setTimeout(() => OU.frames.go(1, 'key'), 200); setTimeout(() => OU.frames.go(1, 'key'), 900); })`);
    } catch (e) {
      /* see above */
    }
    current.fps = fps;
    console.log(`     i frame rate while frames change: ${fps === null ? "not measured (no answer)" : fps + " fps"} (headless, software rendering, not judged)`);
    await viewport(1440, 900);
  });


  /* T-17 Required content and the first screen */
  await test("T-17", "Required content and the first screen (AC-03, 05, 07, 08, 20, 21)", async () => {
    for (const [w, h] of [[1440, 900], [360, 740]]) {
      await viewport(w, h, { mobile: w < 800 });
      for (const lang of LANGS) {
        await open(`index.html?lang=${lang}`);
        const r = await js(`(() => {
          const vh = innerHeight, vw = innerWidth;
          const inView = e => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= vh && r.left >= 0 && r.right <= vw; };
          const f = document.getElementById('hello');
          return { h1: inView(f.querySelector('h1')), intro: inView(f.querySelector('h1 ~ p, .hero__lead, p')),
            nav: [...document.querySelectorAll('.site-nav__list a')].filter(inView).length,
            langs: [...f.querySelectorAll('[data-lang]')].filter(inView).length };
        })()`);
        if (w === 1440) check(r.h1 && r.intro && r.nav === 5 && r.langs === 3, `${lang} 1440: name, intro, explicit language selector and links to all sections on the first screen`, r);
        else check(r.h1 && r.intro, `${lang} 360: name and intro on the first screen`, r);
      }
    }
    await viewport(1440, 900);
    await open("projects.html?lang=en");
    const books = await js(`[...document.querySelectorAll('.book')].map(b => ({ title: b.querySelector('.book__title').textContent.trim(), text: b.querySelector('.book__text').textContent.trim().length, stack: b.querySelector('.book__meta dd').textContent.trim(), status: (b.querySelector('.badge') || {}).textContent, link: (b.querySelector('.book__link a') || {}).href || b.querySelector('.book__link').textContent.trim() }))`);
    check(books.length === 6 && books.every((b) => b.title && b.text > 20 && b.stack && b.status && b.link), "six projects, each with title, text, stack, status and a link or a no-link note", books);
    await open("education.html?lang=en", { merge: false });
    const edu = await js(`(() => {
      const k = document.getElementById('kbtu').textContent;
      const D = ${JSON.stringify(dict.en)};
      const when = [...document.querySelectorAll('#school .timeline__when')].map(e => parseInt((e.textContent.match(/[0-9]+/) || [])[0], 10));
      return { kbtu: ['edu.kbtu.h', 'edu.kbtu.major', 'edu.kbtu.year', 'edu.kbtu.since'].every(key => k.includes(D[key])) && k.includes('2024'), when, groups: document.querySelectorAll('#subjects .subj-group__h, #subjects-2 .subj-group__h').length };
    })()`);
    check(edu.kbtu, "Education: KBTU, Information Systems, 3rd year, 2024", edu);
    check(edu.when.length === 4 && edu.when.every((v, i) => !i || v > edu.when[i - 1]), "school timeline: four periods in order", edu.when);
    check(edu.groups === 5, "subjects in five named groups", edu.groups);
    await open("activities.html?lang=en");
    const act = await js(`({ heads: ['journal','music','albums','games','screen','cook','sys','ach'].filter(k => !document.querySelector('[data-i18n="act.' + k + '.h"]')), imgs: document.querySelectorAll('#main > .frame[data-chapter="3"] img').length, works: document.querySelectorAll('li[data-work]').length, badLinks: [...document.querySelectorAll('li[data-work]')].filter(e => !/^https:\\/\\//.test(e.getAttribute('data-href') || '')).length, art: [...document.querySelectorAll('li[data-work]')].filter(li => li.querySelector('canvas, svg, .art')).length })`);
    check(!act.heads.length, "Activities: journal, music, albums, games, screen, cooking, sysadmin and achievements blocks", act.heads);
    check(act.imgs === 0 && act.works >= 40 && act.art === act.works, `Activities: ${act.works} works drawn by code, no <img> covers or posters`, act);
    check(act.badLinks === 0, "every work links to an https page", act.badLinks);
  });

  /* T-18 Sound policy */
  await test("T-18", "Sound: nothing before a gesture, mute remembered (AC-13, AC-14)", async () => {
    const probe = await send("Page.addScriptToEvaluateOnNewDocument", { source: `
      window.__audio = { ctx: 0, sounds: 0 };
      const AC = window.AudioContext;
      if (AC) window.AudioContext = class extends AC {
        constructor(...a) { super(...a); window.__audio.ctx++; }
        createOscillator() { window.__audio.sounds++; return super.createOscillator(); }
        createBufferSource() { window.__audio.sounds++; return super.createBufferSource(); }
      };` });
    await viewport(1440, 900, { reduced: false });
    await open("education.html");
    await clearStorage();
    await open("education.html", { wait: 1500 });
    const box = await js(`(() => { const r = document.querySelector('.site-nav__list a').getBoundingClientRect(); return { x: r.left + 10, y: r.top + 10 }; })()`);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.x, y: box.y });
    await sleep(300);
    check((await js(`JSON.stringify(window.__audio)`)) === '{"ctx":0,"sounds":0}', "no audio context and no sound before the first gesture (hover only)");
    await realClick(".frame-hud__btn--next");
    await sleep(400);
    const after = JSON.parse(await js(`JSON.stringify(window.__audio)`));
    check(after.ctx === 1 && after.sounds > 0, "the first click unlocks audio and plays a sound", after);
    await realClick(".sound-toggle");
    await sleep(200);
    const muted = await js(`({ stored: localStorage.getItem('ou.sound'), pressed: document.querySelector('.sound-toggle').getAttribute('aria-pressed') })`);
    check(muted.stored === "off" && muted.pressed === "false", "mute button stores the choice", muted);
    const before = JSON.parse(await js(`JSON.stringify(window.__audio)`)).sounds;
    await realClick(".frame-hud__btn--next");
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.x + 30, y: box.y });
    await sleep(400);
    check(JSON.parse(await js(`JSON.stringify(window.__audio)`)).sounds === before, "muted: clicks and hovers play nothing");
    await open("projects.html", { wait: 1200 });
    await realClick(".frame-hud__btn--next");
    await sleep(300);
    const other = await js(`({ a: window.__audio, pressed: document.querySelector('.sound-toggle').getAttribute('aria-pressed') })`);
    check(other.a.sounds === 0 && other.pressed === "false", "muted state survives a new page load", other);
    await send("Page.removeScriptToEvaluateOnNewDocument", { identifier: probe.identifier });
    await clearStorage();
    await viewport(1440, 900);
  });


  /* T-19 Light mode on phones (D-15, NFR-06) */
  await test("T-19", "Light mode on phones, full effects on desktop (D-15)", async () => {
    await viewport(360, 740, { mobile: true, reduced: false });
    await open("activities.html#albums", { wait: 3500 });
    const phone = await js(`({
      lite: document.documentElement.classList.contains('lite'),
      films: [...document.querySelectorAll('.film')].filter(f => getComputedStyle(f).display !== 'none').length,
      particles: !!document.querySelector('.bg__particles'),
      merged: document.querySelectorAll('#main > .frame').length,
      speculation: !!document.querySelector('script[type=speculationrules]'),
      text: document.documentElement.classList.contains('fx-text'),
      turning: document.getAnimations().filter(a => /iri-|drift-2|film-drift/.test(a.animationName || '')).map(a => a.animationName)
    })`);
    check(phone.lite && phone.films === 0 && !phone.particles && phone.merged === 8 && !phone.speculation && !phone.text && !phone.turning.length,
      "360 px touch: light mode, no film, particles, living text, turning rims, moving clouds, merge or prerender", phone);
    await js(`OU.frames.go(1, 'key'), true`);
    await sleep(600);
    check(await js(`!!document.querySelector('#main > .frame.is-active') && document.querySelectorAll('.frame').length === 8`), "frames still change in light mode");
    await viewport(1440, 900, { reduced: false });
    await open("activities.html?desktop#albums", { wait: 3500 }); // a new URL: a hash alone would not reload
    const desk = await js(`({
      lite: document.documentElement.classList.contains('lite'),
      visibleFilms: [...document.querySelectorAll('#main > .frame.is-active .film')].filter(f => getComputedStyle(f).visibility === 'visible').length,
      films: document.querySelectorAll('#main > .frame.is-active .film').length,
      merged: document.querySelectorAll('#main > .frame').length,
      text: document.documentElement.classList.contains('fx-text')
    })`);
    check(!desk.lite && desk.films > 10 && desk.visibleFilms === 0 && desk.merged === 20 && desk.text, "1440 px: full effects, films hidden at rest, merged deck", desk);
    const tile = await js(`(() => { const t = document.querySelector('#main > .frame.is-active .film').closest('.card, .tile, .preview'); const r = t.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: tile.x, y: tile.y });
    await sleep(500);
    const hover = await js(`[...document.querySelectorAll('#main > .frame.is-active .film')].filter(f => getComputedStyle(f).visibility === 'visible').length`);
    check(hover === 1, "1440 px: exactly one film shown, on the picture under the pointer", hover);
    await viewport(1440, 900);
  });

  /* console errors over the whole run */
  await test("T-15b", "No JavaScript errors or failed requests during the whole run", async () => {
    const errors = consoleLog.filter((e) => e.type !== "warning" && !/ERR_BLOCKED_BY_CLIENT|i18n\/en\.json|Failed to load resource/.test(e.text));
    check(!errors.length, "no exceptions or console errors (except the deliberately blocked dictionary)", errors.slice(0, 5));
    const failed = failedRequests.filter((r) => !/nothing-here/.test(r.url));
    check(!failed.length, "no HTTP errors for site files", failed.slice(0, 5));
    const warnings = consoleLog.filter((e) => e.type === "warning");
    current.warnings = warnings;
  });

  mkdirSync(join(ROOT, ".tmp"), { recursive: true });
  writeFileSync(join(ROOT, ".tmp", "test-results.json"), JSON.stringify({ date: new Date().toISOString(), base: BASE, browser: CHROME, results, console: consoleLog, failedRequests }, null, 2));
  const passed = results.filter((r) => r.pass).length;
  console.log(`\n${passed}/${results.length} tests passed, ${results.reduce((s, r) => s + r.checks.length, 0)} checks`);
  ws.close();
  proc.kill();
  process.exitCode = passed === results.length ? 0 : 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
