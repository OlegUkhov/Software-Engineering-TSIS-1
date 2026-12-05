// Build the whole submission as ONE Word file for Google Docs:
//   dist/TSIS1_Oleg_Ukhov.docx = submission summary (04_Demo) + report T1–T8
//   (01_Report) + AI evidence (03_AI_Evidence) + launch screenshots.
//
// No browser: markdown is parsed with marked, the file is written with docx.
// Both live in .tmp/build/node_modules (not part of the site):
//   cd .tmp/build && npm install docx@9 marked@15
// Mermaid diagrams come as PNG from dist/diagrams/ (made by tools/build_report.mjs,
// matched by their source text); a diagram without a PNG is printed as source.
//
//   node tools/build_docx.mjs

import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const require = createRequire(join(ROOT, ".tmp", "build", "package.json"));
const D = require("docx");
const { marked } = require("marked");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType,
  ExternalHyperlink, ImageRun, AlignmentType, BorderStyle, PageBreak, Footer, PageNumber, LevelFormat,
} = D;

const read = (p) => readFileSync(join(ROOT, p), "utf8");
const DIST = join(ROOT, "dist");
const commit = execSync("git rev-parse --short HEAD", { cwd: ROOT }).toString().trim();
const commitFull = execSync("git rev-parse HEAD", { cwd: ROOT }).toString().trim();
const today = new Date().toLocaleDateString("sv-SE");
const SITE = "https://24b032091.freedev.app";
const REPO = "https://github.com/OlegUkhov/Software-Engineering-TSIS-1";
const FONT = "Arial";
const MONO = "Consolas";
const PAGE_W = 11906; // A4 in DXA
const MARGIN = 1080; // 0.75 in
const TEXT_W = PAGE_W - 2 * MARGIN; // 9746 DXA ≈ 6.77 in
const MAX_IMG_PX = 640; // ≈ 6.67 in at 96 dpi

const diagramDir = join(DIST, "diagrams");
const manifest = existsSync(join(diagramDir, "manifest.json")) ? JSON.parse(readFileSync(join(diagramDir, "manifest.json"), "utf8")) : {};
const diagramKey = (t) => {
  t = t.replace(/\s+/g, " ").trim();
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(16);
};
let missingDiagrams = 0;

/* ------------------------------------------------------------ inline */
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const stripTags = (s) => decode(s.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, ""));

function inline(tokens, style = {}) {
  const out = [];
  for (const t of tokens || []) {
    switch (t.type) {
      case "strong": out.push(...inline(t.tokens, { ...style, bold: true })); break;
      case "em": out.push(...inline(t.tokens, { ...style, italics: true })); break;
      case "del": out.push(...inline(t.tokens, { ...style, strike: true })); break;
      case "codespan": out.push(new TextRun({ text: decode(t.text), font: MONO, size: style.size ? style.size - 1 : 19, bold: style.bold, shading: { type: ShadingType.CLEAR, fill: "EFEFEF", color: "auto" } })); break;
      case "link": {
        const kids = inline(t.tokens, { ...style, color: "1F4FB5", underline: {} });
        out.push(/^https?:|^mailto:/.test(t.href) ? new ExternalHyperlink({ link: t.href, children: kids }) : kids);
        break;
      }
      case "br": out.push(new TextRun({ text: "", break: 1 })); break;
      case "html": { const s = stripTags(t.text); if (s.trim()) out.push(new TextRun({ text: s, font: FONT, ...style })); break; }
      case "text": case "escape":
        if (t.tokens && t.tokens.length) out.push(...inline(t.tokens, style));
        else out.push(new TextRun({ text: decode(t.text), font: FONT, ...style }));
        break;
      case "image": out.push(new TextRun({ text: `[image: ${t.text}]`, italics: true })); break;
      default: if (t.text) out.push(new TextRun({ text: decode(t.raw || t.text), font: FONT, ...style }));
    }
  }
  return out.flat();
}
const plainLen = (tokens) => (tokens || []).reduce((n, t) => n + (t.tokens ? plainLen(t.tokens) : decode(t.text || "").length), 0);

/* ------------------------------------------------------------- blocks */
const HEAD = [null, HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4, HeadingLevel.HEADING_4, HeadingLevel.HEADING_4];

function image(file, type, wPx, hPx, caption) {
  const scale = Math.min(1, MAX_IMG_PX / wPx);
  const out = [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, keepNext: !!caption, children: [new ImageRun({ type, data: readFileSync(file), transformation: { width: Math.round(wPx * scale), height: Math.round(hPx * scale) }, altText: { title: caption || "image", description: caption || "image", name: caption || "image" } })] })];
  if (caption) out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: caption, italics: true, size: 18, color: "555555", font: FONT })] }));
  return out;
}

function table(t) {
  const n = t.header.length;
  // column widths from the content length, with a floor so short columns stay readable
  const lens = t.header.map((h, i) => Math.max(plainLen(h.tokens), ...t.rows.map((r) => plainLen(r[i].tokens))));
  const weights = lens.map((l) => Math.max(6, Math.min(l, 120)));
  const sum = weights.reduce((a, b) => a + b, 0);
  const widths = weights.map((w) => Math.floor((TEXT_W * w) / sum));
  widths[n - 1] += TEXT_W - widths.reduce((a, b) => a + b, 0);
  const cell = (c, i, head) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA },
    shading: head ? { type: ShadingType.CLEAR, fill: "E3E8F4", color: "auto" } : undefined,
    margins: { top: 50, bottom: 50, left: 80, right: 80 },
    children: [new Paragraph({ spacing: { after: 0, line: 252 }, children: inline(c.tokens, { size: 17, bold: head || undefined }) })],
  });
  return new Table({
    width: { size: TEXT_W, type: WidthType.DXA },
    columnWidths: widths,
    rows: [new TableRow({ tableHeader: true, cantSplit: true, children: t.header.map((c, i) => cell(c, i, true)) }), ...t.rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, i, false)) }))],
  });
}

function codeBlock(text, lang) {
  if (lang === "mermaid") {
    const m = manifest[diagramKey(text)];
    // the PNG has twice the pixels of its CSS size (deviceScaleFactor 2): stretched to
    // the text width (at most 8.5 in tall) it stays about 1:1 and readable
    if (m) {
      const s = Math.min(MAX_IMG_PX / m.width, 816 / m.height);
      return image(join(diagramDir, m.file), "png", Math.round(m.width * s), Math.round(m.height * s), null);
    }
    missingDiagrams++;
  }
  return text.split("\n").map((line, i, all) => new Paragraph({
    spacing: { after: 0, line: 240 },
    shading: { type: ShadingType.CLEAR, fill: "F5F5F5", color: "auto" },
    indent: { left: 120 },
    keepLines: true,
    children: [new TextRun({ text: line || " ", font: MONO, size: 16 })],
    ...(i === all.length - 1 ? { spacing: { after: 160, line: 240 } } : {}),
  }));
}

function blocks(tokens, ctx = {}) {
  const out = [];
  for (const t of tokens) {
    switch (t.type) {
      case "heading": out.push(new Paragraph({ heading: HEAD[Math.min(6, t.depth + (ctx.shift || 0))], children: inline(t.tokens) })); break;
      case "paragraph": out.push(new Paragraph({ spacing: { after: 120 }, indent: ctx.indent ? { left: ctx.indent } : undefined, children: inline(t.tokens, ctx.quote ? { italics: false, color: "333333" } : {}) })); break;
      case "list": out.push(...list(t, ctx.level || 0)); break;
      case "table": out.push(table(t), new Paragraph({ spacing: { after: 120 }, children: [] })); break;
      case "blockquote": out.push(...blocks(t.tokens, { ...ctx, quote: true, indent: 360 }).map((p) => p)); break;
      case "code": out.push(...codeBlock(t.text, t.lang)); break;
      case "hr": out.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "AAAAAA", space: 1 } }, spacing: { after: 160 }, children: [] })); break;
      case "html": {
        const s = stripTags(t.text).trim();
        if (s) out.push(new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: s, size: 17, color: "666666", font: FONT })] }));
        break;
      }
      case "space": break;
      default: if (t.text) out.push(new Paragraph({ children: [new TextRun({ text: decode(t.text), font: FONT })] }));
    }
  }
  return out;
}

function list(t, level) {
  const out = [];
  for (const item of t.items) {
    let first = true;
    for (const sub of item.tokens) {
      if (sub.type === "list") { out.push(...list(sub, level + 1)); continue; }
      if (sub.type === "text" || sub.type === "paragraph") {
        out.push(new Paragraph({
          numbering: first ? { reference: t.ordered ? "num" : "bullet", level, instance: t.ordered ? listInstance : undefined } : undefined,
          indent: first ? undefined : { left: 720 * (level + 1) },
          spacing: { after: 60 },
          children: inline(sub.tokens || [{ type: "text", text: sub.text }]),
        }));
        first = false;
      } else out.push(...blocks([sub], { level: level + 1, indent: 720 * (level + 1) }));
    }
  }
  if (t.ordered) listInstance++;
  return out;
}
let listInstance = 1;

const md = (text, ctx) => blocks(marked.lexer(text, { gfm: true }), ctx);
const doc = (path, shift = 0) => [
  new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: "Source: ", size: 17, color: "666666", font: FONT }), new TextRun({ text: path, size: 17, color: "666666", font: MONO })] }),
  ...md(read(path).replace(/^<p class="src">.*<\/p>\s*$/m, ""), { shift }),
];
const pageBreak = () => new Paragraph({ children: [new PageBreak()] });
const part = (title) => [pageBreak(), new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: title })] })];

/* ------------------------------------------------------------ content */
const checkpoints = read("docs/02-backlog.md").match(/## 0\. Teacher checkpoints[\s\S]*?(?=\n## 1\.)/)[0].replace("## 0. Teacher checkpoints (kept in sight)", "## Teacher checkpoints (kept in sight)");
const keys = Object.keys(JSON.parse(read("i18n/en.json"))).length;

const coverMd = `# TSIS #01 · Vibe-Coded Personal Website

**Oleg Ukhov** · KBTU, Information Systems, 3rd year · Software Engineering · ${today}

This one document contains the whole submission: the summary below (04_Demo), the report by tasks T1–T8 (01_Report), the AI evidence in T7 (03_AI_Evidence) and the launch screenshots in T8. The repository holds the code and the editable sources of every diagram.

## Submission summary (04_Demo)

| Item | Value |
|---|---|
| Public URL (HTTPS) | ${SITE} |
| Repository | ${REPO} |
| Final commit | \`${commitFull}\` (\`${commit}\`, branch \`main\`) |
| Release tag | \`v1.0-launch\` (site files on the host = commit \`f879686\`; no site file changed after it) |
| Vibe coding platform / AI tool | Claude Code (CLI), model Claude Opus 5.5 |
| Test credentials | none: the site has no login (authentication out of scope, decision D-4) |

**Known limitations**

1. On the student's own phone the site renders slowly and parts of the UI are misaligned (defects D-03, D-04, open; not changed before the deadline). Desktop browsers and emulated phones pass all automated checks.
2. Safari (macOS / iOS) was not tested; no Apple device was available.
3. Free hosting (InfinityFree): bot protection sets its own cookie (\`__test\`) and reloads the first visit once; command-line clients get an empty reply; HSTS limited to one day because the subdomain and its certificate belong to the host.
4. Two Kazakh sentences of the privacy statement were written by the AI and are pending the student's proofreading.
5. The contact form sends nothing itself: it opens a mail draft (\`mailto:\`).

${checkpoints}

## Contents

1. T1 · Requirements baseline and Agile plan (01-requirements, 02-backlog)
2. T2 · Content, privacy and ethics (03-ethics)
3. T3 · Software design and UML (04-design, diagrams)
4. T4 · Vibe-coded implementation (README, AGENTS)
5. T5 · Three-language experience
6. T6 · Testing, security and quality (06-traceability, 07-test-report)
7. T7 · AI workflow and agentic code review: **AI evidence** (verdicts, 08-ai-log)
8. T8 · Deployment, launch evidence and reflection (09-launch, screenshots, 10-reflection)
`;

const t5Md = `- Languages: **Қазақша, Русский, English**, complete on every page: content, navigation, buttons, form messages, alt texts, aria labels, \`<title>\` and meta description.
- Mechanism (D-1): one HTML page per section, text in \`i18n/kk.json\`, \`i18n/ru.json\`, \`i18n/en.json\` with identical key sets (**${keys} keys** each, checked by \`tools/check_i18n.py\`); \`js/i18n.js\` sets \`<html lang>\`, title and description and remembers the choice in \`localStorage\`. Without JavaScript the pages show the Russian text.
- Selector «Қаз / Рус / Eng» in the header of every page and an explicit selector on Home.
- Verified: T-02 (switch on every page, choice remembered), T-03 (298 translated elements per language, none empty or raw), T-08 (form messages in all three languages), T-14 (metadata), T-13 (Kazakh letters on the deployed site, UTF-8).
- Glossary of key terms and the switching sequence: 04-design §1, §4.3, §5. Proofreading status per text: 03-ethics content inventory.`;

const verdictMd = `## AI evidence (03): how to read it

Each exchange below lists the date, tool and model, the context given, the **exact prompt** (original Russian), the response (the agent's summary of what it did, with significant quotes), the output used, problems found, changes made, verification sources and the AI-style pass. Exchange #7 holds the agentic code review with the required verdict table (4 accepted, 1 corrected, 2 rejected). The full raw session transcripts are stored locally by Claude Code and can be shown at the defence.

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
`;

const mmd = readdirSync(join(ROOT, "docs/05-uml")).filter((f) => f.endsWith(".mmd"));
const puml = readdirSync(join(ROOT, "docs/05-uml")).filter((f) => f.endsWith(".puml"));
const diagramsMd = `# Diagrams (rendered from the editable sources in docs/05-uml/)\n\n` +
  mmd.map((f) => `## ${f}\n\n\`\`\`mermaid\n${read("docs/05-uml/" + f).replace(/^%%.*\n/gm, "")}\n\`\`\`\n`).join("\n") +
  `\n## PlantUML sources\n\nThe use-case and component diagrams are kept as PlantUML text in the repository (render with \`java -jar plantuml.jar <file>\`); their content:\n\n` +
  puml.map((f) => `### ${f}\n\n\`\`\`\n${read("docs/05-uml/" + f)}\n\`\`\`\n`).join("\n");

const shots = readdirSync(join(ROOT, "docs/09-launch")).filter((f) => f.endsWith(".jpg")).sort();
const jpgSize = (buf) => { for (let i = 2; i < buf.length;) { const m = buf[i + 1]; const len = buf.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) }; i += 2 + len; } return { w: 1440, h: 900 }; };
const shotBlocks = [new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Launch screenshots (deployed site)")] })];
for (const f of shots) {
  const file = join(ROOT, "docs/09-launch", f);
  const { w, h } = jpgSize(readFileSync(file));
  const phone = /mobile/.test(f);
  const scale = phone ? Math.min(1, 300 / w) : Math.min(1, MAX_IMG_PX / w);
  shotBlocks.push(...image(file, "jpg", Math.round(w * scale), Math.round(h * scale), f));
}

const children = [
  ...md(coverMd),
  ...part("T1 · Requirements baseline and Agile plan"), ...doc("docs/01-requirements.md"), pageBreak(), ...doc("docs/02-backlog.md"),
  ...part("T2 · Content, privacy and ethics"), ...doc("docs/03-ethics.md"),
  ...part("T3 · Software design and UML"), ...doc("docs/04-design.md"), pageBreak(), ...md(diagramsMd),
  ...part("T4 · Vibe-coded implementation"), ...md(`The implementation is the repository (${REPO}); its README and agent instructions follow. The first prompt and the first usable output are exchanges #1 and #3 of the AI log (T7).`), ...doc("README.md"), pageBreak(), ...doc("AGENTS.md"),
  ...part("T5 · Three-language experience"), ...md(t5Md),
  ...part("T6 · Testing, security and quality"), ...doc("docs/06-traceability.md"), pageBreak(), ...doc("docs/07-test-report.md"),
  ...part("T7 · AI workflow and agentic code review (AI evidence)"), ...md(verdictMd), pageBreak(), ...doc("docs/08-ai-log.md"),
  ...part("T8 · Deployment, launch evidence and reflection"), ...doc("docs/09-launch.md"), pageBreak(), ...shotBlocks, pageBreak(), ...doc("docs/10-reflection.md"),
];

const heading = (size, before) => ({ run: { font: FONT, size, bold: true, color: "1B2A5A" }, paragraph: { spacing: { before, after: 120 }, keepNext: true, keepLines: true } });
const document = new Document({
  creator: "Oleg Ukhov",
  title: "TSIS #01 · Oleg Ukhov",
  description: "Report, AI evidence and demo information",
  styles: {
    default: { document: { run: { font: FONT, size: 21 }, paragraph: { spacing: { line: 276 } } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 40, bold: true, color: "FFFFFF" }, paragraph: { spacing: { before: 0, after: 240 }, keepNext: true, shading: { type: ShadingType.CLEAR, fill: "1B2A5A", color: "auto" } } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, ...heading(32, 360), paragraph: { ...heading(32, 360).paragraph, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, ...heading(27, 300), paragraph: { ...heading(27, 300).paragraph, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, ...heading(24, 240), paragraph: { ...heading(24, 240).paragraph, outlineLevel: 2 } },
      { id: "Heading4", name: "Heading 4", basedOn: "Normal", next: "Normal", quickFormat: true, ...heading(22, 200), paragraph: { ...heading(22, 200).paragraph, outlineLevel: 3 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullet", levels: [0, 1, 2, 3].map((l) => ({ level: l, format: LevelFormat.BULLET, text: ["•", "◦", "▪", "•"][l], alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720 * (l + 1), hanging: 360 } } } })) },
      { reference: "num", levels: [0, 1, 2, 3].map((l) => ({ level: l, format: l % 2 ? LevelFormat.LOWER_LETTER : LevelFormat.DECIMAL, text: `%${l + 1}.`, alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720 * (l + 1), hanging: 360 } } } })) },
    ],
  },
  sections: [{
    properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "TSIS #01 · Oleg Ukhov · page ", size: 16, color: "777777" }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "777777" })] })] }) },
    children,
  }],
});

const out = join(DIST, "TSIS1_Oleg_Ukhov.docx");
writeFileSync(out, await Packer.toBuffer(document));
console.log(`dist/TSIS1_Oleg_Ukhov.docx ${Math.round(readFileSync(out).length / 1024)} KB; diagrams as images: ${Object.keys(manifest).length}, printed as source: ${missingDiagrams}`);
