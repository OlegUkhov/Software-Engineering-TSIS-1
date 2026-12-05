// Frame-rate and main-thread measurements for the effects (NFR-06).
// Headless Chrome on the real GPU (no --disable-gpu: that flag switches to a
// software renderer, which made earlier headless numbers meaningless), with
// CPU throttling as in DevTools ("4x / 6x slowdown").
//
//   python -m http.server 8000
//   node tools/perf_measure.mjs [label]        -> .tmp/perf-<label>.json
//
// Environment: BASE (default http://localhost:8000), CHROME, PORT (9555),
// RATES (default "4,6"), RUNS (default 3).

import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const label = process.argv[2] || "run";
const BASE = process.env.BASE || "http://localhost:8000";
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = +(process.env.PORT || 9555);
const RATES = (process.env.RATES || "4,6").split(",").map(Number);
const RUNS = +(process.env.RUNS || 3);
const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const PROFILE = join(ROOT, ".tmp", "perf-profile");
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
const listeners = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && waiting.has(d.id)) {
    waiting.get(d.id)(d);
    waiting.delete(d.id);
  } else if (d.method) listeners.forEach((fn) => fn(d));
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const i = ++id;
    const timer = setTimeout(() => reject(new Error(method + " timed out")), 60000);
    waiting.set(i, (d) => {
      clearTimeout(timer);
      d.error ? reject(new Error(method + ": " + d.error.message)) : resolve(d.result);
    });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;

await send("Page.enable");
await send("Performance.enable", { timeDomain: "timeTicks" });

async function open(url) {
  const loaded = new Promise((r) => {
    const fn = (m) => {
      if (m.method === "Page.loadEventFired") {
        listeners.splice(listeners.indexOf(fn), 1);
        r();
      }
    };
    listeners.push(fn);
  });
  await send("Page.navigate", { url: BASE + "/" + url });
  await Promise.race([loaded, sleep(30000)]);
}

async function metrics() {
  const r = await send("Performance.getMetrics");
  return Object.fromEntries(r.metrics.map((m) => [m.name, m.value]));
}

// frame recorder in the page: every requestAnimationFrame time stamp
const START = `(() => { window.__frames = []; window.__rec = true; const step = (t) => { if (!window.__rec) return; window.__frames.push(t); requestAnimationFrame(step); }; requestAnimationFrame(step); return true; })()`;
const STOP = `(() => { window.__rec = false; const f = window.__frames; const d = []; for (let i = 1; i < f.length; i++) d.push(f[i] - f[i - 1]); d.sort((a, b) => a - b); const span = (f[f.length - 1] - f[0]) / 1000; return { frames: f.length, fps: +(d.length / span).toFixed(1), p95: +(d[Math.floor(d.length * 0.95)] || 0).toFixed(1), slow: +(d.filter((x) => x > 33.4).length / Math.max(1, d.length) * 100).toFixed(1) }; })()`;

async function measure(action, seconds) {
  const m0 = await metrics();
  await js(START);
  await action(seconds);
  const frames = await js(STOP);
  const m1 = await metrics();
  const per = (k) => +(((m1[k] - m0[k]) * 1000) / seconds).toFixed(1); // ms of work per second
  return { ...frames, taskMsPerS: per("TaskDuration"), scriptMsPerS: per("ScriptDuration"), styleMsPerS: per("RecalcStyleDuration"), layoutMsPerS: per("LayoutDuration") };
}

const idle = (s) => sleep(s * 1000);
async function pointerSweep(s) {
  // a zig-zag over the middle of the screen, about 60 moves a second
  const box = await js(`({ w: innerWidth, h: innerHeight })`);
  const end = Date.now() + s * 1000;
  let i = 0;
  while (Date.now() < end) {
    const t = i++ / 60;
    const x = box.w * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.7)));
    const y = box.h * (0.3 + 0.4 * (0.5 + 0.5 * Math.sin(t * 3.1)));
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await sleep(16);
  }
}
async function walk(s) {
  const steps = 5;
  for (let i = 0; i < steps; i++) {
    await js(`window.OU && OU.frames && OU.frames.go(1, 'key'), true`);
    await sleep((s * 1000) / steps);
  }
}

const desktop = { width: 1440, height: 900, mobile: false, touch: false };
const phone = { width: 360, height: 740, mobile: true, touch: true };
const SCENARIOS = [
  ["desktop: pointer over the album pictures", desktop, "activities.html#albums", pointerSweep],
  ["desktop: reading a text frame (idle)", desktop, "education.html#subjects", idle],
  ["desktop: walking frames", desktop, "index.html", walk],
  ["phone: home screen (idle)", phone, "index.html", idle],
  ["phone: album pictures (idle)", phone, "activities.html#albums", idle],
  ["phone: walking frames", phone, "activities.html", walk]
];

const out = { label, date: new Date().toISOString(), base: BASE, rates: RATES, runs: RUNS, renderer: null, scenarios: [] };
for (const [name, dev, url, action] of SCENARIOS) {
  await send("Emulation.setDeviceMetricsOverride", { width: dev.width, height: dev.height, deviceScaleFactor: dev.mobile ? 2 : 1, mobile: dev.mobile });
  await send("Emulation.setTouchEmulationEnabled", dev.touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  for (const rate of RATES) {
    const runs = [];
    let state = null;
    for (let r = 0; r < RUNS; r++) {
      await send("Emulation.setCPUThrottlingRate", { rate: 1 });
      await open(url);
      await sleep(3500); // entrance, merge, fonts, clouds: measure the settled page
      if (!out.renderer) out.renderer = await js(`(() => { const c = document.createElement('canvas').getContext('webgl'); const e = c && c.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; })()`);
      state = await js(`({ coarse: matchMedia('(pointer: coarse)').matches, lite: document.documentElement.classList.contains('lite'), films: [...document.querySelectorAll('.film')].filter(f => getComputedStyle(f).display !== 'none').length, frames: document.querySelectorAll('#main > .frame').length, particles: !!document.querySelector('.bg__particles'), speculation: !!document.querySelector('script[type=speculationrules]') })`);
      await send("Emulation.setCPUThrottlingRate", { rate });
      runs.push(await measure(action, 4));
    }
    await send("Emulation.setCPUThrottlingRate", { rate: 1 });
    const med = (k) => runs.map((x) => x[k]).sort((a, b) => a - b)[Math.floor(runs.length / 2)];
    const row = { name, rate, state, fps: med("fps"), p95: med("p95"), slow: med("slow"), taskMsPerS: med("taskMsPerS"), styleMsPerS: med("styleMsPerS"), layoutMsPerS: med("layoutMsPerS"), scriptMsPerS: med("scriptMsPerS"), runs };
    out.scenarios.push(row);
    console.log(`${name} @${rate}x: ${row.fps} fps, p95 ${row.p95} ms, slow ${row.slow}%, task ${row.taskMsPerS} ms/s (style ${row.styleMsPerS}, script ${row.scriptMsPerS}) | ${JSON.stringify(state)}`);
  }
}
console.log("renderer:", out.renderer);
mkdirSync(join(ROOT, ".tmp"), { recursive: true });
writeFileSync(join(ROOT, ".tmp", `perf-${label}.json`), JSON.stringify(out, null, 2));
ws.close();
proc.kill();
