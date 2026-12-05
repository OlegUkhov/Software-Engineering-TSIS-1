# 06 · Requirements traceability

Every acceptance criterion from `01-requirements.md` §8 is traced to the test(s) that check it, the place where the requirement is implemented, and the result of the last run. Test IDs are described in `07-test-report.md`; automated tests are in `tools/run_tests.mjs` (Chrome, Edge) and `tools/firefox_smoke.mjs` (Firefox).

Last local run: **2026-12-06**, Chrome 159, Edge 158, Firefox 161 on Windows 11, site served by `python -m http.server 8000`. "Deployed" = the same tests run against `https://24b032091.freedev.app` on 2026-12-06 (T-12, T-13; `07-test-report.md`).

Legend: **Pass** = executed and passed · **Pending (student)** = can only be done by a person or on the deployed site · **Partial** = automated part passed, a human part is still open.

| AC | Requirement(s) | Implemented in | Test(s) | What the test checks | Local result | Deployed |
|---|---|---|---|---|---|---|
| AC-01 | FR-03 | `js/i18n.js`, `i18n/*.json` | T-02, T-03, T-14 | switch on all five pages without reload; `lang`, title, description, every `data-i18n*` attribute equal the dictionary | Pass | Pass (T-12) |
| AC-02 | FR-04 | `js/boot.js`, `js/i18n.js` | T-02 | choice kept in `localStorage`; reload and another page open in kk | Pass | Pass (T-12) |
| AC-03 | FR-01, NFR-03 | `index.html`, `css/styles.css` | T-17 | name, intro, language selector, links to four sections on the first screen at 1440 px; name and intro at 360 px (kk/ru/en) | Pass | Pass (T-12) |
| AC-04 | FR-12, NFR-02 | `css/styles.css` §24, `js/effects.js`, `js/cursor.js` | T-09 | reduced motion: no firefly cursor, no split letters, content visible; control run without the setting | Pass | — |
| AC-05 | FR-07 | `projects.html` | T-17 | six projects, each with title, text, stack, status, link or "no public link" note | Pass | — |
| AC-06 | FR-07, NFR-05 | all pages, `js/ui.js` | T-07 | every external link has `target="_blank"` and `rel="noopener noreferrer"`; 61 external URLs answer 2xx/3xx | Pass | — |
| AC-07 | FR-06 | `education.html` | T-17 | KBTU, Information Systems, 3rd year, 2024; four school periods in order | Pass | — |
| AC-08 | FR-06, NFR-04 | `education.html`, `i18n/*.json` | T-17, grep check | five subject groups; no grade, GPA or score on the site (grep, §5 of `07`) | Pass | Pass (T-12) |
| AC-09 | FR-02, NFR-01 | `js/ui.js`, `css/styles.css` §22 | T-04, T-05 | menu button below 1200 px; opens with five links and three languages; closes on Esc (focus back) and after a link; 44 px targets; no horizontal scroll | Pass (after D-01 fix) | Fail on the student's phone: UI misaligned (D-04, open) |
| AC-10 | FR-10 | `js/main.js` (form) | T-08 | empty form: three "required" errors in the current language, summary, focus on the first field, nothing opened | Pass | Pass (T-12) |
| AC-11 | FR-10 | `js/main.js` (form) | T-08 | `abc@` gives the invalid-email message in kk/ru/en | Pass | Pass (T-12) |
| AC-12 | FR-10, NFR-04 | `js/main.js` (form) | T-08, T-11 | valid form opens a `mailto:` draft with subject and body; HTML in input not rendered; no network request with the data | Pass | Pass (T-12) |
| AC-13 | FR-11 | `js/sound.js` | T-18 | no audio context and no sound before the first gesture (hover only) | Pass (Chrome) | not checked on a phone |
| AC-14 | FR-11 | `js/sound.js` | T-18, T-02 | mute stored; muted clicks and hovers play nothing; muted after a new page load | Pass (Chrome) | not checked on a phone |
| AC-15 | NFR-02 | all pages, `css/styles.css` | T-09 | first Tab reaches the visible skip link; 16 Tab stops on Home all show focus | Pass | — |
| AC-16 | NFR-02, FR-03 | all pages, `i18n/*.json` | T-09, T-03 | every `img` has `alt`; inline SVGs hidden or labelled; buttons named; alt and aria-label equal the dictionary in each language | Pass | — |
| AC-17 | FR-09, NFR-04 | `plans-contact.html`, `i18n/*.json` `privacy.text` | T-03, review (exchange #7, finding 1) | statement present in three languages and matches the code (only tab-only technical values, no cookies set by the site) | Pass; Kazakh wording: Pending (student proofreading) | Pass (T-12; host cookie named in the statement) |
| AC-18 | NFR-04 | whole repository | grep check (`07` §5), T-12 | no phone number, address or grade value in the repository or its history | Pass (repository) | Pass (T-12) |
| AC-19 | FR-13 | `404.html`, `.htaccess` | T-11 | 404 page has the header, three languages and a link home; switches language | Pass (local file) | Pass (T-12: unknown URLs and hidden paths) |
| AC-20 | FR-08 | `activities.html` | T-17 | journal, music, albums, games, screen, cooking, sysadmin and achievements blocks in the current language | Pass | — |
| AC-21 | FR-08 | `js/art.js`, `activities.html` | T-17 | 45 works drawn by code, no `<img>` covers or posters, every work links to an https page | Pass | — |

## Requirements without their own AC

| Requirement | Test(s) | Local result |
|---|---|---|
| FR-01, FR-02 (five pages, navigation) | T-01 | Pass |
| FR-05 (Home: name, intro, portrait, previews) | T-17, T-01 (preview links), T-09 (alt) | Pass |
| FR-12 (effects; light set on phones, D-15) | T-09 (control run), T-19 | Pass |
| NFR-01 (responsive) | T-04, T-05, T-06 | Pass |
| NFR-05 (security) | T-07, T-08, T-11, security review (`07` §5) | Pass locally and on the host (T-12) |
| NFR-06 (performance) | T-15, T-19, `tools/perf_measure.mjs` (`07` §6) | Pass in emulation; **Fail on the student's phone** (D-03, open) |
| NFR-07 (maintainability) | `tools/check_i18n.py`, `html-validate`, T-15b | Pass |
| NFR-08 (compatibility) | T-10 (Chrome, Edge, Firefox desktop) | Partial: desktop browsers pass; the student's phone fails (D-03, D-04); Safari not tested |
| NFR-09 (localisation quality) | T-03, T-13 | Partial: T-13 passed on the host; the student's proofreading pending |

## Coverage

- 21 of 21 acceptance criteria have at least one executed test.
- 20 test IDs are defined (T-01 … T-19 and T-15b); 16 run automatically in Chrome and Edge, T-10 partly in Firefox. T-16 was done by a person (the student's roommate, `07` §3); T-12 and T-13 ran on the deployed site.
