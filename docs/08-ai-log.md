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
- **Changes made:** Grade values were replaced with a neutral wording in `CLAUDE.md` before commit `2f947bb`. Recorded as OS-5 in `03-ethics.md`.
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

---

### Exchange #3 · implementation (with debugging)
- **Date:** 2026-12-05
- **Tool / model (as shown in the interface):** Claude Code (CLI), model `claude-opus-5-5` (Opus 5.5), auto mode
- **Context given:** `CLAUDE.md` (§3 student data, §5 stack, §6 visual concept, §7 writing rules, §11 languages); `docs/01-requirements.md` (FR/NFR/AC), `docs/03-ethics.md` (what may be published), `docs/04-design.md` (wireframes, module table, tokens, decisions D-1…D-7); the portrait file.
- **Exact prompt (Russian, original):**
  > начать фазу 3
- **First usable output:** a three-language dictionary set (`i18n/ru.json` first, then `en.json` and `kk.json`, 241 keys each) and five pages plus `404.html` generated from one shared header/footer template, so the markup of the navigation is identical on every page. The Russian text was copied into the HTML as the no-JS fallback by `tools/sync_fallback.py`.
- **Response (summary):** Built `css/styles.css` (tokens, layout, components, effects, reduced-motion rules), six JS modules (`boot`, `i18n`, `sound`, `effects`, `art`, `main`), self-hosted fonts with a Kazakh glyph check, favicon, `.htaccess`, `README.md`, `AGENTS.md`, `LICENSE`, and `tools/check_i18n.py` for automated i18n checks.
- **Output used:** all of the above, committed in layers (markup, i18n, styles/assets, effects, repo docs).
- **Problems found:**
  1. **Unsourced claims in the first draft of the texts:** the city "Almaty", "work in a shared code base" (team project) and "honestly got hooked" were not in the student data. Removed (risk FC-1). The Daredevil year was dropped for the same reason.
  2. **False positives in the check script:** `check_i18n.py` reported the `form.err.*` keys as unused because JS refers to them as `key: "..."` literals, not `t("...")` calls. Fixed by also counting string literals in JS that match a known key.
  3. **Effects invisible in screenshots (debugging):** headless Chrome on this Windows machine reports `prefers-reduced-motion: reduce` (the OS animation setting), so the site correctly switched effects off. Confirmed with a small media-query probe page; screenshots with effects were then taken with `--force-prefers-no-reduced-motion`. This also showed that the reduced-motion path works.
  4. **Forest layer hidden behind the background:** the hero's z-index −1 layers were painted under the body background. Fixed with `isolation: isolate` on the hero.
  5. **Layout:** a "tall" project card left an empty cell in the three-column grid; replaced by an uneven 3/5 + 2/5 grid. Timeline dots were drawn under the glowing line; fixed with `z-index`.
- **Changes made:** see problems 1–5; design notes in `04-design.md` §10.1; content statuses in `03-ethics.md` §3 set to `drafted`.
- **Verification:**
  - `python tools/check_i18n.py`: "241 keys x 3 languages; keys used: 241 / OK".
  - `npx html-validate "*.html"`: exit code 0, no messages.
  - `node --check` on all six JS files: OK.
  - Colour contrast of text tokens computed: lowest 7.79:1.
  - Headless Chrome screenshots at 1440 px (Home ru, Activities en, Projects kk/en, Plans & Contact ru) and 360 px (Home kk, Education kk): Kazakh letters render in both fonts; no horizontal scroll seen at 360 px.
  - Local server: every page and asset returned HTTP 200.
  - Greps for TODO / lorem / secrets / phone numbers / grades over the site files: no real hits (only the CSS word "tokens" and a hash constant in `art.js`).
  - These are developer checks; the formal tests T-01…T-16 are run and recorded in phase 4.
- **AI-style pass (§7.2 p.8):** yes. Stop-list grep over `i18n/*.json` (EN and RU lists): no hits; at most one long dash per Russian value (script check). Kazakh text still needs the student's proofreading (open item 4 in `03-ethics.md` §9).

---

### Exchange #4 · implementation, refactoring and debugging (redesign: game-style frames)
- **Date:** 2026-12-05
- **Tool / model (as shown in the interface):** Claude Code (CLI), model `claude-opus-5-5` (Opus 5.5), auto mode
- **Context given:** the whole repository (pages, `css/styles.css`, all `js/` modules, `i18n/*.json`), `CLAUDE.md` (§3 student data, §6 visual concept, §7 writing rules), `docs/04-design.md` (D-3 multi-page decision), the check scripts in `tools/`.
- **Exact prompt (Russian, original):**
  > Новый круг редизайна — уровень интерактивности игры. Сначала коммит текущего состояния как rollback-point.
  >
  > 1. НАВИГАЦИЯ КАК В ИГРЕ (главное). Сайт перестаёт быть лентой со скроллом. Каждый раздел — один 
  >    полноэкранный «кадр». Переходы между кадрами вместо скролла:
  >    - кнопки < > ;
  >    - стрелки клавиатуры ←/→;
  >    - курсором: зоны у левого/правого края экрана (подсветка при приближении + клик/удержание), 
  >      можно drag-перетаскивание кадра мышью;
  >    - на мобильном: свайп.
  >    Внутри кадра скролла нет — контент обязан влезать. Прогресс-индикатор (напр. 02/07) в HUD.
  >
  > 2. РАСПРЕДЕЛЕНИЕ И СОКРАЩЕНИЕ ТЕКСТА. Переразложи контент по кадрам: один кадр = одна мысль, 
  >    всё влезает без скролла. Вырежи воду, повторы и украшательные абзацы, оставь тезисы. 
  >    Обязательный контент задания сохранить полностью (образование, предметы, проекты, хобби, 
  >    планы, контакт, privacy statement) — но сжатым. Правь значения в i18n, ключи синхронизируй 
  >    во всех трёх файлах.
  >
  > 3. ФОН — ОБЛАКА. Движущиеся бесшовно: без видимых швов и «чанков», которые летают кусками. 
  >    Непрерывный цикл (длинный слой, тайлинг, маска на краях).
  >
  > 4. ФОН — ДЕРЕВЬЯ. Нынешние мелкие и некрасивые. Нужен заметный масштабный силуэтный лес: 
  >    многослойные контуры деревьев/ветвей на весь кадр, глубокий параллакс, белёное свечение 
  >    по краям в духе Ori. Стилизованные силуэты, не «палочки».
  >
  > 5. КУРСОР-СВЕТЛЯК. Вместо системного курсора — светящийся спрайт с инерцией: 
  >    - подсвечивает частицы и слои фона рядом с собой;
  >    - на ссылках/карточках увеличивается/меняет форму;
  >    - на тач-устройствах и при prefers-reduced-motion отключается.
  >
  > 6. РЕАКЦИЯ БУКВ НА КУРСОР. Проход по заголовкам/ссылкам — посимвольная волна/всплытие/свечение 
  >    (буква за буквой, не блоком). Быстро (150–300ms), не мешает читать.
  >
  > 7. ВРАЩАЮЩИЕСЯ ИНТЕРАКТИВНЫЕ ЭЛЕМЕНТЫ. Больше «живых» компонентов в духе референса с книгами 
  >    (корешки, поворот, раскрытие): 3D-поворот карточек при наведении, flip-карточки, 
  >    вращающиеся медальоны/карты проектов, вращающаяся монограмма на главной. 
  >    Выбери 2–3 места и сделай качественно, а не всё наполовину.
  >
  > 8. СЕКЦИЮ/БЛОК КНИГ — УДАЛИТЬ полностью: разметка, ключи в kk/ru/en, пункты навигации, маршруты.
  >
  > 9. ДАННЫЕ ПО ИГРАМ (правь во всех трёх словарях):
  >    - 100% закрыты: Hollow Knight, Hollow Knight: Silksong, Ori and the Will of the Wisps, 
  >      Celeste, Neva, Terraria, Dead Cells;
  >    - любимая игра ОДНА: Ori and the Will of the Wisps — пометить как любимую;
  >    - в процессе: Rain World, Balatro, Nier: Automata, The Witcher 3, Deep Rock Galactic, 
  >      Sifu, Don't Starve Together;
  >    - остальные (Sea of Stars, Noita, Ori and the Blind Forest, Portal 2, Left 4 Dead 2, 
  >      Kingdom Two Crowns, Dying Light, Beholder, Peak, Ball x Pit, The Forest) — «играл», не закрыт.
  >    Статусы — бейджами на карточках.
  >
  > ОГРАНИЧЕНИЯ:
  > - vanilla HTML/CSS/JS, без библиотек и CDN;
  > - без скролла сохранить: клавиатурную навигацию, фокус-менеджмент, Esc, свайп на 360px, 
  >   переключатель языка на каждом кадре, reduced-motion;
  > - 60fps, не более 2 тяжёлых эффектов на экран;
  > - факты и тексты не выдумывать.
  >
  > ПОСЛЕ РАБОТЫ: повтори все проверки фазы 3 (check_i18n, html-validate, node --check, контраст, 
  > стоп-лист), сними скриншоты всех кадров на 1440 и 360 плюс состояния переходов и курсора, 
  > покажи мне. Отдельный коммит поверх rollback-point.
- **First usable output:** an empty rollback commit `dc0bcb0` with the tag `rollback/pre-frames`, then a plan: keep the five pages (D-3) and turn their sections into frames on one global route of 20 frames; new modules `js/frames.js` (navigation) and `js/cursor.js` (firefly + letters); rewritten `js/effects.js` (clouds, forest, camera) and `js/ui.js`.
- **Response (summary):** Texts in all three dictionaries shortened and regrouped (250 keys); pages regenerated; frame navigation with buttons, arrow keys, PageUp/PageDown/Home/End, edge zones with hold-to-repeat, mouse drag and touch swipe; HUD with counter, dots and route meter; cloud bands that loop without joins; three-layer forest with rim light; firefly cursor; letter reactions; 3D coin, subject flip cards, project book shelf; books removed; game statuses and three new game pictures; stylesheet rewritten for frames.
- **Output used:** all of the above, after the fixes below.
- **Problems found (debugging):**
  1. All six project covers were visible at once: the CSS `display: grid` on `.book__cover` overrode the `hidden` attribute. Fixed with `.book__cover[hidden] { display: none; }`.
  2. The first forest version covered the text: hanging vines read as "sticks with dots", the near layer had large black crowns in the middle of the screen. Vines removed, the near layer reduced to one giant per tile plus low bushes, rim light softened, a soft shade added behind frame content.
  3. Three frames did not fit a 360 × 740 screen (subjects, projects, plans). Mobile spacing tightened and the flip card's back side made an overlay, so the card height comes from its front.
  4. Frames were measured before `cursor.js` split headings into letters, so some frames were wrongly marked as overflowing. Measuring now uses the layout height and runs again after the other scripts (deferred refit).
  5. The edge label showed the chapter name twice ("ПроектыПроекты"): it copied the text of a heading that had already been split into letters (screen-reader copy + letters). Now it reads the dictionary value.
  6. A moved keyboard focus drew a large box around the frame heading; replaced by a quiet dashed outline (focus stays visible).
- **Changes made:** see problems 1–6; requirement and backlog changes recorded in `01-requirements.md` (FR-08, FR-12) and `02-backlog.md` §5; decisions D-8 and D-9 in `04-design.md`; asset record A-08 updated in `03-ethics.md`.
- **Verification:**
  - `python tools/check_i18n.py`: 250 keys × 3 languages, all used, OK.
  - `npx html-validate "*.html"`: exit code 0.
  - `node --check` on all JS files: OK.
  - Contrast of text tokens (computed): lowest 5.11:1 (muted text over the brightest forest colour).
  - Stop-list grep over `i18n/*.json` (EN and RU lists): no hits; at most one long dash per Russian value.
  - Headless Chrome (CDP script): screenshots of all 20 frames at 1440 × 900 and 360 × 740, plus transition, drag, edge-zone, hold, cursor, flip, coin, viewer, swipe and menu states; no console errors. Fit check in kk / ru / en at 1440 × 900, 1280 × 720 and 360 × 740: every frame fits (some scaled to 87–99 %), none falls back to scrolling.
  - Reduced motion and no-JS modes checked by screenshots: no firefly or letter splitting under reduced motion; without JS the frames are ordinary stacked sections and flip cards show both sides.
  - Not yet checked: real phones (iOS Safari, Android Chrome) and a second person; these remain T-10 and T-16.
- **AI-style pass (§7.2 p.8):** yes for EN and RU (script). The shortened Kazakh texts need the student's proofreading.

---

### Exchange #5 · debugging and refactoring (performance, cursor in the card viewer, palette)
- **Date:** 2026-12-05
- **Tool / model (as shown in the interface):** Claude Code (CLI), model `claude-opus-5-5` (Opus 5.5), auto mode
- **Context given:** the state after exchange #4 (commit `b23c6fc`), `css/styles.css`, `js/effects.js`, `js/cursor.js`, `js/ui.js`.
- **Exact prompt (Russian, original):**
  > Если нажать на какую-то игру, то там будет карусель без видного курсора. И еще очень хромает производительность, нужно оптимизровать. Добавь чуть цвета - возможно более ярко синего - голубоватого, чтобы было не так мрачно
- **Response (summary):** The agent measured before changing anything (Chrome DevTools Protocol: compositing layers, frame rate, main-thread time, style-invalidation trace, CPU profile), then fixed the causes it found and measured again.
- **Problems found:**
  1. **Cursor hidden in the card viewer:** the viewer is a modal `<dialog>`, drawn in the browser's top layer above everything in `<body>`, including the firefly; the system cursor was switched off. Fix: the firefly moves into the open dialog and back when it closes (a `MutationObserver` on the root class).
  2. **Performance**, by measurement (headless Chrome, 1440 × 900):
     - composited layers covered 38 megapixels for a 1.3-megapixel screen. The three forest layers were live SVG with CSS `drop-shadow` filters (about 22 Mp together), so revealed parts had to be re-rasterised while the camera moved;
     - the cloud bands were 2 and 3 screens wide with CSS masks;
     - the cursor light and the firefly used `mix-blend-mode: screen`; the viewer used a live `backdrop-filter` blur over the animated background;
     - the active navigation dot animated `box-shadow` (a repaint every frame); the firefly ring animated `width`/`height` (layout every frame);
     - all 20 frames had `will-change`, and every card had a resting 3D transform (one GPU layer each);
     - the particle canvas was redrawn at 1.5× resolution 60 times a second;
     - the cloud texture (about 0.5 s of computation) was rebuilt on every page.
- **Changes made:**
  - forest layers became pictures drawn once (SVG data URL with the rim and glow baked in) and moved with transforms only; decision D-10;
  - the cloud bands are two tiles wide without masks;
  - no blend modes and no live blur; the grain, shade and vignette are merged into one static layer;
  - no `box-shadow` animation and no rotating rays;
  - the firefly changes state with transforms only;
  - GPU layers exist only for moving frames and tilted cards;
  - particles are drawn at 1× resolution and 30 fps, and pause behind an open card;
  - the cloud texture is cached in `sessionStorage` for the visit;
  - transforms are written only when a layer really moves.
  - Palette: a brighter blue and cyan night (background, aurora, forest, clouds, panels, glow); the light blue was lightened to `#80cfff` and the shade behind text raised for contrast.
- **Verification:**
  - Composited area 38.0 → 19.2–20.1 Mp. Headless frame rate during mouse movement went from 7–19 to 101–119 fps. These are relative numbers from a software-rendered headless browser, not from the student's laptop.
  - Style-invalidation trace: no per-frame layout from the cursor any more.
  - Screenshots: the firefly is visible over the open card (as a ring over its buttons) and comes back after the card closes.
  - Contrast measured from screenshot pixels behind the text: muted text 5.05:1, light-blue labels 5.19:1 (both above 4.5:1).
  - `check_i18n`, `html-validate` and `node --check` all OK. Fit check in kk/ru/en at 1440 × 900, 1280 × 720 and 360 × 740: no frame overflows.
- **AI-style pass (§7.2 p.8):** no new site text in this exchange.

### Exchange #6 · implementation and debugging (glass cards, medals, display font, living text)
- **Date:** 2026-12-05
- **Tool / model (as shown in the interface):** Claude Code (CLI), model `claude-opus-5-5` (Opus 5.5), auto mode
- **Context given:** the state after exchange #5 (commit `b87b8e8`), `css/styles.css`, `js/effects.js`, `js/frames.js`, `i18n/*.json`, the font rules in `04-design.md` §7.2 (OFL, self-hosted, must contain ә ғ қ ң ө ұ ү һ і).
- **Exact prompt (Russian, original):**
  > отлично, гораздо плавнее. Сделай увеличение всех карточек и как-будто радужное, но в голубых тонах свечение. Возможно с небольшим розовым отливом. Должен получаться чуть стеклянный эффект. На слайде с достижениями эти монетки с цифрами не очень вписываются в окружение. Можешь еще сделать шрифт кириллицы поинтереснее. И добавить какой-то постоянный цикличный эффект всему тексту, не только заголовкам. Желательно тоже радужный как описано выше
- **Response (summary):**
  - Glass cards: a tinted pane with a light sheen and a lit upper edge; the rim is a 1 px conic gradient (blue, violet, a little pink) through a mask. On hover the card grows (5 %, small cards 7 %, big blocks 2 %, the form not at all), the rim lights up and turns, and a blue and pink glow spills around it.
  - Medals: the gold coins became glass lenses with the same iridescent rim.
  - Font: ten OFL families with Cyrillic were rendered side by side with the Kazakh letters. Unbounded, Philosopher, Jura and Handjet drew some Kazakh letters with a fallback font and were dropped; Tektur was chosen for the game-HUD look. Cormorant Garamond was removed (files, licence, credits in kk/ru/en).
  - Living text: a colour wave through the letters of every heading and an iridescent shine across the other text.
- **Problems found and fixed:**
  1. **First version too slow.** It used CSS `@keyframes` with `steps()` on every letter and every line. A trace showed that Chrome still restyled them every frame: on the subjects frame about 5 800 letter and 6 500 line invalidations in 3 s, and style time roughly doubled. Rewritten so one 10 Hz timer writes a phase `--t` on the active frame and CSS derives the colours from it (`sin`/`cos` per letter, `background-position` for the shine). The invalidation count went back to the level before the effect (185 vs 182 style recalcs in 3 s). Decision D-11.
  2. **The shine was invisible** in the first screenshots: light text mixed with light tints looks the same. The tints were made more saturated, then made lighter again after the contrast check below.
  3. **Contrast.** With saturated tints the estimate fell to 3.0:1 on the brightest background behind text (98th percentile of the pixels measured in screenshots: rgb(45, 78, 138)). The tints were changed to pastel; every tint now keeps at least 4.6:1 for text and 4.96:1 for the heading wave on that background.
  4. **Wider font broke two layouts** that a vertical fit check cannot see. A new horizontal check over all headings (kk/ru/en × 1440, 1280, 768, 360) found "Қызығушылықтар" running into the journal card, and chapter titles on Home squeezed into a 66–80 px column (that problem was already there with the old font, but smaller). Fixes: `frames.js` shrinks a heading only when a word is wider than its column; the Home cards put the title across the card and use four columns from 1100 px; album captions may break inside a word as a last resort.
- **Verification:**
  - `fontTools`: Tektur contains all of ә ғ қ ң ө ұ ү һ і and the capitals.
  - Horizontal check: 0 overflowing headings in 3 languages × 4 sizes. Before the fixes it reported 32 findings; the same check on the previous commit (old font) reported 21.
  - Fit check: no frame overflows; the smallest scale is 0.855, the minimum allowed is 0.84.
  - Screenshots at fixed phases of the clock show the wave and the shine. Under reduced motion nothing moves and cards do not grow; without JavaScript the page shows plain text.
  - `check_i18n`, `html-validate` and `node --check` all OK.
- **AI-style pass (§7.2 p.8):** the only changed site text is the font credit line in kk/ru/en (font name only).

---

### Exchange #7 · review (agentic code review, phase 5)
- **Date:** 2026-12-05
- **Tool / model (as shown in the interface):** Claude Code (CLI), model `claude-opus-5-5` (Opus 5.5), auto mode
- **Context given:** `CLAUDE.md` (§4 privacy, §5 stack, §8 T7, §13 review table); `docs/01-requirements.md` (FR/NFR/AC as the review baseline); `docs/03-ethics.md`; `AGENTS.md`, `README.md`; the whole site (`*.html`, `.htaccess`, `js/*.js`, `css/styles.css`, `i18n/*.json`); `git log` (to use earlier fixes as evidence).
- **Exact prompt (Russian, original):**
  > начинай 5 фазу. Все решения принимай вручную
- **How the review was run:** the agent reviewed the code against four lenses (requirements, security, accessibility, maintainability), then checked every finding on its own before deciding: grep over the repository, a regex test of the `.htaccess` rules, a DOM dump of the merged page from headless Chrome, a fit measurement under device emulation (Chrome DevTools Protocol, 360 × 740, 768 × 1024, 1440 × 900, kk/ru/en), and the project's check scripts. Following the prompt, the agent also made the accept / correct / reject decisions; the student confirms them before checkpoint #04.
- **Areas reviewed with no finding:** no `innerHTML`, `eval` or `document.write` in `js/` (dictionary text goes through `textContent`, D-6); every `target="_blank"` link, in HTML and in `ui.js`, has `rel="noopener noreferrer"`; `?lang=` is checked against a whitelist in `boot.js`; the mail draft encodes subject and body with `encodeURIComponent`; no cookies are written by the code (`document.cookie` is never used); the card viewer returns focus to its trigger and Esc closes it; no IDs clash between pages when their frames join one document (script check: only `main` and `site-nav` repeat, and those are not imported); the CSS classes that look unused (`frame-edge--next`, `is-link`, `is-prev`, `is-next`, `is-text`) are built in JS (`frames.js:219`, `cursor.js:178`); the five `!important` are the reduced-motion override and one documented margin.

#### Findings and decisions

| # | Lens | Finding (agent's suggestion) | Decision | Evidence |
|---|---|---|---|---|
| 1 | Requirements / privacy (NFR-04, AC-17) | The privacy statement says the browser keeps "just the language and sound settings", but `boot.js`, `frames.js` and `effects.js` also write `sessionStorage` (the direction the next page slides in from; a cached cloud picture). "No cookies" is stated as if it covered the host too. Suggestion: say exactly what the browser keeps and that the *site itself* sets no cookies. | **accepted** | `grep sessionStorage js/*.js` → `boot.js:63`, `frames.js:418`, `effects.js:404/412`; no `document.cookie` anywhere. `privacy.text` rewritten in kk/ru/en, draft statement in `03-ethics.md` §8 updated, `sync_fallback.py` run. Fit measured after the change: privacy frame at 360 × 740 / 768 × 1024 / 1440 × 900 in all three languages has scale 1, content 433 px in a 591 px frame, page width = viewport width (no horizontal scroll). Open item for T-12: check in DevTools whether InfinityFree adds its own cookie; if it does, add one sentence about the host. |
| 2 | Security / privacy | `.htaccess` hides `docs/`, `tools/`, `.git/`, `.tmp/`, but not `CLAUDE.md`, `AGENTS.md`, `README.md` or `.claude/`. If one of them is uploaded by mistake, the instruction file with the privacy classification becomes a public URL. `.claude/worktrees/` is also not ignored by git. Suggestion: return 404 for these paths; ignore the folder. | **accepted** | Second `RedirectMatch` line and `.claude` added. The patterns were tested with Python's `re` (same syntax as Apache PCRE for these rules): `/CLAUDE.md`, `/README.md`, `/.claude/x`, `/docs/…`, `/tools` → blocked; `/index.html`, `/docsx.html`, `/css/styles.css`, `/i18n/kk.json`, `/assets/fonts/OFL-Tektur.txt` → served. `.claude/worktrees/` added to `.gitignore`; `git status` no longer lists it. Live check after upload: T-12. |
| 3 | Maintainability (NFR-07) | `README.md` still says "Status: iteration 1 prototype (checkpoint #03)", although the site has been through iteration 2 (frame navigation, D-14). Suggestion: update the status line. | **accepted** | Status line now names iteration 2, the finished review and the pending phases 4 and 6. `AGENTS.md` already points to `06-traceability.md` / `07-test-report.md`; those files are created in phase 4, so the reference was left as it is. |
| 4 | Privacy (NFR-04: "no … scholarship data on the site **or in the repository**") | `CLAUDE.md` §3.3 and `03-ethics.md` P-05 / P-09 / OS-2 name concrete private facts (a scholarship-related remark and a housing detail) instead of categories. The repository will be public. Suggestion: replace them with categories and rewrite git history so the text disappears from old commits too. | **accepted** (after the student's decision) | First the agent applied only the first half and proposed to keep the history, because commit IDs are cited as evidence. The student decided on 2026-12-05, before the first push, to rewrite it. Done with `git filter-branch --tree-filter` over all 34 commits and both tags (`rollback/pre-frames`, `pre-visual-polish`); a full bundle of the old history is kept locally in `.tmp/` (git-ignored, never pushed). Check: `git grep` for the removed phrases over every commit reachable from `main` and the tags returns nothing; commit subjects are identical before and after; the final tree differs only in this row. Every commit ID cited in `docs/` was replaced with its new ID from the old→new map. Known leftover: the message of commit `b23c6fc` still names the rollback commit by its old ID `4e6f979`; the tag `rollback/pre-frames` in the same line resolves it. The merged leftover branch `worktree-visual-polish` and its worktree were removed. |
| 5 | Security (NFR-05) | No HSTS header. Suggestion: `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`. | **corrected** | HSTS added, but as `max-age=86400` without `includeSubDomains` and `preload`. Reasons: (a) the HSTS preload list requires control of the registrable domain, and `freedev.app` belongs to the host; (b) TLS is run by the free host, so a one-year pin would lock visitors out for a year if the certificate ever lapses; a one-day value still upgrades repeat visits. The header has no condition, because browsers ignore HSTS sent over plain HTTP (RFC 6797 §8.1); a first draft with an `expr=` condition used mod_rewrite syntax (`%{HTTP:…}`) that `ap_expr` does not accept and could have turned every request into HTTP 500, so it was dropped before commit. It sits inside `<IfModule mod_headers.c>`. Live check (`curl -I`) after upload: T-12. |
| 6 | Accessibility (NFR-02: "one `h1` per page") | After the merge (D-14) the document holds the frames of all five pages, so it contains five `h1` elements. Suggestion: demote the other pages' `h1` to `h2` when they are imported. | **rejected** | Headless Chrome DOM dump of Home after the merge (1440 × 900, 15 s virtual time): 20 frames, 5 `h1`, but 19 frames carry both `inert` and `aria-hidden="true"` and exactly one (`#hello`) is exposed. Assistive technology therefore sees one `h1` at a time; when another chapter becomes current, its own `h1` is exposed and the title, description and `aria-current` follow (`frames.js` `setChapter`). Demoting would break the heading order of each page when it is opened directly. |
| 7 | Performance (NFR-06) | `.htaccess` sends no caching headers. Suggestion: `mod_expires` with one-year lifetimes for CSS, JS and fonts. | **rejected** | File names carry no version or hash, so a long lifetime would keep old scripts in visitors' browsers after a new upload. This already happened during development: commit `1a88525` fixes a card viewer that failed with a stale cached `art.js` calling a function that only the new version had. Versioned file names would need a build step, which C-2 excludes. Default host caching stays. |

Summary: 4 accepted, 1 corrected, 2 rejected (minimum required: 3 / 1 / 1).

- **Output used:** findings 1–4 as proposed (4 after the student's decision); 5 in the corrected form; 6 and 7 not applied.
- **Problems found in the agent's own work during verification:**
  1. The first `.htaccess` HSTS line used a condition in the wrong expression syntax (see finding 5); caught on re-reading before any upload.
  2. The first 360 px screenshots looked cut off on the right. The same crop appeared on the version before the change (`git stash`), so it was a tool limit (headless Chrome does not shrink the window below its minimum width), not a layout bug. The fit numbers above were then measured with device emulation instead of window size.
- **Verification:** `python tools/check_i18n.py` → "249 keys x 3 languages … OK"; `npx html-validate "*.html"` → exit 0; `node --check js/*.js` → OK; stop-list grep over `i18n/en.json`, `i18n/ru.json` → 0 hits; the new Russian text has no long dash.
- **AI-style pass (§7.2 p.8):** yes for the new `privacy.text` (EN, RU). The Kazakh sentence ("қойынды ашық тұрғанда бірнеше техникалық мәнді") is AI-written and must be proofread by the student.

### Exchange #8 · testing (phase 4: traceability, executed tests, defects)
- **Date:** 2026-12-05 / 2026-12-06
- **Tool / model (as shown in the interface):** Claude Code (CLI), model `claude-opus-5-5` (Opus 5.5), auto mode
- **Context given:** `CLAUDE.md` §8 T6 and §12 (test pool T-01 … T-16, "never invent results"); `docs/01-requirements.md` (AC-01 … AC-21 as the test basis); the whole site; the browsers installed on the laptop.
- **Exact prompt (Russian, original):**
  > что там с фазой 4 и стипендией еще? реши все чтобы проблем не было. Название я поменял, если на уровне кода нужно что-то сделай, то поменяй тоже, поменялась только цифра с 2 на 1
- **Response (summary):** The agent wrote two dependency-free test drivers instead of a checklist to tick by hand: `tools/run_tests.mjs` drives Chrome and Edge through the DevTools Protocol (real mouse and keyboard events, device emulation for 360 / 768 / 1440 px, reduced-motion emulation, blocked requests for error cases, an `AudioContext` probe installed before the page scripts); `tools/firefox_smoke.mjs` drives Firefox through WebDriver BiDi. Each test checks values against the dictionaries in `i18n/*.json`, not against strings typed into the test, so a wrong translation key fails the test. Results go to `.tmp/test-results.json`; the report copies the numbers from there.
- **Output used:** both drivers; tests T-01 … T-09, T-11, T-14, T-15, T-15b, T-17, T-18 (T-19 came with exchange #9); `06-traceability.md`; `07-test-report.md` with the security review.
- **Problems found:**
  1. **Site defect D-01:** language buttons and the sound toggle in the mobile menu were 40 px tall (NFR-01: 44 px). Fixed in commit `693c154`, retested in T-04/T-05.
  2. **Nine test-tool defects** (TD-01 … TD-09 in `07-test-report.md` §4.2): the first failing runs were the tests' fault, for example `element.click()` is not a user gesture, so audio could never unlock (TD-04); `\d` inside a template literal silently became `d` (TD-06); headless Edge without a GPU never answers a `requestAnimationFrame` probe (TD-07). Every failure was traced to its cause before it was called a test defect; none was "fixed" by weakening the expected value.
  3. A PowerShell clean-up that killed browser processes by command line also matched the agent's own shell (it contained the profile name). Since then processes are filtered by name.
- **Changes made:** D-01 fix; test code fixes; docs `06`, `07`; backlog BL-54, BL-55.
- **Verification:** final runs on 2026-12-06: Chrome 16/16 tests, 268 checks, with every external URL requested (61 answer 2xx/3xx); Edge all functional checks pass, T-15 after TD-07; Firefox 19/19. Static checks: `check_i18n.py` (249 keys × 3), `html-validate` (no errors), `node --check`.
- **What the agent could not test and left to the student:** T-10 on Safari/iOS/Android, T-12 and T-13 on the deployed site, T-16 with another person, the phone measurement in `07` §6.3. These are marked "Pending" in `06` and `07`, not filled with expected values.
- **AI-style pass (§7.2 p.8):** not applicable (no site text changed).

### Exchange #9 · debugging and refactoring (performance on phones: complaint → measurement → fix)
- **Date:** 2026-12-06
- **Tool / model (as shown in the interface):** Claude Code (CLI), model `claude-opus-5-5` (Opus 5.5), auto mode
- **Context given:** the state after phase 4 tests (commit `d58173b`); `css/styles.css`, `js/boot.js`, `js/effects.js`, `js/art.js`, `js/main.js`, `js/frames.js`; decisions D-11 … D-14 in `04-design.md`; NFR-06.
- **Exact prompt (Russian, original; sent by the student in the middle of the phase 4 session):**
  > 1. Облегчённый режим для телефонов (pointer: coarse или узкий экран): без плёнки пузыря, без «живого текста», без вращающихся рамок, без частиц, без пререндера. Облака замедлены или статичны. Склейка страниц только на ПК.
  > 2. На ПК: плёнка пузыря только на картинке под курсором, а не на всех сразу; таймер «живого текста» реже или только для заголовков.
  > 3. Замерить до и после: в Chrome DevTools с замедлением CPU в 4–6 раз и, если возможно, на вашем телефоне через удалённую отладку. Headless-замеры (12–32 fps) без GPU тут не показательны.
  > 4. Прогнать тесты фазы 4 заново (tools/run_tests.mjs) и записать изменения в backlog и AI-журнал отдельным обменом. Это ещё и хорошая история для отчёта: «пользователь пожаловался → замер → исправление».
- **Why the student asked:** in the manual user test (T-16) the student's roommate used the site and complained about freezes on the phone (and about crooked blocks on the music and contact slides, fixed earlier: BL-45, BL-48). Earlier frame rates in this log (12–32 fps) came from headless Chrome started with `--disable-gpu`, which renders in software; they said nothing about a real device.

#### 1. Measure first
The agent wrote `tools/perf_measure.mjs`: headless Chrome **without** `--disable-gpu`, so it renders on the laptop's real GPU (reported renderer: ANGLE, AMD Radeon 780M, Direct3D 11), and slows the CPU 4× and 6× with `Emulation.setCPUThrottlingRate` (the same mechanism as the DevTools "CPU: 4× / 6× slowdown" setting). Six scenarios, each run three times, median reported:
- desktop 1440 × 900: the pointer sweeping across the album pictures; a text frame left alone (reading); walking through frames with the arrow key;
- phone 360 × 740, DPR 3, touch, `pointer: coarse`: Home left alone; the album pictures left alone; walking through frames.
Frame rate comes from `requestAnimationFrame` timestamps in the page; "slow" frames are those longer than 33.4 ms; style, layout and script time come from `Performance.getMetrics`. Each run also records the state (light mode, number of films, frames in the document, particles, speculation rules), so before and after can be told apart in the JSON (`.tmp/perf-before.json`, `.tmp/perf-after.json`, git-ignored).

**Diagnosis from the "before" run:** on every scenario most of the main-thread time was **style recalculation**, not script or layout (for example, the phone album frame at 6×: 704 of 994 ms per second). Two sources:
1. `filmLight` in `effects.js` wrote four custom properties on **every film on screen 15 times a second**, not just the hovered one (71 films after the merge; 18 on the album frame);
2. the living-text clock wrote `--t` on the **whole active frame** ten times a second, and CSS derived a shine for all body text from it, so every text element restyled.
The phone was paying for both without even having a pointer: touch screens ran the film drift on the same clock.

#### 2. Changes made
- **Light mode (new decision D-15).** `boot.js` sets `OU.lite` and `html.lite` for `(pointer: coarse), (max-width: 767.98px)`, once per load. In light mode: `art.js` creates no film; `effects.js` creates no particle canvas and does not start the text clock; `main.js` adds no speculation rules (no prerender); `frames.js` does not merge the other pages into the document; CSS stops the turning iridescent rims (`iri-turn`) and the cloud and fog drift. Kept: the forest, frames and their transitions, sound, the cursor-free glass.
- **Desktop film:** only the picture under the pointer (or pressed, or holding focus) shows its film (`visibility` switched by `:hover/:active/:focus-within` on the picture); `filmLight` writes only to that one film. The quiet 15-per-second path for all other films was removed.
- **Desktop living text:** headings only (the shine across body text was removed); the clock writes `--t` on the split headings of the active frame (`.letters`), not on the whole frame.

**Intermediate result (same script, after these changes):** phone scenarios already at 60 fps idle; desktop reading frame at 6× only 25.5 → 39.2 fps. The agent then looked for what still restyled an idle desktop frame. With a small probe (pause all animations / clear all intervals / stop `requestAnimationFrame`, one at a time, measuring style time at 4×) the text clock still accounted for most of it. A trace showed 59–60 style recalculations a second instead of the expected 10: each tick of the clock changed the letters' colour, and `.ch` has `transition: color 0.2s`, so **every tick started a 0.2 s transition on every letter**, and the page restyled every frame without pause. Two more fixes:
- no colour transition on the clock-driven letters (`transition-property: transform, text-shadow` there); a tick moves the hue by about 4.5°, the steps do not show;
- the turning rim of the glow button is paused outside the frame on screen.
One idea was tested and **dropped**: moving the cloud and aurora keyframes to viewport units, in case percentage transforms kept them on the main thread. The trace did not change (121 recalculations in 2 s before and after), so the change was reverted.

#### 3. Result (same machine, same script, median of 3 runs)

| Scenario | CPU | fps before → after | p95 frame, ms | slow frames, % | style work, ms/s | main-thread tasks, ms/s |
|---|---|---|---|---|---|---|
| desktop: pointer over the album pictures | 4× | 10.5 → **34.5** | 150.7 → 50.1 | 93.5 → 31.9 | 675 → 412.5 | 1007.9 → 966.7 |
| desktop: pointer over the album pictures | 6× | 5.2 → **19** | 300.7 → 83.5 | 100 → 76 | 705.3 → 432.7 | 1024.3 → 999.3 |
| desktop: reading a text frame (idle) | 4× | 49.4 → **59.9** | 33.5 → 16.8 | 8.6 → 0 | 373.2 → 197.2 | 641.7 → 413.1 |
| desktop: reading a text frame (idle) | 6× | 25.5 → **53.1** | 83.6 → 33.4 | 40.6 → 4.7 | 617 → 321.1 | 964 → 637.9 |
| desktop: walking frames | 4× | 33.8 → **42.7** | 83.4 → 50.1 | 23.9 → 12.4 | 505.7 → 406 | 1154.5 → 1097.9 |
| desktop: walking frames | 6× | 12.4 → **17.6** | 267.2 → 167 | 88.6 → 73.6 | 672.8 → 517.4 | 1305.4 → 1246.9 |
| phone: home screen (idle) | 4× | 59.4 → **59.9** | 16.8 → 16.8 | 0.8 → 0 | 278.5 → 57.2 | 600.1 → 165 |
| phone: home screen (idle) | 6× | 47.6 → **59.9** | 33.5 → 16.8 | 15.3 → 0 | 413.5 → 74.3 | 879.8 → 268.1 |
| phone: album pictures (idle) | 4× | 28 → **59.9** | 66.9 → 17.1 | 38.7 → 0 | 581.6 → 34 | 854.8 → 149.6 |
| phone: album pictures (idle) | 6× | 14.3 → **59.9** | 134.1 → 16.8 | 51.7 → 0 | 704 → 60.6 | 993.7 → 244.5 |
| phone: walking frames | 4× | 39.2 → **51.4** | 66.8 → 17.3 | 17.7 → 3.5 | 510 → 267.4 | 1064.8 → 915.4 |
| phone: walking frames | 6× | 17.4 → **51** | 133.6 → 33.3 | 64 → 4.8 | 702.2 → 279.7 | 1268.2 → 1025.7 |

Reading the table:
- **Phones:** an idle page is now at 60 fps with the CPU slowed 6× (before: 14–48 fps), style work dropped 5–17×. Walking through frames on a phone at 6×: 17 → 51 fps.
- **Desktop:** reading a text frame is at 60 fps at 4× (49 before). The pointer sweeping across many pictures at 4× went from 10 to 35 fps; at 6× it is still under 30 fps (19). This is a sweep across 18 tilting cards at a sixth of the CPU speed; without throttling every scenario, desktop and phone, runs at 59–60 fps (`07-test-report.md` §6.2).
- Main-thread task time on the desktop sweep barely moved (1008 → 967 ms/s) while style time fell by 260 ms/s: at 4–6× the main thread is always full, the gain shows as more frames done in the same time.

- **Output used:** all changes above except the viewport-unit experiment.
- **Problems found in the agent's own work:** (1) the first "after" run showed less gain on the desktop reading frame than expected, which led to the transition finding; without the second measurement it would have been missed. (2) The first desktop half of T-19 timed out: it reopened `activities.html#albums` after the phone half, and a change of hash alone does not reload the page; the URL now differs (`?desktop`).
- **Verification:** `tools/perf_measure.mjs` before/after (table above); new test **T-19** (light mode at 360 px with touch: `lite` class, 0 visible films, no particle canvas, 8 frames in the document, no speculation rules, no `fx-text`, no running `iri-`/`drift-2` animations, frames still change; at 1440 px: full effects, 20 frames, films hidden at rest, exactly one film visible under the pointer); T-04/T-05 now walk the frames page by page, because phones no longer have a merged deck; the full phase 4 suite rerun in Chrome, Edge and Firefox (exchange #8, `07-test-report.md`).
- **Follow-up on the real phone (2026-12-06, after launch):** the student opened the deployed site on their own phone: rendering is still slow and parts of the UI are misaligned. The emulated gains did not carry over to the device; CPU throttling slows the processor, not the phone's GPU or its high-density screen. The student decided not to change the site again before the deadline; recorded as open defects D-03 and D-04 (`07-test-report.md` §4.1, `09-launch.md` §6). Lesson for the report: the student's earlier warning about headless numbers applies to emulation as well; only a measurement on the device itself (`07-test-report.md` §6.3) would settle it.
- **AI-style pass (§7.2 p.8):** not applicable (no site text changed).

### Exchange #10 · implementation and testing (deployment, phase 6)
- **Date:** 2026-12-06
- **Tool / model (as shown in the interface):** Claude Code (CLI), model `claude-opus-5-5` (Opus 5.5), auto mode
- **Context given:** `CLAUDE.md` §14 (InfinityFree, HTTPS, no passwords in the repository); `.htaccess`; the test tools from exchanges #8 and #9; the subdomain created by the student.
- **Exact prompts (Russian, original):**
  > туториал на infinityfree. зарегался, что именно нужно создать
  >
  > (the student sends the account link for `24b032091.freedev.app`) Насчет ssl он сказал что для subdomain больше нельзя
  >
  > загрузи сам файлы
- **Response (summary):** a step-by-step guide (account, subdomain, SSL, upload), then, on request, the upload itself. To keep the FTP password out of the chat and the repository, the agent wrote `tools/deploy_ftp.sh`, which reads it from a git-ignored netrc file that the student fills in by hand; the agent only ever printed the file's shape with the password hidden.
- **Problems found and fixed:**
  1. The student's `! notepad .tmptp.netrc` ran in a POSIX shell, which ate the backslash: the file was created as `.tmpftp.netrc` in the repository root, a path **not** covered by `.gitignore`, and held only the password. The agent moved it into `.tmp/` before anything was committed and completed the netrc line around the password without displaying it.
  2. Every upload ended with `451`: Windows curl (schannel) and this FTP server disagree on closing a TLS data channel. Fixed with `--ftp-ssl-control` (login encrypted, public files sent plain).
  3. `curl` against the site got empty replies: the host's bot protection. The agent switched the live checks to a real browser and wrote `tools/live_check.mjs`.
  4. The live check found a host cookie (`__test`), which made the privacy statement incomplete. Statement extended in kk/ru/en, redeployed, retested (`09-launch.md` §4).
  5. `/.git/config` gave no HTTP status at all; the agent checked the page (browser error page, connection closed by the host) before counting it as "not served", and wrote that down instead of calling it a 404.
- **Verification:** the full suite against the host (16 / 16, 268 checks), `live_check.mjs` (16 / 16), screenshots in `docs/09-launch/` looked at one by one.
- **AI-style pass (§7.2 p.8):** yes for the new privacy sentence (EN, RU); the Kazakh sentence is AI-written and must be proofread by the student.

## Coverage of exchange categories (T7)

| Category | Exchanges |
|---|---|
| planning | #1, #2 |
| implementation | #3, #4, #6, #9, #10 |
| testing | #8, #9 (measurement before and after), #10 (deployed site) |
| debugging | #3, #4, #5, #6, #9 |
| refactoring | #4, #5, #9 |
| review | #7 |

All six categories are covered (T7 asks for at least six exchanges across planning, implementation, testing, debugging, refactoring and review).

Not yet logged: the sessions behind commits `fb37cbd` … `b2a64a8` (shade and privacy frame, bubble film, firefly and tilt changes, one-document route D-14, iOS fixes). Their exact prompts are not in this file; they must be added from the session history rather than reconstructed from memory.
