// Firefox smoke test for T-10 (phase 4), driven through WebDriver BiDi.
// No dependencies: Node.js 22+ and Firefox 129+.
//
//   python -m http.server 8000
//   node tools/firefox_smoke.mjs
//
// Environment: BASE (default http://localhost:8000), FIREFOX (browser path),
// PORT (default 9223). Screenshots go to .tmp/shots/ff-*.png.

import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE || "http://localhost:8000";
const FIREFOX = process.env.FIREFOX || "C:/Program Files/Mozilla Firefox/firefox.exe";
const PORT = +(process.env.PORT || 9223);
const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const PROFILE = join(ROOT, ".tmp", "ff-bidi-profile");
const PAGES = ["index.html", "education.html", "projects.html", "activities.html", "plans-contact.html"];
const LANGS = ["kk", "ru", "en"];
const dict = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(readFileSync(join(ROOT, "i18n", l + ".json"), "utf8"))]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

rmSync(PROFILE, { recursive: true, force: true });
mkdirSync(PROFILE, { recursive: true });
mkdirSync(join(ROOT, ".tmp", "shots"), { recursive: true });
const proc = spawn(FIREFOX, ["--headless", "--no-remote", "--profile", PROFILE, "--remote-debugging-port", String(PORT), "--window-size", "1440,900"], { stdio: "ignore" });

let ws;
for (let i = 0; i < 60 && !ws; i++) {
  await sleep(500);
  try {
    const sock = new WebSocket(`ws://127.0.0.1:${PORT}/session`);
    await new Promise((ok, fail) => {
      sock.onopen = ok;
      sock.onerror = fail;
    });
    ws = sock;
  } catch (e) {
    /* not up yet */
  }
}
if (!ws) throw new Error("Firefox did not open the BiDi port");

let id = 0;
const waiting = new Map();
const logs = [];
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && waiting.has(msg.id)) {
    waiting.get(msg.id)(msg);
    waiting.delete(msg.id);
  } else if (msg.method === "log.entryAdded" && (msg.params.level === "error" || msg.params.level === "warn")) {
    logs.push({ level: msg.params.level, text: msg.params.text, url: current });
  }
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const i = ++id;
    waiting.set(i, (msg) => (msg.type === "error" ? reject(new Error(method + ": " + msg.message)) : resolve(msg.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
  });

await send("session.new", { capabilities: {} });
await send("session.subscribe", { events: ["log.entryAdded"] });
// a fresh content tab (the first context in the tree may be a system one)
const { context } = await send("browsingContext.create", { type: "tab" });
await send("browsingContext.setViewport", { context, viewport: { width: 1440, height: 900 } });
let current = "";

async function js(expression) {
  const r = await send("script.evaluate", { expression, target: { context }, awaitPromise: true, resultOwnership: "none", serializationOptions: {} });
  if (r.type === "exception") throw new Error(r.exceptionDetails.text);
  return JSON.parse(r.result.value);
}
async function open(path, wait = 2500) {
  current = BASE + "/" + path;
  await send("browsingContext.navigate", { context, url: current, wait: "complete" });
  await sleep(wait);
}
async function shot(name) {
  const r = await send("browsingContext.captureScreenshot", { context });
  writeFileSync(join(ROOT, ".tmp", "shots", name), Buffer.from(r.data, "base64"));
}

const checks = [];
const check = (ok, what, detail) => {
  checks.push({ ok: !!ok, what, detail });
  console.log((ok ? "  ok   " : "  FAIL ") + what + (ok ? "" : " :: " + JSON.stringify(detail)));
};

const version = (await send("session.status", {})) && (await js(`JSON.stringify(navigator.userAgent)`));
console.log("Firefox:", version);

for (const lang of LANGS) {
  for (const page of PAGES) {
    await open(`${page}?lang=${lang}`);
    const r = await js(`JSON.stringify((() => {
      const f = document.querySelector('#main > .frame.is-active');
      const h = f.querySelector('h1, h2');
      const keyed = h.querySelector('[data-i18n]') || h;
      return { lang: document.documentElement.lang, pending: document.documentElement.classList.contains('i18n-pending'),
        frames: document.querySelectorAll('#main > .frame').length, opacity: getComputedStyle(f).opacity,
        key: keyed.getAttribute('data-i18n'), text: (h.querySelector('.sr-only') || h).textContent.trim(),
        title: document.title, docW: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth };
    })())`);
    check(r.lang === lang && !r.pending && r.opacity === "1" && r.text === dict[lang][r.key] && r.docW <= r.vw, `${lang} ${page}: translated, visible, no horizontal scroll`, r);
  }
}

// the whole route with the arrow key in English; every frame fits
await open("index.html?lang=en", 3500);
const route = [];
for (let i = 0; i < 20; i++) {
  route.push(await js(`JSON.stringify((() => { const f = document.querySelector('#main > .frame.is-active'); return [f.id, f.classList.contains('is-overflowing'), parseFloat(f.querySelector('.frame__inner').style.getPropertyValue('--fit') || '1')]; })())`));
  await js(`JSON.stringify(window.OU.frames.go(1, 'key') || 1)`);
  await sleep(900);
}
check(new Set(route.map((r) => r[0])).size === 20 && route.every((r) => !r[1] && r[2] >= 0.84), "20 frames walked in one document (merged), all fit", route);

// language switch and the form
await open("plans-contact.html?lang=kk#write");
await js(`JSON.stringify(document.querySelector('#contact-form button[type=submit]').click() || 1)`);
await sleep(200);
const form = await js(`JSON.stringify({ err: document.getElementById('f-email-err').textContent, focus: document.activeElement.id })`);
check(form.err === dict.kk["form.err.required"] && form.focus === "f-name", "kk form: required errors and focus", form);
await shot("ff-form-kk.png");
await js(`JSON.stringify(document.querySelector('[data-lang="en"]').click() || 1)`);
await sleep(600);
check((await js(`JSON.stringify(document.getElementById('f-email-err').textContent)`)) === dict.en["form.err.required"], "form errors follow the switch to en");
await open("index.html?lang=kk", 3500);
await shot("ff-home-kk.png");
await open("education.html?lang=ru", 3500);
await shot("ff-education-ru.png");

const errors = logs.filter((l) => l.level === "error");
check(!errors.length, "no JavaScript errors in the Firefox console", errors.slice(0, 5));
if (logs.length) console.log("console warnings:", JSON.stringify(logs.filter((l) => l.level === "warn").slice(0, 5)));
const failed = checks.filter((c) => !c.ok).length;
console.log(`\nFirefox smoke: ${checks.length - failed}/${checks.length} checks passed`);
writeFileSync(join(ROOT, ".tmp", "firefox-results.json"), JSON.stringify({ date: new Date().toISOString(), userAgent: version, checks, logs }, null, 2));
try {
  await send("session.end", {});
} catch (e) {
  /* closing */
}
proc.kill();
process.exit(failed ? 1 : 0);
