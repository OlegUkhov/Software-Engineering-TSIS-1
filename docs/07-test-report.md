# 07 · Test report (phase 4, T6)

All results below come from real runs on 2026-12-05/06. Raw output is written to `.tmp/` (git-ignored) by the scripts; the numbers here are copied from those files. Nothing marked "Pending" has been run yet: those steps need a person, a real phone or the deployed site.

## 1. Environment

| Item | Value |
|---|---|
| Machine | Windows 11 Home (10.0.26300), laptop with AMD Radeon 780M (integrated GPU) |
| Browsers | Google Chrome 159.0.8154.59, Microsoft Edge 158.0.4370.45, Mozilla Firefox 161.0.1 |
| Server | `python -m http.server 8000` (Python 3.12.9) in the repository root |
| Test drivers | `tools/run_tests.mjs` (Node.js 24.13.1, Chrome DevTools Protocol, no dependencies); `tools/firefox_smoke.mjs` (WebDriver BiDi); `tools/perf_measure.mjs` (performance, §6) |
| Static checks | `python tools/check_i18n.py`; `npx html-validate "*.html"` (11.25.0); `node --check` on every script |
| Code under test | site: commit `62b231d` (BL-53 included); tests: commit `351dcc0` |

How to repeat: start the server, then `node tools/run_tests.mjs` (Chrome), `CHROME="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" node tools/run_tests.mjs` (Edge), `EXTERNAL=1` to also request every external link, `node tools/firefox_smoke.mjs` (Firefox).

The Chromium runner starts the browser headless and **without the GPU** (`--disable-gpu`), which keeps layout and DOM results stable. Frame rates from this runner are therefore not used to judge NFR-06; §6 measures them on the real GPU.

## 2. Summary

| Run | Result |
|---|---|
| Chrome, full suite with external links | **16 / 16 tests, 268 checks passed** |
| Edge, full suite | 15 / 16 on the first run: T-15 stopped on a test-tool problem (TD-07); after the fix T-15 and T-15b pass (13 checks). All functional checks passed |
| Firefox smoke | **19 / 19 checks passed** |
| Static checks | 249 keys × 3 languages, identical key sets, every key used; HTML validation: no errors; all scripts parse |
| Privacy grep | no phone number, 12-digit ID or grade/GPA/scholarship term on the site (§5) |
| Site defects found | **1** (D-01), fixed and retested |
| Manual user test (T-16) | done by the student's roommate; two complaints (freezes on the phone, crooked layout). Fixes pass every automated check, but on the student's own phone both problems remain (D-03, D-04, open) |
| Real phone (T-10), after launch | **Fail**: on the student's phone the deployed site still renders slowly and parts of the UI are misaligned. Not changed before the deadline (student's decision, 2026-12-06); recorded as known limitations |
| Deployed site (T-12, T-13), 2026-12-06 | `https://24b032091.freedev.app`: full suite **16 / 16 tests, 268 checks**; `live_check.mjs` **16 / 16** (certificate, headers, redirect, 404, hidden paths, Kazakh letters) |
| Not tested | Safari (macOS/iOS), other phones; DevTools numbers from a phone (§6.3) |

## 3. Test results

Traceability to acceptance criteria: `06-traceability.md`.

| ID | Category | Steps (automated unless noted) | Expected | Actual (Chrome; Edge same unless noted) | Result |
|---|---|---|---|---|---|
| T-01 | Navigation | Open each of the five pages; read the menu, `aria-current`, exposed `h1`; on the merged Home deck click every menu link; Back; arrow key through the route; read the plain HTML hrefs | five links in order on every page, current page marked, one exposed `h1`; menu links and Back follow the chapter; 20 distinct frames; menu works without JS | as expected (24 checks) | Pass |
| T-02 | Language switch | On every page switch kk → ru → en with the selector buttons; reload; open another page; switch in the middle of a frame | heading equals the dictionary, button pressed, choice stored; reload and another page stay kk; the current frame stays | as expected (18 checks) | Pass |
| T-03 | Language completeness | For each language read every `data-i18n*` element and attribute; search for Russian text left after a switch | no empty or raw keys; alt, aria-label, title, content equal the dictionary; no Russian fallback in kk/en | 298 translated elements per language, none empty or raw (11 checks) | Pass |
| T-04 | Responsive 360 px | Device emulation 360 × 740, touch, kk/ru/en; walk every frame of every page; open, close the menu; measure controls | every frame fits (scale ≥ 0.84), page width = viewport; menu has 5 links + 3 languages, Esc closes it and returns focus, closes after a link; touch targets ≥ 44 × 44 | smallest scale 0.855 (kk), 0.874 (ru), 0.929 (en); no horizontal scroll; menu as expected; targets ≥ 44 px after D-01 | Pass |
| T-05 | Responsive 768 px | Same at 768 × 1024 | same | scale 1.000 everywhere; menu as expected | Pass |
| T-06 | Responsive 1440 px | Same at 1440 × 900; measure the text column | frames fit; text column limited | scale 1.000; text column limited | Pass |
| T-07 | Links | Parse all pages: internal files and anchors exist; every external link has `target="_blank"` and `rel="noopener noreferrer"`; with `EXTERNAL=1` request every external URL (incl. the ones built in `art.js`) | no broken link | all internal links and anchors exist; **61 external URLs answer 2xx/3xx** (Chrome run; Edge run without `EXTERNAL`) | Pass |
| T-08 | Forms | In kk, ru, en: empty submit; `abc@`; 5-character message; switch language with an error shown; valid form with `Сәлем! Hello & test: <script>1</script>` | errors in the current language, summary, focus on the first invalid field, nothing opened; email and length messages; errors follow the language; valid form opens a `mailto:` draft, confirmation in the language, HTML not rendered, no network request with the data | as expected in all three languages (27 checks) | Pass |
| T-09 | Accessibility | Every page: `img` alt, landmarks, `lang`, skip link, inline SVGs hidden or labelled, button names; Tab from the top on Home; heading levels in all 20 frames; exposed `h1` after the merge; reduced motion on and off | all present; skip link first and visible; every Tab stop shows focus; no skipped levels; one exposed `h1`; no firefly or split letters under reduced motion | 16 Tab stops on Home, all with a focus indicator; others as expected (35 checks) | Pass |
| T-10 | Browsers | Chrome and Edge: full suite. Firefox: `firefox_smoke.mjs`, all pages × 3 languages, the 20-frame route, the form, console | same behaviour | Chrome and Edge pass; Firefox 19 / 19. **The student's own phone, deployed site (2026-12-06): slow rendering and misaligned UI** (D-03, D-04) | **Partial / Fail on the real phone**: desktop browsers pass; the one real phone tested fails; Safari not tested |
| T-11 | Error handling | Open `404.html`; block `en.json` while switching; block the dictionary on first load; JavaScript off; `?lang=xx` and `#nope` | 404 page with header, 3 languages and a link home, switches language; page stays readable in Russian with a notice; JS off shows all frames as a normal page; bad parameters ignored | as expected (6 checks). The host's own 404 routing is checked in T-12 | Pass (local) |
| T-12 | Deployed HTTPS | `BASE=https://24b032091.freedev.app EXTERNAL=1 node tools/run_tests.mjs` (the whole suite against the host); `node tools/live_check.mjs https://24b032091.freedev.app` | every test as locally; valid certificate; HTTP → HTTPS; security headers; custom 404; `docs/`, `tools/`, `*.md` not served | suite 16 / 16, 268 checks (all languages, navigation, form, mobile layout, assets, no failed requests). Certificate `freedev.app` (wildcard of the host) by ZeroSSL ECC DV SSL CA 2, valid to 2027-02-02, TLS 1.3; `http://…/education.html` ends on `https://…/education.html`; HSTS `max-age=86400`, `nosniff`, `strict-origin-when-cross-origin`, `DENY`; unknown URL, `/docs/`, `/docs/01-requirements.md`, `/tools/run_tests.mjs`, `/CLAUDE.md`, `/README.md` → 404 with the site's own page; `/.git/config` → connection closed by the host. One host cookie found (`__test`, see §5) | Pass |
| T-13 | UTF-8 / Kazakh on the host | `live_check.mjs`: open Home with `?lang=kk`, read `Content-Type`, `lang`, title and the page text; screenshots in `docs/09-launch/` | `charset=UTF-8`; Kazakh letters render | `Content-Type: text/html; charset=UTF-8`; `lang=kk`, title «Олег Ухов · ҚБТУ студенті»; letters ә ғ қ ң ө ұ ү і found on the page (һ does not occur in the site's Kazakh text); screenshots show correct glyphs in Tektur and Onest | Pass |
| T-14 | Metadata | Every page × language: `<title>` and `meta description` against the dictionary; titles unique | equal and unique | as expected (19 checks) | Pass |
| T-15 | Performance budget | First load of each page with cache off, including the merge; portrait size; failed requests; console | ≤ 1.5 MB, portrait ≤ 250 KB, no failed requests | 603–609 KB per page (all five chapters after the merge); portrait 113 KB; no failed requests | Pass (Edge after TD-07) |
| T-15b | Whole run | Console exceptions and HTTP errors over the whole run | none except the deliberately blocked dictionary | none | Pass |
| T-16 | Manual user test (human) | The student's roommate used the site, among others on a phone, and told the student what bothered them (as reported by the student on 2026-12-06) | remarks recorded and fixed | Two complaints, nothing else reported: **freezes on the phone** (→ D-02, fixed by light mode D-15, BL-53, measured in §6) and **crooked blocks** on two kinds of slides: (a) the music slide (text and record not aligned → BL-45: text and record grouped, highlighted line aligned, commit `12180f1`); (b) the last slides with the contacts (→ BL-48: form button centred under the form, contact values shrink so the GitHub address stays on one line at 360 px, commit `12180f1`; privacy frame narrowed to its card so title and card are centred, commit `fb37cbd`). Retest of the layout: T-04/T-05/T-06 (every frame fits, no horizontal scroll at 360/768/1440 px in kk/ru/en). **But on the student's own phone after launch the site is still slow and parts of the UI are still misaligned** (D-03, D-04): the fixes hold in emulation, not on that device | **Partial**: complaints addressed, not resolved on a real phone |
| T-17 | Required content | First screen at 1440 and 360 px in kk/ru/en; projects, education, activities content against the dictionaries | AC-03, 05, 07, 08, 20, 21 | six projects complete; KBTU / IS / 3rd year / 2024; four school periods in order; five subject groups; all activity blocks; 45 works drawn by code, no `<img>` covers, all links https (13 checks) | Pass |
| T-18 | Sound | Probe on `AudioContext` before page scripts; hover before any click; click; mute; click and hover muted; new page | no audio context before a gesture; the first click unlocks; mute stored and survives a page load | as expected (5 checks). Real iOS/Android audio policy: T-10 | Pass (Chromium) |
| T-19 | Light mode (D-15) | 360 × 740 touch on the album frame; step a frame; then 1440 × 900 at rest and with the pointer on one picture | phone: `lite`, no film, particles, living text, turning rims, moving clouds, merge or prerender; frames still change. Desktop: full effects, films hidden at rest, exactly one under the pointer | phone: 0 films, no canvas, 8 frames (no merge), no speculation rules, no running `iri-`/`drift-2` animations; desktop: 18 films on the frame, 0 visible at rest, 1 under the pointer, 20 frames | Pass |

## 4. Defects

### 4.1 Site defects

| ID | Found by | Description | Fix | Retest |
|---|---|---|---|---|
| D-01 | T-04 (first run) | In the mobile menu the language buttons and the sound toggle were 40 px tall (NFR-01 asks for 44 × 44 on mobile) | `min-height: 44px` for these controls below 1200 px and on `(pointer: coarse)` (commit `693c154`) | T-04, T-05 pass, no control under 44 px |
| D-02 | T-16 (the roommate's phone), passed on by the student (exchange #9); partly resolved, see D-03 | The site lagged on the phone; the desktop album frame dropped to about 10 fps with the CPU slowed 4× | Light mode D-15 and the desktop changes of BL-53 | `perf_measure.mjs` before/after (§6), T-19 |
| D-03 | T-10, the student's own phone, deployed site, 2026-12-06 | After BL-53 the site still renders slowly on the phone (the student: "slow rendering", same as before). The emulated phone with the CPU slowed 6× reaches 51–60 fps, so emulation does not reproduce the device (likely GPU fill rate and memory on a high-density screen, not measured) | **Open, won't fix before the deadline** (student's decision). Known limitation in `09-launch.md` §6 | — |
| D-04 | T-10, the student's own phone, deployed site, 2026-12-06 | Parts of the UI are misaligned on the phone ("сбитый UI"), although T-04/T-05 find no overflow or misfit at 360 / 768 px in emulation. Exact screens not recorded | **Open, won't fix before the deadline** (student's decision). Known limitation | — |

### 4.2 Test-tool defects (the site was right, the test was wrong)

Listed honestly, because each made a test fail before the cause was found.

| ID | Symptom | Cause | Fix in the test |
|---|---|---|---|
| TD-01 | T-01 counted five `h1` on Home | after the merge (D-14) the other chapters' `h1` are in the document but `inert` and `aria-hidden` | count only exposed headings (exchange #7, finding 6) |
| TD-02 | T-02 / T-03 counted the language selector twice on Home | Home has a second, explicit selector in the hero (AC-03) with the same `data-lang` buttons | the checks take one selector per page instead of counting all buttons |
| TD-03 | T-08 in ru reported a `mailto:` opened for an invalid form | the captured `mailto:` from the kk round was not reset | reset the capture before each language |
| TD-04 | T-18 never unlocked audio | `element.click()` from script is not a user gesture | real mouse events through `Input.dispatchMouseEvent` |
| TD-05 | T-08 reported a "network leak" | the favicon request after the form | a leak is now only a non-GET request, a request with a body, or a URL that contains the typed values |
| TD-06 | T-17 failed on KBTU and the timeline | `\d` inside a JS template literal became `d`; KBTU was compared with a fixed string instead of the dictionary | `[0-9]`; compare with dictionary values; count pictures only in the chapter-3 frames |
| TD-07 | Edge: T-15 hung, later "no answer in 30 s" | headless Edge with `--disable-gpu` does not deliver animation frames, so the (unjudged) frame-rate probe never returned | per-call and load timeouts; the probe is optional and reports "not measured" |
| TD-08 | T-19 desktop half: "no load event in 20 s" | the same URL as the phone half with only a different hash does not reload | a different query string (`?desktop`) |
| TD-09 | Firefox screenshots blank | `firefox -screenshot` captures at the load event, while the kk dictionary is still pending | BiDi driver that waits for the language to be applied |

## 5. Security and dependability review (NFR-05, NFR-04)

| Area | Check | Result |
|---|---|---|
| HTTPS | `.htaccess`: HTTP → HTTPS 301 (also behind the host's proxy via `X-Forwarded-Proto`); `Strict-Transport-Security: max-age=86400` (why one day: exchange #7, finding 5) | verified on the host (T-12) |
| Headers | `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` | verified on the host (T-12) |
| Content-Security-Policy | `<meta>` on every page: `default-src 'self'`; scripts only from the site (+ `'inline-speculation-rules'`, JSON only); styles, fonts, images (`data:` for drawn art) from the site; `object-src 'none'`; `form-action 'self' mailto:` | in place; no CSP violations in the console during the whole run (T-15b) |
| Untrusted input | no `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `eval`, `new Function` or `document.write` in `js/` (grep: 0 hits); dictionary text and form input go through `textContent`; `?lang=` checked against a whitelist; the mail draft is built with `encodeURIComponent` | T-08: input with `<script>` not rendered; T-11: unknown `?lang=` ignored |
| Graceful failure | missing dictionary → Russian text stays with a notice; JS off → all content readable; failed merge → chapters stay separate pages | T-11 |
| Secrets | no credentials in the code or docs (grep for key/password/token/secret: only the `.gitignore` comment and the README rule); `.gitignore` covers `.env*`, `*.pem`, `*.key`, `ftp-credentials*`, `secrets*`, `.claude/settings.local.json`; FTP password stays in the InfinityFree panel | checked |
| Cookies | the site's code writes none (`document.cookie` unused); on the host InfinityFree's bot protection sets `__test` (first visit, then a reload with `?i=1`) | named in the privacy statement (kk/ru/en) after T-12, commit `f879686` |
| Private data | grep over the repository: no phone-number pattern, no 12-digit ID, no GPA / score / scholarship term in the site files; private facts removed from history before the first push (exchange #7, finding 4) | checked |
| Hidden files on the host | `.htaccess` returns 404 for `docs/`, `tools/`, `.git/`, `.tmp/`, `.claude/`, `CLAUDE.md`, `AGENTS.md`, `README.md` | verified on the host (T-12); `/.git/` is refused by the host itself |
| Dependencies | none at run time (no npm packages, no CDN); fonts self-hosted under OFL | checked |
| Backup | git history locally and on GitHub (`origin`); a full bundle of the pre-rewrite history in `.tmp/` | in place |

## 6. Performance (NFR-06): complaint → measurement → fix

### 6.1 Method
`tools/perf_measure.mjs` starts Chrome headless **on the real GPU** (renderer reported: ANGLE, AMD Radeon 780M, Direct3D 11) and slows the CPU with `Emulation.setCPUThrottlingRate` (the DevTools "4× / 6× slowdown"). Six scenarios, three runs each, median:
- desktop 1440 × 900: pointer sweeping across the album pictures; a text frame left alone; walking frames with the arrow key;
- phone 360 × 740, DPR 3, touch, `pointer: coarse`: Home left alone; the album frame left alone; walking frames.
Frame rate from `requestAnimationFrame` timestamps; "slow" = frames longer than 33.4 ms; style and task time from `Performance.getMetrics`.

### 6.2 Before and after BL-53 (2026-12-06)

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

Unthrottled (1×), after BL-53, same machine:

| Scenario | fps | p95 frame, ms | style work, ms/s | main-thread tasks, ms/s |
|---|---|---|---|---|
| desktop: pointer over the album pictures | 59.9 | 17.3 | 90.7 | 244.4 |
| desktop: reading a text frame (idle) | 59.9 | 17.2 | 34.4 | 77.8 |
| desktop: walking frames | 59.1 | 17 | 75.5 | 226.5 |
| phone: home screen (idle) | 59.9 | 17.1 | 9.1 | 32.5 |
| phone: album pictures (idle) | 59.9 | 17 | 9.2 | 43.6 |
| phone: walking frames | 59.9 | 17.1 | 53.4 | 208.3 |

What changed and why: `08-ai-log.md` exchange #9, `04-design.md` D-15. What is still slow: the desktop pointer sweep across many tilting cards at 6× (19 fps). A desktop CPU six times slower than this laptop's is rare, and phones never run this path (no pointer, no film).

### 6.3 The real phone
**Result (2026-12-06, the student's own phone, deployed site):** still slow rendering, and parts of the UI are misaligned (D-03, D-04). So the emulated improvement above did not carry over to that device; emulation with CPU throttling slows the processor but not the phone's GPU, memory or its high-density screen. No DevTools numbers were taken from the phone, and the student decided not to change the site again before the deadline.

How to measure it later (about 10 minutes):
1. On the phone: Settings → About → tap "Build number" seven times → Developer options → USB debugging on.
2. Connect by USB; on the laptop open `chrome://inspect/#devices`, allow the phone, open the site (local network address of `python -m http.server` or the deployed URL).
3. Click **inspect** → Performance panel → record 10 s on Home left alone, then 10 s on the album frame, then 10 s of swiping through frames.
4. Write down the frame rate (Frames row) and the "Scripting / Rendering / Painting" totals for each; save a screenshot to `docs/09-launch/`.
5. For a before/after pair, repeat on the commit before BL-53 (`git checkout d58173b`, then back to `main`).


## 7. Not tested / open

| Item | Status |
|---|---|
| Safari on macOS and iOS | not tested (no Apple device) |
| Other phones than the student's | not tested |
| DevTools numbers from a real phone | not taken (§6.3) |
| D-03, D-04 on the student's phone | open, known limitations |
