# AGENTS.md

Instructions for AI coding agents working in this repository. The full assignment, student data and phase plan are in [CLAUDE.md](CLAUDE.md); this file is the short version.

## Scope

Static personal website for Oleg Ukhov in Kazakh, Russian and English, hosted on InfinityFree over HTTPS. Out of scope: authentication, server code, analytics, extra languages, paid services (see `docs/01-requirements.md` §3).

## Commands

| Task | Command |
|---|---|
| Serve locally | `python -m http.server 8000` |
| i18n and shared-markup checks | `python tools/check_i18n.py` |
| Refresh Russian fallback in HTML | `python tools/sync_fallback.py` |
| Validate markup | `npx html-validate "*.html"` |
| Browser tests (Chrome / Edge) | `node tools/run_tests.mjs` (`CHROME=<path to msedge.exe>`, `EXTERNAL=1`, `ONLY=T-04,T-19`) |
| Firefox smoke test | `node tools/firefox_smoke.mjs` |
| Performance before/after | `node tools/perf_measure.mjs <label>` (real GPU, CPU 4x/6x) |
| Submission files | `node tools/build_report.mjs` (PDFs, diagram PNGs), then `node tools/build_docx.mjs` (one .docx) |

## Conventions

- Vanilla HTML/CSS/JS only. No frameworks, libraries, CDNs or build steps.
- All visible text goes into `i18n/kk.json`, `ru.json`, `en.json` with identical keys. Mark elements with `data-i18n` / `data-i18n-attr`; never insert dictionary text with `innerHTML` (decision D-6).
- Header and footer markup is identical on all six pages (`check_i18n.py` enforces it).
- No inline scripts or `style` attributes: the Content-Security-Policy forbids them. Set CSS custom properties from JS with `style.setProperty`.
- Every effect must be disabled under `prefers-reduced-motion: reduce`; sound only after a user gesture and with mute.
- Facts about the student come only from `CLAUDE.md` §3. Never invent facts. Never publish grades, phone, address or ID numbers.
- No copyrighted covers, posters or screenshots: use `js/art.js` motifs and links.
- Writing style: `CLAUDE.md` §7 (stop-list, concrete facts, first person).
- Commits: `type(scope): summary` in English (`feat`, `fix`, `docs`, `test`, `chore`, `refactor`).

## Acceptance criteria

The acceptance criteria are AC-01 … AC-21 in `docs/01-requirements.md`; tests are traced in `docs/06-traceability.md` and `docs/07-test-report.md`. A change is done when `tools/check_i18n.py` passes, all three languages show the change, and no TODO, placeholder text or secret is left.
