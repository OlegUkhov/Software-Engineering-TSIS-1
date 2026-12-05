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
- **First usable output:** an empty rollback commit `4e6f979` with the tag `rollback/pre-frames`, then a plan: keep the five pages (D-3) and turn their sections into frames on one global route of 20 frames; new modules `js/frames.js` (navigation) and `js/cursor.js` (firefly + letters); rewritten `js/effects.js` (clouds, forest, camera) and `js/ui.js`.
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
- **Context given:** the state after exchange #4 (commit `4a4170c`), `css/styles.css`, `js/effects.js`, `js/cursor.js`, `js/ui.js`.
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
- **Context given:** the state after exchange #5 (commit `6b1a658`), `css/styles.css`, `js/effects.js`, `js/frames.js`, `i18n/*.json`, the font rules in `04-design.md` §7.2 (OFL, self-hosted, must contain ә ғ қ ң ө ұ ү һ і).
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
