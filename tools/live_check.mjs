// Checks on the deployed site that the page tests do not cover (T-12, T-13):
// certificate, HTTP -> HTTPS redirect, response headers, cookies set by the
// host, 404 for unknown and hidden paths, Kazakh letters on the live page.
// Uses a real browser (Chrome over the DevTools Protocol), because the free
// host answers command-line clients such as curl with an empty reply.
//
//   node tools/live_check.mjs https://<id>.freedev.app
//
// Results: printed, and written to .tmp/live-check.json.

import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SITE = (process.argv[2] || "").replace(/\/$/, "");
if (!/^https:\/\//.test(SITE)) {
  console.log("usage: node tools/live_check.mjs https://<id>.freedev.app");
  process.exit(1);
}
const HOST = new URL(SITE).host;
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = +(process.env.PORT || 9444);
const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const PROFILE = join(ROOT, ".tmp", "live-profile");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

rmSync(PROFILE, { recursive: true, force: true });
mkdirSync(PROFILE, { recursive: true });
const proc = spawn(CHROME, ["--headless=new", "--no-first-run", "--remote-debugging-port=" + PORT, "--user-data-dir=" + PROFILE, "about:blank"], { stdio: "ignore" });
let page;
for (let i = 0; i < 50 && !page; i++) {
  await sleep(200);
  try {
    page = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page");
  } catch (e) {
    /* not up yet */
  }
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
const responses = [];
const redirects = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (waiting.has(d.id)) {
    waiting.get(d.id)(d);
    waiting.delete(d.id);
  }
  if (d.method === "Network.responseReceived" && d.params.type === "Document") responses.push(d.params.response);
  if (d.method === "Network.requestWillBeSent" && d.params.redirectResponse) redirects.push({ from: d.params.redirectResponse.url, status: d.params.redirectResponse.status, to: d.params.request.url });
};
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const i = ++id;
    const t = setTimeout(() => rej(new Error(method + ": no answer")), 45000);
    waiting.set(i, (d) => {
      clearTimeout(t);
      d.error ? rej(new Error(method + ": " + d.error.message)) : res(d.result);
    });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const js = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true })).result.value;
await send("Page.enable");
await send("Network.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

async function visit(url, wait = 6000) {
  responses.length = 0;
  redirects.length = 0;
  await send("Page.navigate", { url });
  await sleep(wait);
  const last = responses[responses.length - 1] || {};
  return { url: await js("location.href"), status: last.status, headers: last.headers || {}, security: last.securityDetails || null, redirects: redirects.slice() };
}

const results = [];
function check(ok, what, detail = "") {
  results.push({ ok: !!ok, what, detail });
  console.log(`  ${ok ? "ok  " : "FAIL"} ${what}${detail && !ok ? " | " + JSON.stringify(detail).slice(0, 300) : ""}`);
}
const h = (r, name) => Object.entries(r.headers).find(([k]) => k.toLowerCase() === name)?.[1];

// 1. home over HTTPS: certificate and headers
const home = await visit(SITE + "/index.html?lang=kk", 8000);
const sec = home.security || {};
check(home.status === 200, `GET ${SITE}/index.html: 200`, home.status);
check(sec.subjectName && sec.issuer, `certificate: ${sec.subjectName} by ${sec.issuer}, valid to ${sec.validTo ? new Date(sec.validTo * 1000).toISOString().slice(0, 10) : "?"}, ${sec.protocol}`, sec);
const hsts = h(home, "strict-transport-security");
check(hsts, `Strict-Transport-Security: ${hsts}`);
for (const name of ["x-content-type-options", "referrer-policy", "x-frame-options"]) check(h(home, name), `${name}: ${h(home, name)}`);
check(/utf-8/i.test(h(home, "content-type") || ""), `Content-Type: ${h(home, "content-type")}`);

// 2. Kazakh letters on the live page (T-13)
await sleep(1500);
const kk = await js(`({ lang: document.documentElement.lang, title: document.title, letters: [...'әғқңөұүһі'].filter(c => document.body.innerText.toLowerCase().includes(c)), h1: (document.querySelector('h1 .sr-only') || document.querySelector('h1')).textContent.trim() })`);
check(kk.lang === "kk" && kk.letters.length >= 8, `Kazakh page: lang=${kk.lang}, title "${kk.title}", letters found: ${kk.letters.join(" ")}`, kk);

// 3. cookies on the site's domain (set by the host, not by the site's code)
const cookies = (await send("Network.getCookies", { urls: [SITE + "/"] })).cookies.map((c) => ({ name: c.name, domain: c.domain, expires: c.expires > 0 ? new Date(c.expires * 1000).toISOString().slice(0, 10) : "session", httpOnly: c.httpOnly }));
console.log(`  info cookies: ${cookies.length ? JSON.stringify(cookies) : "none"}`);

// 4. HTTP is redirected to HTTPS
const plain = await visit("http://" + HOST + "/education.html");
check(plain.url.startsWith("https://"), `http://${HOST}/education.html ends on ${plain.url}`, plain.redirects);

// 5. unknown path -> custom 404; hidden paths -> 404
for (const path of ["/.git/config", "/no-such-page", "/docs/", "/docs/01-requirements.md", "/tools/run_tests.mjs", "/CLAUDE.md", "/README.md"]) {
  const r = await visit(SITE + path, 4000);
  const custom = await js(`!!document.querySelector('.site-header') && !!document.querySelector('[data-lang="kk"]')`);
  const body = await js(`document.title + ' | ' + document.body.innerText.slice(0, 80)`);
  // the host drops the connection for dot paths such as /.git/ (no response
  // at all, the browser shows its own error page): not served either
  const dropped = r.status === undefined && path.startsWith("/.");
  check(r.status === 404 || dropped, `${path}: ${dropped ? "no response (connection closed by the host)" : r.status}${custom ? " (custom 404 page with header and language selector)" : ""}`, { status: r.status, url: r.url, body });
}

writeFileSync(join(ROOT, ".tmp", "live-check.json"), JSON.stringify({ site: SITE, date: new Date().toISOString(), results, cookies, certificate: sec }, null, 2));
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
ws.close();
proc.kill();
process.exit(failed ? 1 : 0);
