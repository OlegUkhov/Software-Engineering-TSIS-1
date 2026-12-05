# 02 · Product backlog and iteration plan

Version: 1.0 · Date: 2026-12-05 · Deadline: 2026-12-06 23:59:59
Method: a short Agile plan with two delivery iterations, MoSCoW priorities and T-shirt sizes (S ≈ under 1 h, M ≈ 1–3 h, L ≈ 3+ h). Items link to requirement IDs in `01-requirements.md`.

## 0. Teacher checkpoints (kept in sight)

| # | Checkpoint | What it covers | Evidence ready | Sent to the teacher |
|---|---|---|---|---|
| #01 | Requirements approval | scope, public/private content, stories, criteria, backlog | `01`, `02`, `03` | **not sent** |
| #02 | Design approval | sitemap, wireframes, UML, architecture, multilingual plan | `04`, `05-uml/` | **not sent** |
| #03 | Prototype review | first version, repository structure, risks | the site, repository | **not sent** |
| #04 | Quality review | traceability, executed tests, defects, agentic review, fixes | `06`, `07`, `08` #7 | **not sent** |
| #05 | Launch review | public URL, final evidence, reflection, short demo | `09`, `10`, https://24b032091.freedev.app | **not sent** |

Student's decision (2026-12-06): the checkpoints are not sent separately; this table keeps them in sight, and the submission package contains the evidence for each. Changes that would normally follow a checkpoint are recorded in §3 instead (iteration notes by date).

## 1. Backlog

| ID | Item | Links | Priority | Size | Iteration |
|---|---|---|---|---|---|
| BL-01 | Requirements baseline, user stories, acceptance criteria | all FR/NFR | Must | M | 0 |
| BL-02 | Privacy classification, content inventory, asset register, risk assessment | NFR-04, FR-09 | Must | M | 0 |
| BL-03 | Sitemap, desktop + mobile wireframes, UML (Mermaid/PlantUML), design decisions, glossary of terms | FR-01…FR-03 | Must | M | 0 |
| BL-04 | Semantic HTML skeleton for five pages + 404 with shared header/footer, skip link | FR-01, FR-02, FR-13, NFR-02 | Must | M | 1 |
| BL-05 | i18n engine: load JSON, apply `data-i18n` keys to text/attributes/meta, `<html lang>`, persistence, default-language logic | FR-03, FR-04 | Must | M | 1 |
| BL-06 | Dictionaries `kk.json`, `ru.json`, `en.json` with identical keys + key-parity check script | FR-03, NFR-07, NFR-09 | Must | L | 1 |
| BL-07 | Content of all pages from the student's data block (education timeline, subject groups, projects, activities, plans, privacy statement) | FR-05…FR-09 | Must | L | 1 |
| BL-08 | Base styles: design tokens, typography with self-hosted OFL fonts, layout grid, mobile-first breakpoints 360/768/1200+ | NFR-01, NFR-07 | Must | L | 1 |
| BL-09 | Navigation: active page marker, mobile menu with Esc/close, focus handling | FR-02, NFR-02 | Must | M | 1 |
| BL-10 | Contact form with localized validation and `mailto:` draft | FR-10, NFR-05 | Must | M | 1 |
| BL-11 | Portrait processing (rename, compress ≤ 250 KB, tinted overlay) and honest caption/alt | FR-05, NFR-06 | Must | S | 1 |
| BL-12 | README, AGENTS.md, LICENSE (MIT + asset credits) | NFR-07 | Must | S | 1 |
| BL-13 | Effect layer: parallax forest, cursor light, card tilt, iridescence, smoke filter, reveal, ripple; reduced-motion switch | FR-12, NFR-06 | Should | L | 1 → 2 |
| BL-14 | Web Audio sound kit (hover / click / language / page / menu) + persisted mute | FR-11 | Should | M | 2 |
| BL-15 | Original code-generated artwork for album / game / film cards | FR-08, AC-21 | Should | M | 2 |
| BL-16 | Traceability table and at least 12 executed tests incl. automated checks (html-validate, link check, key parity, secret/PII grep) | all AC | Must | L | 2 |
| BL-17 | Manual user test with at least one other person; record findings and fixes (done by the student's roommate; freezes on the phone → BL-53, crooked blocks on the music slide → BL-45 and on the contact slides → BL-48 and the privacy-frame fix; `07-test-report.md` T-16) | NFR-03, T-16 | Must | S | 2 |
| BL-18 | Security and dependability review (HTTPS, CSP, input handling, secrets, backups) | NFR-05 | Must | S | 2 |
| BL-19 | Agentic code review, verify findings, log 3 accepted / 1 corrected / 1 rejected | T7 | Must | M | 2 |
| BL-20 | Deploy to InfinityFree, HTTPS check, run T-12…T-15 on the host, screenshots, tag `v1.0-launch` | C-1, FR-13 | Must | M | 2 |
| BL-21 | Reflection draft, assemble `01_Report.pdf`, `03_AI_Evidence.pdf`, `04_Demo.txt` | T8 | Must | M | 2 |
| BL-22 | HTTP → HTTPS redirect via `.htaccess` (if the free plan allows it) | NFR-05 | Could | S | 2 |
| BL-23 | Cursor light auto-drift on touch devices | FR-12 | Could | S | 2 |
| BL-24 | Additional languages (ja, zh, fr, tr, it) | — | Won't | — | — |
| BL-25 | Login / private gallery | EX-1 | Won't | — | — |

**Cut order if time runs short:** BL-23 → BL-22 → BL-15 (fall back to plain gradient cards) → parts of BL-13 (keep reveal + light, drop tilt/smoke) → BL-14 reduced to click + language sounds. Must items are never cut.

## 2. Iterations

### Iteration 0 · Analysis and design (2026-12-05, morning)
Goal: approved requirements and design before code generation.
Items: BL-01, BL-02, BL-03.
Exit: checkpoint #01 (requirements approval) and checkpoint #02 (design approval).

### Iteration 1 · Working prototype (2026-12-05)
Goal: all five pages with real content in three languages, navigation, language switching and the form working locally.
Items: BL-04 … BL-12, first part of BL-13.
Exit: checkpoint #03 (prototype review), local or first deployment.

### Iteration 2 · Quality and launch (2026-12-06)
Goal: polished effects and sound, executed tests, verified review findings, public HTTPS site, submission package.
Items: rest of BL-13, BL-14 … BL-22 (BL-23 if time allows).
Exit: checkpoint #04 (quality review) and checkpoint #05 (launch review); submission before 23:59:59.

## 3. Definition of Done for a backlog item

- The linked acceptance criteria pass and the test result is written in `07-test-report.md`.
- Text is present in kk, ru and en, with no raw keys.
- No placeholder text, TODO, unused code or secrets in the changed files.
- Committed with a descriptive message.

## 4. Checkpoint log

Filled in only from real teacher feedback; nothing here is invented in advance.

| Checkpoint | Date sent | Teacher feedback | Backlog changes made |
|---|---|---|---|
| #01 Requirements approval | — | — | — |
| #02 Design approval | — | — | — |
| #03 Prototype review | — | — | — |
| #04 Quality review | — | — | — |
| #05 Launch review | — | — | — |

## 5. Change log inside iteration 2

### 2026-12-05 · Redesign round "game-style navigation" (student request)

Rollback point: commit `dc0bcb0`, tag `rollback/pre-frames`.

| ID | Item | Links | Priority | Size | Status |
|---|---|---|---|---|---|
| BL-26 | Pages become sequences of full-screen frames: < > buttons, ←/→ keys, edge zones (glow on approach, click or hold), mouse drag, touch swipe; 02/20 counter in a HUD; past the last frame the next page opens | FR-01, FR-02, NFR-02, NFR-03 | Must | L | done |
| BL-27 | Texts shortened so every frame fits a 360 × 740 and a 1280 × 720 screen in all three languages (one frame = one thought) | FR-05…FR-09, NFR-01 | Must | M | done |
| BL-28 | Looping cloud bands without visible joins (periodic noise texture, slide by exactly one tile, soft masks) | FR-12 | Should | S | done |
| BL-29 | Three-layer silhouette forest with a pale rim, camera pans by depth between frames | FR-12, NFR-06 | Should | M | done |
| BL-30 | Firefly cursor with inertia; letters that rise and glow near the cursor; off on touch and under reduced motion | FR-12, AC-04 | Should | M | done |
| BL-31 | Rotating elements in three places: 3D coin on Home, subject flip cards, project books pulled from a shelf | FR-06, FR-07, FR-12 | Should | M | done |
| BL-32 | Books removed from Activities (markup, keys in kk/ru/en, artwork) | FR-08 | Must | S | done |
| BL-33 | Game statuses: 7 games at 100%, one favourite (Ori and the Will of the Wisps), 7 in progress, 11 played; three new titles with artwork and Wikipedia links (Peak, Ball x Pit, The Forest) | FR-08 | Must | S | done |

Effect on the plan: BL-13 now means "frame entry animations" instead of "reveal on scroll"; the AC that mention scrolling (AC-03, AC-04) are read as "visible on the first frame". No Must item was cut.

### 2026-12-05 · Round "glass and living text" (student request)

| ID | Item | Links | Priority | Size | Status |
|---|---|---|---|---|---|
| BL-34 | Glass cards: tinted pane, lit upper edge, iridescent rim (blue, violet, a little pink); every card grows on hover and its glow spills around it; no zoom under reduced motion | FR-12, NFR-02 | Should | M | done |
| BL-35 | Achievement medals redrawn as glass lenses in the site palette (the gold coins did not fit) | FR-08 | Should | S | done |
| BL-36 | Display font Tektur instead of Cormorant Garamond (student: "a more interesting Cyrillic"); Kazakh glyphs checked; long headings shrink to their column | FR-04, NFR-01 | Should | S | done |
| BL-37 | Living text: a colour wave through the heading letters and an iridescent shine across all other text, driven by one 10 Hz clock; off under reduced motion | FR-12, NFR-06 | Could | M | done |
| BL-38 | The opened card (viewer) gets the same glass: an iridescent rim that turns, a blue and pink glow, a turning rim on the picture, a shine across the title; cards also light up on press (touch screens have no hover) | FR-08, FR-12 | Could | S | done |
| BL-39 | Soap-bubble film on every picture (pixel art, tiles, chapter previews, portrait, the opened card): two sets of iridescent ring bands drift in opposite circles; the picture in the opened card sways slowly. No extra layers for the drift (driven by the D-11 clock); still under reduced motion | FR-08, FR-12, NFR-06 | Could | S | done |
| BL-40 | Bubble film made clearly visible: rainbow hues painted into the picture itself (blend "color") plus light arcs (blend "screen"); the film gets stronger on hover or press; the opened picture comes forward and glows on hover; the Wikipedia link in the opened card gets a glass face, a turning rainbow rim and a shine (student: "barely visible, no rainbow on the image itself") | FR-08, FR-12 | Could | S | done |
| BL-41 | Bubble film reworked after student feedback ("the stripes are too visible; I need an even, dense soap film that reacts to the cursor; tone it down; opened cards should tilt with the cursor"): one even film (no ring stripes) whose colours slide with the pointer and a glint that follows it; quieter at rest, stronger on hover; drifts on its own only on touch screens; the light spot on glass cards is iridescent too; the opened card tilts to the pointer | FR-08, FR-12, NFR-02 | Could | S | done |
| BL-42 | Round after student feedback: the 3D coin on Home removed (BL-31 keeps the flip cards and the shelf); a short rainbow trails the cursor light and the light it casts on the forest is a rainbow halo that turns with the movement; the film leans to different colours in different parts of a picture, follows the card's tilt on hover and is much more saturated only on hover; in the opened card the picture itself tilts to the pointer instead of the whole sheet | FR-06, FR-08, FR-12 | Could | S | done |
| BL-43 | The rainbow trail and the rainbow halo light behind the cursor removed again (student: "remove the cursor glow, the fps drops"); the plain soft light from before is back. Albums frame style work back to 552–583 ms per 3 s (with the rainbow: about 790) | NFR-02 | Must | S | done |
| BL-44 | Background: spruces drawn about a third as wide as they are tall (they got a trunk width and looked needle-thin); the nearest parallax layer is slightly out of focus, the blur baked into its picture (no per-frame cost), its hill and edge trees drawn past the tile edges so the seam stays invisible | FR-12, NFR-02 | Could | S | done |
| BL-45 | Music slide: the record tilts toward the pointer (data-tilt) and grows a little on hover; text and record grouped together, highlighted line aligned with the paragraphs | FR-12 | Could | S | done |
| BL-46 | Bubble film flows like a liquid under the pointer: colour layer on a spring with a small overshoot, pink and cyan pools trailing and swirling, glint fastest; measured 60 fps over a card, same style cost as before. Then, at the student's request, more saturated: hue layer 0.28 at rest / 0.85 on hover (was 0.16 / 0.6), opaque pools, pixel art saturate(1.5) on hover. Stronger iridescence: the gradient angle and a hue-rotate follow the film position (up to about 70°), quiet films answer at 0.85 instead of 0.6; A/B measured, same fps as before | FR-12, NFR-02 | Could | S | done |
| BL-47 | Fast page switch (D-13): neighbour page rendered ahead (Speculation Rules / prefetch), view-transition slide without a dark gap, leave pause 90 ms; rules dropped and rebuilt after a language or sound change | NFR-02, NFR-04 | Should | M | done |
| BL-48 | Contact form button in the site's palette (glass, rainbow rim, glow on hover; also on the 404 page), centred under the form; contact link values shrink on narrow screens so the GitHub address stays on one line | FR-07, NFR-01 | Should | S | done |
| BL-49 | One route in one document (D-14): the other pages' frames join this document after load; menu, chapter cards, arrows, edges, drag and Back move between chapters without a page load; URL, title, description, menu, HUD follow the chapter; measured: merge ≈1 s after load (one 50 ms task), frame changes 57 fps as before, fitting identical to the separate page | FR-01, FR-02, NFR-02 | Should | M | done |
| BL-50 | Pinned flip cards: the pin light moved from the back face's ::after (shared with the rainbow rim, which skewed it) to the card's own ::before; room kept on the back for it | FR-05 | Should | S | done |
| BL-51 | Apple devices: iPhone safe areas (header below the status bar, footer above the home bar, menu and HUD clear of the notch in landscape; `viewport-fit=cover` was set without them); iOS audio unlock on touchend/click with resume after interruptions; `display: none` fallback for hidden frames where `content-visibility` is missing (Safari < 18); hover zoom only under `(hover: hover)` so a tapped card does not stay zoomed. Checked in Chrome's iPhone emulation (390×844 and 844×390, DPR 3, safe-area insets): controls clear of the unsafe areas, no horizontal scroll. Not yet checked on a real iPhone/Safari (T-10) | NFR-01, NFR-03, T-10 | Must | S | done (real device: student) |
| BL-52 | GitHub button on the projects frame: the text shine (background-clip: text) on its paragraph painted the visually hidden "(opens in a new tab)" under the label, so the button looked shifted. The paragraph is excluded from the shine; checked that no other shining element holds hidden text | FR-06, NFR-03 | Must | S | done |


### 2026-12-05 · Agentic review (phase 5, `08-ai-log.md` exchange #7)

| ID | Item | Links | Priority | Size | Status |
|---|---|---|---|---|---|
| BL-56 | Review fixes: privacy statement names the tab-only technical values and says the site itself sets no cookies (kk/ru/en); `.htaccess` hides `CLAUDE.md`, `AGENTS.md`, `README.md`, `.claude/`; HSTS for one day; private facts in `CLAUDE.md` and `03-ethics.md` replaced by categories; history rewritten before the first push | NFR-04, NFR-05, AC-17 | Must | S | done |

### 2026-12-06 · Phase 4 testing and the performance round

| ID | Item | Links | Priority | Size | Status |
|---|---|---|---|---|---|
| BL-54 | Automated browser tests: `tools/run_tests.mjs` (Chrome/Edge via the DevTools Protocol, T-01…T-09, T-11, T-14, T-15, T-17…T-19) and `tools/firefox_smoke.mjs` (Firefox via WebDriver BiDi, T-10); results in `07-test-report.md` | T6, NFR-07 | Must | M | done |
| BL-55 | Defect D-01: language buttons and sound toggle were 40 px tall in the mobile menu; 44 px on touch screens and below 1200 px | NFR-01 | Must | S | done |
| BL-53 | Performance round after the student's complaint ("phones lag; the earlier 12–32 fps were headless numbers without a GPU"). Measured first (`tools/perf_measure.mjs`, real GPU, CPU throttled 4× and 6×), then: **light mode** for `(pointer: coarse)` or widths under 768 px (D-15): no bubble film, no living text, no turning rims, no particles, no pages rendered ahead, no merged deck, clouds still. **Desktop:** the film only on the picture under the pointer (was: all 71 films updated 15 times a second); living text only in headings (the shine across all body text removed); the clock writes `--t` on the split headings, not on the whole frame; no colour transition on the letters (every tick started 0.2 s transitions on every letter, so the page restyled every frame); turning button rims paused outside the frame on screen. Numbers before/after: `07-test-report.md` §6 | NFR-06, FR-12, D-15 | Must | M | done in emulation; on the student's phone not resolved (BL-58) |

Effect on requirements: FR-12 now reads "effects on desktop; a light set on phones" (`01-requirements.md` change log 1.1). D-11 and D-12 are partly replaced by D-15 (`04-design.md`).

### 2026-12-06 · After launch

| ID | Item | Links | Priority | Size | Status |
|---|---|---|---|---|---|
| BL-57 | Deployment to InfinityFree (`tools/deploy_ftp.sh`), live checks (`tools/live_check.mjs`), host cookie named in the privacy statement, launch evidence (`09-launch.md`), tag `v1.0-launch` | T8, NFR-04, NFR-05 | Must | M | done |
| BL-58 | Phone problems seen by the student on the deployed site: slow rendering (D-03) and misaligned UI (D-04) | NFR-06, NFR-01, T-10 | Should | L | **won't fix before the deadline** (student's decision); known limitations in `09-launch.md` §6 |

