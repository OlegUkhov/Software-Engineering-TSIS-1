# 08 · AI workflow log

Every meaningful exchange with an AI tool is recorded here. Full responses that are too long for this file are summarised with the key quotes; the student's assessment is written in the "Verification" and "AI-style pass" lines.

---

### Exchange #1 · planning
- **Date:** 2026-12-05
- **Tool / model (as shown in the interface):** Claude Code (CLI), model `claude-opus-5-5` (Opus 5.5), effort level "high"
- **Context given (context engineering):** `CLAUDE.md` with the full assignment (requirements, constraints, privacy rules, phase plan §17, student data block §3); repository map (empty repo: `.gitignore`, `CLAUDE.md`, one image in `assets/img/`).
- **Exact prompt (Russian, original):**
  > Прочитай CLAUDE.md и работай автономно по плану §17.В plan-режиме покажи план фазы 1, после approve работай в auto до следующего STOP. Не останавливайся на мелочах — решай сам и записывай в docs/.
- **Response (summary):** The agent inspected the repository, viewed the portrait to check it for other people or personal data, asked one question about the image's origin (answer: AI-generated from the student's own photo), and produced a phase-1 plan: three documents (`01-requirements`, `02-backlog`, `03-ethics`), four self-made decisions (docs in English; remove exact grade values from `CLAUDE.md` before the first commit; rename the portrait in phase 3; contact via `mailto:` form), git steps, a stop-list check and a verification list.
- **Output used:** The plan was approved by the student without changes and executed.
- **Problems found:** The instruction file itself contained exact GPA values; committing it to a public repository would publish grades, which the assignment forbids. The agent found this while planning, not the student.
- **Changes made:** Grade values were replaced with a neutral wording in `CLAUDE.md` before commit `4ac4220`. Recorded as OS-5 in `03-ethics.md`.
- **Verification:** `grep` for the grade values over the repository returns nothing; ID counts in `01-requirements.md` checked by script (13 FR, 9 NFR, 11 US, 21 AC; no duplicates); stop-list grep over `docs/` returns nothing.
- **AI-style pass (§7.2 p.8):** yes, stop-list grep run on `docs/*.md`, no hits. Student review of wording: pending (checkpoint #01).

---

### Exchange #2 · planning (software design)
- **Date:** 2026-12-05
- **Tool / model (as shown in the interface):** Claude Code (CLI), model `claude-opus-5-5` (Opus 5.5), effort level "high", auto mode
- **Context given:** `CLAUDE.md` §5–§7, §11 (stack, visual concept, anti-template rules, i18n rules); `docs/01-requirements.md` (FR/NFR/AC IDs); `docs/03-ethics.md`; the agent's own phase-1 output.
- **Exact prompt (Russian, original):**
  > начинай фазу 2, не жди ответа учителя. Инструмент использованный для портрета - Gemini
- **Response (summary):** Updated the portrait record in `03-ethics.md` (tool: Google Gemini). Produced `docs/04-design.md` (glossary kk/ru/en, sitemap, low-fidelity wireframes for Home desktop/mobile, Education, Projects/Activities, Plans & Contact mobile, architecture, module table, language-switch mechanism, data storage, design tokens, fonts, effect budget per page, sound map, hosting notes, 7 design decisions with trade-offs, reused components) and six diagram sources in `docs/05-uml/` (Mermaid sitemap, two sequence diagrams, class diagram; PlantUML use-case and component diagrams).
- **Output used:** All files committed for checkpoint #02.
- **Problems found:**
  1. The agent tried to validate the diagrams by rendering them locally (downloading the PlantUML jar; running Mermaid CLI). Both actions were blocked by the tool's permission classifier, so the diagrams are **not yet render-validated**.
  2. On manual review the agent found Mermaid constructs that often fail to parse (quoted text in class-diagram relation labels, a generic type with a comma, a subgraph title with spaces) and simplified them.
  3. The Kazakh column of the glossary is AI-proposed and must be proofread by the student (risk BG-2).
  4. Font choices assume full Kazakh glyph coverage; this is checked in phase 3 before font files are committed.
- **Changes made:** Simplified Mermaid syntax; added fallback fonts; added `05-uml/README.md` with render commands.
- **Verification:** Pending: render all `.mmd` files with Mermaid CLI or mermaid.live and all `.puml` files with PlantUML, and record the result here. Done: stop-list grep over `docs/` (only hit: the method name `unlock()`, a code identifier, not prose); every FR/NFR/AC ID referenced in the design and diagrams exists in `01-requirements.md` (script check, no undefined IDs).
- **AI-style pass (§7.2 p.8):** yes, stop-list grep run on `docs/*.md`.
