// Build the submission PDFs from docs/ (phase 7):
//   dist/01_Report.pdf       docs 01–10 ordered by the tasks T1–T8, diagrams rendered
//   dist/03_AI_Evidence.pdf  the AI log (exact prompts, responses, verdicts)
//
// Markdown is rendered in Chrome with marked, Mermaid diagrams with mermaid;
// both scripts are downloaded once into .tmp/build/ (not part of the site):
//   curl -L -o .tmp/build/marked.min.js  https://cdn.jsdelivr.net/npm/marked@15/marked.min.js
//   curl -L -o .tmp/build/mermaid.min.js https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js
//
//   node tools/build_report.mjs

import { spawn, execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const BUILD = join(ROOT, ".tmp", "build");
const DIST = join(ROOT, "dist");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = +(process.env.PORT || 9888);
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const lib of ["marked.min.js", "mermaid.min.js"]) if (!existsSync(join(BUILD, lib))) throw new Error("missing .tmp/build/" + lib + " (see the header)");
mkdirSync(DIST, { recursive: true });

const commit = execSync("git rev-parse --short HEAD", { cwd: ROOT }).toString().trim();
const tag = execSync("git describe --tags --always", { cwd: ROOT }).toString().trim();
const today = new Date().toLocaleDateString("sv-SE"); // local date (Asia/Almaty), not UTC
const SITE = "https://24b032091.freedev.app";
const REPO = "https://github.com/OlegUkhov/Software-Engineering-TSIS-1";

const css = `
@page { size: A4; margin: 16mm 15mm 18mm; }
body { font: 10.5pt/1.45 "Segoe UI", Arial, sans-serif; color: #111; }
h1 { font-size: 20pt; margin: 0 0 6pt; } h2 { font-size: 14pt; margin: 16pt 0 6pt; border-bottom: 1px solid #bbb; }
h3 { font-size: 12pt; margin: 12pt 0 4pt; } h4 { font-size: 11pt; margin: 10pt 0 4pt; }
.part { page-break-before: always; } .part > h1.t { font-size: 13pt; color: #fff; background: #1b2a5a; padding: 6pt 10pt; border-radius: 4pt; }
.doc { margin-top: 10pt; } .doc + .doc { page-break-before: always; }
.src { font-size: 8.5pt; color: #555; margin: 0 0 8pt; }
table { border-collapse: collapse; width: 100%; margin: 6pt 0; font-size: 8.6pt; page-break-inside: auto; }
th, td { border: 1px solid #aaa; padding: 3pt 4pt; vertical-align: top; text-align: left; word-break: break-word; }
th { background: #e8ecf6; } tr { page-break-inside: avoid; }
code { font: 8.6pt Consolas, monospace; background: #f2f2f2; padding: 0 2pt; } pre { background: #f6f6f6; padding: 6pt; font-size: 8pt; white-space: pre-wrap; border: 1px solid #ddd; }
pre code { background: none; padding: 0; } blockquote { margin: 4pt 0; padding: 2pt 8pt; border-left: 3px solid #8aa0d8; color: #333; }
.mermaid { text-align: center; margin: 8pt 0; page-break-inside: avoid; } .mermaid svg { max-width: 100%; height: auto; }
.cover { text-align: left; } .cover .big { font-size: 26pt; font-weight: 700; margin-top: 40mm; } .cover .sub { font-size: 13pt; color: #333; }
.cover dl { display: grid; grid-template-columns: 52mm 1fr; gap: 3pt 8pt; margin-top: 14mm; } .cover dt { font-weight: 600; }
.shots img { width: 100%; margin: 4pt 0 10pt; border: 1px solid #ccc; } .shots .phone { width: 45%; }
.toc li { margin: 2pt 0; }
`;

function page(title, bodyParts) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${css}</style>
<script src="marked.min.js"></script><script src="mermaid.min.js"></script></head><body>
<div id="out"></div>
<script>
// same key as tools/build_docx.mjs: diagrams are matched by their source text
function diagramKey(t) { t = t.replace(/\\s+/g, ' ').trim(); let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(16); }
const parts = ${JSON.stringify(bodyParts).replace(/</g, "\\u003c")}; // docs quote "<script>" (T-08)
const out = document.getElementById('out');
for (const p of parts) {
  const wrap = document.createElement('div');
  wrap.className = p.cls || '';
  let html = p.html || marked.parse(p.md, { gfm: true });
  wrap.innerHTML = html; // build-time document from our own docs/, never part of the site
  wrap.querySelectorAll('pre code.language-mermaid').forEach((c) => { const d = document.createElement('div'); d.className = 'mermaid'; d.textContent = c.textContent; d.dataset.key = diagramKey(c.textContent); c.parentNode.replaceWith(d); });
  out.appendChild(wrap);
}
mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict', flowchart: { useMaxWidth: true } });
mermaid.run().then(() => { window.__ready = true; }, (e) => { window.__ready = 'mermaid: ' + e; });
</script></body></html>`;
}

const doc = (path, cls = "doc") => ({ cls, md: `<p class="src">Source: <code>${path}</code></p>\n\n` + read(path) });
const part = (title, intro = "") => ({ cls: "part", md: `<h1 class="t">${title}</h1>\n\n${intro}` });

/* ---------------------------------------------------------- 01_Report */
const checkpoints = read("docs/02-backlog.md").match(/## 0\. Teacher checkpoints[\s\S]*?(?=\n## 1\.)/)[0];
const cover = {
  cls: "cover",
  md: `<div class="big">TSIS #01 · Vibe-Coded Personal Website</div>
<div class="sub">Report · Oleg Ukhov · KBTU, Information Systems, 3rd year · Software Engineering</div>

<dl>
<dt>Public site (HTTPS)</dt><dd><a href="${SITE}">${SITE}</a></dd>
<dt>Repository</dt><dd><a href="${REPO}">${REPO}</a></dd>
<dt>Release</dt><dd>tag <code>v1.0-launch</code>; this report built from commit <code>${commit}</code> (${tag})</dd>
<dt>Vibe coding platform</dt><dd>Claude Code (CLI), model Claude Opus 5.5</dd>
<dt>Date</dt><dd>${today}</dd>
</dl>

${checkpoints.replace("## 0. Teacher checkpoints (kept in sight)", "### Teacher checkpoints (kept in sight)")}

### Contents (by task)

<ol class="toc">
<li>T1 · Requirements baseline and Agile plan: <code>01-requirements</code>, <code>02-backlog</code></li>
<li>T2 · Content, privacy and ethics: <code>03-ethics</code></li>
<li>T3 · Software design and UML: <code>04-design</code>, diagrams from <code>05-uml/</code></li>
<li>T4 · Implementation: <code>README</code>, <code>AGENTS</code></li>
<li>T5 · Three-language experience: summary, <code>04-design</code> §1 and §5</li>
<li>T6 · Testing, security and quality: <code>06-traceability</code>, <code>07-test-report</code></li>
<li>T7 · AI workflow and agentic review: <code>08-ai-log</code> (also as <code>03_AI_Evidence.pdf</code>)</li>
<li>T8 · Deployment, launch evidence and reflection: <code>09-launch</code>, screenshots, <code>10-reflection</code></li>
</ol>`,
};

const keys = Object.keys(JSON.parse(read("i18n/en.json"))).length;
const mmd = readdirSync(join(ROOT, "docs/05-uml")).filter((f) => f.endsWith(".mmd"));
const puml = readdirSync(join(ROOT, "docs/05-uml")).filter((f) => f.endsWith(".puml"));
const diagrams = {
  cls: "doc",
  md:
    `<p class="src">Source: <code>docs/05-uml/</code></p>\n\n# Diagrams (rendered from the editable sources)\n\n` +
    mmd.map((f) => `## ${f}\n\n\`\`\`mermaid\n${read("docs/05-uml/" + f).replace(/^%%.*\n/gm, "")}\n\`\`\`\n`).join("\n") +
    `\n## PlantUML sources\n\nThe use-case and component diagrams are kept as PlantUML text (render with \`java -jar plantuml.jar <file>\`); their content is listed here.\n\n` +
    puml.map((f) => `### ${f}\n\n\`\`\`\n${read("docs/05-uml/" + f)}\n\`\`\`\n`).join("\n"),
};
const t5 = {
  cls: "doc",
  md: `# Three-language experience (summary)

- Languages: **Қазақша, Русский, English**, complete on every page: content, navigation, buttons, form messages, alt texts, aria labels, \`<title>\` and meta description.
- Mechanism (D-1): one HTML page per section, text in \`i18n/kk.json\`, \`i18n/ru.json\`, \`i18n/en.json\` with identical key sets (**${keys} keys** each, checked by \`tools/check_i18n.py\`); \`js/i18n.js\` sets \`<html lang>\`, title and description and remembers the choice in \`localStorage\`. Without JavaScript the pages show the Russian text.
- Selector «Қаз / Рус / Eng» in the header of every page and an explicit selector on Home.
- Verified: T-02 (switch on every page, choice remembered), T-03 (298 translated elements per language, none empty or raw), T-08 (form messages in all three languages), T-14 (metadata), T-13 (Kazakh letters on the deployed site, UTF-8).
- Glossary of key terms and the switching sequence: \`04-design.md\` §1, §4.3, §5. Proofreading status per text: \`03-ethics.md\` content inventory.`,
};
const shots = readdirSync(join(ROOT, "docs/09-launch")).filter((f) => f.endsWith(".jpg"));
const shotPart = {
  cls: "doc shots",
  html: `<p class="src">Source: <code>docs/09-launch/</code></p><h1>Launch screenshots (deployed site)</h1>` + shots.map((f) => `<h3>${f}</h3><img class="${/mobile/.test(f) ? "phone" : ""}" src="${"file:///" + join(ROOT, "docs/09-launch", f).replace(/\\/g, "/")}" alt="${f}">`).join(""),
};

const report = [
  cover,
  part("T1 · Requirements baseline and Agile plan"), doc("docs/01-requirements.md"), doc("docs/02-backlog.md"),
  part("T2 · Content, privacy and ethics"), doc("docs/03-ethics.md"),
  part("T3 · Software design and UML"), doc("docs/04-design.md"), diagrams,
  part("T4 · Vibe-coded implementation", `The implementation itself is the repository (${REPO}); its README and agent instructions follow. The first prompt and the first usable output are exchange #1 and #3 of the AI log (T7).`), doc("README.md"), doc("AGENTS.md"),
  part("T5 · Three-language experience"), t5,
  part("T6 · Testing, security and quality"), doc("docs/06-traceability.md"), doc("docs/07-test-report.md"),
  part("T7 · AI workflow and agentic code review"), doc("docs/08-ai-log.md"),
  part("T8 · Deployment, launch evidence and reflection"), doc("docs/09-launch.md"), shotPart, doc("docs/10-reflection.md"),
];

/* ---------------------------------------------------- 03_AI_Evidence */
const evidence = [
  {
    cls: "cover",
    md: `<div class="big">03 · AI Evidence</div>
<div class="sub">TSIS #01 · Oleg Ukhov · KBTU</div>

<dl>
<dt>Tool / model</dt><dd>Claude Code (CLI), model Claude Opus 5.5 (<code>claude-opus-5-5</code>), as shown in the interface</dd>
<dt>Period</dt><dd>2026-12-05 … 2026-12-06</dd>
<dt>Repository</dt><dd><a href="${REPO}">${REPO}</a> (commit <code>${commit}</code>)</dd>
<dt>Source</dt><dd><code>docs/08-ai-log.md</code>, written during the work</dd>
</dl>

### How to read this file

Each exchange lists the date, tool and model, the context given, the **exact prompt** (original Russian), the response (the agent's own summary of what it did, with significant quotes), the output used, problems found, changes made, verification sources and the AI-style pass. Exchange #7 holds the agentic code review with the required verdict table (4 accepted, 1 corrected, 2 rejected). The full raw session transcripts are stored locally by Claude Code and can be shown at the defence.

### Student's verdicts at a glance

| # | Category | Student's verdict | Evidence of the verdict |
|---|---|---|---|
| 1 | planning | accepted without changes | plan approved in plan mode |
| 2 | planning (design) | accepted | next prompt: «начать фазу 3» |
| 3 | implementation | accepted, then redesign requested | next prompts asked for a new visual round |
| 4 | implementation, refactoring | accepted with defects found | next prompt: cursor missing in the card viewer, «очень хромает производительность» |
| 5 | debugging, refactoring | accepted | next prompt: «отлично, гораздо плавнее» |
| 6 | implementation, debugging | accepted with corrections | e.g. «едва заметно…», «свечение курсора лучше убери. Просадки фпс» |
| 7 | review | decisions delegated to the agent; history rewrite decided by the student | «Все решения принимай вручную»; «реши все чтобы проблем не было» |
| 8 | testing | accepted; manual test result supplied by the student | roommate test reported by the student |
| 9 | debugging, refactoring | accepted in emulation; **not resolved on the student's phone** | «На телефоне все по прежнему… Менять не нужно, просто внеси в отчет» |
| 10 | deployment | accepted | «делай что остается теперь следуя инструкции» |
`,
  },
  doc("docs/08-ai-log.md"),
];

/* ---------------------------------------------------------- print */
writeFileSync(join(BUILD, "report.html"), page("01_Report", report));
writeFileSync(join(BUILD, "evidence.html"), page("03_AI_Evidence", evidence));

const PROFILE = join(ROOT, ".tmp", "pdf-profile");
rmSync(PROFILE, { recursive: true, force: true });
const proc = spawn(CHROME, ["--headless=new", "--allow-file-access-from-files", "--remote-debugging-port=" + PORT, "--user-data-dir=" + PROFILE, "about:blank"], { stdio: "ignore" });
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page"); } catch (e) { /* starting */ }
}
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); }
  if (d.method === "Runtime.exceptionThrown") console.log("page error:", d.params.exceptionDetails.exception?.description?.split("\n")[0] || d.params.exceptionDetails.text);
  if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") console.log("console:", d.params.args.map((a) => a.value || a.description).join(" ").slice(0, 300));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; waiting.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Page.enable");
await send("Runtime.enable");
for (const [name, file] of [["01_Report.pdf", "report.html"], ["03_AI_Evidence.pdf", "evidence.html"]]) {
  await send("Page.navigate", { url: "file:///" + join(BUILD, file).replace(/\\/g, "/") });
  let ready;
  for (let i = 0; i < 240 && !ready; i++) {
    await sleep(250);
    ready = (await send("Runtime.evaluate", { expression: "window.__ready", returnByValue: true })).result?.result?.value;
  }
  if (ready !== true) throw new Error(name + ": not ready (" + ready + "), parts rendered: " + (await send("Runtime.evaluate", { expression: "document.getElementById('out') && out.children.length + ' ' + typeof marked + ' ' + typeof mermaid", returnByValue: true })).result?.result?.value);
  await sleep(500);
  const pdf = await send("Page.printToPDF", {
    printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: `<div style="font:8px Arial;width:100%;padding:0 15mm;display:flex;justify-content:space-between;color:#666"><span>${name.replace(".pdf", "")} · Oleg Ukhov · TSIS #01</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
  });
  writeFileSync(join(DIST, name), Buffer.from(pdf.result.data, "base64"));
  console.log("dist/" + name, Math.round(Buffer.from(pdf.result.data, "base64").length / 1024) + " KB");
}

/* diagrams as PNG for the Word version (tools/build_docx.mjs) */
const DIAG = join(DIST, "diagrams");
rmSync(DIAG, { recursive: true, force: true });
mkdirSync(DIAG, { recursive: true });
await send("Emulation.setDeviceMetricsOverride", { width: 900, height: 1200, deviceScaleFactor: 2, mobile: false });
await send("Page.navigate", { url: "file:///" + join(BUILD, "report.html").replace(/\\/g, "/") });
for (let i = 0, ready; i < 240 && ready !== true; i++) {
  await sleep(250);
  ready = (await send("Runtime.evaluate", { expression: "window.__ready", returnByValue: true })).result?.result?.value;
}
// Each diagram is shown alone at the top-left corner of an empty page and
// captured there (capturing it in place gave shifted crops: the long page
// reflows when it is captured beyond the viewport).
const diagramKeys = (await send("Runtime.evaluate", { returnByValue: true, expression: "window.__svgs = [...document.querySelectorAll('.mermaid[data-key]')].map(d => ({ key: d.dataset.key, svg: d.innerHTML })); document.body.innerHTML = '<div id=\"solo\" style=\"position:absolute;left:0;top:0;background:#fff;padding:8px\"></div>'; document.body.style.margin = '0'; window.__svgs.map(s => s.key)" })).result.result.value;
const manifest = {};
for (const [i, key] of diagramKeys.entries()) {
  if (manifest[key]) continue;
  const b = (await send("Runtime.evaluate", { returnByValue: true, expression: `(() => { const s = document.getElementById('solo'); s.innerHTML = window.__svgs[${i}].svg; const svg = s.querySelector('svg'); svg.style.maxWidth = '860px'; const r = s.getBoundingClientRect(); return { w: Math.ceil(r.width), h: Math.ceil(r.height) }; })()` })).result.result.value;
  await send("Emulation.setDeviceMetricsOverride", { width: Math.max(900, b.w), height: Math.max(600, b.h), deviceScaleFactor: 2, mobile: false });
  await sleep(300);
  const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: b.w, height: b.h, scale: 1 } });
  writeFileSync(join(DIAG, key + ".png"), Buffer.from(shot.result.data, "base64"));
  manifest[key] = { file: key + ".png", width: b.w, height: b.h };
}
writeFileSync(join(DIAG, "manifest.json"), JSON.stringify(manifest, null, 1));
console.log("dist/diagrams: " + Object.keys(manifest).length + " PNG");
ws.close();
proc.kill();
